import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  /**
   * For plain items, the link target. For groups, the base path used to detect
   * whether the group or one of its children is the active section.
   */
  to: string
  icon?: LucideIcon
  exact?: boolean
  available?: boolean
  /** Rendered as a non-interactive entry: no link, no focus, no `aria-current`. */
  disabled?: boolean
  /** Short explanation shown next to a disabled item. */
  hint?: string
  /** Nested items. Turns the entry into a disclosure group. */
  children?: NavItem[]
}
