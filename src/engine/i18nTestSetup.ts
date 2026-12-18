// Vitest global setup: preloads non-ID locale bundles so synchronous i18n calls work in tests
import { preloadLocaleBundle } from './i18n'
import type { LocaleId } from '../data/locales/types'

const NON_ID_LOCALES: LocaleId[] = ['en', 'en-slang', 'zh', 'ja', 'es-MX']
await Promise.all(NON_ID_LOCALES.map((loc) => preloadLocaleBundle(loc)))
