import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { imageUrl } from '@/services/files';
import { cx } from '@/utils/cx';

const WIDTHS = [320, 640, 960, 1600];

/** A responsive image from the media library with a fixed aspect ratio, so the layout never jumps. */
export function MediaImage({ media, alt, ratio = 'aspect-[16/10]', sizes = '(max-width: 640px) 100vw, 50vw', priority = false, className, fit = 'object-cover' }) {
  const [failedUrl, setFailedUrl] = useState('');
  const source = media?.url;
  const missing = !source || failedUrl === source;
  const usable = WIDTHS.filter((w) => !media?.width || w <= media.width * 1.2);
  const widths = usable.length ? usable : [WIDTHS[0]];

  return (
    <span className={cx('block overflow-hidden rounded-brand bg-tint', ratio, className)}>
      {missing ? (
        <span className="flex size-full min-h-16 items-center justify-center text-muted" role="img" aria-label={alt || media?.altText || 'No image'}>
          <ImageOff className="size-6" aria-hidden="true" />
        </span>
      ) : (
        <img
          src={imageUrl(media, widths.at(-1))}
          srcSet={widths.map((w) => `${imageUrl(media, w)} ${w}w`).join(', ')}
          sizes={sizes}
          alt={alt ?? media.altText ?? ''}
          width={media.width || undefined}
          height={media.height || undefined}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          className={cx('size-full', fit)}
          onError={() => setFailedUrl(source)}
        />
      )}
    </span>
  );
}
