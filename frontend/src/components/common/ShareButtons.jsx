import { Link2, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button, ButtonLink } from './Button';
import { absoluteUrl } from '@/hooks/useMeta';

export function ShareButtons({ title, path, label = 'Share this page' }) {
  const url = absoluteUrl(path);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const targets = [
    ['WhatsApp', `https://wa.me/?text=${t}%20${u}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['X', `https://twitter.com/intent/tweet?text=${t}&url=${u}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy the link', { description: url });
    }
  };
  const native = () => navigator.share({ title, url }).catch(() => {});
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-2">
        {typeof navigator !== 'undefined' && navigator.share && <Button variant="secondary" size="sm" icon={Share2} onClick={native}>Share</Button>}
        {targets.map(([name, href]) => <ButtonLink key={name} to={href} variant="secondary" size="sm">{name}</ButtonLink>)}
        <Button variant="secondary" size="sm" icon={Link2} onClick={copy}>Copy link</Button>
      </div>
    </div>
  );
}
