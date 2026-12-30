import { KeyRound, LogOut } from 'lucide-react';
import { useState } from 'react';
import { api } from '../services/api.js';

export function ChangePasswordView({ session, onPasswordChanged, onLogout }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setIsSaving(true);
    try {
      const nextSession = await api.changePassword(session.token, { currentPassword, newPassword });
      onPasswordChanged(nextSession);
    } catch (changeError) {
      setError(changeError.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="password-change-screen">
      <section className="password-change-card" aria-labelledby="password-change-title">
        <div className="password-change-icon"><KeyRound size={22} /></div>
        <p className="eyebrow">Première connexion</p>
        <h1 id="password-change-title">Choisissez un nouveau mot de passe</h1>
        <p className="password-change-intro">Pour sécuriser votre compte, remplacez le mot de passe provisoire avant de continuer.</p>

        <form className="password-change-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Mot de passe provisoire</span>
            <input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required />
          </label>
          <label className="field">
            <span>Nouveau mot de passe</span>
            <input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
          </label>
          <label className="field">
            <span>Confirmer le nouveau mot de passe</span>
            <input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
          </label>
          <p className="password-hint">8 caractères minimum.</p>
          {error ? <p className="form-error">{error}</p> : null}
          <button className="primary-button" type="submit" disabled={isSaving}>
            {isSaving ? 'Mise à jour…' : 'Enregistrer le nouveau mot de passe'}
          </button>
        </form>

        <button className="password-change-logout" type="button" onClick={onLogout}>
          <LogOut size={16} /> Se déconnecter
        </button>
      </section>
    </main>
  );
}
