import type { Guide } from '@utpost/shared'

/** Guider vars namn eller landskap innehåller söktexten. Stora och små bokstäver spelar ingen roll. */
export const filterGuides = (guides: Guide[], query: string): Guide[] => {
  const q = query.trim().toLowerCase()
  return guides.filter(
    (g) => g.title.toLowerCase().includes(q) || g.region.toLowerCase().includes(q),
  )
}

/**
 * De första tecknen av guidens HTML som ren text. React-appen klistrade in HTML:en med
 * dangerouslySetInnerHTML (skuld #6), så taggar kunde klippas mitt itu.
 */
export const excerpt = (html: string, max = 180): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const text = (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max)}…` : text
}
