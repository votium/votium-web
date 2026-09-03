import { useParams } from 'react-router-dom'
import { PagePlaceholder } from '@/shared/components/PagePlaceholder'

export function VoterElectionPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <PagePlaceholder
      title="Election detail"
      description={`Voter view of election ${id}.`}
    />
  )
}
