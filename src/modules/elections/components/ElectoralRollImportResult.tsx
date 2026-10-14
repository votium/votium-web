import {
  RotateCcw,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  XCircle,
} from 'lucide-react'
import { Alert, Button } from '@/shared/components/ui'
import type { ElectoralRollImportSummary } from '../types'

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

interface ElectoralRollImportResultProps {
  result: ElectoralRollImportSummary
  onReset: () => void
  /** Título del `Alert` de resultado (por defecto, el flujo de import CSV). */
  resultTitle?: string
  /** Rótulo del botón de reset (por defecto, el flujo de import CSV). */
  resetLabel?: string
  /** `aria-label` de la sección de resultado. */
  resultAriaLabel?: string
}

export function ElectoralRollImportResult({
  result,
  onReset,
  resultTitle = 'Padrón importado',
  resetLabel = 'Cargar otro archivo',
  resultAriaLabel = 'Resultado de la importación',
}: ElectoralRollImportResultProps) {
  const hasRowErrors = result.invalidRows > 0 && result.errors.length > 0

  return (
    <section aria-label={resultAriaLabel} className="space-y-4">
      <Alert
        variant={result.invalidRows > 0 ? 'warning' : 'success'}
        role="status"
        title={resultTitle}
      >
        Se procesaron <span className="font-medium">{result.totalRows}</span>{' '}
        filas: {result.registered} registradas, {result.alreadyRegistered} ya
        registradas, {result.notFound} no encontradas y {result.invalidRows}{' '}
        inválidas.
      </Alert>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total de filas"
          value={result.totalRows}
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Registrados correctamente"
          value={result.registered}
          emphasis="success"
          icon={<UserPlus className="h-5 w-5" />}
        />
        <StatCard
          label="Ya registrados"
          value={result.alreadyRegistered}
          icon={<UserCheck className="h-5 w-5" />}
        />
        <StatCard
          label="No encontrados"
          value={result.notFound}
          icon={<UserX className="h-5 w-5" />}
        />
        <StatCard
          label="Filas inválidas"
          value={result.invalidRows}
          emphasis="error"
          icon={<XCircle className="h-5 w-5" />}
        />
      </div>

      {hasRowErrors && (
        <Alert variant="error" title="Errores por fila">
          <ol className="max-h-56 list-decimal space-y-1 overflow-y-auto pl-5">
            {result.errors.map((error) => (
              <li key={`${error.row}-${error.reason}`}>
                Fila {error.row}: {error.reason}
              </li>
            ))}
          </ol>
        </Alert>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          type="button"
          variant="ghost"
          icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
          onClick={onReset}
        >
          {resetLabel}
        </Button>
      </div>
    </section>
  )
}

export type { ElectoralRollImportResultProps }
