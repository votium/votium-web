import { useParams } from 'react-router-dom'
import { PagePlaceholder } from '@/shared/components/PagePlaceholder'

export function ElectionShowPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <PagePlaceholder
      title="Election detail"
      description={`Management view of election ${id}.`}
    />
  )
}
