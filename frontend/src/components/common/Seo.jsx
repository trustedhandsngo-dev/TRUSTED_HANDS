import { useSelector } from 'react-redux';
import { absoluteUrl, useMeta } from '@/hooks/useMeta';
import { imageUrl } from '@/services/files';

/** Page metadata composed from the page, the SEO settings and the organisation profile. */
export function Seo({ title, description, image, path, type, noindex, jsonLd }) {
  const organization = useSelector((s) => s.organization.data);
  const seo = useSelector((s) => s.settings.data?.seo);
  const siteName = organization?.websiteName || organization?.name || '';
  const suffix = seo?.titleSuffix || siteName;
  const full = title ? (suffix && !title.includes(suffix) ? `${title} | ${suffix}` : title) : [siteName, organization?.tagline].filter(Boolean).join(' | ');
  useMeta({
    title: full || 'Community organisation',
    description: (description || seo?.defaultDescription || organization?.description || '').slice(0, 300),
    image: image ? imageUrl(image, 1600) : seo?.imageUrl || '',
    path,
    type,
    siteName,
    noindex: noindex || seo?.indexingEnabled === false,
    jsonLd,
  });
  return null;
}

export const breadcrumbLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.label, item: item.to ? absoluteUrl(item.to) : undefined })),
});
