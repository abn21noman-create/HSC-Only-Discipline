// Generates PWA icons + share image for Discipline OS (violet/fuchsia brand).
// Run: node scripts/make-icons.mjs
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

await mkdir('public', { recursive: true })

const GRADIENT = `<defs>
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#4c1d95"/>
    <stop offset="0.5" stop-color="#7c3aed"/>
    <stop offset="1" stop-color="#d946ef"/>
  </linearGradient>
</defs>`

const CONTENT = `
  <circle cx="470" cy="40" r="150" fill="#f0abfc" opacity="0.25"/>
  <circle cx="30" cy="500" r="160" fill="#c4b5fd" opacity="0.18"/>
  <text x="256" y="272" font-family="Arial, Helvetica, sans-serif" font-size="150" font-weight="800" fill="#ffffff" text-anchor="middle" letter-spacing="2">OS</text>
  <rect x="176" y="318" width="160" height="10" rx="5" fill="#fbbf24"/>
  <text x="256" y="396" font-family="Arial, Helvetica, sans-serif" font-size="42" font-weight="700" fill="#f3e8ff" text-anchor="middle" letter-spacing="7">DISCIPLINE</text>`

const APP_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${GRADIENT}
  <rect width="512" height="512" rx="96" fill="url(#g)"/>${CONTENT}
</svg>`

// Maskable icons get cropped to a circle by Android — full-bleed background,
// content pushed into the middle ~72% safe zone.
const MASKABLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${GRADIENT}
  <rect width="512" height="512" fill="url(#g)"/>
  <g transform="translate(71.7 71.7) scale(0.72)">${CONTENT}
  </g>
</svg>`

const OG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">${GRADIENT}
  <rect width="1200" height="630" fill="url(#g)"/>
  <circle cx="1080" cy="40" r="320" fill="#f0abfc" opacity="0.25"/>
  <circle cx="60" cy="640" r="340" fill="#c4b5fd" opacity="0.18"/>
  <rect x="440" y="120" width="320" height="56" rx="28" fill="#ffffff" opacity="0.16"/>
  <text x="600" y="158" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700" fill="#ffffff" text-anchor="middle" letter-spacing="6">HSC 2028 · SCIENCE</text>
  <text x="600" y="330" font-family="Arial, Helvetica, sans-serif" font-size="120" font-weight="800" fill="#ffffff" text-anchor="middle">Discipline OS</text>
  <rect x="470" y="368" width="260" height="10" rx="5" fill="#fbbf24"/>
  <text x="600" y="450" font-family="Arial, Helvetica, sans-serif" font-size="38" font-weight="600" fill="#f3e8ff" text-anchor="middle">Routine · Syllabus · Mock Tests · Live Exams</text>
  <text x="600" y="530" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="500" fill="#e9d5ff" text-anchor="middle">hsc-only-discipline.vercel.app</text>
</svg>`

const jobs = [
  ['public/favicon.svg', Buffer.from(APP_ICON)],
  ['public/icon-192.png', Buffer.from(APP_ICON), 192],
  ['public/icon-512.png', Buffer.from(APP_ICON), 512],
  ['public/icon-maskable-512.png', Buffer.from(MASKABLE), 512],
  ['public/apple-touch-icon.png', Buffer.from(MASKABLE), 180],
  ['public/og.png', Buffer.from(OG), null],
]

for (const [out, svg, size] of jobs) {
  let pipeline = sharp(svg)
  if (size) pipeline = pipeline.resize(size, size)
  await pipeline.png().toFile(out)
  console.log('wrote', out)
}
