interface Env {
  readonly VITE_API_URL: string
  readonly VITE_REFRESH_INTERVAL_MS: string
  readonly VITE_ELECTOR_REGULATION_URL: string
  readonly VITE_ELECTOR_DIRECT_LOGIN?: string
}

interface ImportMetaEnv extends Env {
  readonly [key: `VITE_${string}`]: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
