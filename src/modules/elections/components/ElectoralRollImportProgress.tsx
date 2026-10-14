import { Spinner } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import type { ElectoralRollImportPhase } from '../hooks'

interface ElectoralRollImportProgressProps {
  phase: Extract<ElectoralRollImportPhase, 'uploading' | 'processing'>
  progress: number
}

export function ElectoralRollImportProgress({
  phase,
  progress,
}: ElectoralRollImportProgressProps) {
  const isUploading = phase === 'uploading'

  return (
    <section
      aria-label="Estado de la importación"
      className="rounded-md border border-neutral-200 bg-neutral-50 p-4"
    >
      <div className="flex items-center gap-2 text-sm text-neutral-700">
        {!isUploading && (
          <Spinner
            size="sm"
            className="text-primary-500 shrink-0"
            aria-hidden="true"
          />
        )}
        <p role="status">
          {isUploading
            ? 'Subiendo archivo…'
            : 'Procesando padrón… No cierres la página.'}
        </p>
      </div>
      {isUploading && (
        <>
          <div
            role="progressbar"
            aria-label="Progreso de subida del archivo"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-neutral-200"
          >
            <div
              className={cn(
                'bg-primary-500 h-full rounded-full transition-[width] duration-200 ease-out',
              )}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-neutral-600">
            {Math.round(progress)}%
          </p>
        </>
      )}
    </section>
  )
}
