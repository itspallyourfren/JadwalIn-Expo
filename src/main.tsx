import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { getActiveLocale, preloadLocaleBundle } from './engine/i18n'
import { preloadStoryLocale } from './engine/storyTranslationHelper'

// Always unregister any inherited service worker in Expo build so booth devices never serve stale caches
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister()
    }
  })
}

async function bootstrap() {
  const activeLocale = getActiveLocale()
  if (activeLocale !== 'id') {
    await Promise.all([preloadLocaleBundle(activeLocale), preloadStoryLocale(activeLocale)])
  }
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}

void bootstrap()
