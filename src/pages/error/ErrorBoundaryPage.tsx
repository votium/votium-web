export function ErrorBoundaryPage() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="text-error-500 text-sm font-semibold tracking-wide uppercase">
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
        className="bg-primary-500 hover:bg-primary-600 mt-8 inline-block rounded-md px-5 py-2.5 font-medium text-white"
      >
        Reload
      </button>
    </div>
  )
}
