import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, KeyboardEventHandler } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { isRouteActive } from '@/shared/utils/routes'
import type { NavItem } from './nav.types'

const linkBaseClasses =
  'focus-visible:ring-primary-500 hover:text-primary-700 flex min-h-11 items-center gap-3 rounded-md px-3 py-2 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:outline-none'
const linkActiveClasses = 'bg-primary-50 text-primary-700 font-semibold'

interface SidebarNavProps {
  nav: NavItem[]
  ariaLabel: string
  onNavigate?: () => void
}

interface NavLinkEntryProps {
  item: NavItem
  isActive: boolean
  onNavigate?: () => void
  onKeyDown?: KeyboardEventHandler<HTMLAnchorElement>
}

function NavLinkEntry({
  item,
  isActive,
  onNavigate,
  onKeyDown,
}: NavLinkEntryProps) {
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      onKeyDown={onKeyDown}
      aria-current={isActive ? 'page' : undefined}
      className={cn(linkBaseClasses, isActive && linkActiveClasses)}
    >
      {item.icon && (
        <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      )}
      {item.label}
    </Link>
  )
}

function NavDisabledEntry({ item }: { item: NavItem }) {
  return (
    <span
      aria-disabled="true"
      className={cn(
        linkBaseClasses,
        'cursor-not-allowed text-neutral-400 hover:bg-transparent hover:text-neutral-400',
      )}
    >
      {item.icon && (
        <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      )}
      <span className="min-w-0 flex-1">{item.label}</span>
      {item.hint && (
        <span className="shrink-0 text-xs font-normal text-neutral-500">
          {item.hint}
        </span>
      )}
    </span>
  )
}

interface SidebarNavGroupProps {
  item: NavItem
  isGroupActive: boolean
  pathname: string
  onNavigate?: () => void
}

function SidebarNavGroup({
  item,
  isGroupActive,
  pathname,
  onNavigate,
}: SidebarNavGroupProps) {
  const panelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLUListElement>(null)
  const focusPanelOnOpen = useRef(false)
  const [open, setOpen] = useState(isGroupActive)
  const [wasGroupActive, setWasGroupActive] = useState(isGroupActive)

  if (isGroupActive !== wasGroupActive) {
    setWasGroupActive(isGroupActive)
    if (isGroupActive) setOpen(true)
  }

  const children = (item.children ?? []).filter(
    (child) => child.available !== false,
  )

  function focusPanelLink(position: 'first' | 'last') {
    const links =
      panelRef.current?.querySelectorAll<HTMLAnchorElement>('a[href]')
    if (!links?.length) return
    if (position === 'first') links[0]?.focus()
    else links[links.length - 1]?.focus()
  }

  useEffect(() => {
    if (!open || !focusPanelOnOpen.current) return
    focusPanelOnOpen.current = false
    focusPanelLink('first')
  }, [open])

  function closeAndFocusTrigger() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    if (open) {
      focusPanelLink(event.key === 'ArrowDown' ? 'first' : 'last')
      return
    }
    focusPanelOnOpen.current = true
    setOpen(true)
  }

  function handleChildKeyDown(event: KeyboardEvent<HTMLAnchorElement>) {
    if (event.key !== 'Escape') return
    event.preventDefault()
    closeAndFocusTrigger()
  }

  return (
    <div>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          linkBaseClasses,
          'w-full',
          isGroupActive && linkActiveClasses,
        )}
      >
        {item.icon && (
          <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        )}
        <span className="min-w-0 flex-1 text-left">{item.label}</span>
        <ChevronRight
          aria-hidden="true"
          className={cn(
            'h-4 w-4 shrink-0 transition-transform duration-200',
            open && 'rotate-90',
          )}
        />
      </button>
      {open && (
        <ul
          id={panelId}
          ref={panelRef}
          className="mt-1 flex flex-col gap-1 pl-6"
        >
          {children.map((child) => (
            <li key={child.to}>
              {child.disabled ? (
                <NavDisabledEntry item={child} />
              ) : (
                <NavLinkEntry
                  item={child}
                  isActive={isRouteActive(pathname, child.to, { exact: true })}
                  onNavigate={onNavigate}
                  onKeyDown={handleChildKeyDown}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function SidebarNav({ nav, ariaLabel, onNavigate }: SidebarNavProps) {
  const location = useLocation()

  return (
    <nav
      aria-label={ariaLabel}
      className="flex shrink-0 flex-col gap-1 text-sm font-medium text-neutral-600"
    >
      {nav
        .filter((item) => item.available !== false)
        .map((item) => {
          const hasActiveChild =
            item.children?.some(
              (child) =>
                child.available !== false &&
                !child.disabled &&
                isRouteActive(location.pathname, child.to, {
                  exact: child.exact ?? true,
                }),
            ) ?? false
          const isActive =
            hasActiveChild ||
            isRouteActive(location.pathname, item.to, {
              exact: item.exact ?? false,
            })

          if (item.children && item.children.length > 0) {
            return (
              <SidebarNavGroup
                key={item.to}
                item={item}
                isGroupActive={isActive}
                pathname={location.pathname}
                onNavigate={onNavigate}
              />
            )
          }

          if (item.disabled) {
            return <NavDisabledEntry key={item.to} item={item} />
          }

          return (
            <NavLinkEntry
              key={item.to}
              item={item}
              isActive={isActive}
              onNavigate={onNavigate}
            />
          )
        })}
    </nav>
  )
}
