import type { ReactNode } from 'react';
import type { AsyncState } from '../hooks/useAsync';
import { LoadingRegion, SkeletonList } from './ui/Loading';

interface AsyncBoundaryProps<T> {
  state: AsyncState<T>;
  children: (data: T) => ReactNode;
//   Return true to show the empty state instead of children.
  isEmpty?: (data: T) => boolean;
  loadingMessage?: string;
  errorMessage?: string;
  emptyMessage?: string;
  /**
   * Shape-matched placeholder to show while loading. Prefer this over the text
   * fallback: a skeleton the size of the real content stops the layout jumping
   * when data lands. Pass `false` for a bare text line (dense tables, inline bits).
   */
  skeleton?: ReactNode | false;
}

// Renders consistent loading / error / empty / data states for useAsync.
export default function AsyncBoundary<T>({
  state,
  children,
  isEmpty,
  loadingMessage = 'Loading…',
  errorMessage = 'Something went wrong.',
  emptyMessage = 'Nothing here yet.',
  skeleton,
}: AsyncBoundaryProps<T>) {
  if (state.loading) {
    if (skeleton === false) return <p className="text-muted">{loadingMessage}</p>;
    return <LoadingRegion label={loadingMessage}>{skeleton ?? <SkeletonList />}</LoadingRegion>;
  }
  if (state.error) {
    // The backend's message is usually specific ("dates not available", "not verified
    // yet") and more useful than the generic fallback, so prefer it when present.
    return (
      <p role="alert" className="text-rose-600">
        {state.error.message || errorMessage}
      </p>
    );
  }
  if (state.data === undefined) return null;
  if (isEmpty?.(state.data)) return <p className="text-muted">{emptyMessage}</p>;
  return <>{children(state.data)}</>;
}
