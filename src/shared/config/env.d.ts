interface Env {
  readonly VITE_API_URL: string
  readonly VITE_REFRESH_INTERVAL_MS: string
  // 'true' enables the educational stepper at /portal/elections/:id/vote/lab. Any other value disables it.
  readonly VITE_LAB_MODE?: string
}

interface ImportMetaEnv extends Env {
  readonly [key: `VITE_${string}`]: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
