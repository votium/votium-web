import { useCallback } from 'react'
import { notify } from '@/shared/components/ui'
import { CERTIFICATE_FILE_PREFIX } from '@/shared/config/constants'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import type { ApiError } from '@/shared/types/api.types'
import { triggerBrowserDownload } from '@/shared/utils/download'
import { generateParticipationCertificatePng } from '../lib/certificate'
import { getParticipationCertificate } from '../services/certificate.service'

const NO_VOTE_MESSAGE = 'No encontramos un voto registrado para esta elección.'
const PROCESSING_MESSAGE =
  'Aún estamos confirmando tu participación. Inténtalo de nuevo en unos minutos.'
const GENERIC_MESSAGE = 'No pudimos generar el certificado. Inténtalo de nuevo.'

function handleError(error: ApiError): void {
  // 401 is handled by the global interceptor (session cleanup + redirect).
  if (error.status === 401) return
  if (error.status === 403 || error.status === 404) {
    notify.error(NO_VOTE_MESSAGE)
    return
  }
  if (error.status === 409) {
    notify.error(PROCESSING_MESSAGE)
    return
  }
  notify.error(GENERIC_MESSAGE)
}

export function useCertificateDownload(
  electionId: string,
  onDownloaded?: () => void,
) {
  // Returns void on purpose: certificate data is never kept in hook state.
  const action = useCallback(async (): Promise<void> => {
    const certificate = await getParticipationCertificate(electionId)
    const png = await generateParticipationCertificatePng(certificate)
    triggerBrowserDownload(
      png,
      `${CERTIFICATE_FILE_PREFIX}-${certificate.voterCode}.png`,
    )
    onDownloaded?.()
  }, [electionId, onDownloaded])

  const { run, isLoading } = useAsyncAction(action, { onError: handleError })

  const downloadCertificate = useCallback(async (): Promise<void> => {
    await run()
  }, [run])

  return { downloadCertificate, isGenerating: isLoading }
}
