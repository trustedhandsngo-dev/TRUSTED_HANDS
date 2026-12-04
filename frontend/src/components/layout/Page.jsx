import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Seo, breadcrumbLd } from '@/components/common/Seo';
import { cx } from '@/utils/cx';

export function PageContainer({ children, className, narrow }) {
  return <div className={cx('container-page py-10 sm:py-14', className)}>{narrow ? <div className="mx-auto max-w-3xl">{children}</div> : children}</div>;
}

export function SectionHeading({ title, eyebrow, description, action, as: Heading = 'h2', id, className }) {
  return (
    <div className={cx('mb-8 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-1 text-sm font-semibold text-secondary in-[.on-dark]:text-accent">{eyebrow}</p>}
        <Heading id={id}>{title}</Heading>
        {description && <p className="mt-3 text-muted in-[.on-dark]:text-white/80">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** The heading band at the top of an inner page, with breadcrumbs and page metadata. */
export function PageHeader({ title, description, crumbs, seo, children }) {
  const trail = [{ label: 'Home', to: '/' }, ...(crumbs ?? [{ label: title }])];
  return (
    <div className="border-b border-line bg-tint">
      {seo !== false && <Seo title={title} description={description} jsonLd={breadcrumbLd(trail)} {...seo} />}
      <div className="container-page py-8 sm:py-12">
        <Breadcrumbs items={trail} className="mb-4" />
        <h1 className="max-w-4xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-lg text-muted">{description}</p>}
        {children}
      </div>
    </div>
  );
}
