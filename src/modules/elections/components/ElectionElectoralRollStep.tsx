import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Download, Upload, Users } from 'lucide-react'
import {
  Alert,
  Button,
  FileInput,
  Note,
  notify,
  Skeleton,
  TabPanel,
  Tabs,
} from '@/shared/components/ui'
import {
  ELECTOR_CSV_ACCEPT,
  ELECTOR_CSV_MAX_SIZE_BYTES,
  ROUTES,
} from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import {
  ELECTORAL_ROLL_TAB_CSV,
  ELECTORAL_ROLL_TAB_MANUAL,
} from '../election.constants'
import { downloadElectoralRollTemplate } from '../services'
import {
  useElectoralRollImport,
  useElectoralRollSelection,
  useElectoralRollSummary,
} from '../hooks'
import { ElectoralRollImportProgress } from './ElectoralRollImportProgress'
import { ElectoralRollImportResult } from './ElectoralRollImportResult'
import { ElectoralRollManualSelection } from './ElectoralRollManualSelection'

const STEPS: readonly string[] = [
  'Descarga la plantilla CSV e ingresa los códigos de estudiante respetando el formato.',
  'El archivo debe contener una sola columna con el encabezado studentCode y los códigos de los votantes creados en el módulo de votantes.',
  'Carga el archivo .csv en la zona de selección y confirma el envío.',
  'Espera el resultado: la pantalla mostrará el resumen del padrón registrado.',
]

/** Ids fijos de `Tabs`/`TabPanel` (el componente comparte un único panel). */
const TABS_ID_PREFIX = 'electoral-roll'
const ROLL_PANEL_ID = `${TABS_ID_PREFIX}-panel`

const TAB_ITEMS = [
  { id: ELECTORAL_ROLL_TAB_MANUAL, label: 'Selección manual' },
  { id: ELECTORAL_ROLL_TAB_CSV, label: 'Carga CSV' },
]

function isBusyPhase(
  phase: ReturnType<typeof useElectoralRollImport>['phase'],
): boolean {
  return phase === 'uploading' || phase === 'processing'
}

function InstructionsSection({ electionId }: { electionId: string }) {
  const download = useAsyncAction(
    () => downloadElectoralRollTemplate(electionId),
    {
      onSuccess: (fileName) =>
        notify.success(
          'Plantilla CSV descargada',
          `Se descargó el archivo ${fileName}.`,
        ),
      onError: (error) =>
        notify.error('No se pudo descargar la plantilla', error.message),
    },
  )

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
        <Button
          type="button"
          variant="secondary"
          size="md"
          className="w-full cursor-pointer sm:w-auto"
          isLoading={download.isLoading}
          loadingText="Descargando…"
          icon={<Download className="h-4 w-4" aria-hidden="true" />}
          onClick={() => void download.run()}
        >
          Descargar plantilla CSV
        </Button>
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
}

/**
 * Estado actual del padrón (`GET …/electoral-roll`): informa cuántos votantes
 * ya están registrados antes de importar. Un error de consulta no bloquea el
 * paso: simplemente no se muestra el contador.
 */
function RegisteredVotersNote({
  isLoading,
  count,
  hasError,
}: {
  isLoading: boolean
  count: number | undefined
  hasError: boolean
}) {
  if (isLoading) {
    return (
      <div role="status" className="space-y-2">
        <p className="sr-only">Consultando votantes registrados…</p>
        <Skeleton className="h-5 w-2/3 max-w-xs" variant="text" />
      </div>
    )
  }
  if (hasError || count === undefined) return null
  if (count === 0) {
    return (
      <Note variant="warning">
        Aún no hay votantes registrados en el padrón de esta elección.
      </Note>
    )
  }
  return (
    <Note variant="success" icon={<Users />} title="Padrón electoral en curso">
      <span className="tabular-nums">{count}</span>{' '}
      {count === 1
        ? 'votante ya está registrado'
        : 'votantes ya están registrados'}{' '}
      en esta elección.
    </Note>
  )
}

export function ElectionElectoralRollStep({
  electionId,
  disabled,
}: ElectionElectoralRollStepProps) {
  const { phase, uploadProgress, errorMessage, result, run, reset } =
    useElectoralRollImport(electionId)
  const {
    summary,
    error: rollError,
    isLoading: isLoadingRoll,
    reload: reloadRoll,
  } = useElectoralRollSummary(electionId)
  const [activeTab, setActiveTab] = useState<string>(ELECTORAL_ROLL_TAB_MANUAL)
  const [file, setFile] = useState<File | null>(null)
  const [typeError, setTypeError] = useState<string | null>(null)
  const busy = isBusyPhase(phase)

  // El set de registrados solo se carga con la pestaña manual activa; el
  // hook vive en el step para que la selección sobreviva a los cambios de
  // pestaña.
  const selection = useElectoralRollSelection(electionId, {
    enabled: activeTab === ELECTORAL_ROLL_TAB_MANUAL,
  })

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
    // Refresca el contador y el set de protegidos tras el import.
    reloadRoll()
    selection.reloadRegistered()
  }

  const loadingText = phase === 'uploading' ? 'Subiendo…' : 'Procesando…'

  const csvPanel =
    phase === 'success' && result ? (
      <>
        <InstructionsSection electionId={electionId} />
        <ElectoralRollImportResult result={result} onReset={clearFile} />
      </>
    ) : (
      <>
        <InstructionsSection electionId={electionId} />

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
      </>
    )

  return (
    <div className="space-y-4">
      <RegisteredVotersNote
        isLoading={isLoadingRoll}
        count={summary?.registeredVoters}
        hasError={rollError !== null}
      />

      <Tabs
        items={TAB_ITEMS}
        value={activeTab}
        onValueChange={setActiveTab}
        panelId={ROLL_PANEL_ID}
        idPrefix={TABS_ID_PREFIX}
        ariaLabel="Método de carga del padrón electoral"
      />

      {activeTab === ELECTORAL_ROLL_TAB_MANUAL ? (
        <TabPanel
          id={ROLL_PANEL_ID}
          labelledBy={`${TABS_ID_PREFIX}-tab-${ELECTORAL_ROLL_TAB_MANUAL}`}
        >
          <ElectoralRollManualSelection
            disabled={disabled}
            selection={selection}
            onRollChanged={reloadRoll}
          />
        </TabPanel>
      ) : (
        <TabPanel
          id={ROLL_PANEL_ID}
          labelledBy={`${TABS_ID_PREFIX}-tab-${ELECTORAL_ROLL_TAB_CSV}`}
        >
          {csvPanel}
        </TabPanel>
      )}
    </div>
  )
}

export type { ElectionElectoralRollStepProps }
