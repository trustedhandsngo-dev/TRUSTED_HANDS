import { Seo } from '@/components/common/Seo';

export function AuthShell({ title, description, children, footer }) {
  return (
    <div className="container-page py-10 sm:py-16">
      <Seo title={title} noindex />
      <div className="mx-auto max-w-md">
        <h1 className="!text-3xl">{title}</h1>
        {description && <p className="mt-2 text-muted">{description}</p>}
        <div className="panel mt-6 p-5 sm:p-6">{children}</div>
        {footer && <div className="mt-4 space-y-2 text-sm">{footer}</div>}
      </div>
    </div>
  );
}
