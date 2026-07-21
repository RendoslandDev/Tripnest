import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getSupportTickets, resolveSupportTicket, type SupportTicketDto } from '../../api/adminWorkspace';
import { acceptSupportRequest } from '../../api/assistant';
import { useAsync } from '../../hooks/useAsync';
import AsyncBoundary from '../../components/AsyncBoundary';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import { SkeletonList } from '../../components/ui/Loading';
import { formatIsoDateFull } from '../../api/backend';

/**
 * The admin support queue.
 *
 * Two things this page previously dropped on the floor:
 *  - **Accepting.** A user asking for a human sits on a "connecting you to customer care"
 *    screen polling for someone to accept. There was no accept action anywhere in the admin
 *    UI, so that wait could never end — the only button was "Mark resolved", which closes the
 *    ticket without ever talking to the person.
 *  - **Urgency.** The server flags urgent tickets (lockout / unsafe guest), pages every admin
 *    through the emergency channel bypassing opt-outs, and sorts them to the front. The queue
 *    rendered every ticket identically, so the 15-minute promise was invisible.
 */
export default function SupportTicketsPage() {
  const state = useAsync(getSupportTickets);

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-ink">Support tickets</h1>
      <p className="mt-1 mb-6 text-sm text-muted">
        People waiting on a human. Urgent first, then oldest — accept one to start the chat.
      </p>
      <AsyncBoundary
        state={state}
        errorMessage="Failed to load support tickets."
        emptyMessage="No open tickets — nobody is waiting."
        isEmpty={(rows) => rows.length === 0}
        skeleton={<SkeletonList rows={3} />}
      >
        {(rows) => <Tickets initial={rows} />}
      </AsyncBoundary>
    </div>
  );
}

/** How long someone has been waiting, in plain words. */
function waitedFor(createdAt: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
}

function Tickets({ initial }: { initial: SupportTicketDto[] }) {
  const [rows, setRows] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const accept = async (ticketId: string) => {
    setBusyId(ticketId);
    setError(null);
    try {
      const status = await acceptSupportRequest(ticketId);
      // The row stays: accepting starts the conversation, it doesn't close the ticket.
      setRows((rs) =>
        rs.map((t) =>
          t.ticketId === ticketId
            ? {
                ...t,
                acceptedByName: status.agentName ?? 'You',
                conversationId: status.conversationId ?? t.conversationId,
              }
            : t,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept that ticket.');
    } finally {
      setBusyId(null);
    }
  };

  const resolve = async (ticketId: string) => {
    setBusyId(ticketId);
    setError(null);
    try {
      await resolveSupportTicket(ticketId);
      setRows((rs) => rs.filter((t) => t.ticketId !== ticketId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resolve that ticket.');
    } finally {
      setBusyId(null);
    }
  };

  if (rows.length === 0) return <p className="text-muted">No open tickets — nobody is waiting.</p>;

  const urgentWaiting = rows.filter((t) => t.isUrgent && !t.acceptedByName).length;

  return (
    <div className="space-y-4">
      {urgentWaiting > 0 && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <p className="text-sm font-semibold text-rose-700">
            {urgentWaiting} urgent {urgentWaiting === 1 ? 'ticket needs' : 'tickets need'} a human now
          </p>
          <p className="text-xs text-rose-600">These carry a 15-minute response promise.</p>
        </div>
      )}

      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}

      {rows.map((t) => {
        const taken = !!t.acceptedByName;
        return (
          <Card
            key={t.ticketId}
            className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center ${
              t.isUrgent && !taken ? 'border-rose-300! bg-rose-50/40' : ''
            }`}
          >
            <Avatar name={t.userName ?? 'User'} size={44} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-ink">{t.subject}</h3>
                {t.isUrgent && <Badge tone="red">Urgent</Badge>}
                {taken ? (
                  <Badge tone="blue">{t.acceptedByName} has this</Badge>
                ) : (
                  <Badge tone="amber">Waiting</Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-muted">{t.summary}</p>
              <p className="mt-2 text-xs text-muted">
                {t.userName ?? `User ${t.userId.slice(0, 8)}`}
                {t.userEmail && ` · ${t.userEmail}`} · raised {formatIsoDateFull(t.createdAt)}
                {!taken && ` · waiting ${waitedFor(t.createdAt)}`}
              </p>
              {/* Admin-only contact route, for when chat isn't getting through. */}
              {t.userPhone && (
                <p className="mt-1 text-xs">
                  <a href={`tel:${t.userPhone.replace(/\s/g, '')}`} className="font-medium text-brand">
                    {t.userPhone}
                  </a>
                  <span className="text-muted"> · admin-only</span>
                </p>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              {!taken && (
                <Button size="sm" disabled={busyId === t.ticketId} onClick={() => accept(t.ticketId)}>
                  {busyId === t.ticketId ? 'Accepting…' : 'Accept'}
                </Button>
              )}
              {t.conversationId && (
                <Link to={`/admin/messages/${t.conversationId}`} className="no-underline">
                  <Button size="sm" variant={taken ? 'primary' : 'ghost'}>Open chat</Button>
                </Link>
              )}
              <Button
                size="sm"
                variant="ghost"
                disabled={busyId === t.ticketId}
                onClick={() => resolve(t.ticketId)}
              >
                Mark resolved
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
