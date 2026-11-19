import type { ParticipationCertificate } from '../../types/voting.types'
import {
  fitMultiline,
  fitSingleLine,
  formatBogotaDateTime,
  formatVerificationCode,
} from './certificate-text'
import {
  FONTS_TO_LOAD,
  monoFont,
  readCertificateTheme,
  sansFont,
  type CertificateTheme,
} from './theme'

export interface CertificateRenderOptions {
  logoUrl?: string
}

const WIDTH = 2480
const HEIGHT = 3508
const LEFT = 260
const RIGHT = WIDTH - 240
const CONTENT_WIDTH = RIGHT - LEFT
const STRIPE_WIDTH = 70
const ACCENT_EDGE = 8
const FOOTER_TOP = 2860
const WATERMARK_SIZE = 2200
const WATERMARK_ALPHA = 0.07

async function loadFonts(): Promise<void> {
  await document.fonts.ready
  await Promise.all(FONTS_TO_LOAD.map((font) => document.fonts.load(font)))
}

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'left',
): void {
  ctx.font = font
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.fillText(text, x, y)
}

function drawDivider(ctx: CanvasRenderingContext2D, y: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(LEFT, y, CONTENT_WIDTH, 3)
}

function drawWatermark(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement,
  color: string,
): void {
  // Tint the logo with the accent color on an auxiliary canvas.
  const tinted = document.createElement('canvas')
  tinted.width = WATERMARK_SIZE
  tinted.height = WATERMARK_SIZE
  const tintCtx = tinted.getContext('2d')
  if (!tintCtx) throw new Error('Canvas 2D not available')
  tintCtx.drawImage(logo, 0, 0, WATERMARK_SIZE, WATERMARK_SIZE)
  tintCtx.globalCompositeOperation = 'source-in'
  tintCtx.fillStyle = color
  tintCtx.fillRect(0, 0, WATERMARK_SIZE, WATERMARK_SIZE)

  ctx.save()
  ctx.globalAlpha = WATERMARK_ALPHA
  // Anchored bottom-right and partially clipped by the canvas edge.
  ctx.drawImage(tinted, WIDTH - WATERMARK_SIZE + 500, FOOTER_TOP - 1900)
  ctx.restore()
}

function drawHeader(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement,
  theme: CertificateTheme,
): void {
  ctx.drawImage(logo, LEFT, 130, 230, 230)
  drawText(ctx, 'Votium', LEFT + 270, 245, sansFont(92, 600), theme.primary)
  drawText(
    ctx,
    'Votación estudiantil verificable',
    LEFT + 270,
    310,
    sansFont(38),
    theme.muted,
  )
  drawText(
    ctx,
    'Documento oficial',
    RIGHT,
    245,
    sansFont(40),
    theme.muted,
    'right',
  )
  drawDivider(ctx, 430, theme.border)
}

