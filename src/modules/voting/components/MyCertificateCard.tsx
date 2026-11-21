import { Badge, Card, CardContent, CardHeader } from '@/shared/components/ui'
import {
  formatBogotaDateTime,
  formatVerificationCode,
} from '../lib/certificate/certificate-text'
import type { MyCertificateItem } from '../types/voting.types'
import { DownloadCertificateButton } from './DownloadCertificateButton'

interface MyCertificateCardProps {
  certificate: MyCertificateItem
  onGenerated?: () => void
}

function formatDateTime(iso: string): string {
  const { date, time } = formatBogotaDateTime(iso)
  return `${date} · ${time}`
}

export function MyCertificateCard({
  certificate,
  onGenerated,
}: MyCertificateCardProps) {
  const isAvailable = certificate.status === 'AVAILABLE'

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="gap-2">
        {/* Not CardTitle (h3) to avoid skipping heading levels after the h1. */}
        <p className="line-clamp-2 text-base font-semibold break-words text-neutral-900">
          {certificate.electionName}
        </p>
        <Badge
          variant={isAvailable ? 'success' : 'warning'}
          size="sm"
          className="self-start"
        >
          {isAvailable ? 'Certificado disponible' : 'Confirmando participación'}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-xs font-medium text-neutral-500">
              Fecha de la elección
            </dt>
            <dd className="mt-0.5 text-neutral-900">
              {formatDateTime(certificate.votingDate)}
            </dd>
          </div>
          {certificate.issuedAt && (
            <div>
              <dt className="text-xs font-medium text-neutral-500">
                Emitido el
              </dt>
              <dd className="mt-0.5 text-neutral-900">
                {formatDateTime(certificate.issuedAt)}
              </dd>
            </div>
          )}
          {certificate.verificationCode && (
            <div>
              <dt className="text-xs font-medium text-neutral-500">
                Código de verificación
              </dt>
              <dd className="text-primary-600 mt-0.5 font-mono text-xs leading-5 break-all tabular-nums">
                {formatVerificationCode(certificate.verificationCode).join(' ')}
              </dd>
            </div>
          )}
        </dl>
        {isAvailable ? (
          <div className="mt-auto">
            <DownloadCertificateButton
              electionId={certificate.electionId}
              onDownloaded={
                certificate.verificationCode ? undefined : onGenerated
              }
            />
          </div>
        ) : (
          <p className="mt-auto text-sm leading-6 text-neutral-600">
            Podrás descargarlo cuando termine la confirmación. Esto puede tardar
            unos minutos.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export type { MyCertificateCardProps }
