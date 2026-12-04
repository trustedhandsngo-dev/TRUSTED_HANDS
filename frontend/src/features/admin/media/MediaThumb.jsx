import { FileText, Film, Lock } from 'lucide-react';
import { useBlobUrl } from '@/hooks/useBlobUrl';
import { imageUrl } from '@/services/files';
import { cx } from '@/utils/cx';

export function MediaThumb({ media, className }) {
  const isPrivate = media.visibility === 'private';
  const blob = useBlobUrl(media.url, isPrivate && media.resourceType === 'image');
  const source = media.resourceType !== 'image' ? '' : isPrivate ? blob.url : imageUrl(media, 320);
  const Icon = media.resourceType === 'video' ? Film : isPrivate ? Lock : FileText;
  return (
    <span className={cx('relative grid aspect-square place-items-center overflow-hidden rounded-brand bg-tint', className)}>
      {source ? <img src={source} alt={media.altText || media.originalName} className="size-full object-cover" loading="lazy" />
        : <span className="grid justify-items-center gap-1 p-2 text-muted" role="img" aria-label={media.altText || media.originalName}><Icon className="size-6" aria-hidden="true" /><span className="text-[0.6875rem] font-semibold uppercase">{media.originalName?.split('.').pop()}</span></span>}
    </span>
  );
}
