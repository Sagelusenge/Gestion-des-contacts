import { Download, Menu, Moon, RefreshCw, Sun, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AddPastorView } from './components/AddPastorView.jsx';
import { AddFonctionView } from './components/AddGradeView.jsx';
import { AddPosteView } from './components/AddPosteView.jsx';
import { ChangePasswordView } from './components/ChangePasswordView.jsx';
import { DashboardView } from './components/DashboardView.jsx';
import { DirectoryView } from './components/DirectoryView.jsx';
import { LoginView } from './components/LoginView.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { UsersView } from './components/UsersView.jsx';
import { APP_DOWNLOAD_URL } from './config/appLinks.js';

const SESSION_KEY = 'cbca_session';
const THEME_KEY = 'cbca_theme';

const pageMeta = {
  dashboard: {
    title: 'Tableau de bord',
    subtitle: 'Vue générale de l’annuaire pastoral CBCA'
  },
  directory: {
    title: 'Annuaire Pastoral',
    subtitle: 'Recherche rapide par nom, degré, entité ou région'
  },
  addPastor: {
    title: 'Gestion des serviteurs',
    subtitle: 'Enregistrer un nouveau serviteur et ses coordonnées'
  },
  addPoste: {
    title: 'Ajout des entités',
    subtitle: 'Créer les entités, paroisses, régions et départements'
  },
  addGrade: {
    title: 'Gestion des fonctions',
    subtitle: 'Créer les fonctions que l’admin utilisera pour les serviteurs'
  },
  users: {
    title: 'Rôles & Utilisateurs',
    subtitle: 'Gérer les comptes utilisateurs et attribuer les rôles d’accès'
  }
};

function readTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
  } catch {
    return 'light';
  }

  return 'light';
}

export default function App() {
  const [session, setSession] = useState(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [theme, setTheme] = useState(readTheme);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [directoryQuery, setDirectoryQuery] = useState('');
  const token = session?.token;
  const user = session?.user;
  const isAdmin = user?.role === 'admin';
  const activeMeta = pageMeta[activeView] || pageMeta.dashboard;
  const isDark = theme === 'dark';

  const content = useMemo(() => {
    if (!session) {
      return null;
    }

    if (activeView === 'dashboard') {
      return <DashboardView token={token} onNavigate={setActiveView} user={user} />;
    }

    if (activeView === 'directory') {
      return <DirectoryView token={token} onUnauthorized={handleLogout} user={user} initialQuery={directoryQuery} />;
    }

    if (!isAdmin) {
      return <DirectoryView token={token} onUnauthorized={handleLogout} user={user} initialQuery={directoryQuery} />;
    }

    if (activeView === 'addPastor') {
      return <AddPastorView token={token} />;
    }

    if (activeView === 'addPoste') {
      return <AddPosteView token={token} />;
    }

    if (activeView === 'addFonction') {
      return <AddFonctionView token={token} />;
    }

    if (activeView === 'users') {
      return <UsersView token={token} currentUser={user} />;
    }

    return <DirectoryView token={token} onUnauthorized={handleLogout} user={user} initialQuery={directoryQuery} />;
  }, [activeView, session, token, user, isAdmin, directoryQuery]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.removeItem(SESSION_KEY);
  }, []);

  function handleLogin(nextSession) {
    setSession(nextSession);
    setActiveView('dashboard');
  }

  function navigateTo(view) {
    setActiveView(view);
    setMobileNavOpen(false);
  }

  function handlePasswordChanged(nextSession) {
    setSession(nextSession);
    setActiveView('dashboard');
  }

  function handleLogout() {
    localStorage.removeItem(SESSION_KEY);
    setSession(null);
    setActiveView('dashboard');
  }

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  }

  if (!session) {
    return <LoginView onLogin={handleLogin} theme={theme} onThemeToggle={toggleTheme} />;
  }

  if (session.user?.mustChangePassword) {
    return <ChangePasswordView session={session} onPasswordChanged={handlePasswordChanged} onLogout={handleLogout} />;
  }

  return (
    <div className="admin-shell">
      {mobileNavOpen ? <button className="mobile-nav-backdrop" type="button" aria-label="Fermer le menu" onClick={() => setMobileNavOpen(false)} /> : null}
      <Sidebar activeView={activeView} onViewChange={navigateTo} onLogout={handleLogout} user={user} mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />

      <section className="admin-workspace">
        <header className="workspace-header">
          <div className="workspace-heading">
            <button className="mobile-menu-button" type="button" aria-label={mobileNavOpen ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setMobileNavOpen((open) => !open)}>
              {mobileNavOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
            <div>
              <div className="breadcrumbs"><span>Vue générale</span><span aria-hidden="true">›</span><strong>{activeMeta.title}</strong></div>
              <p>{activeMeta.subtitle}</p>
            </div>
          </div>
          <div className="workspace-actions">
            <label className="global-search"><span className="sr-only">Recherche rapide</span><input value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { setDirectoryQuery(globalSearch); navigateTo('directory'); } }} placeholder="Recherche rapide (nom, ID)…" /></label>
            <button className="workspace-tool toolbar-icon" type="button" onClick={() => window.location.reload()} aria-label="Actualiser les données"><RefreshCw size={17} /></button>
            <button className="workspace-tool icon-only-tool" type="button" onClick={toggleTheme}>
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
              <span>{isDark ? 'Mode clair' : 'Mode sombre'}</span>
            </button>
            <a className="profile-menu" href={APP_DOWNLOAD_URL} target="_blank" rel="noreferrer" aria-label={`Application Android, compte ${user?.username || ''}`}>
              <span className="profile-avatar">{String(user?.username || 'CB').slice(0, 2).toUpperCase()}</span>
              <span className="profile-copy"><strong>{user?.username}</strong><small>{isAdmin ? 'Administrateur' : 'Lecteur'}</small></span>
              <Download size={15} />
            </a>
          </div>
        </header>

        <div className="workspace-content">{content}</div>
      </section>
    </div>
  );
}
