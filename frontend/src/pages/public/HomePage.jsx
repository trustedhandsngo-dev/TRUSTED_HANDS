import { useSelector } from 'react-redux';
import { useApi } from '@/hooks/useApi';
import { Async, EmptyState, LoadingSkeleton } from '@/components/common/Feedback';
import { Seo } from '@/components/common/Seo';
import { HomeSection } from '@/features/home/Sections';
import { absoluteUrl } from '@/hooks/useMeta';
import { imageUrl } from '@/services/files';

export default function HomePage() {
  const state = useApi('/home');
  const organization = useSelector((s) => s.organization.data);
  const social = Object.values(organization?.social ?? {}).filter((v) => /^https?:/i.test(v));
  const jsonLd = organization && {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    name: organization.name,
    url: absoluteUrl('/'),
    description: organization.description || undefined,
    logo: organization.logo ? absoluteUrl(imageUrl(organization.logo)) : undefined,
    email: organization.email || undefined,
    telephone: organization.phone || undefined,
    address: organization.address || undefined,
    sameAs: social.length ? social : undefined,
  };

  return (
    <>
      <Seo path="/" jsonLd={jsonLd} />
      <Async state={state} skeleton={<div className="container-page py-12"><LoadingSkeleton variant="cards" /></div>}
        empty={<div className="container-page py-20"><EmptyState title="The home page is being prepared" message="No sections are published yet." /></div>}>
        {(sections) => {
          const featured = sections.find((s) => s.type === 'campaigns')?.data?.[0];
          return (
            <>
              {!sections.some((s) => s.type === 'hero') && <h1 className="sr-only">{organization?.name}</h1>}
              {sections.map((section) => <HomeSection key={section._id} section={section} heroCampaign={featured} />)}
            </>
          );
        }}
      </Async>
    </>
  );
}
