import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import { ReachingPulse, WaitingDots } from '../ui/Loading';
import { formatElapsed } from '../../lib/duration';
import { getSupportStatus, type SupportStatus } from '../../api/assistant';

/**
 * The wait between "I need a human" and a human arriving.
 *
 * Design intent: this is NOT a data spinner. The user is waiting on a person, so it
 * shows expanding rings (reaching out) rather than a skeleton (content arriving), and
 * it tells the truth about how long they've been waiting instead of hiding it. An
 * honest 2:14 with a visible queue beats a spinner that implies imminence.
 *
 * Polls until an agent accepts, backing off as the wait grows so a long queue doesn't
 * hammer the API: 3s for the first half-minute, then 6s, then 12s past two minutes.
 */

const POLL_FAST_MS = 3_000;
const POLL_MEDIUM_MS = 6_000;
const POLL_SLOW_MS = 12_000;

function pollInterval(elapsedSeconds: number): number {
  if (elapsedSeconds < 30) return POLL_FAST_MS;
  if (elapsedSeconds < 120) return POLL_MEDIUM_MS;
  return POLL_SLOW_MS;
}

/** Reassurance that changes as the wait grows, so it never reads as a stuck screen. */
function waitingCopy(elapsedSeconds: number): string {
  if (elapsedSeconds < 15) return 'Finding someone who can help';
  if (elapsedSeconds < 45) return 'Ringing the customer care team';
  if (elapsedSeconds < 120) return 'Everyone is with someone right now — hold on';
  return "Still holding. You can close this and we'll message you the moment someone joins";
}

export default function SupportHandoff({
  ticketId,
  conversationId,
  onAccepted,
}: {
  ticketId: string;
  /** Chat opened at queue time; the accepted status may hand back a different one. */
  conversationId?: string | null;
  onAccepted?: (status: SupportStatus) => void;
}) {
  const [status, setStatus] = useState<SupportStatus | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [failed, setFailed] = useState(false);
  // Seeded in the effect below rather than here: reading the clock during render is impure,
  // so it would drift if React re-rendered or replayed the component.
  const startedAt = useRef(0);
  const notified = useRef(false);

  // Local ticking clock so the elapsed time moves every second rather than only on poll.
  useEffect(() => {
    startedAt.current = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const accepted = status?.state === 'accepted' || status?.state === 'resolved';

  useEffect(() => {
    if (accepted) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const next = await getSupportStatus(ticketId);
        if (!active) return;
        setStatus(next);
        setFailed(false);
        // Server-side waiting time wins over our local clock — it survives a reload.
        if (next.waitingSeconds > 0) startedAt.current = Date.now() - next.waitingSeconds * 1000;
        if ((next.state === 'accepted' || next.state === 'resolved') && !notified.current) {
          notified.current = true;
          onAccepted?.(next);
          return; // stop polling; an agent is on it
        }
      } catch {
        // A dropped poll is not a failed handoff — the ticket is filed either way.
        if (active) setFailed(true);
      }
      if (active) timer = setTimeout(poll, pollInterval(Math.floor((Date.now() - startedAt.current) / 1000)));
    }

    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [ticketId, accepted, onAccepted]);

  const chatId = status?.conversationId ?? conversationId ?? null;

  if (accepted) {
    const name = status?.agentName ?? 'Customer care';
    return (
      <div className="rounded-2xl border border-brand/20 bg-brand-50 p-6 text-center">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-brand text-white">
          <svg className="tn-check h-7 w-7" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p className="text-lg font-bold text-ink">{name} joined the chat</p>
        <p className="mt-1 text-sm text-muted">
          {status?.acceptedAt
            ? `Answered in ${formatElapsed(status.waitingSeconds)}.`
            : 'They can see what you already told us.'}
        </p>
        {chatId && (
          <Link to={`/messages?conversation=${chatId}`} className="mt-4 inline-block no-underline">
            <Button>Open the chat</Button>
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-black/5 p-6 text-center" role="status" aria-live="polite">
      <div className="mx-auto mb-4 flex justify-center">
        <ReachingPulse>
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 6a2 2 0 012-2h2l2 4-2 1a12 12 0 005 5l1-2 4 2v2a2 2 0 01-2 2A14 14 0 014 6z"
              stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"
            />
          </svg>
        </ReachingPulse>
      </div>

      <p className="text-lg font-bold text-ink">
        Connecting you to customer care<WaitingDots />
      </p>
      <p className="mt-1 text-sm text-muted">{waitingCopy(elapsed)}</p>

      <p className="mt-4 text-3xl font-semibold tabular-nums text-ink" aria-label={`Waiting ${formatElapsed(elapsed)}`}>
        {formatElapsed(elapsed)}
      </p>
      <p className="text-xs text-muted">waiting</p>

      {failed && (
        <p className="mt-3 text-xs text-amber-700">
          We're having trouble checking the queue, but your request is filed — someone will still reach you.
        </p>
      )}

      {chatId && (
        <div className="mt-5 border-t border-black/5 pt-4">
          <p className="mb-2 text-xs text-muted">
            Your chat is already open. Add anything else while you wait — they'll see it when they join.
          </p>
          <Link to={`/messages?conversation=${chatId}`} className="no-underline">
            <Button variant="ghost" size="sm">Go to the chat</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
