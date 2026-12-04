import { ImageOff } from 'lucide-react';
import { imageUrl } from '@/services/files';
import { SampleBadge } from '@/components/common/StatusBadge';

export function Thumb({ media, round = false }) {
  const shape = `size-11 shrink-0 ${round ? 'rounded-full' : 'rounded-brand'}`;
  if (!media || media.resourceType !== 'image') return <span className={`${shape} grid place-items-center bg-tint text-muted`}><ImageOff className="size-4" aria-hidden="true" /></span>;
  return <img src={imageUrl(media, 320)} alt="" width="44" height="44" loading="lazy" className={`${shape} object-cover`} />;
}

/** Main column of a list: optional picture, a title and one supporting line. */
export function Title({ media, round, title, detail, sample, picture = media !== undefined }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {picture && <Thumb media={media} round={round} />}
      <div className="min-w-0">
        <p className="font-semibold break-words">{title} <SampleBadge show={Boolean(sample)} /></p>
        {detail && <p className="text-xs break-words text-muted">{detail}</p>}
      </div>
    </div>
  );
}
