import { Button, Modal } from '@/shared/components/ui'
import { ACTIVITY_ACTION_LABELS } from '@/shared/config/activity-labels'
import { formatDateTime } from '@/shared/utils/formatters'
import type { LogEntry } from '../types'

interface DetailRowProps {
  label: string
  children: React.ReactNode
}

function DetailRow({ label, children }: DetailRowProps) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-neutral-600 uppercase">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-neutral-900">{children}</dd>
    </div>
  )
}

function formatDetails(value: unknown): string | null {
  if (value == null) return null

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2)
    } catch {
      return value
    }
  }

  if (typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 2)
    } catch {
      return String(value)
    }
  }

  return String(value)
}

interface LogDetailModalProps {
  log: LogEntry | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function LogDetailModal({
  log,
  open,
  onOpenChange,
}: LogDetailModalProps) {
  const label = log ? ACTIVITY_ACTION_LABELS[log.action] : undefined
  const details = log ? formatDetails(log.details) : null

  return (
    <Modal
      open={open && log !== null}
      onOpenChange={onOpenChange}
      title="Detalle del registro"
      description={
        log ? `${label ?? log.action} · ${formatDateTime(log.timestamp)}` : ''
      }
      size="xl"
      footer={
        <Button variant="secondary" onClick={() => onOpenChange(false)}>
          Cerrar
        </Button>
      }
    >
      {log && (
        <dl className="space-y-4">
          <DetailRow label="ID del registro">
            <span className="font-mono text-xs break-all">{log.id}</span>
          </DetailRow>
          <DetailRow label="ID de usuario">
            <span className="font-mono text-xs break-all">{log.userId}</span>
          </DetailRow>
          <DetailRow label="Acción">
            <span className="flex flex-wrap items-center gap-2">
              <span>{label ?? log.action}</span>
              {label && (
                <span className="font-mono text-xs text-neutral-600">
                  {log.action}
                </span>
              )}
            </span>
          </DetailRow>
          <DetailRow label="Motivo">{log.reason || 'No disponible'}</DetailRow>
          <DetailRow label="Fecha y hora">
            <span className="tabular-nums">
              {formatDateTime(log.timestamp)}
            </span>
          </DetailRow>
          <DetailRow label="Detalles">
            {details ? (
              <pre
                role="region"
                aria-label="Contenido de los detalles"
                tabIndex={0}
                className="mt-1 max-h-80 overflow-auto rounded-md bg-neutral-50 p-3 font-mono text-xs break-words whitespace-pre-wrap text-neutral-800"
              >
                {details}
              </pre>
            ) : (
              'Sin detalles'
            )}
          </DetailRow>
        </dl>
      )}
    </Modal>
  )
}

export type { LogDetailModalProps }
