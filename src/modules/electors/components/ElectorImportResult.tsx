import { Download, RotateCcw, UserPlus, Users, XCircle } from 'lucide-react'
import { Alert, Button, notify } from '@/shared/components/ui'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { downloadFailedRows } from '../services'
import type { ElectorImportSummary } from '../types'

interface StatCardProps {
  label: string
  value: number
  icon: React.ReactNode
  emphasis?: 'success' | 'error' | 'neutral'
}

const emphasisClasses: Record<
  NonNullable<StatCardProps['emphasis']>,
  string
> = {
  success: 'bg-success-50 text-success-700',
  error: 'bg-error-50 text-error-700',
  neutral: 'bg-neutral-100 text-neutral-700',
}

function StatCard({ label, value, icon, emphasis = 'neutral' }: StatCardProps) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-neutral-200 bg-white p-4">
      <span
        aria-hidden="true"
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${emphasisClasses[emphasis]}`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xl font-semibold text-neutral-900 tabular-nums">
          {value}
        </p>
        <p className="text-sm text-neutral-600">{label}</p>
      </div>
    </div>
  )
}

interface ElectorImportResultProps {
  result: ElectorImportSummary
  onReset: () => void
}

export function ElectorImportResult({
  result,
  onReset,
}: ElectorImportResultProps) {
  const download = useAsyncAction(
    async () => {
      if (!result.failedRowsUrl) return
      await downloadFailedRows(result.failedRowsUrl)
    },
    {
      onError: (error) => notify.error(error.message),
    },
  )

  const hasRowErrors = Boolean(
    result.failed > 0 && result.errors && result.errors.length > 0,
  )

  return (
    <section aria-label="Resultado de la importación" className="space-y-4">
      <Alert
        variant={result.failed > 0 ? 'warning' : 'success'}
        role="status"
        title="Importación completada"
      >
        Se procesaron <span className="font-medium">{result.processed}</span>{' '}
        registros: {result.created} creados y {result.failed} con errores.
      </Alert>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Registros procesados"
          value={result.processed}
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Creados correctamente"
          value={result.created}
          emphasis="success"
          icon={<UserPlus className="h-5 w-5" />}
        />
        <StatCard
          label="Registros con errores"
          value={result.failed}
          emphasis="error"
          icon={<XCircle className="h-5 w-5" />}
        />
      </div>

      {hasRowErrors && (
        <Alert variant="error" title="Errores por fila">
          <ol className="max-h-56 list-decimal space-y-1 overflow-y-auto pl-5">
            {result.errors?.map((error) => (
              <li key={`${error.row}-${error.message}`}>
                Fila {error.row}: {error.message}
              </li>
            ))}
          </ol>
        </Alert>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {result.failedRowsUrl && (
          <Button
            type="button"
            variant="secondary"
            isLoading={download.isLoading}
            loadingText="Descargando…"
            icon={<Download className="h-4 w-4" />}
            onClick={() => void download.run()}
          >
            Descargar registros inválidos
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          icon={<RotateCcw className="h-4 w-4" />}
          onClick={onReset}
        >
          Cargar otro archivo
        </Button>
      </div>
    </section>
  )
}
