import { SkeletonTable } from './Skeleton'
import EmptyState from './EmptyState'

/**
 * Standard async UI wrapper (task 2108): shows a loading skeleton, a
 * user-friendly error state with a Retry button, or an empty state — otherwise
 * renders children. Keeps loading/empty/error handling consistent across pages.
 */
export default function AsyncBoundary({
  loading,
  error,
  isEmpty = false,
  onRetry,
  skeleton,
  empty,
  children,
}) {
  if (loading) {
    return <div aria-busy="true" aria-live="polite">{skeleton ?? <SkeletonTable />}</div>
  }
  if (error) {
    return (
      <EmptyState
        icon="⚠️"
        title="Couldn't load this data"
        message={error}
        action={onRetry && (
          <button className="btn-save" onClick={onRetry}>Retry</button>
        )}
      />
    )
  }
  if (isEmpty) {
    return empty ?? <EmptyState title="Nothing here yet" message="No data to show." />
  }
  return children
}
