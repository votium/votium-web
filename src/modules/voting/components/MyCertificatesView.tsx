import { Link } from 'react-router-dom'
import { Award } from 'lucide-react'
import { DataTable } from '@/shared/components/ui'
import { ERROR_MESSAGES, ROUTES } from '@/shared/config/constants'
import {
  PAGE_SIZE_OPTIONS,
  useMyCertificates,
} from '../hooks/useMyCertificates'
import type { ApiError } from '@/shared/types/api.types'
import type { MyCertificateItem } from '../types/voting.types'
import { MyCertificateCard } from './MyCertificateCard'

function certificatesErrorMessage(error: ApiError): string {
  if (error.status === 403) return ERROR_MESSAGES.certificatesRequiresElector
  return error.message
}

export function MyCertificatesView() {
  const {
    certificates,
    total,
    totalPages,
    page,
    limit,
    isLoading,
    error,
    reload,
    setPage,
    setPageSize,
  } = useMyCertificates()

  return (
    <DataTable<MyCertificateItem>
      rows={certificates}
      total={total}
      totalPages={totalPages}
      page={page}
      pageSize={limit}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
      rowKey={(certificate) => certificate.electionId}
      isLoading={isLoading}
      error={error ? certificatesErrorMessage(error) : null}
      onRetry={reload}
      itemLabel="certificados"
      labels={{
        tableLabel: 'Certificados de participación',
        loading: 'Cargando certificados…',
      }}
      renderCard={(certificate) => (
        <MyCertificateCard certificate={certificate} onGenerated={reload} />
      )}
      empty={{
        title: 'Aún no tienes certificados',
        description:
          'Si acabas de votar, tu certificado aparecerá aquí en unos minutos.',
        icon: <Award />,
        action: (
          <Link
            to={ROUTES.protected.elector.history}
            className="focus-visible:ring-ring focus-visible:ring-offset-ring-offset inline-flex h-9 items-center justify-center gap-2 rounded-md border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none active:bg-neutral-200"
          >
            Explorar elecciones
          </Link>
        ),
      }}
    />
  )
}
