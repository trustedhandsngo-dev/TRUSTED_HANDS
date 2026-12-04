import { useParams, useLocation } from 'react-router';
import { ChevronDown } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import { PageContainer, PageHeader } from '@/components/layout/Page';
import { ErrorDisplay, LoadingSkeleton, Notice } from '@/components/common/Feedback';
import { ContentBody } from '@/components/common/ContentBody';
import { ButtonLink } from '@/components/common/Button';
import { NotFound } from './NotFoundPage';
import { date } from '@/utils/format';

export function Questions({ items }) {
  const groups = [...new Set(items.map((i) => i.group || 'General'))];
  return groups.map((group) => (
    <section key={group} className="mt-8 first:mt-0">
      <h2 className="mb-3 text-xl">{group}</h2>
      <div className="rule-list border-y border-line">
        {items.filter((i) => (i.group || 'General') === group).map((item) => (
          <details key={item.question} className="group">
            <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
              {item.question}<ChevronDown className="size-5 shrink-0 text-secondary transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="pb-4 whitespace-pre-line">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  ));
}

/** Legal pages, guidelines and the FAQ, all edited from the admin area. */
export default function ContentPage() {
  const params = useParams();
  const { pathname } = useLocation();
  const slug = params.slug ?? pathname.replace(/^\/+|\/+$/g, '');
  const { data, error, reload } = useApi(`/pages/${encodeURIComponent(slug)}`);

  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="container-page py-12"><ErrorDisplay error={error} onRetry={reload} /></div>;
  if (!data) return <div className="container-page py-12"><LoadingSkeleton count={8} /></div>;
  const faq = data.items?.length > 0;
  const jsonLd = faq ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: data.items.map((i) => ({ '@type': 'Question', name: i.question, acceptedAnswer: { '@type': 'Answer', text: i.answer } })) } : undefined;

  return (
    <>
      <PageHeader title={data.title} description={data.summary} seo={{ title: data.seoTitle || data.title, description: data.seoDescription || data.summary, path: `/${slug}`, ...(jsonLd && { jsonLd }) }} />
      <PageContainer narrow>
        {data.needsReview && <Notice tone="warning" className="mb-8" title="Draft text">This starter text has not yet been reviewed by the organisation or a qualified adviser.</Notice>}
        <ContentBody text={data.content} />
        {faq && <div className={data.content ? 'mt-8' : ''}><Questions items={data.items} /></div>}
        <p className="mt-10 border-t border-line pt-4 text-sm text-muted">Last updated {date(data.updatedAt)}</p>
        <ButtonLink to="/contact" variant="secondary" size="sm" className="mt-3">Ask a question</ButtonLink>
      </PageContainer>
    </>
  );
}
