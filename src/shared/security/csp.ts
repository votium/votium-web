// Content-Security-Policy for the built app. Scripts are restricted to the app's own origin, with
// no 'unsafe-inline' and no 'unsafe-eval'. Connections are limited to the API origin.
// Styles allow 'unsafe-inline' only because React sets inline style attributes (progress bars,
// stepper layout); scripts never do.
export function buildCsp(apiOrigin: string): string {
  const directives = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin}`.trim(),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ]
  return directives.join('; ')
}

// Origin of the API URL, or '' when it is not an absolute URL (relative API paths are same-origin).
export function originOf(apiUrl: string | undefined): string {
  if (!apiUrl) return ''
  try {
    return new URL(apiUrl).origin
  } catch {
    return ''
  }
}
