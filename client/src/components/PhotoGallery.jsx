import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function PhotoGallery({ open, images, title, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-ink/90 overflow-y-auto" role="dialog" aria-modal="true" aria-label={`${title} photos`} onClick={onClose}>
      <div className="max-w-[900px] mx-auto px-5 py-16" onClick={(e) => e.stopPropagation()}>
        <button type="button" aria-label="Close photos" onClick={onClose} className="fixed top-4 right-4 w-11 h-11 rounded-full bg-white border-0 grid place-items-center">
          <X size={20} />
        </button>
        <div className="grid gap-4">
          {images.map((url, i) => (
            <div key={url} className="ph relative rounded-photo aspect-[3/2]"><img src={url} alt={`${title}, photo ${i + 1}`} loading="lazy" /></div>
          ))}
        </div>
      </div>
    </div>
  );
}
