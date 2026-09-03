import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/config/constants'

export function ManagementRecoverPage() {
  return (
    <div className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-3xl font-bold text-neutral-900">
        Management password recovery
      </h1>
      <p className="mt-2 text-neutral-600">
        Shared recovery for administrators and auditors.
      </p>
      <form className="mt-8 space-y-4" onSubmit={(e) => e.preventDefault()}>
        <label className="block text-sm font-medium text-neutral-700">
          Email
          <input
            type="email"
            className="mt-1 w-full rounded-md border border-neutral-300 px-3 py-2"
          />
        </label>
        <button
          type="submit"
          className="bg-primary-500 hover:bg-primary-600 w-full rounded-md px-4 py-2 font-medium text-white"
        >
          Send instructions
        </button>
      </form>
      <p className="mt-4 text-sm text-neutral-600">
        Remembered your password?{' '}
        <Link
          className="text-primary-500 hover:underline"
          to={ROUTES.public.managementLogin}
        >
          Back to login
        </Link>
      </p>
    </div>
  )
}
