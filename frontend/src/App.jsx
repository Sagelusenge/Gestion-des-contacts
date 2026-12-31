import { LogOut, Menu, Moon, RefreshCw, Smartphone, Sun, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AddPastorView } from './components/AddPastorView.jsx';
import { AddFonctionView } from './components/AddGradeView.jsx';
import { AddPosteView } from './components/AddPosteView.jsx';
import { AccountSettingsView } from './components/AccountSettingsView.jsx';
import { AuditView } from './components/AuditView.jsx';
import { ChangePasswordView } from './components/ChangePasswordView.jsx';
import { DashboardView } from './components/DashboardView.jsx';
import { DirectoryView } from './components/DirectoryView.jsx';
import { LoginView } from './components/LoginView.jsx';
import { Modal } from './components/Modal.jsx';
import { PwaInstallModal } from './components/PwaInstallModal.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { UsersView } from './components/UsersView.jsx';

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
  },
  audit: {
    title: 'Journal d’audit',
    subtitle: 'Consulter les connexions et les actions réalisées par les utilisateurs'
  },
  settings: {
    title: 'Paramètres du compte',
    subtitle: 'Gérer votre profil et sécuriser votre accès'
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
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstallHelpOpen, setIsInstallHelpOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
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
      return <DashboardView token={token} onNavigate={setActiveView} onInstall={handlePwaInstall} user={user} />;
    }

    if (activeView === 'directory') {
      return <DirectoryView token={token} onUnauthorized={handleLogout} user={user} initialQuery={directoryQuery} />;
    }

    if (activeView === 'settings') {
      return <AccountSettingsView token={token} user={user} onSessionUpdate={handleSessionUpdate} />;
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

    if (activeView === 'audit') {
      return <AuditView token={token} />;
    }

    return <DirectoryView token={token} onUnauthorized={handleLogout} user={user} initialQuery={directoryQuery} />;
  }, [activeView, session, token, user, isAdmin, directoryQuery, installPrompt]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.removeItem(SESSION_KEY);
  }, []);

  useEffect(() => {
    function captureInstallPrompt(event) {
      event.preventDefault();
      setInstallPrompt(event);
    }
    function clearInstallPrompt() { setInstallPrompt(null); }
    window.addEventListener('beforeinstallprompt', captureInstallPrompt);
    window.addEventListener('appinstalled', clearInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', captureInstallPrompt);
      window.removeEventListener('appinstalled', clearInstallPrompt);
    };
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

  function handleSessionUpdate(nextSession) {
    setSession(nextSession);
  }

  async function handlePwaInstall() {
    if (!installPrompt) {
      setIsInstallHelpOpen(true);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome === 'accepted') setInstallPrompt(null);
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
    return <><LoginView onLogin={handleLogin} theme={theme} onThemeToggle={toggleTheme} onInstall={handlePwaInstall} /><PwaInstallModal open={isInstallHelpOpen} onClose={() => setIsInstallHelpOpen(false)} /></>;
  }

  if (session.user?.mustChangePassword) {
    return <><ChangePasswordView session={session} onPasswordChanged={handlePasswordChanged} onLogout={handleLogout} /><PwaInstallModal open={isInstallHelpOpen} onClose={() => setIsInstallHelpOpen(false)} /></>;
  }

  return (
    <div className="admin-shell">
      {mobileNavOpen ? <button className="mobile-nav-backdrop" type="button" aria-label="Fermer le menu" onClick={() => setMobileNavOpen(false)} /> : null}
      <Sidebar activeView={activeView} onViewChange={navigateTo} onLogout={() => setIsLogoutConfirmOpen(true)} onInstall={handlePwaInstall} user={user} mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />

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
            <button className="workspace-tool install-app-button" type="button" onClick={handlePwaInstall}><Smartphone size={16} /><span>Installer sur mobile</span></button>
            <button className="profile-menu" type="button" onClick={() => navigateTo('settings')} aria-label={`Paramètres du compte ${user?.username || ''}`}>
              <span className="profile-avatar">{user?.profileImage ? <img src={user.profileImage} alt="" /> : String(user?.username || 'CB').slice(0, 2).toUpperCase()}</span>
              <span className="profile-copy"><strong>{user?.username}</strong><small>{isAdmin ? 'Administrateur' : 'Lecteur'}</small></span>
            </button>
          </div>
        </header>

        <div className="workspace-content">{content}</div>
      </section>
      <PwaInstallModal open={isInstallHelpOpen} onClose={() => setIsInstallHelpOpen(false)} />
      {isLogoutConfirmOpen ? <Modal title="Confirmer la déconnexion" onClose={() => setIsLogoutConfirmOpen(false)}><div className="logout-confirm-content"><p>Voulez-vous vraiment vous déconnecter de CBCA Connect ?</p><div><button className="secondary-action" type="button" onClick={() => setIsLogoutConfirmOpen(false)}>Non, rester connecté</button><button className="admin-primary" type="button" onClick={handleLogout}><LogOut size={16} /> Oui, me déconnecter</button></div></div></Modal> : null}
    </div>
  );
}
