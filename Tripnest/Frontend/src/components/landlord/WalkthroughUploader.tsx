import { useCallback, useRef, useState } from 'react';
import Button from '../ui/Button';
import { ProgressBar, StageProgress, type Stage, type StageState } from '../ui/Loading';
import {
  uploadWalkthroughFile,
  WALKTHROUGH_VIDEO_EXTENSIONS,
  WALKTHROUGH_VIDEO_MAX_BYTES,
  type WalkthroughResponseDto,
} from '../../api/walkthroughs';
import type { UploadProgress } from '../../api/client';

/**
 * Walkthrough video upload.
 *
 * A 100 MB video over Ghanaian mobile data is a minutes-long wait, so this deliberately
 * does four things a plain spinner doesn't:
 *
 *  1. **Real bytes, not theatre.** The bar is driven by XHR upload events
 *     (`apiUploadWithProgress`), so it reflects what actually left the device. It also
 *     shows transfer rate and a time estimate derived from measured throughput.
 *  2. **Cancellable.** Anything that can take minutes must be abortable, or the only
 *     escape is closing the tab — which leaves a half-written file server-side.
 *  3. **Staged.** Checking → uploading → processing → queued for review. When it stops,
 *     the user can see *which* part stopped.
 *  4. **Validated locally first.** Extension and size are checked against the backend's
 *     allowlist before a single byte is sent, so a doomed 100 MB upload fails instantly
 *     instead of after four minutes.
 */

const MB = 1024 * 1024;
const formatBytes = (bytes: number) =>
  bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

function formatRate(bytesPerSecond: number): string {
  if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) return '';
  return bytesPerSecond >= MB
    ? `${(bytesPerSecond / MB).toFixed(1)} MB/s`
    : `${Math.round(bytesPerSecond / 1024)} KB/s`;
}

function formatRemaining(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  if (seconds < 60) return `about ${Math.ceil(seconds)}s left`;
  return `about ${Math.ceil(seconds / 60)} min left`;
}

type Phase = 'idle' | 'checking' | 'uploading' | 'processing' | 'done' | 'failed' | 'cancelled';

function stagesFor(phase: Phase, detail?: string): Stage[] {
  // Each stage's state is derived from the phase, so the pipeline can never
  // show two active steps or a completed step after a failed one.
  const order: Phase[] = ['checking', 'uploading', 'processing', 'done'];
  const index = order.indexOf(phase === 'failed' || phase === 'cancelled' ? 'uploading' : phase);

  const stateAt = (position: number): StageState => {
    if ((phase === 'failed' || phase === 'cancelled') && position === index) return 'failed';
    if (phase === 'done') return 'done';
    if (position < index) return 'done';
    if (position === index) return 'active';
    return 'pending';
  };

  return [
    { key: 'check', label: 'Checking the file', state: stateAt(0) },
    { key: 'upload', label: 'Uploading to TripNest', state: stateAt(1), detail },
    { key: 'process', label: 'Processing the video', state: stateAt(2) },
    { key: 'review', label: 'Queued for reviewer approval', state: stateAt(3) },
  ];
}

