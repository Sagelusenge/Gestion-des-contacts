import { ArrowUpRight, Award, Building2, ContactRound, Search, ShieldCheck, Smartphone, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function AnimatedNumber({ value }) {
  const [visibleValue, setVisibleValue] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) { setVisibleValue(target); return undefined; }
    let frameId;
    let startTime;
    const duration = 760;
    function tick(now) {
      if (startTime === undefined) startTime = now;
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setVisibleValue(Math.round(target * eased));
      if (progress < 1) frameId = window.requestAnimationFrame(tick);
    }
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [value]);
  return visibleValue.toLocaleString('fr-FR');
}

export function DashboardView({ token, onNavigate, onInstall, user }) {
  const [pastors, setPastors] = useState([]);
  const [postes, setPostes] = useState([]);
  const [fonctions, setFonctions] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [pastorsPayload, postesPayload, fonctionsPayload, usersPayload] = await Promise.all([
          api.getPastors(token, { page: 1, limit: 5000 }),
          api.getPostes(token),
          api.getFonctions(token),
          isAdmin ? api.getUsers(token) : Promise.resolve({ data: [] })
        ]);
        setPastors(pastorsPayload.data || []);
        setPostes(postesPayload.data || []);
        setFonctions(fonctionsPayload.data || []);
        setUsers(usersPayload.data || []);
      } catch (loadError) {
        setError(loadError.message);
      }
    }
    loadDashboard();
  }, [token, isAdmin]);

  const byPoste = useMemo(() => {
    const counts = new Map();
    pastors.forEach((pastor) => counts.set(pastor.poste || 'Sans poste', (counts.get(pastor.poste || 'Sans poste') || 0) + 1));
    return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [pastors]);

  const byFonction = useMemo(() => {
    const counts = new Map();
    pastors.forEach((pastor) => counts.set(pastor.degre || 'Non renseignée', (counts.get(pastor.degre || 'Non renseignée') || 0) + 1));
    return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 4);
  }, [pastors]);

  const withPhone = pastors.filter((pastor) => pastor.telephone).length;
  const phonePercent = pastors.length ? Math.round((withPhone / pastors.length) * 1000) / 10 : 0;
  const metrics = [
    { label: 'Total des serviteurs', value: pastors.length, note: `${withPhone} avec numéro renseigné`, icon: ContactRound },
    { label: 'Entités et postes', value: postes.length, note: 'Postes de rattachement', icon: Building2 },
    { label: 'Fonctions actives', value: fonctions.length, note: 'Pastorales et administratives', icon: Award },
    ...(isAdmin ? [{ label: 'Utilisateurs autorisés', value: users.length, note: `${users.filter((item) => item.role === 'admin').length} administrateurs`, icon: ShieldCheck }] : [])
  ];

  return (
    <main className="dashboard-page page-enter">
      {error ? <p className="notice error">{error}</p> : null}
      <div className="page-intro-row">
        <div><h1>Tableau de bord institutionnel</h1><p>Synthèse en temps réel des serviteurs, entités, fonctions et comptes de la CBCA.</p></div>
        {isAdmin ? <button className="admin-primary" type="button" onClick={() => onNavigate('addPastor')}><UserPlus size={17} /> Ajouter un serviteur</button> : null}
      </div>

      <section className={`metric-grid${metrics.length === 3 ? ' three-metrics' : ''}`} aria-label="Indicateurs principaux">
        {metrics.map((metric) => { const Icon = metric.icon; const destination = metric.label.includes('Entités') ? (isAdmin ? 'addPoste' : 'directory') : metric.label.includes('Fonctions') ? (isAdmin ? 'addGrade' : 'directory') : metric.label.includes('Utilisateurs') ? 'users' : 'directory'; return <button className="metric-card metric-card-button" type="button" key={metric.label} onClick={() => onNavigate(destination)} aria-label={`${metric.label}: ${metric.value}`}><div><span>{metric.label}</span><strong><AnimatedNumber value={metric.value} /></strong><small>{metric.note}</small></div><span className="metric-icon"><Icon size={20} /></span></button>; })}
      </section>

      <section className="dashboard-insights">
        <article className="dashboard-data-panel poste-chart">
          <header className="dashboard-panel-heading"><div><h2>Postes les plus représentés</h2><p>Effectifs calculés sur les serviteurs enregistrés</p></div><button type="button" className="text-link" onClick={() => onNavigate('directory')}>Voir l’annuaire</button></header>
          {byPoste.length ? <div className="bar-list">{byPoste.map((item) => <div className="bar-item" key={item.name}><div><span>{item.name}</span><span>{item.count} serviteurs ({pastors.length ? ((item.count / pastors.length) * 100).toFixed(1).replace('.', ',') : '0'} %)</span></div><div className="bar-track"><span style={{ width: `${Math.max(5, (item.count / byPoste[0].count) * 100)}%` }} /></div></div>)}</div> : <p className="empty-inline">Aucun poste à afficher.</p>}
        </article>
        <div className="dashboard-side-stack">
          <article className="dashboard-data-panel"><header className="dashboard-panel-heading"><h2>Répartition par fonction</h2></header><div className="function-stat-grid">{byFonction.map((item) => <div key={item.name}><span>{item.name}</span><strong>{item.count}</strong></div>)}</div>{!byFonction.length ? <p className="empty-inline">Aucune fonction à afficher.</p> : null}</article>
          <article className="dashboard-data-panel"><header className="dashboard-panel-heading"><h2>Contacts téléphoniques</h2><span className="success-badge">{phonePercent.toLocaleString('fr-FR')} % renseignés</span></header><div className="phone-progress"><span style={{ width: `${phonePercent}%` }} /></div><div className="phone-summary"><span>{withPhone.toLocaleString('fr-FR')} renseignés</span><span>{(pastors.length - withPhone).toLocaleString('fr-FR')} manquants</span></div></article>
        </div>
      </section>

      <section className="quick-actions-section"><h2>Actions rapides</h2><div className="dashboard-actions-grid"><button type="button" onClick={() => onNavigate('directory')}><span className="action-icon"><Search size={18} /></span><span><strong>Consulter l’annuaire</strong><small>{pastors.length.toLocaleString('fr-FR')} contacts</small></span><ArrowUpRight size={16} /></button>{isAdmin ? <><button type="button" onClick={() => onNavigate('addPastor')}><span className="action-icon"><UserPlus size={18} /></span><span><strong>Ajouter un serviteur</strong><small>Nouvelle affectation</small></span><ArrowUpRight size={16} /></button><button type="button" onClick={() => onNavigate('addPoste')}><span className="action-icon"><Building2 size={18} /></span><span><strong>Ajouter une entité</strong><small>Postes et paroisses</small></span><ArrowUpRight size={16} /></button><button type="button" onClick={() => onNavigate('addGrade')}><span className="action-icon"><Award size={18} /></span><span><strong>Gérer les fonctions</strong><small>{fonctions.length} fonctions actives</small></span><ArrowUpRight size={16} /></button></> : null}</div></section>

      <section className="dashboard-bottom-grid">
        <article className="dashboard-data-panel recent-panel"><header className="dashboard-panel-heading"><h2>Derniers serviteurs enregistrés</h2><button className="text-link" type="button" onClick={() => onNavigate('directory')}>Ouvrir l’annuaire</button></header><div className="dashboard-table-wrap"><table className="dashboard-table"><thead><tr><th>Serviteur</th><th>Fonction</th><th>Poste</th><th>Entité</th><th>Fiche</th></tr></thead><tbody>{pastors.slice(0, 5).map((pastor) => <tr key={pastor.id}><td><span className="table-person"><span className="mini-avatar">{initials(pastor.nom)}</span><strong>{pastor.degre} {pastor.nom}</strong></span></td><td><span className="function-pill">{pastor.degre}</span></td><td>{pastor.poste}</td><td>{pastor.entite || '—'}</td><td><button type="button" className="table-icon-button" aria-label={`Voir ${pastor.nom}`} onClick={() => onNavigate('directory')}><ArrowUpRight size={16} /></button></td></tr>)}</tbody></table></div></article>
        <article className="dashboard-data-panel entities-preview"><header className="dashboard-panel-heading"><h2>Aperçu des entités</h2><span>{postes.length} entités</span></header><div className="entity-preview-list">{postes.slice(0, 5).map((poste) => <div key={poste.id}><span><strong>{poste.nom}</strong><small>{poste.region || 'Région non renseignée'}</small></span><span className="entity-count">{pastors.filter((pastor) => pastor.poste === poste.nom).length}</span></div>)}</div></article>
      </section>
      <button className="dashboard-mobile-link" type="button" onClick={onInstall}><Smartphone size={16} /> Installer sur mobile</button>
    </main>
  );
}