function drawBody(
  ctx: CanvasRenderingContext2D,
  data: ParticipationCertificate,
  theme: CertificateTheme,
): void {
  const title = fitSingleLine(
    ctx,
    'Certificado de participación',
    CONTENT_WIDTH,
    (size) => sansFont(size, 600),
    150,
    100,
  )
  drawText(ctx, title.text, LEFT, 700, sansFont(title.size, 600), theme.primary)
  drawText(ctx, 'electoral', LEFT, 870, sansFont(150, 600, true), theme.accent)

  drawText(ctx, 'Se certifica que', LEFT, 1060, sansFont(56), theme.muted)

  const name = fitSingleLine(
    ctx,
    data.voterName,
    CONTENT_WIDTH,
    (size) => sansFont(size, 600),
    250,
    120,
  )
  drawText(ctx, name.text, LEFT, 1290, sansFont(name.size, 600), theme.text)

  ctx.fillStyle = theme.accent
  ctx.fillRect(LEFT, 1350, 300, 14)
  drawText(
    ctx,
    `Código estudiantil ${data.voterCode}`,
    LEFT,
    1460,
    sansFont(60),
    theme.primary,
  )

  drawText(
    ctx,
    'ejerció su derecho al voto en la',
    LEFT,
    1600,
    sansFont(56),
    theme.muted,
  )

  const election = fitMultiline(
    ctx,
    data.electionName,
    CONTENT_WIDTH,
    (size) => sansFont(size, 500),
    100,
    72,
    2,
  )
  election.lines.forEach((line, index) => {
    drawText(
      ctx,
      line,
      LEFT,
      1720 + index * Math.round(election.size * 1.2),
      sansFont(election.size, 500),
      theme.text,
    )
  })

  const { date, time } = formatBogotaDateTime(data.votingDate)
  const secondColumn = LEFT + CONTENT_WIDTH / 2
  drawText(ctx, 'Fecha', LEFT, 2000, sansFont(44), theme.muted)
  drawText(ctx, date, LEFT, 2095, sansFont(72, 600), theme.text)
  drawText(
    ctx,
    'Hora (Colombia)',
    secondColumn,
    2000,
    sansFont(44),
    theme.muted,
  )
  drawText(ctx, time, secondColumn, 2095, sansFont(72, 600), theme.text)

  const note = fitSingleLine(
    ctx,
    'Este documento confirma la participación. No revela por quién se votó.',
    CONTENT_WIDTH,
    (size) => sansFont(size, 400, true),
    52,
    40,
  )
  drawText(
    ctx,
    note.text,
    LEFT,
    2280,
    sansFont(note.size, 400, true),
    theme.muted,
  )
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  verificationCode: string,
  theme: CertificateTheme,
): void {
  const footerX = STRIPE_WIDTH + ACCENT_EDGE
  ctx.fillStyle = theme.background
  ctx.fillRect(footerX, FOOTER_TOP, WIDTH - footerX, HEIGHT - FOOTER_TOP)
  drawDivider(ctx, FOOTER_TOP, theme.border)

  drawText(
    ctx,
    'Verifica este certificado',
    LEFT,
    FOOTER_TOP + 140,
    sansFont(80, 600),
    theme.primary,
  )
  drawText(
    ctx,
    'Conserva este código para comprobar la autenticidad de este documento.',
    LEFT,
    FOOTER_TOP + 220,
    sansFont(44),
    theme.muted,
  )

  const lines = formatVerificationCode(verificationCode)
  // Shrink the line height when the code is longer than expected so it never
  // overflows the canvas.
  const available = HEIGHT - 120 - (FOOTER_TOP + 340)
  const lineHeight = Math.min(90, available / Math.max(lines.length - 1, 1))
  const fontSize = Math.min(64, Math.floor(lineHeight * 0.8))
  lines.forEach((line, index) => {
    drawText(
      ctx,
      line,
      LEFT,
      FOOTER_TOP + 340 + index * lineHeight,
      monoFont(fontSize, 500),
      theme.primary,
    )
  })
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Certificate image could not be generated'))
    }, 'image/png')
  })
}

export async function generateParticipationCertificatePng(
  data: ParticipationCertificate,
  options: CertificateRenderOptions = {},
): Promise<Blob> {
  const [logo] = await Promise.all([
    loadImage(options.logoUrl ?? '/votium.png'),
    loadFonts(),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D not available')

  const theme = readCertificateTheme()
  ctx.textBaseline = 'alphabetic'

  ctx.fillStyle = theme.background
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  drawWatermark(ctx, logo, theme.accent)

  ctx.fillStyle = theme.primary
  ctx.fillRect(0, 0, STRIPE_WIDTH, HEIGHT)
  ctx.fillStyle = theme.accent
  ctx.fillRect(STRIPE_WIDTH, 0, ACCENT_EDGE, HEIGHT)

  drawHeader(ctx, logo, theme)
  drawBody(ctx, data, theme)
  drawFooter(ctx, data.verificationCode, theme)

  return canvasToPng(canvas)
}
