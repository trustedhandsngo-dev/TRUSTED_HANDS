import { NavLink } from 'react-router';
import { Modal } from '@/components/common/Modal';
import { ButtonLink } from '@/components/common/Button';
import { isInternal } from '@/utils/safeUrl';

export function MobileNav({ open, onClose, links, account }) {
  return (
    <Modal open={open} onClose={onClose} title="Menu" side="right" size="sm">
      <nav aria-label="Main">
        <ul className="rule-list">
          {links.map((link) => (
            <li key={`${link.url}-${link.label}`}>
              {isInternal(link.url)
                ? <NavLink to={link.url} end={link.url === '/'} onClick={onClose} className={({ isActive }) => `flex min-h-12 items-center border-l-3 pl-3 font-semibold ${isActive ? 'border-secondary text-primary' : 'border-transparent'}`}>{link.label}</NavLink>
                : <a href={link.url} className="flex min-h-12 items-center border-l-3 border-transparent pl-3 font-semibold">{link.label}</a>}
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-6 grid gap-2">
        <ButtonLink to="/donate" onClick={onClose}>Donate now</ButtonLink>
        <ButtonLink to={account.url} variant="secondary" onClick={onClose}>{account.label}</ButtonLink>
      </div>
    </Modal>
  );
}
