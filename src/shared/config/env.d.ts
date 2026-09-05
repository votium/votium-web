interface Env {
  readonly VITE_API_URL: string
  readonly VITE_REFRESH_INTERVAL_MS: string
}

interface ImportMetaEnv extends Env {
  readonly [key: `VITE_${string}`]: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