export default function WalkthroughUploader({
  propertyId,
  onUploaded,
}: {
  propertyId: string;
  onUploaded?: (walkthrough: WalkthroughResponseDto) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [rate, setRate] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const startedAt = useRef(0);

  /** Mirrors the backend's UploadValidation allowlist so a doomed upload never starts. */
  const validate = useCallback((candidate: File): string | null => {
    const ext = candidate.name.slice(candidate.name.lastIndexOf('.')).toLowerCase();
    if (!(WALKTHROUGH_VIDEO_EXTENSIONS as readonly string[]).includes(ext)) {
      return `That's a ${ext || 'file with no extension'}. Use ${WALKTHROUGH_VIDEO_EXTENSIONS.join(', ')}.`;
    }
    if (candidate.size > WALKTHROUGH_VIDEO_MAX_BYTES) {
      return `That video is ${formatBytes(candidate.size)}. The limit is ${formatBytes(WALKTHROUGH_VIDEO_MAX_BYTES)}.`;
    }
    if (candidate.size === 0) return 'That file is empty.';
    return null;
  }, []);

  function pick(candidate: File | undefined) {
    if (!candidate) return;
    const problem = validate(candidate);
    setError(problem);
    setFile(problem ? null : candidate);
    if (!problem && !title) setTitle(candidate.name.replace(/\.[^.]+$/, ''));
    setPhase('idle');
    setProgress(null);
  }

  async function start() {
    if (!file) return;
    setError(null);
    setPhase('checking');

    const problem = validate(file);
    if (problem) {
      setError(problem);
      setPhase('failed');
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    startedAt.current = Date.now();
    setPhase('uploading');

    try {
      const uploaded = await uploadWalkthroughFile(
        propertyId,
        title.trim() || file.name,
        file,
        (p) => {
          setProgress(p);
          // Throughput measured over the whole transfer — steadier than an
          // instantaneous reading, which jitters wildly on mobile networks.
          const seconds = (Date.now() - startedAt.current) / 1000;
          if (seconds > 0.5 && p.loaded > 0) {
            const bytesPerSecond = p.loaded / seconds;
            setRate(bytesPerSecond);
            setRemaining((p.total - p.loaded) / bytesPerSecond);
          }
          // The last byte leaving the device isn't the end — the server still has
          // to validate and store it, so switch to an honest "processing" stage.
          if (p.ratio !== null && p.ratio >= 1) setPhase('processing');
        },
        controller.signal,
      );
      setPhase('done');
      onUploaded?.(uploaded);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed';
      if (message.toLowerCase().includes('cancel')) {
        setPhase('cancelled');
        setError('Upload cancelled.');
      } else {
        setPhase('failed');
        setError(message);
      }
    } finally {
      abortRef.current = null;
    }
  }

  const busy = phase === 'checking' || phase === 'uploading' || phase === 'processing';
  const detail = progress
    ? `${formatBytes(progress.loaded)} of ${formatBytes(progress.total)}` +
      (rate && phase === 'uploading' ? ` · ${formatRate(rate)} · ${formatRemaining(remaining)}` : '')
    : undefined;

  return (
    <div className="rounded-2xl border border-black/5 p-5">
      <h3 className="text-base font-bold text-ink">Walkthrough video</h3>
      <p className="mb-4 text-sm text-muted">
        A reviewer approves this before the listing can go live. Up to{' '}
        {formatBytes(WALKTHROUGH_VIDEO_MAX_BYTES)}, {WALKTHROUGH_VIDEO_EXTENSIONS.join(' / ')}.
      </p>

      {!busy && phase !== 'done' && (
        <>
          <label className="block cursor-pointer rounded-xl border border-dashed border-black/15 p-6 text-center transition-colors hover:border-brand hover:bg-brand-50/40">
            <input
              type="file"
              accept={WALKTHROUGH_VIDEO_EXTENSIONS.join(',')}
              className="sr-only"
              onChange={(e) => pick(e.target.files?.[0])}
            />
            <span className="block text-sm font-medium text-ink">
              {file ? file.name : 'Choose a video'}
            </span>
            <span className="mt-1 block text-xs text-muted">
              {file ? formatBytes(file.size) : 'or drag one onto this area'}
            </span>
          </label>

          {file && (
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (e.g. Two-bed apartment, East Legon)"
              className="mt-3 w-full rounded-xl border border-black/10 p-2.5 text-sm outline-none focus:border-brand"
            />
          )}
        </>
      )}

      {(busy || phase === 'done' || phase === 'failed' || phase === 'cancelled') && (
        <div className="mt-2">
          {phase === 'uploading' && (
            <ProgressBar ratio={progress?.ratio ?? null} label="Uploading" className="mb-4" />
          )}
          <StageProgress stages={stagesFor(phase, detail)} />
        </div>
      )}

      {error && <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p>}

      {phase === 'done' && (
        <p className="mt-3 text-sm font-medium text-brand">
          Uploaded. A reviewer will check it shortly.
        </p>
      )}

      <div className="mt-4 flex gap-2">
        {!busy && phase !== 'done' && (
          <Button onClick={start} disabled={!file}>
            {phase === 'failed' || phase === 'cancelled' ? 'Try again' : 'Upload'}
          </Button>
        )}
        {busy && (
          <Button variant="ghost" onClick={() => abortRef.current?.abort()}>
            Cancel upload
          </Button>
        )}
        {phase === 'done' && (
          <Button
            variant="ghost"
            onClick={() => { setFile(null); setTitle(''); setPhase('idle'); setProgress(null); }}
          >
            Upload another
          </Button>
        )}
      </div>
    </div>
  );
}
