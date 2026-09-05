import { CenteredPage } from '@/shared/components/CenteredPage'
import { usePage } from '@/shared/hooks/usePage'

export function ErrorBoundaryPage() {
  usePage('Something went wrong')

  return (
    <CenteredPage className="text-center">
      <p className="text-error-600 text-sm font-semibold tracking-wide uppercase">
        Error
      </p>
      <h1 className="mt-2 text-3xl font-bold text-neutral-900">
        Something went wrong
      </h1>
      <p className="mt-3 text-neutral-600">
        An unexpected error occurred. Please try again.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="focus-visible:ring-ring bg-primary-500 hover:bg-primary-600 mt-8 inline-block rounded-md px-5 py-2.5 font-medium text-white focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        Reload
      </button>
    </CenteredPage>
  )
}
