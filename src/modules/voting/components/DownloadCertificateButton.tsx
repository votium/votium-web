import { Download } from 'lucide-react'
import { Button } from '@/shared/components/ui'
import { useCertificateDownload } from '../hooks/useCertificateDownload'

interface DownloadCertificateButtonProps {
  electionId: string
}

export function DownloadCertificateButton({
  electionId,
}: DownloadCertificateButtonProps) {
  const { downloadCertificate, isGenerating } =
    useCertificateDownload(electionId)

  return (
    <Button
      variant="secondary"
      size="lg"
      icon={<Download className="h-4 w-4" />}
      isLoading={isGenerating}
      loadingText="Generando certificado…"
      disabled={isGenerating}
      aria-label="Descargar certificado de participación"
      className="w-full sm:w-auto"
      onClick={() => void downloadCertificate()}
    >
      Descargar certificado
    </Button>
  )
}

export type { DownloadCertificateButtonProps }
