import { Eye, EyeOff, LockKeyhole, Moon, ShieldCheck, Smartphone, Sun, UserRound } from 'lucide-react';
import { useState } from 'react';
import { api } from '../services/api.js';

export function LoginView({ onLogin, theme, onThemeToggle, onInstall }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const isDark = theme === 'dark';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const session = await api.login({ username, password });
      onLogin(session);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="login-screen">
      <button className="login-theme-toggle" type="button" onClick={onThemeToggle}>
        {isDark ? <Sun size={18} /> : <Moon size={18} />}
        <span>{isDark ? 'Mode clair' : 'Mode sombre'}</span>
      </button>

      <section className="login-panel" aria-labelledby="login-title">
        <aside className="login-brand-panel">
          <img
            className="brand-mark cbca-logo"
            src="/cbca-logo.png"
            alt="Logo CBCA"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = '/cbca-logo.jpg';
            }}
          />
          <span className="login-brand-tag">Annuaire pastoral et administratif</span>
          <h1>Communauté Baptiste au Centre de l’Afrique</h1>
          <p className="login-brand-copy">Plateforme institutionnelle sécurisée dédiée à la coordination des serviteurs de Dieu, des postes ecclésiastiques, des entités et des fonctions administratives.</p>
          <div className="login-brand-footer">
            <span>« L’Ordre et la bienséance » — 1 Co 14 : 40</span>
            <strong>CBCA · RDC</strong>
          </div>
        </aside>

        <div className="login-form-panel">
          <img className="login-mobile-logo" src="/cbca-logo.png" alt="Logo CBCA" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/cbca-logo.jpg'; }} />
          <p className="eyebrow">Espace sécurisé</p>
          <h2 id="login-title">Connexion à votre espace</h2>
          <p className="login-intro">Accès réservé aux utilisateurs autorisés par l’administration de la CBCA.</p>
          <form className="login-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Adresse email ou identifiant</span>
            <div className="input-shell">
              <UserRound size={18} />
              <input
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="secretariat@cbca-kanisa.org"
              />
            </div>
          </label>

          <label className="field">
            <span>Mot de passe</span>
            <div className="input-shell password-shell">
              <LockKeyhole size={18} />
              <input
                autoComplete="current-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Mot de passe"
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          {error ? <p className="form-error">{error}</p> : null}

          <button className="primary-button" type="submit" disabled={isLoading}>
            {isLoading ? 'Connexion...' : 'Se connecter'}
          </button>

          <button className="login-install-link" type="button" onClick={onInstall}><Smartphone size={17} /> Installer sur mobile</button>
          </form>
          <p className="login-security-note"><ShieldCheck size={16} /> Connexion chiffrée · Comptes gérés par l’administrateur</p>
        </div>
      </section>

    </main>
  );
}
