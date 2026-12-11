import { useEffect, useRef, useState } from 'react'
import type { Config, Data, Layout } from 'plotly.js'

type PlotlyApi = typeof import('plotly.js')

function readCssColor(name: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value || fallback
}

interface ParticipationChartProps {
  voted: number
  notVoted: number
}

/**
 * Dona de votaron frente a no votaron (Plotly, igual que
 * `ElectionResultsChart`). Las tarjetas de métricas contienen los mismos
 * datos, por eso la gráfica queda oculta para lectores de pantalla.
 */
export function ParticipationChart({
  voted,
  notVoted,
}: ParticipationChartProps) {
  const chartRef = useRef<HTMLDivElement>(null)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    const root = chartRef.current
    if (!root) return

    let active = true
    let plotly: PlotlyApi | null = null
    let observer: ResizeObserver | null = null

    const render = async () => {
      setHasError(false)
      try {
        const module =
          (await import('plotly.js-basic-dist-min')) as PlotlyApi & {
            default?: PlotlyApi
          }
        plotly = module.default ?? module
        if (!active) return

        const trace: Data = {
          type: 'pie',
          hole: 0.6,
          sort: false,
          labels: ['Votaron', 'No votaron'],
          values: [voted, notVoted],
          marker: {
            colors: [
              readCssColor('--color-primary-500', '#1e3a5f'),
              readCssColor('--color-neutral-300', '#c4c7cb'),
            ],
          },
          textinfo: 'percent',
          hovertemplate: '%{label}<br>%{value} electores<extra></extra>',
        }

        const layout: Partial<Layout> = {
          height: 320,
          margin: { l: 8, r: 8, t: 8, b: 8 },
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: {
            family: 'Inter, system-ui, sans-serif',
            size: 13,
            color: readCssColor('--color-neutral-700', '#4a4e54'),
          },
          showlegend: true,
          legend: { orientation: 'h', x: 0.5, xanchor: 'center', y: -0.05 },
        }

        const config: Partial<Config> = {
          responsive: true,
          displayModeBar: false,
          displaylogo: false,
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
      if (plotly) plotly.purge(root)
    }
  }, [voted, notVoted])

  return (
    <figure>
      <div ref={chartRef} aria-hidden="true" className="min-h-[320px] w-full" />
      <figcaption className="sr-only">
        Proporción de electores que votaron frente a los que no votaron.
      </figcaption>
      {hasError && (
        <p role="status" className="mt-2 text-sm text-neutral-600">
          No se pudo cargar la gráfica. Los datos están en las métricas.
        </p>
      )}
    </figure>
  )
}
