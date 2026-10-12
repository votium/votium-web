import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Download, Upload } from 'lucide-react'
import {
  Alert,
  Button,
  FileInput,
  Note,
  notify,
  Tooltip,
} from '@/shared/components/ui'
import {
  ELECTOR_CSV_ACCEPT,
  ELECTOR_CSV_MAX_SIZE_BYTES,
  ROUTES,
} from '@/shared/config/constants'
import { ELECTION_ROLL_TEMPLATE_TOOLTIP } from '../election.constants'
import { useElectoralRollImport } from '../hooks'
import { ElectoralRollImportProgress } from './ElectoralRollImportProgress'
import { ElectoralRollImportResult } from './ElectoralRollImportResult'

const STEPS: readonly string[] = [
  'Descarga la plantilla CSV cuando esté disponible e ingresa los códigos de estudiante respetando el formato.',
  'El archivo debe contener una sola columna con el encabezado studentCode y los códigos de los votantes creados en el módulo de votantes.',
  'Carga el archivo .csv en la zona de selección y confirma el envío.',
  'Espera el resultado: la pantalla mostrará el resumen del padrón registrado.',
]

function isBusyPhase(
  phase: ReturnType<typeof useElectoralRollImport>['phase'],
): boolean {
  return phase === 'uploading' || phase === 'processing'
}

function InstructionsSection() {
  return (
    <section className="space-y-4">
      <details className="group">
        <summary className="text-primary-500 focus-visible:ring-primary-500 hover:text-primary-600 inline-flex cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
          Cómo importar el padrón electoral
          <ChevronDown
            className="h-4 w-4 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-neutral-700">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </details>

      <div className="space-y-2">
        <Tooltip label={ELECTION_ROLL_TEMPLATE_TOOLTIP} side="top">
          <Button
            type="button"
            variant="secondary"
            size="md"
            className="w-full cursor-not-allowed opacity-60 sm:w-auto"
            icon={<Download className="h-4 w-4" aria-hidden="true" />}
            aria-disabled="true"
            onClick={() => {}}
          >
            Descargar plantilla CSV
          </Button>
        </Tooltip>
        <Note variant="info">
          Los votantes deben existir previamente en el{' '}
          <Link
            to={ROUTES.protected.management.electors}
            className="hover:text-info-800 underline"
          >
            módulo de votantes
          </Link>
          . El archivo debe ser .csv y no superar los 5 MB. Las columnas
          adicionales son ignoradas; la columna obligatoria es{' '}
          <code>studentCode</code>.
        </Note>
      </div>
    </section>
  )
}

interface ElectionElectoralRollStepProps {
  electionId: string
  disabled: boolean
  onImportSuccess: () => void
}

export function ElectionElectoralRollStep({
  electionId,
  disabled,
  onImportSuccess,
}: ElectionElectoralRollStepProps) {
  const { phase, uploadProgress, errorMessage, result, run, reset } =
    useElectoralRollImport(electionId)
  const [file, setFile] = useState<File | null>(null)
  const [typeError, setTypeError] = useState<string | null>(null)
  const busy = isBusyPhase(phase)

  const handleFilesChange = (files: FileList | null) => {
    const next = files && files.length > 0 ? files[0] : null
    if (next && !next.name.toLowerCase().endsWith('.csv')) {
      setTypeError('El archivo debe tener extensión .csv.')
      setFile(null)
      return
    }
    setTypeError(null)
    setFile(next)
  }

  const clearFile = () => {
    reset()
    setFile(null)
    setTypeError(null)
  }

  const handleImport = async () => {
    if (!file) return
    const success = await run(file)
    if (!success) return
    notify.success('Padrón electoral importado')
    onImportSuccess()
  }

  const loadingText = phase === 'uploading' ? 'Subiendo…' : 'Procesando…'

  if (phase === 'success' && result) {
    return (
      <div className="space-y-4">
        <InstructionsSection />
        <ElectoralRollImportResult result={result} onReset={clearFile} />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <InstructionsSection />

      <section
        aria-label="Carga del archivo"
        className="space-y-4 rounded-md border border-neutral-200 bg-white p-4"
      >
        <FileInput
          id="electoral-roll-import-file"
          label="Archivo CSV del padrón electoral"
          helper="Selecciona un archivo .csv o arrástralo aquí. Tamaño máximo: 5 MB."
          accept={ELECTOR_CSV_ACCEPT}
          maxSizeBytes={ELECTOR_CSV_MAX_SIZE_BYTES}
          sizeErrorMessage={(name, mb) =>
            `El archivo "${name}" supera el tamaño máximo permitido de ${mb} MB.`
          }
          ctaText="Seleccionar archivo CSV"
          dragText="o arrástralo aquí"
          error={typeError ?? undefined}
          disabled={busy || disabled}
          onFilesChange={handleFilesChange}
        />

        {(phase === 'uploading' || phase === 'processing') && (
          <ElectoralRollImportProgress
            phase={phase}
            progress={uploadProgress}
          />
        )}

        {phase === 'error' && errorMessage && (
          <Alert variant="error" title="No se pudo importar el archivo">
            {errorMessage}
          </Alert>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            size="lg"
            disabled={!file || busy || disabled}
            isLoading={busy}
            loadingText={loadingText}
            icon={<Upload className="h-4 w-4" aria-hidden="true" />}
            onClick={() => void handleImport()}
          >
            Importar padrón electoral
          </Button>
          {file && !busy && (
            <Button type="button" variant="ghost" onClick={clearFile}>
              Quitar archivo
            </Button>
          )}
        </div>
      </section>
    </div>
  )
}

export type { ElectionElectoralRollStepProps }
