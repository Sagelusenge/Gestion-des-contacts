import { Smartphone } from 'lucide-react';
import { Modal } from './Modal.jsx';

export function PwaInstallModal({ open, onClose }) {
  if (!open) return null;
  const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  return (
    <Modal title="Installer CBCA Connect sur mobile" onClose={onClose}>
      <div className="install-help-content">
        <span className="install-help-icon"><Smartphone size={23} /></span>
        <p>Ajoutez l’annuaire à l’écran d’accueil pour l’ouvrir comme une application.</p>
        {isAppleMobile ? <ol><li>Dans Safari, touchez le bouton <strong>Partager</strong>.</li><li>Choisissez <strong>Sur l’écran d’accueil</strong>.</li><li>Confirmez avec <strong>Ajouter</strong>.</li></ol> : <ol><li>Ouvrez le menu du navigateur.</li><li>Choisissez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li><li>Confirmez l’installation.</li></ol>}
        <button className="admin-primary" type="button" onClick={onClose}>Compris</button>
      </div>
    </Modal>
  );
}
