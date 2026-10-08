import { ChevronDown, Download, HelpCircle } from 'lucide-react'
import { Button, Note, notify } from '@/shared/components/ui'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { downloadTemplateCsv } from '../services'

const STEPS: readonly string[] = [
  'Descarga la plantilla CSV de ejemplo e ingresa los datos de los votantes respetando el formato.',
  'Carga el archivo .csv en la zona de selección y confirma el envío.',
  'Espera el resultado: la pantalla mostrará el resumen de registros procesados.',
]

export function ElectorImportInstructions() {
  const download = useAsyncAction(downloadTemplateCsv, {
    onSuccess: (fileName) =>
      notify.success(
        'Plantilla CSV descargada',
        `Se descargó el archivo ${fileName}.`,
      ),
    onError: (error) =>
      notify.error('No se pudo descargar la plantilla', error.message),
  })

  return (
    <section className="space-y-4">
      <details className="group">
        <summary className="text-primary-500 focus-visible:ring-primary-500 hover:text-primary-600 inline-flex cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          Cómo importar votantes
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
          className="w-full sm:w-auto"
          isLoading={download.isLoading}
          loadingText="Descargando…"
          icon={<Download className="h-4 w-4" />}
          onClick={() => void download.run()}
        >
          Descargar plantilla CSV
        </Button>
        <Note variant="info">
          El archivo debe ser .csv y no superar los 5 MB. Las columnas
          adicionales son ignoradas; las obligatorias deben estar presentes en
          el encabezado.
        </Note>
      </div>
    </section>
  )
}
