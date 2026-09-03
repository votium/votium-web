import { useParams } from 'react-router-dom'
import { PagePlaceholder } from '@/shared/components/PagePlaceholder'

export function ElectionEditPage() {
  const { id } = useParams<{ id: string }>()
  return (
    <PagePlaceholder
      title="Edit election"
      description={`Editing election ${id}.`}
    />
  )
}
