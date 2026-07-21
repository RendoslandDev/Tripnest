import type { ReactNode } from 'react';

/**
 * Loading, buffering and progress primitives.
 *
 * Three rules these follow, because getting them wrong is worse than a spinner:
 *  1. A skeleton mimics the SHAPE of what's coming, so the layout doesn't jump when data lands.
 *  2. Determinate progress is only shown when the number is real (see apiUploadWithProgress);
 *     otherwise use the indeterminate bar rather than inventing a percentage.
 *  3. Everything is announced to assistive tech and stops under prefers-reduced-motion.
 */

// --- skeletons ---------------------------------------------------------------

interface SkeletonProps {
  className?: string;
  /** Rounded pill (for avatars/badges) rather than the default soft corner. */
  circle?: boolean;
}

/** One shimmering block. Give it the size of the thing it stands in for. */
export function Skeleton({ className = 'h-4 w-full', circle = false }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`tn-skeleton text-ink/70 ${circle ? 'rounded-full' : 'rounded-md'} ${className}`}
    />
  );
}

/** A paragraph of skeleton lines; the last is short, like real ragged text. */
export function SkeletonText({ lines = 3, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={`h-3.5 ${i === lines - 1 ? 'w-2/5' : 'w-full'}`} />
      ))}
    </div>
  );
}

/** Card-shaped placeholder: media band, title, two lines, footer row. */
export function SkeletonCard({ media = true }: { media?: boolean }) {
  return (
    <div className="rounded-2xl border border-black/5 p-4" aria-hidden="true">
      {media && <Skeleton className="mb-4 h-36 w-full" />}
      <Skeleton className="mb-3 h-4 w-3/5" />
      <SkeletonText lines={2} />
      <div className="mt-4 flex items-center gap-3">
        <Skeleton circle className="h-8 w-8" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
  );
}

export function SkeletonList({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-black/5 p-3">
          <Skeleton circle className="h-10 w-10 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-6 w-16 shrink-0" />
        </div>
      ))}
    </div>
  );
}

/**
 * Wraps any skeleton so screen readers hear one honest "loading" message
 * instead of nothing (the blocks themselves are aria-hidden).
 */
