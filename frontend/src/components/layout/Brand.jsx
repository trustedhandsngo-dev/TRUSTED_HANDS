import { Link } from 'react-router';
import { useSelector } from 'react-redux';
import { imageUrl } from '@/services/files';

export function Brand({ to = '/', variant = 'header', onClick }) {
  const organization = useSelector((s) => s.organization.data);
  const logo = variant === 'footer' ? organization?.footerLogo || organization?.logo : organization?.logo;
  const name = organization?.websiteName || organization?.name || '';
  return (
    <Link to={to} onClick={onClick} className="flex min-w-0 items-center gap-2.5 rounded-brand">
      {logo
        ? <img src={imageUrl(logo, 320)} alt="" width="40" height="40" className="size-10 shrink-0 rounded-brand bg-white object-contain" />
        : <img src="/favicon.svg" alt="" width="40" height="40" className="size-10 shrink-0" />}
      <span className="line-clamp-2 font-display text-[0.95rem] leading-tight font-bold sm:text-base">{name || 'Home'}</span>
    </Link>
  );
}
