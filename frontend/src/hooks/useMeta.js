import { useEffect } from 'react';

export const SITE_URL = (import.meta.env.VITE_SITE_URL || (typeof window === 'undefined' ? '' : window.location.origin)).replace(/\/$/, '');
export const absoluteUrl = (value) => (!value ? '' : /^https?:/i.test(value) ? value : `${SITE_URL}${value.startsWith('/') ? '' : '/'}${value}`);

function upsert(selector, create) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = create();
    element.dataset.managed = 'true';
    document.head.append(element);
  }
  return element;
}

const setMeta = (attribute, name, content) => {
  const selector = `meta[${attribute}="${name}"]`;
  if (!content) { document.head.querySelector(selector)?.remove(); return; }
  upsert(selector, () => {
    const meta = document.createElement('meta');
    meta.setAttribute(attribute, name);
    return meta;
  }).setAttribute('content', content);
};

/** Writes the page title, description, canonical address, social tags and structured data. */
export function useMeta({ title, description, image, path, type = 'website', noindex = false, jsonLd, siteName }) {
  const data = jsonLd ? JSON.stringify(jsonLd).replace(/</g, '\\u003c') : '';
  useEffect(() => {
    const url = absoluteUrl(path ?? window.location.pathname);
    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:site_name', siteName);
    setMeta('property', 'og:image', absoluteUrl(image));
    setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    upsert('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' })).href = url;
  }, [title, description, image, path, type, noindex, siteName]);

  useEffect(() => {
    if (!data) return undefined;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = data;
    document.head.append(script);
    return () => script.remove();
  }, [data]);
}
