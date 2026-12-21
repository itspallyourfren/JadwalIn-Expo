// public/sw.js — Full Offline PWA Service Worker for Jadwal-In! Expo (supports MP4 Range requests)
const CACHE_NAME = 'jadwalin-expo-offline-v1'
const MANIFEST_URL = '/offline-manifest.json'

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(['/', '/index.html', '/manifest.webmanifest']).catch(() => {})
    )
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME && k.startsWith('jadwalin-expo-')).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
})

/** Handle HTTP Range requests against a cached Response so offline <video> works in Chrome/Safari. */
async function serveRangeFromCache(request, cachedResponse) {
  const rangeHeader = request.headers.get('range')
  if (!rangeHeader) return cachedResponse

  const buffer = await cachedResponse.arrayBuffer()
  const total = buffer.byteLength
  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader)
  if (!match) return cachedResponse

  const start = Number.parseInt(match[1], 10)
  const end = match[2] ? Math.min(Number.parseInt(match[2], 10), total - 1) : total - 1
  if (Number.isNaN(start) || start >= total || start > end) {
    return new Response(null, {
      status: 416,
      statusText: 'Range Not Satisfiable',
      headers: { 'Content-Range': `bytes */${total}` },
    })
  }

  const sliced = buffer.slice(start, end + 1)
  const headers = new Headers(cachedResponse.headers)
  headers.set('Content-Range', `bytes ${start}-${end}/${total}`)
  headers.set('Content-Length', String(sliced.byteLength))
  headers.set('Accept-Ranges', 'bytes')

  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers,
  })
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Navigations: network-first, fallback to cached index.html for offline boot
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone()
          caches.open(CACHE_NAME).then((c) => c.put('/index.html', clone)).catch(() => {})
          return res
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME)
          return (await cache.match('/index.html')) || (await cache.match('/')) || Response.error()
        })
    )
    return
  }

  // Video / Audio Range requests (offline MP4 streaming!)
  if (request.headers.get('range')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME)
        const cached = await cache.match(url.pathname)
        if (cached) {
          return serveRangeFromCache(request, cached)
        }
        return fetch(request)
      })()
    )
    return
  }

  // All static assets: cache-first, populate cache on network hit
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      const cached = await cache.match(request)
      if (cached) return cached
      const pathMatch = await cache.match(url.pathname)
      if (pathMatch) return pathMatch

      try {
        const response = await fetch(request)
        if (response && response.ok && response.status === 200) {
          cache.put(url.pathname, response.clone()).catch(() => {})
        }
        return response
      } catch {
        return cached || Response.error()
      }
    })()
  )
})

async function broadcast(msg) {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const client of clients) client.postMessage(msg)
}

self.addEventListener('message', (event) => {
  const data = event.data
  if (!data || data.type !== 'CACHE_ALL') return

  event.waitUntil(
    (async () => {
      try {
        const res = await fetch(MANIFEST_URL, { cache: 'no-store' })
        if (!res.ok) throw new Error('offline-manifest.json tidak ditemukan')
        const manifest = await res.json()
        const files = Array.isArray(manifest.files) ? manifest.files : []
        const cache = await caches.open(CACHE_NAME)

        const total = files.length
        let done = 0
        await broadcast({ type: 'CACHE_PROGRESS', done, total, status: 'downloading' })

        // Download with small concurrency for speed without overwhelming mobile browsers
        const queue = [...files]
        const workers = Array.from({ length: 4 }, async () => {
          while (queue.length > 0) {
            const fileUrl = queue.shift()
            if (!fileUrl) break
            try {
              const existing = await cache.match(fileUrl)
              if (!existing) {
                const fileRes = await fetch(fileUrl, { cache: 'no-store' })
                if (fileRes.ok && fileRes.status === 200) {
                  await cache.put(fileUrl, fileRes)
                }
              }
            } catch {
              // continue caching remaining files
            }
            done += 1
            if (done === total || done % 3 === 0) {
              await broadcast({ type: 'CACHE_PROGRESS', done, total, status: 'downloading' })
            }
          }
        })

        await Promise.all(workers)
        await cache.put(MANIFEST_URL, new Response(JSON.stringify(manifest), { headers: { 'Content-Type': 'application/json' } }))
        await broadcast({
          type: 'CACHE_COMPLETE',
          done: total,
          total,
          version: manifest.version || '1.0.0-expo',
        })
      } catch (err) {
        await broadcast({
          type: 'CACHE_ERROR',
          error: err instanceof Error ? err.message : 'Gagal mengunduh aset offline',
        })
      }
    })()
  )
})
