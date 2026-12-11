/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_MAIN_SITE_WEBHOOK_URL?: string
  readonly VITE_SITE_URL?: string
  readonly VITE_WEBHOOK_SECRET?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
