const BOGOTA_TIME_ZONE = 'America/Bogota'
const ELLIPSIS = '…'

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  timeZone: BOGOTA_TIME_ZONE,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const timeFormatter = new Intl.DateTimeFormat('es-CO', {
  timeZone: BOGOTA_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

export function formatBogotaDateTime(iso: string): {
  date: string
  time: string
} {
  const value = new Date(iso)
  if (Number.isNaN(value.getTime())) {
    throw new Error('Invalid voting date')
  }
  return {
    date: dateFormatter.format(value),
    time: timeFormatter.format(value),
  }
}

type FontBuilder = (size: number) => string

function fits(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  return ctx.measureText(text).width <= maxWidth
}

export function truncateToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (fits(ctx, text, maxWidth)) return text
  let end = text.length
  while (
    end > 0 &&
    !fits(ctx, `${text.slice(0, end).trimEnd()}${ELLIPSIS}`, maxWidth)
  ) {
    end -= 1
  }
  return `${text.slice(0, end).trimEnd()}${ELLIPSIS}`
}

/** Single line: shrinks from `maxSize` to `minSize` in `step` px, then truncates. */
export function fitSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: FontBuilder,
  maxSize: number,
  minSize: number,
  step = 4,
): { text: string; size: number } {
  for (let size = maxSize; size >= minSize; size -= step) {
    ctx.font = font(size)
    if (fits(ctx, text, maxWidth)) return { text, size }
  }
  ctx.font = font(minSize)
  return { text: truncateToWidth(ctx, text, maxWidth), size: minSize }
}

function wrapWords(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (!current || fits(ctx, candidate, maxWidth)) {
      current = candidate
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

/** Word-wraps into at most `maxLines`, shrinking and finally truncating the last line. */
export function fitMultiline(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: FontBuilder,
  maxSize: number,
  minSize: number,
  maxLines: number,
  step = 4,
): { lines: string[]; size: number } {
  for (let size = maxSize; size >= minSize; size -= step) {
    ctx.font = font(size)
    const lines = wrapWords(ctx, text, maxWidth)
    if (
      lines.length <= maxLines &&
      lines.every((line) => fits(ctx, line, maxWidth))
    ) {
      return { lines, size }
    }
  }
  ctx.font = font(minSize)
  const lines = wrapWords(ctx, text, maxWidth)
  const kept = lines.slice(0, maxLines - 1)
  // The overflow is joined into the last line, so truncation adds the ellipsis.
  kept.push(lines.slice(maxLines - 1).join(' '))
  return {
    lines: kept.map((line) => truncateToWidth(ctx, line, maxWidth)),
    size: minSize,
  }
}

/** Groups the code in blocks of 4 and splits it into lines of 16 characters. */
export function formatVerificationCode(code: string): string[] {
  const compact = code.replace(/\s+/g, '')
  const lines: string[] = []
  for (let start = 0; start < compact.length; start += 16) {
    const chunk = compact.slice(start, start + 16)
    lines.push(chunk.match(/.{1,4}/g)?.join(' ') ?? chunk)
  }
  return lines
}
