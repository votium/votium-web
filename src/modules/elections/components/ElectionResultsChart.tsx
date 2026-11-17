import { useEffect, useMemo, useRef, useState } from 'react'
import type { Config, Data, Layout } from 'plotly.js'
import {
  formatResultCount,
  formatResultPercentage,
  sortCandidaciesByVotes,
} from '../lib/election-results'
import type { ElectionCandidacyResult } from '../types'

type PlotlyApi = typeof import('plotly.js')

const CSS_FALLBACKS = {
  primary: '#1e3a5f',
  neutral100: '#eff0f1',
  neutral200: '#dfe0e2',
  neutral600: '#60656c',
  neutral700: '#4a4e54',
  neutral900: '#26282b',
} as const

function readCssColor(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value || fallback
}

function chartColors() {
  return {
    primary: readCssColor('--color-primary-500', CSS_FALLBACKS.primary),
    neutral100: readCssColor('--color-neutral-100', CSS_FALLBACKS.neutral100),
    neutral200: readCssColor('--color-neutral-200', CSS_FALLBACKS.neutral200),
    neutral600: readCssColor('--color-neutral-600', CSS_FALLBACKS.neutral600),
    neutral700: readCssColor('--color-neutral-700', CSS_FALLBACKS.neutral700),
    neutral900: readCssColor('--color-neutral-900', CSS_FALLBACKS.neutral900),
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function wrapLabel(value: string, maxLength = 28): string {
  const words = escapeHtml(value).split(/\s+/)
  const lines: string[] = []
  let line = ''

  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (line && next.length > maxLength) {
      lines.push(line)
      line = word
    } else {
      line = next
    }
  }

  if (line) lines.push(line)
  return lines.join('<br>')
}

interface ElectionResultsChartProps {
  candidacies: ElectionCandidacyResult[]
  className?: string
}

/**
 * Gráfica de barras horizontales con Plotly. La tabla equivalente siempre se
 * muestra junto a ella; el contenedor de la gráfica queda oculto para lectores
 * de pantalla para no duplicar la información.
 */
export function ElectionResultsChart({
  candidacies,
  className,
}: ElectionResultsChartProps) {
  const chartRef = useRef<HTMLDivElement>(null)
  const [hasError, setHasError] = useState(false)

  const sortedCandidacies = useMemo(
    () => sortCandidaciesByVotes(candidacies),
    [candidacies],
  )

  useEffect(() => {
    const root = chartRef.current
    if (!root || sortedCandidacies.length === 0) return

    let active = true
    let plotly: PlotlyApi | null = null
    let observer: ResizeObserver | null = null

    const importPlotly = async (): Promise<PlotlyApi> => {
      const module = (await import('plotly.js-basic-dist-min')) as PlotlyApi & {
        default?: PlotlyApi
      }
      return module.default ?? module
    }

    const render = async () => {
      setHasError(false)
      try {
        plotly = await importPlotly()
        if (!active) return

        const colors = chartColors()
        const maxVotes = Math.max(
          ...sortedCandidacies.map((candidacy) => candidacy.votes),
          0,
        )
        const trace: Data = {
          type: 'bar',
          orientation: 'h',
          x: sortedCandidacies.map((candidacy) => candidacy.votes),
          y: sortedCandidacies.map((candidacy) => wrapLabel(candidacy.name)),
          customdata: sortedCandidacies.map((candidacy) => [
            formatResultPercentage(candidacy.percentage),
          ]),
          marker: { color: colors.primary },
          text: sortedCandidacies.map(
            (candidacy) =>
              `${formatResultCount(candidacy.votes)} votos · ${formatResultPercentage(candidacy.percentage)}`,
          ),
          textposition: 'outside',
          textfont: { size: 12, color: colors.neutral700 },
          cliponaxis: false,
          hovertemplate:
            '%{y}<br>%{x} votos<br>%{customdata[0]}<extra></extra>',
        }

        const layout: Partial<Layout> = {
          height: Math.max(360, sortedCandidacies.length * 56 + 110),
          margin: { l: 8, r: 16, t: 8, b: 16 },
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: {
            family: 'Inter, system-ui, sans-serif',
            size: 12,
            color: colors.neutral600,
          },
          showlegend: false,
          bargap: 0.45,
          hovermode: 'closest',
          hoverlabel: {
            bgcolor: '#ffffff',
            bordercolor: colors.neutral200,
            font: { color: colors.neutral900 },
          },
          xaxis: {
            range: [0, maxVotes === 0 ? 1 : maxVotes * 1.35],
            showgrid: true,
            gridcolor: colors.neutral100,
            zeroline: false,
            showticklabels: false,
            ticks: '',
            fixedrange: true,
          },
          yaxis: {
            automargin: true,
            autorange: 'reversed',
            fixedrange: true,
            tickfont: { size: 13, color: colors.neutral700 },
          },
        }

        const config: Partial<Config> = {
          responsive: true,
          displayModeBar: false,
          displaylogo: false,
          scrollZoom: false,
          doubleClick: false,
          showTips: false,
        }

        await plotly.react(root, [trace], layout, config)
        if (!active) return

        const plotlyApi = plotly
        observer = new ResizeObserver(() => {
          plotlyApi.Plots.resize(root)
        })
        observer.observe(root)
      } catch {
        if (active) setHasError(true)
      }
    }

    void render()

    return () => {
      active = false
      observer?.disconnect()
      if (plotly) {
        plotly.purge(root)
      }
    }
  }, [sortedCandidacies])

  return (
    <figure className={className}>
      <div ref={chartRef} aria-hidden="true" className="min-h-[360px] w-full" />
      <figcaption className="sr-only">
        Distribución de votos por candidatura. La tabla siguiente contiene los
        mismos datos en formato accesible.
      </figcaption>
      {hasError && (
        <p role="status" className="mt-2 text-sm text-neutral-600">
          No se pudo cargar la gráfica. Puedes consultar todos los resultados en
          la tabla.
        </p>
      )}
    </figure>
  )
}

export type { ElectionResultsChartProps }
