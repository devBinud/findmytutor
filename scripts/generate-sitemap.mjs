// Writes public/sitemap.xml before each build.
// Static pages + subject/city search pages + every verified tutor profile
// (read from Firestore's public REST API; tutor profiles are publicly readable).
// If Firestore can't be reached the sitemap is still written without tutor
// profiles, so a network hiccup never breaks a deploy.

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { SUBJECT_CATEGORIES } from '../src/lib/subjects.js'

const SITE_URL = 'https://findmytutor-sigma.vercel.app'
const PROJECT_ID = 'findmytutor-b08f9'
const CITIES = ['Guwahati', 'Dibrugarh', 'Jorhat', 'Tezpur', 'Silchar', 'Nagaon', 'Tinsukia', 'Online']

const today = new Date().toISOString().slice(0, 10)
const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

async function fetchVerifiedTutors() {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery`
  const body = {
    structuredQuery: {
      from: [{ collectionId: 'tutors' }],
      where: { fieldFilter: { field: { fieldPath: 'verificationStatus' }, op: 'EQUAL', value: { stringValue: 'Verified' } } },
      select: { fields: [{ fieldPath: 'updatedAt' }, { fieldPath: 'createdAt' }] },
    },
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const rows = await res.json()
    return rows
      .filter((r) => r.document)
      .map((r) => {
        const f = r.document.fields || {}
        const ts = f.updatedAt?.timestampValue || f.createdAt?.timestampValue || r.document.updateTime
        return { id: r.document.name.split('/').pop(), lastmod: ts ? ts.slice(0, 10) : today }
      })
  } finally {
    clearTimeout(timer)
  }
}

function entry(path, { lastmod = today, changefreq = 'weekly', priority = '0.5' } = {}) {
  return `  <url>
    <loc>${xmlEscape(SITE_URL + path)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
}

const urls = [
  entry('/', { changefreq: 'daily', priority: '1.0' }),
  entry('/tutors', { changefreq: 'daily', priority: '0.9' }),
  entry('/learn-english', { changefreq: 'weekly', priority: '0.8' }),
  entry('/faqs', { changefreq: 'monthly', priority: '0.6' }),
  entry('/post-requirement', { changefreq: 'monthly', priority: '0.5' }),
  entry('/privacy-policy', { changefreq: 'yearly', priority: '0.3' }),
  entry('/cookie-policy', { changefreq: 'yearly', priority: '0.3' }),
  entry('/terms', { changefreq: 'yearly', priority: '0.3' }),
  ...SUBJECT_CATEGORIES.map((c) => entry(`/tutors?subject=${encodeURIComponent(c.keyword)}`, { priority: '0.8' })),
  ...CITIES.map((city) => entry(`/tutors?location=${encodeURIComponent(city)}`, { priority: '0.8' })),
]

let tutorCount = 0
try {
  const tutors = await fetchVerifiedTutors()
  tutorCount = tutors.length
  urls.push(...tutors.map((t) => entry(`/tutor/${t.id}`, { lastmod: t.lastmod, priority: '0.7' })))
} catch (err) {
  console.warn(`[sitemap] Could not load tutor profiles (${err.message}); writing static pages only.`)
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`

const out = fileURLToPath(new URL('../public/sitemap.xml', import.meta.url))
writeFileSync(out, xml)
console.log(`[sitemap] Wrote ${urls.length} URLs (${tutorCount} tutor profiles) to public/sitemap.xml`)
