import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import ResponsiveImage from './ResponsiveImage';
import { resolveMediaUrl } from '../utils/config';
import type { GalleryPhoto } from '../utils/pillarGallery';
import '../styles/field-gallery.css';

export default function FieldPhotoGallery({ images }: { images: GalleryPhoto[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const open = selected !== null;

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  const move = (direction: number) => setSelected(current => current === null ? null : (current + direction + images.length) % images.length);

  return (
    <section className="field-gallery" aria-labelledby="field-gallery-heading">
      <header className="field-gallery__header">
        <div>
          <p className="field-gallery__eyebrow">A closer look</p>
          <h2 id="field-gallery-heading">Field Photo <span>Gallery</span></h2>
        </div>
        <div className="field-gallery__intro">
          <p>On-ground impact and community engagement</p>
          <span>{String(images.length).padStart(2, '0')} photographs</span>
        </div>
      </header>

      <div className="field-gallery__grid">
        {images.map(({ url, alt }, index) => (
          <button type="button" key={`${index}-${url}`} className="field-gallery__photo"
            aria-label={`Open gallery photo ${index + 1} of ${images.length}${alt ? `: ${alt}` : ''}`}
            aria-haspopup="dialog"
            onClick={event => { triggerRef.current = event.currentTarget; setSelected(index); }}>
            <ResponsiveImage src={resolveMediaUrl(url)} alt="" width={800} height={600}
              sizes={index === 0 ? '(min-width: 768px) 60vw, 100vw' : '(min-width: 768px) 30vw, 50vw'} />
            <span className="field-gallery__number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <span className="field-gallery__expand" aria-hidden="true"><ArrowUpRight size={20} strokeWidth={1.6} /></span>
          </button>
        ))}
      </div>

      {open && <dialog ref={dialogRef} className="field-gallery__dialog" aria-label="Field photo viewer"
        onCancel={event => { event.preventDefault(); setSelected(null); }}
        onClick={event => { if (event.target === event.currentTarget) setSelected(null); }}
        onKeyDown={event => {
          if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
          if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
        }}>
        <div className="field-gallery__viewer">
          <div className="field-gallery__toolbar">
            <span>Field Photo Gallery</span>
            <button type="button" onClick={() => setSelected(null)} aria-label="Close photo viewer" autoFocus><X size={22} /></button>
          </div>
          <ResponsiveImage src={resolveMediaUrl(images[selected].url)} alt={images[selected].alt || `Gallery photo ${selected + 1} of ${images.length}`} sizes="90vw" loading="eager" className="field-gallery__full-image" />
          <div className="field-gallery__controls">
            <button type="button" onClick={() => move(-1)} aria-label="Previous photo"><ChevronLeft size={22} /></button>
            <span aria-live="polite">{String(selected + 1).padStart(2, '0')} <span>/ {String(images.length).padStart(2, '0')}</span></span>
            <button type="button" onClick={() => move(1)} aria-label="Next photo"><ChevronRight size={22} /></button>
          </div>
        </div>
      </dialog>}
    </section>
  );
}
