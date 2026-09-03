import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

export function lazyImport(
  factory: () => Promise<{ default: ComponentType }>,
): LazyExoticComponent<ComponentType> {
  return lazy(factory)
}
