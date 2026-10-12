import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import type { FieldErrors, FieldValues, Path } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, notify, SkeletonText } from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { applyServerErrors } from '@/shared/utils/apply-server-errors'
import {
  BASIC_INFO_FIELDS,
  BASIC_INFO_PATHS,
  BASIC_INFO_STEP_INDEX,
  CANDIDACIES_STEP_INDEX,
  ELECTORAL_ROLL_STEP_INDEX,
  ELECTION_STATUS_LABELS,
  ELECTION_WIZARD_STEPS,
} from '../election.constants'
import { useElection, useElectionWizardDraft } from '../hooks'
import { electionMapper } from '../mappers'
import { basicInfoSchema, EMPTY_BASIC_INFO } from '../schemas'
import type { ElectionBasicInfoFormData } from '../schemas'
import { createElection, updateElection } from '../services'
import type { ElectionStatusKey } from '../types'
import { ElectionBasicInfoStep } from './ElectionBasicInfoStep'
import { ElectionCandidaciesStep } from './ElectionCandidaciesStep'
import { ElectionElectoralRollStep } from './ElectionElectoralRollStep'
import { ElectionWizardStepper } from './ElectionWizardStepper'

const LAST_STEP_INDEX = ELECTION_WIZARD_STEPS.length - 1

function hasErrorAtPath<T extends FieldValues>(
  errors: FieldErrors<T>,
  path: Path<T>,
): boolean {
  const parts = path.split('.')
  let node: unknown = errors
  for (const part of parts) {
    if (!node || typeof node !== 'object') return false
    node = (node as Record<string, unknown>)[part]
  }
  return Boolean(node)
}

function loadErrorMessage(error: ApiError): string {
  if (error.status === 403) return ERROR_MESSAGES.electionRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.electionNotFound
  return error.message
}

function submitErrorMessage(error: ApiError): string {
  if (error.status === 400) return ERROR_MESSAGES.electionInvalidData
  if (error.status === 403) return ERROR_MESSAGES.electionRequiresAdmin
  if (error.status === 404) return ERROR_MESSAGES.electionNotFound
  if (error.status === 409) return ERROR_MESSAGES.electionNameConflict
  return error.message
}

function isEditableStatus(status: ElectionStatusKey): boolean {
  return status === 'PENDING' || status === 'CREATED'
}

/**
 * Enfoca y desplaza hasta el primer campo inválido en orden de tabulación: sin
 * el scroll automático del navegador el error quedaría fuera de pantalla y no
 * se vería dónde falla el formulario.
 */
function focusFirstInvalidField(
  validationErrors: FieldErrors<ElectionBasicInfoFormData>,
): void {
  const firstField = BASIC_INFO_FIELDS.find((field) =>
    hasErrorAtPath(validationErrors, field.path),
  )
  if (firstField) {
    document.getElementById(firstField.id)?.focus()
  }
}

function notifySaved(existingId: string | undefined): void {
  if (existingId) {
    notify.success('Elección actualizada correctamente')
    return
  }
  notify.success('Elección creada en estado Pendiente')
}

/** Intención del guardado: avanzar de paso o guardar y salir de la elección. */
type SaveIntent = 'advance' | 'exit'

interface ElectionWizardProps {
  /** Presente al reanudar una elección `PENDING` (`/elections/:id/edit`). */
  electionId?: string
}

