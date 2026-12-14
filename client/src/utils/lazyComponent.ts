import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';

/** `React.lazy` for a module that exports its component by name (components here are never default exports). */
export function lazyComponent<K extends string, P extends object>(load: () => Promise<Record<K, ComponentType<P>>>, name: K): LazyExoticComponent<ComponentType<P>> {
  return lazy(() => load().then((module) => ({ default: module[name] })));
}
