import { useState } from 'react'
import { Upload } from 'lucide-react'
import { Alert, Button, FileInput } from '@/shared/components/ui'
import {
  ELECTOR_CSV_ACCEPT,
  ELECTOR_CSV_MAX_SIZE_BYTES,
} from '@/shared/config/constants'
import { useElectorsImport } from '../hooks'
import { validateCsvSize } from '../services'
import { ElectorImportInstructions } from './ElectorImportInstructions'
import { ElectorImportProgress } from './ElectorImportProgress'
import { ElectorImportResult } from './ElectorImportResult'

function isBusyPhase(
  phase: ReturnType<typeof useElectorsImport>['phase'],
): boolean {
  return phase === 'uploading' || phase === 'processing'
}

export function ElectorImportForm() {
  const { phase, uploadProgress, errorMessage, result, run, reset } =
    useElectorsImport()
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
    setFile(next && validateCsvSize(next) ? next : null)
  }

  const clearFile = () => {
    reset()
    setFile(null)
    setTypeError(null)
  }

  const loadingText =
    phase === 'uploading' ? 'Subiendo…' : 'Procesando…'

  if (phase === 'success' && result) {
    return (
      <div className="space-y-4">
        <ElectorImportInstructions />
        <ElectorImportResult result={result} onReset={clearFile} />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <ElectorImportInstructions />

      <section
        aria-label="Carga del archivo"
        className="space-y-4 rounded-md border border-neutral-200 bg-white p-4"
      >
        <FileInput
          id="elector-import-file"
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
          disabled={busy}
          onFilesChange={handleFilesChange}
        />

        {(phase === 'uploading' || phase === 'processing') && (
          <ElectorImportProgress phase={phase} progress={uploadProgress} />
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
            disabled={!file || busy}
            isLoading={busy}
            loadingText={loadingText}
            icon={<Upload className="h-4 w-4" />}
            onClick={() => file && void run(file)}
          >
            Importar votantes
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
