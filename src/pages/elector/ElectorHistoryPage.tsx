import { useId } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, CheckCircle2, Vote } from 'lucide-react'
import { ElectorElectionsView } from '@/modules/elections'
import { Alert } from '@/shared/components/ui'
import { ROUTES } from '@/shared/config/constants'
import { useAuth } from '@/shared/hooks/useAuth'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorHistoryPage() {
  const { user } = useAuth()
  const titleId = useId()
  usePage('Mis elecciones')

  return (
    <section aria-labelledby={titleId} className="space-y-8">
      <header className="border-primary-500/10 from-primary-50 relative overflow-hidden rounded-2xl border bg-gradient-to-br via-white to-white px-5 py-6 sm:px-7 sm:py-8">
        <div
          aria-hidden="true"
          className="bg-primary-500/[0.04] pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full blur-2xl"
        />
        <div
          aria-hidden="true"
          className="text-primary-500/10 pointer-events-none absolute right-5 bottom-4 hidden items-start gap-1 select-none md:flex"
        >
          <Vote className="h-20 w-20" strokeWidth={1.25} />
          <CheckCircle2
            className="text-primary-500/15 h-7 w-7 -translate-y-3"
            strokeWidth={1.5}
          />
        </div>

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <span className="border-primary-500/10 bg-primary-50 text-primary-600 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.16em] uppercase">
              <Vote className="h-3.5 w-3.5" aria-hidden="true" />
              Centro electoral
            </span>
            <h1
              id={titleId}
              className="text-primary-700 mt-4 text-[30px] leading-[1.1] font-bold tracking-[-0.02em] sm:text-[32px]"
            >
              Tus elecciones, <span className="text-primary-500">tu voz</span>
            </h1>
            <p className="mt-3 max-w-[62ch] text-sm leading-6 text-neutral-600 sm:text-[15px]">
              Explora los procesos electorales de tu comunidad universitaria,
              participa activamente y mantente al tanto de cada elección. Tu
              participación es fundamental para construir el futuro de tu
              comunidad.
            </p>
          </div>

          <Link
            to={ROUTES.protected.elector.guide}
            className="focus-visible:ring-primary-500 text-primary-600 hover:border-primary-500/20 hover:bg-primary-50 inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:ml-auto"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Guía de usuario
          </Link>
        </div>
      </header>

      {user ? (
        <ElectorElectionsView key={user.id} electorId={user.id} />
      ) : (
        <Alert variant="error" title="No se pudieron cargar tus elecciones">
          No se pudo identificar al votante autenticado. Vuelve a iniciar sesión
          e inténtalo de nuevo.
        </Alert>
      )}
    </section>
  )
}
