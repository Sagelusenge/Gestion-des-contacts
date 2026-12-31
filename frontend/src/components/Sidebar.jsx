import { BadgePlus, Building2, ContactRound, LayoutDashboard, LogOut, MapPinned, Smartphone, UserPlus, Users, X } from 'lucide-react';
import { APP_DOWNLOAD_URL } from '../config/appLinks.js';

const navItems = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { id: 'directory', label: 'Annuaire pastoral', icon: ContactRound },
  { id: 'addPastor', label: 'Gestion des serviteurs', icon: UserPlus, adminOnly: true },
  { id: 'addPoste', label: 'Entités et postes', icon: MapPinned, adminOnly: true },
  { id: 'addFonction', label: 'Fonctions', icon: BadgePlus, adminOnly: true },
  { id: 'users', label: 'Rôles et utilisateurs', icon: Users, adminOnly: true }
];

export function Sidebar({ activeView, onViewChange, onLogout, user, mobileOpen = false, onMobileClose = () => {} }) {
  const isAdmin = user?.role === 'admin';
  const filteredItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className={`side-nav${mobileOpen ? ' mobile-open' : ''}`} aria-label="Navigation principale">
      <div className="side-brand">
        <img
          src="/cbca-logo.png"
          alt="Logo CBCA"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = '/cbca-logo.jpg';
          }}
        />
        <div>
          <strong>CBCA Connect</strong>
          <span>{isAdmin ? 'Espace administrateur' : 'Annuaire officiel'}</span>
        </div>
        <button className="mobile-nav-close" type="button" onClick={onMobileClose} aria-label="Fermer le menu"><X size={18} /></button>
      </div>

      <nav className="side-links" aria-label="Navigation admin">
        <div className="side-nav-section"><span className="side-nav-heading">Vue générale</span>{filteredItems.filter((item) => ['dashboard', 'directory'].includes(item.id)).map((item) => {
          const Icon = item.icon;
          return (
            <button
              className={activeView === item.id ? 'side-link active' : 'side-link'}
              type="button"
              key={item.id}
              onClick={() => onViewChange(item.id)}
            >
              <Icon size={21} />
              <span>{item.label}</span>
            </button>
          );
        })}</div>
        {isAdmin ? <div className="side-nav-section"><span className="side-nav-heading">Administration</span>{filteredItems.filter((item) => item.adminOnly).map((item) => {
          const Icon = item.id === 'addPoste' ? Building2 : item.icon;
          return <button className={activeView === item.id ? 'side-link active' : 'side-link'} type="button" key={item.id} onClick={() => onViewChange(item.id)}><Icon size={18} /><span>{item.label}</span></button>;
        })}</div> : null}
        <div className="side-nav-section side-account-section">
          <span className="side-nav-heading">Compte</span>
          <a className="side-link" href={APP_DOWNLOAD_URL} target="_blank" rel="noreferrer"><Smartphone size={18} /><span>Application Android</span></a>
          <button className="side-link side-logout" type="button" onClick={onLogout}><LogOut size={18} /><span>Déconnexion</span></button>
        </div>
      </nav>
    </aside>
  );
}
