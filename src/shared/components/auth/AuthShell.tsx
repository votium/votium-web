import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { ShieldCheck } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { AppLogo } from '@/shared/components/AppLogo'
import { CenteredPage } from '@/shared/components/CenteredPage'
import { Badge } from '@/shared/components/ui/badge'

interface AuthShellProps {
  badge?: string
  icon?: LucideIcon
  variant?: 'light' | 'primary'
  links?: AuthShellLink[]
  children: ReactNode
}

interface AuthShellLink {
  variant?: 'text' | 'outline'
  label: string
  description?: string
  href: string
  icon?: ReactNode
}

const linkVariantClasses: Record<'text' | 'outline', string> = {
  text: 'text-primary-500 hover:underline',
  outline:
    'inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-neutral-300 bg-white text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 active:bg-neutral-200',
}

export function AuthShell({
  badge = 'Portal de gestión',
  icon: BadgeIcon = ShieldCheck,
  variant = 'light',
  links = [],
  children,
}: AuthShellProps) {
  const isPrimary = variant === 'primary'

  return (
    <CenteredPage
      backgroundClassName={
        isPrimary
          ? 'bg-gradient-to-b from-primary-600 via-primary-500 to-primary-400'
          : undefined
      }
    >
      <div className="flex flex-col items-center">
        <div
          className={cn(
            'flex h-20 w-20 items-center justify-center rounded-full shadow-md ring-1',
            isPrimary
              ? 'bg-white/15 ring-white/30'
              : 'bg-primary-50 ring-neutral-200',
          )}
        >
          <AppLogo variant="login" className="h-12 w-auto" />
        </div>
        {badge && (
          <Badge
            variant="primary"
            icon={<BadgeIcon />}
            size="md"
            className="mt-5"
          >
            {badge}
          </Badge>
        )}
        <div className="mt-5 w-full rounded-lg border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
          {children}
        </div>
        {links.length > 0 && (
          <nav aria-label="Enlaces" className="mt-6 flex w-full flex-col gap-4">
            {links.map((link) => {
              const variantName = link.variant ?? 'text'
              return (
                <div
                  key={link.href}
                  className={
                    variantName === 'outline'
                      ? 'flex flex-col gap-1.5'
                      : 'flex flex-wrap items-center justify-center gap-1.5'
                  }
                >
                  {variantName === 'outline' ? (
                    <Link
                      to={link.href}
                      className={cn(
                        linkVariantClasses.outline,
                        'focus-visible:ring-primary-500 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
                      )}
                    >
                      {link.icon && <span aria-hidden="true">{link.icon}</span>}
                      {link.label}
                    </Link>
                  ) : (
                    <>
                      {link.description && (
                        <span
                          className={cn(
                            isPrimary ? 'text-primary-100' : 'text-neutral-600',
                          )}
                        >
                          {link.description}
                        </span>
                      )}
                      <Link
                        to={link.href}
                        className={cn(
                          isPrimary
                            ? 'text-primary-100 hover:underline'
                            : linkVariantClasses.text,
                          'focus-visible:ring-primary-500 rounded-sm px-1 py-2 font-medium focus-visible:ring-2 focus-visible:outline-none',
                        )}
                      >
                        {link.label}
                      </Link>
                    </>
                  )}
                </div>
              )
            })}
          </nav>
        )}
      </div>
    </CenteredPage>
  )
}

export type { AuthShellProps, AuthShellLink }
export type AuthShellVariant = 'light' | 'primary'
