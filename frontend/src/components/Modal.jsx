import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

export function Modal({ title, onClose, children, wide = false }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function handleEscape(event) {
      if (event.key === 'Escape') closeRef.current();
    }
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`modal-dialog${wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-header"><div><span className="modal-eyebrow">CBCA Connect</span><h2>{title}</h2></div><button className="modal-close" type="button" onClick={onClose} aria-label="Fermer"><X size={19} /></button></header>
        <div className="modal-content">{children}</div>
      </section>
    </div>
  );
}
