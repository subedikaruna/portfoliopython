import { useEffect } from 'react';

const SITE = 'https://www.karunasubedi.com.np';
export const DEFAULT_TITLE = 'Karuna Subedi: AI, machine learning and software';

function setMeta(attribute, key, value) {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.append(tag);
  }
  tag.content = value;
}

/** Keeps the document head in step with the current page. Crawlers that do not run
 *  JavaScript get the same tags from scripts/prerender.mjs. */
export function usePageMeta({ title, description, image, noindex = false }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | Karuna Subedi` : DEFAULT_TITLE;
    const url = SITE + window.location.pathname;
    document.title = fullTitle;
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', image || `${SITE}/art/og.jpg`);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    if (description) {
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
    }
    document.head.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  }, [title, description, image, noindex]);
}
