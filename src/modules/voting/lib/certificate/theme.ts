export interface CertificateTheme {
  primary: string
  accent: string
  text: string
  muted: string
  border: string
  background: string
}

const FALLBACK_THEME: CertificateTheme = {
  primary: '#1e3a5f',
  accent: '#c65d2e',
  text: '#26282b',
  muted: '#60656c',
  border: '#dfe0e2',
  background: '#ffffff',
}

const SANS_FAMILY = 'Inter, ui-sans-serif, system-ui, sans-serif'
const MONO_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

function readToken(
  styles: CSSStyleDeclaration,
  name: string,
  fallback: string,
) {
  return styles.getPropertyValue(name).trim() || fallback
}

export function readCertificateTheme(): CertificateTheme {
  const styles = getComputedStyle(document.documentElement)
  return {
    primary: readToken(styles, '--color-primary-500', FALLBACK_THEME.primary),
    accent: readToken(styles, '--color-accent-500', FALLBACK_THEME.accent),
    text: readToken(styles, '--color-neutral-900', FALLBACK_THEME.text),
    muted: readToken(styles, '--color-neutral-600', FALLBACK_THEME.muted),
    border: readToken(styles, '--color-neutral-200', FALLBACK_THEME.border),
    background: FALLBACK_THEME.background,
  }
}

export function sansFont(size: number, weight = 400, italic = false): string {
  return `${italic ? 'italic ' : ''}${weight} ${size}px ${SANS_FAMILY}`
}

export function monoFont(size: number, weight = 400): string {
  return `${weight} ${size}px ${MONO_FAMILY}`
}

export const FONTS_TO_LOAD = [
  sansFont(100, 400),
  sansFont(100, 600),
  sansFont(100, 400, true),
  sansFont(100, 600, true),
]
