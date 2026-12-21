import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

function readGitBranch(): string {
  try {
    const headPath = path.resolve(rootDir, './.git/HEAD')
    const headContent = fs.readFileSync(headPath, 'utf-8').trim()
    if (headContent.startsWith('ref: refs/heads/')) {
      return headContent.replace('ref: refs/heads/', '').trim()
    }
  } catch {
    // fallback below
  }
  return process.env.CF_PAGES_BRANCH || 'main'
}

function readPackageVersion(): string {
  try {
    const pkgPath = path.resolve(rootDir, './package.json')
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as { version?: string }
    return pkg.version || '1.0.0-expo'
  } catch {
    return '1.0.0-expo'
  }
}

function generateOfflineManifestPlugin() {
  return {
    name: 'jadwalin-expo-offline-manifest',
    closeBundle() {
      const distDir = path.resolve(rootDir, './dist')
      if (!fs.existsSync(distDir)) return
      const files: string[] = ['/']
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name)
          if (entry.isDirectory()) {
            walk(full)
          } else {
            const rel = '/' + path.relative(distDir, full).replace(/\\/g, '/')
            if (rel === '/sw.js' || rel === '/offline-manifest.json' || rel === '/_headers') continue
            files.push(rel)
          }
        }
      }
      walk(distDir)
      const manifest = {
        version: readPackageVersion(),
        generatedAt: new Date().toISOString(),
        files: files.sort(),
      }
      fs.writeFileSync(path.join(distDir, 'offline-manifest.json'), JSON.stringify(manifest))
    },
  }
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(readPackageVersion()),
    __GIT_BRANCH__: JSON.stringify(readGitBranch()),
  },
  plugins: [react(), tailwindcss(), generateOfflineManifestPlugin()],
  server: {
    port: 5174,
  },
  build: {
    chunkSizeWarningLimit: 1200,
    modulePreload: {
      resolveDependencies: (_filename, deps) =>
        deps.filter((dep) => !dep.includes('game-locale-en')),
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom')) return 'vendor-react'
            if (id.includes('framer-motion')) return 'vendor-motion'
            if (id.includes('lucide-react') || id.includes('driver.js') || id.includes('uisfx')) {
              return 'vendor-ui'
            }
            return 'vendor-core'
          }
          if (
            id.includes('src/data/locales/ui_en') ||
            id.includes('src/data/locales/data_en') ||
            id.includes('src/data/locales/real_world_en')
          ) {
            return 'game-locale-en'
          }
        },
      },
    },
  },
})
