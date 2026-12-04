import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { fileUrl, imageUrl } from '@/services/files';

export function Lightbox({ items, index, onChange, onClose }) {
  const open = index !== null && index !== undefined && Boolean(items[index]);
  const total = items.length;
  useEffect(() => {
    if (!open) return undefined;
    const keys = (event) => {
      if (event.target.tagName === 'VIDEO') return;
      if (event.key === 'ArrowRight') onChange((index + 1) % total);
      if (event.key === 'ArrowLeft') onChange((index - 1 + total) % total);
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [open, index, total, onChange]);
  if (!open) return null;
  const item = items[index];
  const caption = item.caption || item.altText || item.originalName;
  return (
    <Modal open onClose={onClose} size="xl" title={item.album?.title ?? (item.resourceType === 'video' ? 'Video' : 'Photo')}
      footer={total > 1 && (
        <div className="flex w-full items-center justify-between gap-2">
          <Button variant="secondary" size="sm" icon={ChevronLeft} onClick={() => onChange((index - 1 + total) % total)}>Previous</Button>
          <span className="text-sm text-muted tabular-nums" aria-live="polite">{index + 1} of {total}</span>
          <Button variant="secondary" size="sm" onClick={() => onChange((index + 1) % total)}>Next<ChevronRight className="size-4" aria-hidden="true" /></Button>
        </div>
      )}>
      <figure>
        {item.resourceType === 'video'
          ? <video key={item._id} src={fileUrl(item.url)} controls playsInline preload="metadata" className="mx-auto max-h-[65dvh] w-full rounded-brand bg-ink" aria-label={caption}><track kind="captions" /></video>
          : <img key={item._id} src={imageUrl(item, 1600)} alt={item.altText || caption} className="mx-auto max-h-[65dvh] w-auto max-w-full rounded-brand" />}
        {item.caption && <figcaption className="mt-3 text-center text-sm text-muted">{item.caption}</figcaption>}
      </figure>
    </Modal>
  );
}