export function ElectionWizard({ electionId }: ElectionWizardProps) {
  const navigate = useNavigate()
  const isResume = Boolean(electionId)

  const { draft, saveDraft, setStep, clearDraft } =
    useElectionWizardDraft(electionId)
  // Restaura el id creado en esta sesión: tras un F5 en `/elections/new` el
  // Paso 2 necesita la `electionId` aunque la ruta no la lleve.
  const [createdId, setCreatedId] = useState<string | null>(
    () => draft?.electionId ?? null,
  )
  const targetId = electionId ?? createdId ?? undefined
  // El padrón se importa en el servidor; aquí solo se recuerda si la sesión
  // actual completó el import para habilitar «Finalizar».
  const [electoralRollImported, setElectoralRollImported] = useState(false)
  const {
    election,
    isLoading,
    error: loadError,
    reload,
  } = useElection(isResume ? electionId : undefined)

  const [currentStep, setCurrentStep] = useState(
    () => draft?.currentStep ?? BASIC_INFO_STEP_INDEX,
  )
  const headingRef = useRef<HTMLHeadingElement>(null)

  const form = useForm<ElectionBasicInfoFormData>({
    resolver: zodResolver(basicInfoSchema),
    defaultValues: draft?.values ?? EMPTY_BASIC_INFO,
    // La validación aparece en cuanto el usuario deja el campo, sin esperar al
    // primer envío: si la fecha de inicio ya no es válida se ve enseguida.
    mode: 'onTouched',
  })

  const { reset, setError, trigger, handleSubmit } = form

  // Precarga del detalle al reanudar una elección pendiente.
  useEffect(() => {
    if (!election) return
    reset(electionMapper.toBasicInfoValues(election.basicInfo))
    // Revalida de inmediato: un valor ya guardado que hoy sea inválido (p. ej.
    // una fecha de inicio en el pasado) debe señalarse en el campo al entrar,
    // no en el primer envío.
    void trigger()
  }, [election, reset, trigger])

  const focusStepHeading = useCallback(() => {
    requestAnimationFrame(() => headingRef.current?.focus())
  }, [])

  const goToStep = useCallback(
    (nextStep: number) => {
      const clamped = Math.min(Math.max(nextStep, 0), LAST_STEP_INDEX)
      setCurrentStep(clamped)
      setStep(clamped)
      focusStepHeading()
    },
    [focusStepHeading, setStep],
  )

  const { run, isLoading: isSaving } = useAsyncAction(
    async (values: ElectionBasicInfoFormData, intent: SaveIntent) => {
      const payload = electionMapper.toCreatePayload(values)
      let savedId: string
      if (targetId) {
        await updateElection(targetId, payload)
        savedId = targetId
      } else {
        savedId = await createElection(payload)
      }
      if (intent === 'advance') {
        // El borrador guarda el id real devuelto por el POST: los siguientes
        // guardados usan PATCH sin cambiar la URL.
        saveDraft(values, BASIC_INFO_STEP_INDEX + 1, savedId)
      }
      return { id: savedId, intent }
    },
    {
      onSuccess: ({ id, intent }) => {
        if (!targetId) setCreatedId(id)
        notifySaved(targetId)
        if (intent === 'exit') {
          clearDraft()
          navigate(ROUTES.protected.management.elections)
          return
        }
        goToStep(BASIC_INFO_STEP_INDEX + 1)
      },
      onError: (err) => {
        if (err.fields && err.fields.length > 0) {
          applyServerErrors(err, setError, BASIC_INFO_PATHS)
          return
        }
        setError('root.serverError', {
          type: 'server',
          message: submitErrorMessage(err),
        })
      },
    },
  )

  // Patrón del repositorio: los manejadores de `handleSubmit` son flechas
  // concisas que delegan en `run` (ver `CandidateFormModal`).
  const advanceFromBasicInfo = handleSubmit(
    (values) => void run(values, 'advance'),
    focusFirstInvalidField,
  )
  // El «Siguiente» del Paso 2 no pasa por `submit` (un Enter en los filtros del
  // listado no debe avanzar de paso): ese botón usa `onClick`.
  const submitToAdvance = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (currentStep === BASIC_INFO_STEP_INDEX) void advanceFromBasicInfo()
  }
  const submitToSaveAndExit = handleSubmit(
    (values) => void run(values, 'exit'),
    focusFirstInvalidField,
  )

  const finishWizard = () => {
    clearDraft()
    navigate(ROUTES.protected.management.elections)
  }

  const step = ELECTION_WIZARD_STEPS[currentStep]
  const isBasicInfo = currentStep === BASIC_INFO_STEP_INDEX
  const isCandidacies = currentStep === CANDIDACIES_STEP_INDEX
  const isElectoralRoll = currentStep === ELECTORAL_ROLL_STEP_INDEX
  const isEditable =
    !isResume || (election ? isEditableStatus(election.currentStatus) : true)
  // «Finalizar» se habilita tras un import exitoso en esta sesión o, al
  // reanudar, si el backend ya transicionó la elección a `CREATED`.
  const canFinishElectoralRoll =
    electoralRollImported || (isResume && election?.currentStatus === 'CREATED')

  if (isResume && isLoading) {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Cargando elección…</p>
        <SkeletonText lines={1} />
        <SkeletonText lines={4} />
      </div>
    )
  }

  if (isResume && (loadError || !election)) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-3">
        <Alert variant="error" title="No se pudo cargar la elección">
          {loadError ? loadErrorMessage(loadError) : ''}
        </Alert>
        <Button variant="secondary" onClick={reload}>
          Reintentar
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <ElectionWizardStepper
        steps={ELECTION_WIZARD_STEPS}
        currentIndex={currentStep}
      />

      <p role="status" aria-live="polite" className="sr-only">
        Paso {currentStep + 1} de {ELECTION_WIZARD_STEPS.length}: {step.title}
      </p>

      {!isEditable && election && (
        <Alert
          variant="warning"
          role="status"
          title="Elección no editable desde el wizard"
        >
          Esta elección está en estado{' '}
          {ELECTION_STATUS_LABELS[election.currentStatus]}. Solo las elecciones
          pendientes o creadas pueden editarse desde el wizard.
        </Alert>
      )}

      <form
        id="election-wizard-form"
        className="space-y-4"
        noValidate
        onSubmit={submitToAdvance}
      >
        <div className="space-y-1">
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-xl font-semibold text-neutral-900 focus-visible:outline-none"
          >
            {step.title}
          </h2>
          <p className="text-sm text-neutral-600">{step.description}</p>
        </div>

        {isBasicInfo ? (
          <ElectionBasicInfoStep form={form} disabled={!isEditable} />
        ) : isCandidacies && targetId ? (
          <ElectionCandidaciesStep
            electionId={targetId}
            disabled={!isEditable}
            initialCandidacies={isResume ? election?.candidacies : undefined}
          />
        ) : isCandidacies ? (
          <Alert variant="error" title="Elección no identificada">
            No se pudo identificar la elección. Vuelve a la lista de elecciones
            y reanuda la creación.
          </Alert>
        ) : isElectoralRoll && targetId ? (
          <ElectionElectoralRollStep
            electionId={targetId}
            disabled={!isEditable}
            onImportSuccess={() => setElectoralRollImported(true)}
          />
        ) : isElectoralRoll ? (
          <Alert variant="error" title="Elección no identificada">
            No se pudo identificar la elección. Vuelve a la lista de elecciones
            y reanuda la creación.
          </Alert>
        ) : (
          <Alert variant="error" title="Paso no disponible">
            Este paso no está disponible.
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-2 border-t border-neutral-200 pt-4 sm:flex sm:items-center sm:justify-between">
          <Button
            variant="secondary"
            icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            disabled={currentStep === BASIC_INFO_STEP_INDEX || isSaving}
            onClick={() => goToStep(currentStep - 1)}
          >
            Atrás
          </Button>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {(isBasicInfo || isCandidacies) && (
              <Button
                variant="ghost"
                disabled={isSaving || !isEditable}
                onClick={() => void submitToSaveAndExit()}
              >
                Guardar y salir
              </Button>
            )}
            {isBasicInfo ? (
              <Button
                type="submit"
                variant="primary"
                icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                isLoading={isSaving}
                loadingText="Guardando…"
                disabled={!isEditable}
              >
                Siguiente
              </Button>
            ) : isCandidacies ? (
              <Button
                type="button"
                variant="primary"
                icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                disabled={!isEditable}
                onClick={() => goToStep(currentStep + 1)}
              >
                Siguiente
              </Button>
            ) : isElectoralRoll ? (
              <Button
                type="button"
                variant="primary"
                icon={<Check className="h-4 w-4" aria-hidden="true" />}
                disabled={!isEditable || !canFinishElectoralRoll}
                onClick={finishWizard}
              >
                Finalizar
              </Button>
            ) : (
              <Button
                variant="primary"
                icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                disabled
              >
                Siguiente
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}

export type { ElectionWizardProps }
