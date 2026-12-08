import { useEffect } from 'react'

// Per-page SEO for the single-page app. index.html carries the defaults (and the
// site-wide JSON-LD) so crawlers that don't run JavaScript still get good tags;
// this hook swaps in page-specific title, description, canonical, social tags
// and structured data once the page renders.

export const SITE_URL = 'https://findmytutor-sigma.vercel.app'
export const SITE_NAME = 'FindMyTutor'
export const DEFAULT_TITLE = 'FindMyTutor – Verified Home & Online Tutors in Assam | Free Demo Class'
export const DEFAULT_DESCRIPTION =
  'Find verified home and online tutors in Guwahati and across Assam for Maths, Science, English, board exams, NEET/JEE and more. Compare tutors and book a free demo class.'
export const DEFAULT_IMAGE = `${SITE_URL}/logo512.png`

const PAGE_JSONLD_ID = 'page-jsonld'

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function absoluteUrl(path = '/') {
  if (/^https?:\/\//.test(path)) return path
  return `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`
}

/** Keep descriptions inside the ~160 characters search engines show. */
export function clip(text, max = 158) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`
}

/**
 * @param {object} seo
 * @param {string} [seo.title]        Page title; " | FindMyTutor" is appended.
 * @param {string} [seo.description]
 * @param {string} [seo.path]         Canonical path (defaults to the current pathname).
 * @param {string} [seo.image]        Absolute or site-relative image URL for link previews.
 * @param {boolean} [seo.noindex]     Keep private/account pages out of search results.
 * @param {object|object[]} [seo.jsonLd] Page-specific structured data.
 */
export function useSeo({ title, description, path, image, noindex = false, jsonLd } = {}) {
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE
    const desc = clip(description || DEFAULT_DESCRIPTION)
    const url = absoluteUrl(path || window.location.pathname)
    const img = image ? absoluteUrl(image) : DEFAULT_IMAGE
    const robots = noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'

    document.title = fullTitle
    setMeta('name', 'description', desc)
    setMeta('name', 'robots', robots)
    setMeta('name', 'googlebot', robots)
    setCanonical(url)

    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', desc)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', img)
    setMeta('property', 'og:image:secure_url', img)
    setMeta('name', 'twitter:title', fullTitle)
    setMeta('name', 'twitter:description', desc)
    setMeta('name', 'twitter:image', img)

    document.getElementById(PAGE_JSONLD_ID)?.remove()
    if (jsonLdText && !noindex) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.id = PAGE_JSONLD_ID
      script.textContent = jsonLdText
      document.head.appendChild(script)
    }

    return () => {
      document.getElementById(PAGE_JSONLD_ID)?.remove()
    }
  }, [title, description, path, image, noindex, jsonLdText])
}

/** Breadcrumb structured data from [{ name, path }] pairs. */
export function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}
