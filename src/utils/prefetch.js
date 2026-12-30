// Route prefetch-on-intent (#2782).
//
// Status: denick's routes are NOT code-split today (App.jsx uses no React.lazy),
// so every page's JS is already in the main bundle and there is nothing to
// prefetch at runtime — `prefetchRoute` is intentionally a safe no-op.
//
// This module exists so that when routes are migrated to React.lazy + dynamic
// import(), prefetching on hover/focus is a one-line change: register each
// route's import() factory below and the hooks start warming the chunk on
// intent. Until then these helpers add the event wiring without side effects.

import { useCallback } from 'react'

// Map of route path -> () => import('...') once routes are code-split.
// Empty today because nothing is lazy; populate alongside App.jsx lazy() work.
const ROUTE_LOADERS = Object.create(null)

const warmed = new Set()

// Warm the chunk for a route path, at most once. No-op when the route has no
// registered dynamic loader (the current state for all routes).
export function prefetchRoute(path) {
  if (!path || warmed.has(path)) return
  const loader = ROUTE_LOADERS[path]
  if (typeof loader !== 'function') return // not code-split yet → nothing to do
  warmed.add(path)
  // Fire and forget; failures are harmless (the real nav will retry).
  Promise.resolve().then(loader).catch(() => warmed.delete(path))
}

// Register a dynamic import loader for a route (call during lazy() migration).
export function registerRouteLoader(path, loader) {
  if (path && typeof loader === 'function') ROUTE_LOADERS[path] = loader
}

// Hook returning hover/focus handlers that prefetch a route on intent.
// Spread onto <Link {...usePrefetchHandlers(to)} /> — a no-op until routes
// are code-split, so it's safe to adopt now.
export function usePrefetchHandlers(path) {
  const onIntent = useCallback(() => prefetchRoute(path), [path])
  return { onMouseEnter: onIntent, onFocus: onIntent, onTouchStart: onIntent }
}
