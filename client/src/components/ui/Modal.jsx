import { useEffect } from 'react';
import Button from './Button';

export default function Modal({ open, title, message, confirmText = 'Confirm', onConfirm, onClose, loading, disabled, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-5 bg-ink/50" onClick={onClose}>
      <div className="card w-full max-w-md p-7" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2 className="serif text-[22px]">{title}</h2>
        <p className="text-mut mt-2">{message}</p>
        {children}
        <div className="flex gap-3 justify-end mt-7">
          <Button variant="outline" small onClick={onClose}>Cancel</Button>
          <Button variant="dark" small onClick={onConfirm} loading={loading} disabled={disabled}>{confirmText}</Button>
        </div>
      </div>
    </div>
  );
}
