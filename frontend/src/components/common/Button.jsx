import { Link } from 'react-router';
import { LoaderCircle } from 'lucide-react';
import { cx } from '@/utils/cx';
import { isInternal, safeLink } from '@/utils/safeUrl';

const variants = { primary: 'btn-primary', secondary: 'btn-secondary', ghost: 'btn-ghost', accent: 'btn-accent', danger: 'btn-danger' };

export function Button({ variant = 'primary', size, loading = false, icon: Icon, children, className, type = 'button', disabled, ...props }) {
  return (
    <button type={type} className={cx('btn', variants[variant], size === 'sm' && 'btn-sm', className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** A link to an in-app path or an external address. Unsafe addresses render nothing. */
export function SmartLink({ to, children, ...props }) {
  const target = safeLink(to);
  if (!target) return null;
  if (isInternal(target)) return <Link to={target} {...props}>{children}</Link>;
  const external = /^https?:/i.test(target);
  return <a href={target} {...(external && { target: '_blank', rel: 'noopener noreferrer' })} {...props}>{children}</a>;
}

export function ButtonLink({ to, variant = 'primary', size, icon: Icon, className, children, ...props }) {
  return (
    <SmartLink to={to} className={cx('btn', variants[variant], size === 'sm' && 'btn-sm', className)} {...props}>
      {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
      {children}
    </SmartLink>
  );
}

export const PrimaryButton = (props) => <Button variant="primary" {...props} />;
export const SecondaryButton = (props) => <Button variant="secondary" {...props} />;
