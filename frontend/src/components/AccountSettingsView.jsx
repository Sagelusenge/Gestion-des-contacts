import { Camera, KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useState } from 'react';
import { api } from '../services/api.js';

async function compressProfileImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Choisissez une image.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.78));
  if (!blob || blob.size > 650_000) throw new Error('Cette photo est trop volumineuse. Essayez une image plus petite.');
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Impossible de lire cette image.'));
    reader.readAsDataURL(blob);
  });
}

export function AccountSettingsView({ token, user, onSessionUpdate }) {
  const [username, setUsername] = useState(user?.username || '');
  const [profileImage, setProfileImage] = useState(user?.profileImage || null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [error, setError] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  async function choosePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    try { setProfileImage(await compressProfileImage(file)); }
    catch (imageError) { setError(imageError.message); }
    finally { event.target.value = ''; }
  }

  async function saveProfile(event) {
    event.preventDefault(); setError(''); setProfileMessage(''); setIsSavingProfile(true);
    try {
      const nextSession = await api.updateMe(token, { username, profileImage });
      onSessionUpdate(nextSession);
      setProfileMessage('Profil mis à jour avec succès.');
    } catch (saveError) { setError(saveError.message); }
    finally { setIsSavingProfile(false); }
  }

  async function savePassword(event) {
    event.preventDefault(); setError(''); setPasswordMessage('');
    if (newPassword !== confirmPassword) { setError('Les deux nouveaux mots de passe ne correspondent pas.'); return; }
    setIsSavingPassword(true);
    try {
      const nextSession = await api.changePassword(token, { currentPassword, newPassword });
      onSessionUpdate(nextSession);
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      setPasswordMessage('Mot de passe modifié avec succès.');
    } catch (saveError) { setError(saveError.message); }
    finally { setIsSavingPassword(false); }
  }

  return (
    <main className="settings-page page-enter">
      <div className="page-intro-row"><div><h1>Paramètres du compte</h1><p>Gérez votre profil et la sécurité de votre accès CBCA Connect.</p></div></div>
      {error ? <p className="notice error" role="alert">{error}</p> : null}
      <div className="settings-columns">
        <section className="settings-panel"><header className="settings-panel-heading"><span><UserRound size={18} /></span><div><h2>Profil</h2><p>Votre nom d’utilisateur et votre photo.</p></div></header>
          <form className="settings-form" onSubmit={saveProfile}>
            <div className="profile-photo-row"><div className="settings-photo">{profileImage ? <img src={profileImage} alt="Photo de profil" /> : <span>{username.slice(0, 2).toUpperCase() || 'CB'}</span>}</div><label className="secondary-action photo-picker"><Camera size={15} /> Choisir une photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={choosePhoto} /></label>{profileImage ? <button className="text-link" type="button" onClick={() => setProfileImage(null)}>Retirer</button> : null}</div>
            <label className="field"><span>Nom utilisateur</span><input type="email" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
            {profileMessage ? <p className="notice success" role="status">{profileMessage}</p> : null}
            <button className="admin-primary" type="submit" disabled={isSavingProfile}><Save size={15} /> {isSavingProfile ? 'Enregistrement…' : 'Enregistrer le profil'}</button>
          </form>
        </section>

        <section className="settings-panel"><header className="settings-panel-heading"><span><ShieldCheck size={18} /></span><div><h2>Sécurité</h2><p>Modifiez votre mot de passe.</p></div></header>
          <form className="settings-form" onSubmit={savePassword}>
            <label className="field"><span>Mot de passe actuel</span><input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label>
            <label className="field"><span>Nouveau mot de passe</span><input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label>
            <label className="field"><span>Confirmer le nouveau mot de passe</span><input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required /></label>
            <small className="settings-hint"><KeyRound size={14} /> 8 caractères minimum.</small>
            {passwordMessage ? <p className="notice success" role="status">{passwordMessage}</p> : null}
            <button className="admin-primary" type="submit" disabled={isSavingPassword}><KeyRound size={15} /> {isSavingPassword ? 'Mise à jour…' : 'Modifier le mot de passe'}</button>
          </form>
        </section>
      </div>
    </main>
  );
}
