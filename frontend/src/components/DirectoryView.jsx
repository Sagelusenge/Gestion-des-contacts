import { Copy, Download, Grid2X2, MessageCircle, MessageSquareText, Phone, Printer, RotateCcw, Search, Table2, Eye } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useDebounce } from '../hooks/useDebounce.js';
import { api } from '../services/api.js';
import { printPastorsList, printRecord } from '../utils/printRecord.js';
import { Modal } from './Modal.jsx';
import { PastorCard } from './PastorCard.jsx';

function normalizeSearch(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function phoneHref(phone) {
  const digits = String(phone || '').replace(/[^\d+]/g, '');
  return digits ? `tel:${digits}` : undefined;
}

function whatsappHref(pastor) {
  if (pastor.actions?.whatsapp) return pastor.actions.whatsapp;
  const digits = String(pastor.telephone || '').replace(/\D/g, '');
  const normalized = digits.startsWith('00') ? digits.slice(2) : digits.startsWith('0') ? `243${digits.slice(1)}` : digits.length === 9 ? `243${digits}` : digits;
  return normalized ? `https://wa.me/${normalized}` : undefined;
}

function printPastor(pastor) {
  printRecord(`Serviteur - ${pastor.nom}`, [
    { label: 'Identifiant', value: pastor.id_serviteur },
    { label: 'Fonction', value: pastor.degre },
    { label: 'Poste de rattachement', value: pastor.poste },
    { label: 'Entité', value: pastor.entite },
    { label: 'Téléphone', value: pastor.telephone },
    { label: 'Email', value: pastor.email },
    { label: 'Date de naissance', value: pastor.date_naissance }
  ]);
}

export function DirectoryView({ token, onUnauthorized, user, initialQuery = '' }) {
  const [pastors, setPastors] = useState([]);
  const [postes, setPostes] = useState([]);
  const [fonctions, setFonctions] = useState([]);
  const [query, setQuery] = useState(initialQuery);
  const [activeDegree, setActiveDegree] = useState('');
  const [activePoste, setActivePoste] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [selectedPastor, setSelectedPastor] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const isAdmin = user?.role === 'admin';

  const allPosteOptions = useMemo(() => [...new Set(postes.flatMap((poste) => [poste.nom, poste.region]).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [postes]);
  const allFonctionOptions = useMemo(() => [...fonctions].sort((a, b) => a.nom.localeCompare(b.nom)), [fonctions]);
  const totalPages = Math.max(1, Math.ceil(pastors.length / pageSize));
  const visiblePastors = pastors.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const hasActiveFilters = Boolean(query || activeDegree || activePoste);

  function resetFilters() {
    setQuery(''); setActivePoste(''); setActiveDegree(''); setCurrentPage(1);
  }

  function downloadCsv(rows) {
    const headers = ['ID-SO_PA', 'Nom', 'Fonction', 'Poste', 'Entite', 'Telephone', 'Email', 'Date de naissance'];
    const escapeValue = (value) => `"${String(value || '').replaceAll('"', '""')}"`;
    const csv = [headers, ...rows.map((pastor) => [pastor.id_serviteur, pastor.nom, pastor.degre, pastor.poste, pastor.entite, pastor.telephone, pastor.email, pastor.date_naissance])].map((row) => row.map(escapeValue).join(';')).join('\n');
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `annuaire-cbca-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }

  async function loadPastors() {
    setError(''); setIsLoading(true);
    try {
      const payload = await api.searchPastors(token, { q: debouncedQuery, degre: activeDegree, poste: activePoste, page: 1, limit: 5000 });
      setPastors(payload.data || []); setCurrentPage(1);
    } catch (loadError) {
      if (loadError.message.includes('Authentification') || loadError.message.includes('Session')) { onUnauthorized(); return; }
      setError(loadError.message);
    } finally { setIsLoading(false); }
  }

  async function handlePrintAllPastors() {
    try {
      const payload = await api.getPastors(token, { page: 1, limit: 5000 });
      printPastorsList(payload.data || [], { query: debouncedQuery, degre: activeDegree, poste: activePoste });
    } catch (printError) { setError(printError.message); }
  }

  useEffect(() => {
    Promise.all([api.getPostes(token), api.getFonctions(token)]).then(([postesPayload, fonctionsPayload]) => { setPostes(postesPayload.data || []); setFonctions(fonctionsPayload.data || []); }).catch(() => {});
  }, [token]);
  useEffect(() => { setQuery(initialQuery); }, [initialQuery]);
  useEffect(() => { loadPastors(); }, [debouncedQuery, activeDegree, activePoste]);

  return (
    <main className="directory-page page-enter">
      <section className="directory-heading page-intro-row">
        <div><div className="directory-title-row"><h1>Annuaire pastoral</h1><span className="count-badge">{pastors.length.toLocaleString('fr-FR')} serviteurs</span></div><p>Consultation rapide des serviteurs, pasteurs, évangélistes et personnels administratifs de la CBCA.</p></div>
        <div className="directory-heading-actions">
          <div className="view-switch" role="group" aria-label="Mode d’affichage"><button type="button" className={viewMode === 'table' ? 'selected' : ''} aria-pressed={viewMode === 'table'} onClick={() => setViewMode('table')}><Table2 size={16} /> Tableau</button><button type="button" className={viewMode === 'cards' ? 'selected' : ''} aria-pressed={viewMode === 'cards'} onClick={() => setViewMode('cards')}><Grid2X2 size={16} /> Cartes</button></div>
          {isAdmin ? <><button className="secondary-action" type="button" onClick={() => downloadCsv(pastors)} disabled={isLoading || !pastors.length}><Download size={16} /> Exporter CSV</button><button className="secondary-action" type="button" onClick={handlePrintAllPastors} disabled={isLoading}><Printer size={16} /> Imprimer</button></> : null}
        </div>
      </section>

      <section className="directory-filters" aria-label="Recherche et filtres">
        <label className="directory-query"><span>Rechercher</span><div><Search size={17} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom, ID (ex. 000246), téléphone ou entité…" /></div></label>
        <label><span>Poste de rattachement</span><select value={activePoste} onChange={(event) => setActivePoste(event.target.value)}><option value="">Tous les postes ({postes.length})</option>{allPosteOptions.map((poste) => <option value={poste} key={poste}>{poste}</option>)}</select></label>
        <label><span>Fonction pastorale</span><select value={activeDegree} onChange={(event) => setActiveDegree(event.target.value)}><option value="">Toutes les fonctions ({fonctions.length})</option>{allFonctionOptions.map((fonction) => <option value={fonction.nom} key={fonction.id}>{fonction.nom}</option>)}</select></label>
        <button className="filter-reset" type="button" onClick={resetFilters} disabled={!hasActiveFilters} aria-label="Réinitialiser les filtres" title="Réinitialiser les filtres"><RotateCcw size={17} /></button>
      </section>

      {error ? <p className="notice error">{error}</p> : null}
      {isLoading ? <p className="notice loading-notice">Chargement de l’annuaire…</p> : null}
      {!isLoading && !pastors.length ? <div className="directory-empty"><Search size={28} /><h2>Aucun serviteur trouvé</h2><p>Modifiez votre recherche ou réinitialisez les filtres.</p><button className="secondary-action" type="button" onClick={resetFilters}>Réinitialiser les filtres</button></div> : null}

      {!isLoading && pastors.length ? (viewMode === 'table' ? <div key={`table-${currentPage}-${pageSize}-${debouncedQuery}-${activeDegree}-${activePoste}`} className="directory-table-shell"><div className="directory-table-scroll"><table className="directory-table"><thead><tr><th>Nom complet</th><th>Identifiant</th><th>Fonction</th><th>Poste</th><th>Entité</th><th>Téléphone</th><th>Actions</th></tr></thead><tbody>{visiblePastors.map((pastor) => <tr key={pastor.id}><td><span className="table-person"><span className="mini-avatar">{pastor.nom.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><strong>{pastor.degre} {pastor.nom}</strong></span></td><td className="tabular-cell">{pastor.id_serviteur || '—'}</td><td><span className="function-pill">{pastor.degre}</span></td><td>{pastor.poste || '—'}</td><td>{pastor.entite || '—'}</td><td>{pastor.telephone || <span className="muted-text">Non renseigné</span>}</td><td><div className="directory-row-actions">{pastor.telephone ? <><a href={phoneHref(pastor.telephone)} aria-label="Appeler" title="Appeler"><Phone size={16} /></a><a className="whatsapp-action" href={whatsappHref(pastor)} target="_blank" rel="noreferrer" aria-label="WhatsApp" title="WhatsApp"><MessageCircle size={16} /></a><a href={`sms:${pastor.telephone}`} aria-label="Envoyer un SMS" title="Envoyer un SMS"><MessageSquareText size={16} /></a></> : null}<button type="button" onClick={() => navigator.clipboard?.writeText(pastor.id_serviteur || '')} aria-label="Copier l’identifiant" title="Copier l’identifiant"><Copy size={15} /></button><button type="button" onClick={() => setSelectedPastor(pastor)} aria-label={`Voir la fiche de ${pastor.nom}`} title="Voir la fiche"><Eye size={16} /></button></div></td></tr>)}</tbody></table></div>
          <footer className="table-pagination"><label>Afficher <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setCurrentPage(1); }}><option value="10">10</option><option value="25">25</option><option value="50">50</option><option value="100">100</option></select> sur {pastors.length.toLocaleString('fr-FR')} résultats</label><div><button type="button" disabled={currentPage <= 1} onClick={() => setCurrentPage((page) => page - 1)}>Précédent</button><span>Page {currentPage} sur {totalPages}</span><button type="button" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((page) => page + 1)}>Suivant</button></div></footer>
        </div> : <section key={`cards-${currentPage}-${pageSize}-${debouncedQuery}-${activeDegree}-${activePoste}`} className="directory-card-grid">{visiblePastors.map((pastor) => <PastorCard pastor={pastor} key={pastor.id} />)}</section>) : null}
      {selectedPastor ? <Modal title="Fiche du serviteur" onClose={() => setSelectedPastor(null)}><div className="pastor-detail-popup"><div className="pastor-detail-heading"><span className="detail-avatar">{selectedPastor.nom.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><div><h3>{selectedPastor.degre} {selectedPastor.nom}</h3><span className="function-pill">{selectedPastor.degre}</span></div></div><dl>{[['Identifiant', selectedPastor.id_serviteur], ['Poste de rattachement', selectedPastor.poste], ['Entité', selectedPastor.entite], ['Téléphone', selectedPastor.telephone], ['Email', selectedPastor.email], ['Date de naissance', selectedPastor.date_naissance ? String(selectedPastor.date_naissance).slice(0, 10) : '']].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Non renseigné'}</dd></div>)}</dl><div className="detail-actions">{selectedPastor.telephone ? <><a className="secondary-action" href={phoneHref(selectedPastor.telephone)}><Phone size={15} /> Appeler</a><a className="secondary-action" href={whatsappHref(selectedPastor)} target="_blank" rel="noreferrer"><MessageCircle size={15} /> WhatsApp</a></> : null}<button className="secondary-action" type="button" onClick={() => printPastor(selectedPastor)}><Printer size={15} /> Imprimer la fiche</button></div></div></Modal> : null}
    </main>
  );
}
