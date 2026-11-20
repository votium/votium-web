import { Badge, Card, CardContent, CardHeader } from '@/shared/components/ui'
import {
  formatBogotaDateTime,
  formatVerificationCode,
} from '../lib/certificate/certificate-text'
import type { MyCertificateItem } from '../types/voting.types'

interface MyCertificateCardProps {
  certificate: MyCertificateItem
}

function formatDateTime(iso: string): string {
  const { date, time } = formatBogotaDateTime(iso)
  return `${date} · ${time}`
}

export function MyCertificateCard({ certificate }: MyCertificateCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="gap-2">
        {/* Not CardTitle (h3) to avoid skipping heading levels after the h1. */}
        <p className="line-clamp-2 text-base font-semibold break-words text-neutral-900">
          {certificate.electionName}
        </p>
        <Badge variant="success" size="sm" className="self-start">
          Certificado emitido
        </Badge>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-xs font-medium text-neutral-500">
              Fecha de votación
            </dt>
            <dd className="mt-0.5 text-neutral-900">
              {formatDateTime(certificate.votingDate)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-neutral-500">Emitido el</dt>
            <dd className="mt-0.5 text-neutral-900">
              {formatDateTime(certificate.issuedAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-neutral-500">
              Código de verificación
            </dt>
            <dd className="text-primary-600 mt-0.5 font-mono text-xs leading-5 break-all tabular-nums">
              {formatVerificationCode(certificate.verificationCode).join(' ')}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}

export type { MyCertificateCardProps }
