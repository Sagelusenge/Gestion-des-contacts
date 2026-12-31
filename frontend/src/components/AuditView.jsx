import { Filter, RefreshCw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useDebounce } from '../hooks/useDebounce.js';

const BLOCK_SIZE = 70;
const methodLabels = { LOGIN: 'Connexion', POST: 'Création / action', PUT: 'Modification', PATCH: 'Modification', DELETE: 'Suppression' };

function formatDate(value) {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function AuditView({ token }) {
  const [logs, setLogs] = useState([]);
  const [query, setQuery] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const debouncedQuery = useDebounce(query, 250);

  async function loadLogs() {
    setLoading(true); setError('');
    try {
      const payload = await api.getAuditLogs(token, { page, limit: BLOCK_SIZE, q: debouncedQuery, action, from, to });
      setLogs(payload.data || []);
      setTotal(payload.pagination?.total || 0);
      setTotalPages(payload.pagination?.totalPages || 0);
    } catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadLogs(); }, [token, page, debouncedQuery, action, from, to]);
  useEffect(() => { setPage(1); }, [debouncedQuery, action, from, to]);

  const blockStart = total ? (page - 1) * BLOCK_SIZE + 1 : 0;
  const blockEnd = Math.min(page * BLOCK_SIZE, total);
  return (
    <main className="audit-page page-enter">
      <div className="page-intro-row"><div><h1>Journal d’audit</h1><p>Connexions et opérations enregistrées pour les utilisateurs de CBCA Connect.</p></div><button className="secondary-action" type="button" onClick={loadLogs}><RefreshCw size={15} /> Actualiser</button></div>
      <section className="audit-filters" aria-label="Filtres du journal d’audit">
        <label className="audit-search"><span>Utilisateur ou action</span><div><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom utilisateur ou route…" /></div></label>
        <label><span>Type de mouvement</span><select value={action} onChange={(event) => setAction(event.target.value)}><option value="">Tous les mouvements</option><option value="LOGIN">Connexion</option><option value="POST">Création / action</option><option value="PUT">Modification</option><option value="PATCH">Modification</option><option value="DELETE">Suppression</option></select></label>
        <label><span>Du</span><input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
        <label><span>Au</span><input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
        <div className="audit-total"><Filter size={15} /> {total.toLocaleString('fr-FR')} mouvements</div>
      </section>
      {error ? <p className="notice error" role="alert">{error}</p> : null}
      <section className="audit-block" aria-live="polite">
        <header><div><span className="audit-block-tag">Bloc {page}</span><h2>Mouvements {blockStart}–{blockEnd}</h2></div><span>Jusqu’à 70 événements par bloc</span></header>
        {loading ? <p className="audit-empty">Chargement du journal…</p> : logs.length ? <div className="audit-table-scroll"><table className="audit-table"><thead><tr><th>Date et heure</th><th>Utilisateur</th><th>Mouvement</th><th>Zone</th><th>Résultat</th></tr></thead><tbody key={`${page}-${debouncedQuery}-${action}-${from}-${to}`} className="audit-table-body">{logs.map((item) => <tr key={item.id}><td>{formatDate(item.created_at)}</td><td><strong>{item.actor_username}</strong></td><td><span className={`audit-action action-${item.method.toLowerCase()}`}>{methodLabels[item.method] || item.method}</span></td><td className="audit-route">{item.route}</td><td><span className="audit-status">{item.status_code}</span></td></tr>)}</tbody></table></div> : <p className="audit-empty">Aucun mouvement ne correspond à ces filtres.</p>}
        <footer className="audit-pagination"><span>Bloc {page} sur {Math.max(1, totalPages)}</span><div><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Précédent</button><button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((value) => value + 1)}>Suivant</button></div></footer>
      </section>
    </main>
  );
}
