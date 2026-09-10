import { useParams } from 'react-router-dom'
import { PagePlaceholder } from '@/shared/components/PagePlaceholder'

export function ElectorElectionPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <PagePlaceholder
      title="Election detail"
      description={`Elector view of election ${id}.`}
    />
  )
}
