import { useState } from 'react';
import { Play } from 'lucide-react';
import { MediaImage } from '@/components/common/MediaImage';
import { Lightbox } from '@/components/common/Lightbox';
import { fileUrl } from '@/services/files';
import { cx } from '@/utils/cx';

/** Photos and videos as a grid; choosing one opens it full size. */
export function GalleryGrid({ items, className }) {
  const [index, setIndex] = useState(null);
  if (!items?.length) return null;
  return (
    <>
      <ul className={cx('grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4', className)}>
        {items.map((item, i) => (
          <li key={`${item._id}-${i}`}>
            <button type="button" onClick={() => setIndex(i)} className="relative block w-full rounded-brand" aria-label={`Open ${item.resourceType === 'video' ? 'video' : 'photo'}: ${item.caption || item.altText || item.originalName}`}>
              {item.resourceType === 'video' ? (
                <span className="block aspect-square overflow-hidden rounded-brand bg-ink">
                  <video src={`${fileUrl(item.url)}#t=0.5`} preload="metadata" muted playsInline className="size-full object-cover opacity-80" tabIndex={-1} aria-hidden="true" />
                  <span className="absolute inset-0 grid place-items-center"><span className="grid size-12 place-items-center rounded-full bg-white/90 text-primary"><Play className="size-5" aria-hidden="true" /></span></span>
                </span>
              ) : <MediaImage media={item} alt="" ratio="aspect-square" sizes="(max-width: 768px) 50vw, 300px" />}
            </button>
            {item.caption && <p className="mt-1.5 line-clamp-2 text-[0.8125rem] text-muted">{item.caption}</p>}
          </li>
        ))}
      </ul>
      <Lightbox items={items} index={index} onChange={setIndex} onClose={() => setIndex(null)} />
    </>
  );
}
