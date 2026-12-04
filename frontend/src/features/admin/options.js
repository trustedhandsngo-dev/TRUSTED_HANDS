import { useSelector } from 'react-redux';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/hooks/useAuth';

/** Filter menu options loaded from a list endpoint. */
export function useOptions(url, { enabled = true, label = (i) => i.title ?? i.name ?? i.fullName } = {}) {
  const { data } = useApi(url, { params: { limit: 100 }, enabled });
  return (data ?? []).map((item) => ({ value: item._id, label: label(item) }));
}

export function useTaxonomy(key) {
  return useSelector((s) => s.settings.data?.taxonomies?.[key]) ?? [];
}

/** Everyone may link published campaigns; people who can view campaigns may link any of them. */
export function useCampaignSource() {
  const { can } = useAuth();
  return can('campaigns.view') ? '/campaigns/manage' : '/campaigns/options';
}

export const yesNo = (yes, no) => [{ value: 'true', label: yes }, { value: 'false', label: no }];
export const seoFields = [
  { type: 'section', name: '_seo', label: 'Search and sharing', hint: 'Optional. The title and summary are used when these are empty.' },
  { name: 'seoTitle', label: 'Search title', maxLength: 180, span: 2 },
  { name: 'seoDescription', label: 'Search description', type: 'textarea', rows: 2, maxLength: 320 },
];
export const CONTENT_HINT = 'Leave a blank line between paragraphs. Start a line with “## ” for a heading or “- ” for a list item.';
