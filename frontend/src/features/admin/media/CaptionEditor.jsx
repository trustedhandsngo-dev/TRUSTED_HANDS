import { Async, LoadingSkeleton } from '@/components/common/Feedback';
import { useApi } from '@/hooks/useApi';
import { MediaDetailsForm } from './MediaDetailsForm';
import { MediaThumb } from './MediaThumb';

/** Edits the caption and description of every file in an album. */
export function CaptionEditor({ albumId }) {
  const state = useApi(`/gallery/manage/${albumId}`);
  return (
    <Async state={state} skeleton={<LoadingSkeleton variant="rows" count={4} />}>
      {(album) => (
        <ul className="rule-list">
          {album.mediaItems.map((media) => (
            <li key={media._id} className="grid gap-3 py-4 sm:grid-cols-[6rem_1fr]">
              <div className="w-24"><MediaThumb media={media} /></div>
              <MediaDetailsForm media={media} />
            </li>
          ))}
        </ul>
      )}
    </Async>
  );
}
