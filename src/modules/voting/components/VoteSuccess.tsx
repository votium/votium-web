import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Badge } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'

interface VoteSuccessProps {
  electionName: string
  txId: string
}

export function VoteSuccess({ electionName, txId }: VoteSuccessProps) {
  const titleId = useId()
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section
      aria-labelledby={titleId}
      className="mx-auto w-full max-w-3xl min-w-0"
    >
      <div className="flex flex-col items-center text-center">
        <span
          aria-hidden="true"
          className="bg-success-50 text-success-600 flex h-16 w-16 items-center justify-center rounded-full"
        >
          <CheckCircle2 className="h-8 w-8" strokeWidth={1.5} />
        </span>
        <h1
          id={titleId}
          ref={titleRef}
          tabIndex={-1}
          className="mt-5 max-w-full text-2xl font-bold tracking-[-0.02em] break-words text-neutral-900 focus:outline-none sm:text-3xl"
        >
          ¡Tu voto ha sido registrado!
        </h1>
        <p className="mt-2 w-full max-w-[42rem] text-sm leading-6 text-neutral-600">
          Tu participación quedó registrada de forma segura. Gracias por
          participar.
        </p>
      </div>

      <dl className="mt-8 w-full divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="px-5 py-4 sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
          <dt className="text-xs font-medium text-neutral-500 sm:text-sm">
            Elección
          </dt>
          <dd className="mt-0.5 text-sm font-semibold break-words text-neutral-900 sm:mt-0">
            {electionName}
          </dd>
        </div>
        <div className="px-5 py-4 sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
          <dt className="text-xs font-medium text-neutral-500 sm:text-sm">
            Estado
          </dt>
          <dd className="mt-1 sm:mt-0">
            <Badge variant="success" dot>
              Participación registrada
            </Badge>
          </dd>
        </div>
        {txId && (
          <div className="px-5 py-4 sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
            <dt className="text-xs font-medium text-neutral-500 sm:text-sm">
              Comprobante
            </dt>
            <dd className="mt-1 font-mono text-xs leading-5 [overflow-wrap:anywhere] break-words text-neutral-700 sm:mt-0">
              {txId}
            </dd>
          </div>
        )}
      </dl>

      <p className="mt-6 text-center text-sm leading-6 text-neutral-600">
        Tu certificado estará disponible en "Mis certificados" cuando terminemos
        de confirmar tu participación. Esto puede tardar unos minutos.
      </p>

      <div className="mt-4 flex flex-col items-center gap-3">
        <Link
          to={ROUTES.protected.elector.history}
          className="bg-primary-500 hover:bg-primary-600 active:bg-primary-700 focus-visible:ring-ring focus-visible:ring-offset-ring-offset inline-flex h-12 w-full items-center justify-center gap-2 rounded-md px-6 text-base font-medium text-white transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:w-auto"
        >
          Volver a mis elecciones
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to={ROUTES.protected.elector.certificates}
          className="focus-visible:ring-ring focus-visible:ring-offset-ring-offset inline-flex h-12 w-full items-center justify-center gap-2 rounded-md border border-neutral-300 bg-white px-6 text-base font-medium text-neutral-800 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:bg-neutral-200 sm:w-auto"
        >
          Ir a mis certificados
        </Link>
      </div>
    </section>
  )
}

export type { VoteSuccessProps }
