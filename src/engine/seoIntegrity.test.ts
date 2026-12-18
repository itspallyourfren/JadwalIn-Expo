import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const GAME_ROOT = path.resolve(__dirname, '../..')
const PUBLIC_DIR = path.join(GAME_ROOT, 'public')
const INDEX_HTML_PATH = path.join(GAME_ROOT, 'index.html')
const INDEXNOW_KEY = 'a7f3c9e24b81d6059e4c2a1f8b7d3e60'

const INTERNAL_CODE_REGEX = /\b(?:TEK|FAL|END|ACH|IST|ACT|EVT)_\d+\b|\b(?:CHR|TSK)-\d+\b/

describe('SEO & Multi-Engine Searchability Integrity', () => {
  it('unifies all public crawl files to https://jadwalin.xyz with zero .pages.dev leaks', () => {
    const filesToCheck = [
      INDEX_HTML_PATH,
      path.join(PUBLIC_DIR, 'robots.txt'),
      path.join(PUBLIC_DIR, 'sitemap.xml'),
      path.join(PUBLIC_DIR, 'llms.txt'),
      path.join(PUBLIC_DIR, 'manifest.webmanifest'),
      path.join(PUBLIC_DIR, '404.html'),
    ]

    for (const filePath of filesToCheck) {
      const content = fs.readFileSync(filePath, 'utf-8')
      expect(content, `${path.basename(filePath)} must not reference pages.dev`).not.toContain('pages.dev')
      expect(content, `${path.basename(filePath)} must reference jadwalin.xyz`).toContain('jadwalin.xyz')
      expect(content, `${path.basename(filePath)} must not leak internal IDs`).not.toMatch(INTERNAL_CODE_REGEX)
    }
  })

  it('has valid JSON-LD @graph in index.html with VideoGame, WebSite, FAQPage, and sameAs', () => {
    const html = fs.readFileSync(INDEX_HTML_PATH, 'utf-8')
    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
    expect(match).not.toBeNull()

    const parsed = JSON.parse(match![1]) as { '@graph': Array<Record<string, unknown>> }
    expect(Array.isArray(parsed['@graph'])).toBe(true)

    const types = parsed['@graph'].flatMap((node) =>
      Array.isArray(node['@type']) ? (node['@type'] as string[]) : [String(node['@type'])]
    )
    expect(types).toContain('WebSite')
    expect(types).toContain('VideoGame')
    expect(types).toContain('FAQPage')

    const gameNode = parsed['@graph'].find((node) => {
      const t = node['@type']
      return Array.isArray(t) ? t.includes('VideoGame') : t === 'VideoGame'
    })
    expect(gameNode?.sameAs).toEqual([
      'https://github.com/itspallyourfren/JadwalIn',
      'https://github.com/itspallyourfren/jadwalin-app',
    ])
    expect(String(gameNode?.disambiguatingDescription ?? '')).toContain('not an appointment booking')
  })

  it('includes IndexNow verification key file matching ping-indexnow.ts', () => {
    const keyFile = path.join(PUBLIC_DIR, `${INDEXNOW_KEY}.txt`)
    expect(fs.existsSync(keyFile)).toBe(true)
    expect(fs.readFileSync(keyFile, 'utf-8').trim()).toBe(INDEXNOW_KEY)

    const pingScript = fs.readFileSync(path.join(GAME_ROOT, 'scripts', 'ping-indexnow.ts'), 'utf-8')
    expect(pingScript).toContain(INDEXNOW_KEY)
  })

  it('ensures sitemap.xml lists root and all static discovery pages', () => {
    const sitemap = fs.readFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), 'utf-8')
    for (const url of [
      'https://jadwalin.xyz/',
      'https://jadwalin.xyz/id/',
      'https://jadwalin.xyz/techniques/',
      'https://jadwalin.xyz/about/',
    ]) {
      expect(sitemap).toContain(`<loc>${url}</loc>`)
    }
  })

  it('ensures sw.js bypasses robots.txt, sitemap.xml, llms.txt, and .txt/.xml files', () => {
    const sw = fs.readFileSync(path.join(PUBLIC_DIR, 'sw.js'), 'utf-8')
    expect(sw).toContain('/robots.txt')
    expect(sw).toContain('/sitemap.xml')
    expect(sw).toContain('.endsWith(\'.txt\')')
  })
})