export function LoadingRegion({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

// --- progress ----------------------------------------------------------------

interface ProgressBarProps {
  /** 0–1. Pass null/undefined when the real figure is unknown — you get an indeterminate bar. */
  ratio?: number | null;
  label?: string;
  className?: string;
}

/**
 * A determinate bar when we genuinely know the ratio, an indeterminate sweep when we don't.
 * The determinate bar keeps moving stripes so a stalled percentage on a slow link still
 * reads as "working", not "frozen".
 */
export function ProgressBar({ ratio, label, className = '' }: ProgressBarProps) {
  const determinate = typeof ratio === 'number' && Number.isFinite(ratio);
  const pct = determinate ? Math.min(100, Math.max(0, ratio * 100)) : undefined;

  return (
    <div className={className}>
      {label && (
        <div className="mb-1.5 flex items-baseline justify-between text-xs">
          <span className="text-muted">{label}</span>
          {determinate && <span className="font-medium tabular-nums text-ink">{Math.round(pct!)}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? 'Progress'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={determinate ? Math.round(pct!) : undefined}
        className="h-2 w-full overflow-hidden rounded-full bg-black/10"
      >
        {determinate ? (
          <div
            className="tn-bar-stripes h-full rounded-full bg-brand transition-[width] duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
        ) : (
          <div className="tn-bar-indeterminate h-full w-full rounded-full bg-brand" />
        )}
      </div>
    </div>
  );
}

/**
 * Circular progress — for a single headline number (a quality score, an upload
 * taking the whole screen). Determinate only; use ProgressBar when unknown.
 */
export function ProgressRing({
  ratio,
  size = 96,
  stroke = 8,
  children,
  tone = 'brand',
}: {
  ratio: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  tone?: 'brand' | 'amber' | 'rose';
}) {
  const clamped = Math.min(1, Math.max(0, ratio));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeColor = tone === 'rose' ? '#e11d48' : tone === 'amber' ? '#d97706' : 'var(--color-brand)';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-black/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.2,.7,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

// --- staged pipelines --------------------------------------------------------

export type StageState = 'pending' | 'active' | 'done' | 'failed';

export interface Stage {
  key: string;
  label: string;
  state: StageState;
  /** Shown under the label while active — e.g. "4.2 MB of 18 MB". */
  detail?: string;
}

function StageIcon({ state }: { state: StageState }) {
  if (state === 'done') {
    return (
      <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-white">
        <svg className="tn-check h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  if (state === 'failed') {
    return (
      <span className="grid h-6 w-6 place-items-center rounded-full bg-rose-600 text-white text-xs font-bold" aria-hidden="true">!</span>
    );
  }
  if (state === 'active') {
    return (
      <span className="relative grid h-6 w-6 place-items-center" aria-hidden="true">
        <span className="tn-ring absolute inset-0 rounded-full bg-brand/40" />
        <span className="h-2.5 w-2.5 rounded-full bg-brand" />
      </span>
    );
  }
  return <span className="grid h-6 w-6 place-items-center" aria-hidden="true"><span className="h-2 w-2 rounded-full bg-black/20" /></span>;
}

/**
 * A multi-step pipeline (upload → scan → process → publish).
 *
 * Worth the vertical space over a single bar when the steps have genuinely different
 * failure modes: when it stops, the user can see WHICH part stopped, and the copy can
 * say something specific instead of "something went wrong".
 */
export function StageProgress({ stages, className = '' }: { stages: Stage[]; className?: string }) {
  const active = stages.find((s) => s.state === 'active');
  return (
    <ol className={`space-y-3 ${className}`} role="status" aria-live="polite">
      <span className="sr-only">{active ? `${active.label}${active.detail ? `. ${active.detail}` : ''}` : 'Working'}</span>
      {stages.map((stage, i) => (
        <li key={stage.key} className="relative flex gap-3">
          {i < stages.length - 1 && (
            <span
              aria-hidden="true"
              className={`absolute left-3 top-6 h-[calc(100%+0.25rem)] w-px ${stage.state === 'done' ? 'bg-brand/40' : 'bg-black/10'}`}
            />
          )}
          <StageIcon state={stage.state} />
          <div className="min-w-0 flex-1 pb-1">
            <p className={`text-sm ${stage.state === 'pending' ? 'text-muted' : 'font-medium text-ink'}`}>
              {stage.label}
            </p>
            {stage.detail && stage.state !== 'pending' && (
              <p className="mt-0.5 text-xs tabular-nums text-muted">{stage.detail}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

// --- waiting on a person -----------------------------------------------------

/** Animated dots for "still here, still waiting" copy. */
export function WaitingDots() {
  return (
    <span aria-hidden="true" className="ml-0.5 inline-flex gap-0.5">
      <span className="tn-dot">.</span>
      <span className="tn-dot">.</span>
      <span className="tn-dot">.</span>
    </span>
  );
}

/**
 * Expanding rings around a centre — "we're reaching someone", not "data is loading".
 * Deliberately different from the skeletons: the wait depends on a human, so it
 * shouldn't look like a request in flight.
 */
export function ReachingPulse({ children, size = 96 }: { children?: ReactNode; size?: number }) {
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <span className="tn-ring absolute inset-0 rounded-full bg-brand/25" aria-hidden="true" />
      <span className="tn-ring tn-ring--delay-1 absolute inset-0 rounded-full bg-brand/25" aria-hidden="true" />
      <span className="tn-ring tn-ring--delay-2 absolute inset-0 rounded-full bg-brand/25" aria-hidden="true" />
      <div className="relative grid h-14 w-14 place-items-center rounded-full bg-brand text-white">{children}</div>
    </div>
  );
}
