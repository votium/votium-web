import { useId } from 'react'
import { Award } from 'lucide-react'
import { MyCertificatesView } from '@/modules/voting/components'
import { usePage } from '@/shared/hooks/usePage'

export function ElectorCertificatesPage() {
  const titleId = useId()
  usePage('Mis certificados')

  return (
    <section aria-labelledby={titleId} className="space-y-8">
      <header className="border-primary-500/10 from-primary-50 relative overflow-hidden rounded-2xl border bg-gradient-to-br via-white to-white px-5 py-6 sm:px-7 sm:py-8">
        <div
          aria-hidden="true"
          className="bg-primary-500/[0.04] pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full blur-2xl"
        />
        <div
          aria-hidden="true"
          className="text-primary-500/10 pointer-events-none absolute right-5 bottom-4 hidden select-none md:flex"
        >
          <Award className="h-20 w-20" strokeWidth={1.25} />
        </div>

        <div className="relative min-w-0">
          <span className="border-primary-500/10 bg-primary-50 text-primary-600 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.16em] uppercase">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            Constancias
          </span>
          <h1
            id={titleId}
            className="text-primary-700 mt-4 text-[30px] leading-[1.1] font-bold tracking-[-0.02em] sm:text-[32px]"
          >
            Tus certificados electorales
          </h1>
          <p className="mt-3 max-w-[62ch] text-sm leading-6 text-neutral-600 sm:text-[15px]">
            Consulta y verifica las constancias de tu participación electoral.
          </p>
        </div>
      </header>

      <MyCertificatesView />
    </section>
  )
}
