/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_RESEARCH_WEBHOOK_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
