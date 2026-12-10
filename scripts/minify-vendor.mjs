// Minifies the vendor files in vendor/ into public/, where the site serves them. The originals in vendor/
// stay unchanged (update them there, then run `npm run minify-vendor` and commit both). The served
// addresses don't change: /cookie/silktide-consent-manager.js is loaded by the GTM tag, the .css by
// Site settings → Tracking.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { transform } from 'lightningcss'

const require = createRequire(import.meta.url)
const { minify } = require('next/dist/compiled/terser')

const FILES = [
  ['vendor/silktide/silktide-consent-manager.js', 'public/cookie/silktide-consent-manager.js'],
  ['vendor/silktide/silktide-consent-manager.css', 'public/cookie/silktide-consent-manager.css'],
]
// Keep the vendor's credit line.
const BANNER = '/* Silktide Consent Manager - https://silktide.com/consent-manager/ (minified) */\n'

mkdirSync('public/cookie', { recursive: true })
for (const [src, out] of FILES) {
  const code = readFileSync(src, 'utf8')
  let min
  if (src.endsWith('.js')) {
    // A classic script: top-level names (silktideCookieBannerManager, used by the GTM tag) are not renamed.
    const r = await minify(code, { compress: true, mangle: true, toplevel: false, module: false, format: { comments: false } })
    min = r.code
  } else {
    min = transform({ filename: src, code: Buffer.from(code), minify: true }).code.toString()
  }
  writeFileSync(out, BANNER + min + '\n')
  console.log(`${out}: ${code.length} → ${BANNER.length + min.length + 1} bytes`)
}
