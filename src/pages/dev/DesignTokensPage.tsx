function Swatch({ name, className }: { name: string; className: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`h-16 w-16 rounded-md ${className}`} />
      <span className="text-sm font-medium text-neutral-700">{name}</span>
    </div>
  )
}

export default function DesignTokensPage() {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-primary-500 text-lg font-semibold">Votium</span>
          <nav className="flex items-center gap-6 text-sm font-medium text-neutral-600">
            <a href="#" className="text-primary-500">
              Colors
            </a>
            <a href="#" className="hover:text-primary-500">
              Typography
            </a>
            <a href="#" className="hover:text-primary-500">
              Components
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-6 py-12">
        <section>
          <h1 className="text-4xl font-bold text-neutral-900">Design tokens</h1>
          <p className="mt-2 text-lg text-neutral-600">
            Examples of the tokens defined in the Votium design system.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">
            Primary color —{' '}
            <code className="bg-primary-50 text-primary-700 rounded px-1.5">
              #1E3A5F
            </code>
          </h2>
          <div className="flex flex-wrap gap-4">
            <Swatch name="50" className="bg-primary-50" />
            <Swatch name="100" className="bg-primary-100" />
            <Swatch name="200" className="bg-primary-200" />
            <Swatch name="300" className="bg-primary-300" />
            <Swatch name="400" className="bg-primary-400" />
            <Swatch name="500" className="bg-primary-500" />
            <Swatch name="600" className="bg-primary-600" />
            <Swatch name="700" className="bg-primary-700" />
            <Swatch name="800" className="bg-primary-800" />
            <Swatch name="900" className="bg-primary-900" />
            <Swatch name="950" className="bg-primary-950" />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">
            Accent color —{' '}
            <code className="bg-accent-50 text-accent-700 rounded px-1.5">
              #C65D2E
            </code>
          </h2>
          <div className="flex flex-wrap gap-4">
            <Swatch name="50" className="bg-accent-50" />
            <Swatch name="100" className="bg-accent-100" />
            <Swatch name="200" className="bg-accent-200" />
            <Swatch name="300" className="bg-accent-300" />
            <Swatch name="400" className="bg-accent-400" />
            <Swatch name="500" className="bg-accent-500" />
            <Swatch name="600" className="bg-accent-600" />
            <Swatch name="700" className="bg-accent-700" />
            <Swatch name="800" className="bg-accent-800" />
            <Swatch name="900" className="bg-accent-900" />
            <Swatch name="950" className="bg-accent-950" />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">
            Neutral colors
          </h2>
          <div className="flex flex-wrap gap-4">
            <Swatch
              name="50"
              className="border border-neutral-200 bg-neutral-50"
            />
            <Swatch
              name="100"
              className="border border-neutral-200 bg-neutral-100"
            />
            <Swatch name="200" className="bg-neutral-200" />
            <Swatch name="300" className="bg-neutral-300" />
            <Swatch name="400" className="bg-neutral-400" />
            <Swatch name="500" className="bg-neutral-500" />
            <Swatch name="600" className="bg-neutral-600" />
            <Swatch name="700" className="bg-neutral-700" />
            <Swatch name="800" className="bg-neutral-800" />
            <Swatch name="900" className="bg-neutral-900" />
            <Swatch name="950" className="bg-neutral-950" />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">
            Semantic colors
          </h2>
          <div className="flex flex-wrap gap-4">
            <Swatch name="success-500" className="bg-success-500" />
            <Swatch name="error-500" className="bg-error-500" />
            <Swatch name="warning-500" className="bg-warning-500" />
            <Swatch name="info-500" className="bg-info-500" />
          </div>
          <div className="space-y-3 pt-2">
            <div className="bg-success-50 text-success-700 rounded-md p-4">
              Success operation
            </div>
            <div className="bg-error-50 text-error-700 rounded-md p-4">
              Error message
            </div>
            <div className="bg-warning-50 text-warning-700 rounded-md p-4">
              Warning message
            </div>
            <div className="bg-info-50 text-info-700 rounded-md p-4">
              Informational message
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">
            Typography
          </h2>
          <div className="space-y-3">
            <p className="font-sans text-4xl font-bold text-neutral-900">
              Display
            </p>
            <p className="text-3xl font-bold text-neutral-900">Heading 1</p>
            <p className="text-2xl font-semibold text-neutral-900">Heading 2</p>
            <p className="text-xl font-semibold text-neutral-900">Heading 3</p>
            <p className="text-lg text-neutral-800">Body Large</p>
            <p className="text-base text-neutral-800">Body</p>
            <p className="text-sm text-neutral-600">Body Small</p>
            <p className="text-xs text-neutral-500">Caption</p>
          </div>
          <p className="pt-2 text-neutral-600">
            All text uses the{' '}
            <span className="font-semibold text-neutral-900">Inter</span> font
            family (
            <code className="rounded bg-neutral-100 px-1.5">font-sans</code>).
          </p>
          <p className="text-neutral-700 tabular-nums">
            Numeric data: 1,234,567 — 42 — 98.6
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">Radii</h2>
          <div className="flex flex-wrap items-end gap-4">
            <Swatch
              name="sm"
              className="bg-primary-200 [border-radius:4px] bg-none"
            />
            <Swatch
              name="md"
              className="bg-primary-300 [border-radius:8px] bg-none"
            />
            <Swatch
              name="lg"
              className="bg-primary-400 [border-radius:12px] bg-none"
            />
            <Swatch name="full" className="bg-accent-400 rounded-full" />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">Buttons</h2>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              className="bg-primary-500 hover:bg-primary-600 rounded-md px-4 py-2 font-medium text-white"
            >
              Primary
            </button>
            <button
              type="button"
              className="bg-accent-500 hover:bg-accent-600 rounded-md px-4 py-2 font-medium text-white"
            >
              Accent
            </button>
            <button
              type="button"
              className="rounded-md bg-neutral-100 px-4 py-2 font-medium text-neutral-800 hover:bg-neutral-200"
            >
              Secondary
            </button>
            <button
              type="button"
              className="hover:border-primary-400 hover:text-primary-500 rounded-md border border-neutral-300 px-4 py-2 font-medium text-neutral-800"
            >
              Tertiary
            </button>
            <button
              type="button"
              className="bg-error-500 hover:bg-error-600 rounded-md px-4 py-2 font-medium text-white"
            >
              Destructive
            </button>
            <button
              type="button"
              disabled
              className="cursor-not-allowed rounded-md bg-neutral-200 px-4 py-2 font-medium text-neutral-400"
            >
              Disabled
            </button>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">
            Badges & states
          </h2>
          <div className="flex flex-wrap gap-4">
            <span className="bg-primary-50 text-primary-700 rounded-full px-3 py-1 text-sm font-medium">
              Created
            </span>
            <span className="bg-warning-50 text-warning-700 rounded-full px-3 py-1 text-sm font-medium">
              Pending
            </span>
            <span className="bg-success-50 text-success-700 rounded-full px-3 py-1 text-sm font-medium">
              Active
            </span>
            <span className="rounded-full bg-neutral-100 px-3 py-1 text-sm font-medium text-neutral-600">
              Closed
            </span>
            <span className="bg-accent-50 text-accent-700 rounded-full px-3 py-1 text-sm font-medium">
              Published
            </span>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">Elevation</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="rounded-lg border border-neutral-200 bg-white p-6">
              <p className="font-medium text-neutral-900">Card (border)</p>
              <p className="text-sm text-neutral-600">
                Default surface with border, no shadow.
              </p>
            </div>
            <div className="rounded-lg bg-white p-6 shadow-md">
              <p className="font-medium text-neutral-900">Card (shadow-md)</p>
              <p className="text-sm text-neutral-600">
                Elevated surface for modals and menus.
              </p>
            </div>
            <div className="rounded-lg bg-white p-6 shadow-lg">
              <p className="font-medium text-neutral-900">Card (shadow-lg)</p>
              <p className="text-sm text-neutral-600">
                Strong elevation for overlays.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-neutral-900">Table</h2>
          <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Candidate</th>
                  <th className="px-4 py-3 font-semibold">Party</th>
                  <th className="px-4 py-3 text-right font-semibold">Votes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                <tr className="hover:bg-neutral-50">
                  <td className="px-4 py-3 font-medium text-neutral-900">
                    Alice Martin
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    Progressive Union
                  </td>
                  <td className="px-4 py-3 text-right text-neutral-900 tabular-nums">
                    12,483
                  </td>
                </tr>
                <tr className="hover:bg-neutral-50">
                  <td className="px-4 py-3 font-medium text-neutral-900">
                    Bruno Silva
                  </td>
                  <td className="px-4 py-3 text-neutral-600">Civic Front</td>
                  <td className="px-4 py-3 text-right text-neutral-900 tabular-nums">
                    9,201
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-6 text-sm text-neutral-500">
          Votium — design system tokens
        </div>
      </footer>
    </div>
  )
}
