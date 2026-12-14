'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Send, X } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import type { PublicFreelancerProfile } from '@/lib/freelancers/schema';
import { useAuth } from '@/components/auth/AuthProvider';

interface SendBriefModalProps {
  freelancer: PublicFreelancerProfile;
  snapshotId: string | null;
  onClose: () => void;
}

export function SendBriefModal({
  freelancer,
  snapshotId,
  onClose,
}: SendBriefModalProps) {
  const router = useRouter();
  const { user, loading, authFetch } = useAuth();
  const isGuest = !user || user.guest;
  const returnPath = '/freelancers' + (snapshotId ? '?snapshot=' + encodeURIComponent(snapshotId) : '');

  const draftKey = 'rhea-send-brief-draft:' + (snapshotId ?? 'none') + ':' + freelancer.userId;
  const [note, setNote] = useState(() => {
    if (typeof window === 'undefined') return '';
    return window.sessionStorage.getItem(draftKey) ?? '';
  });
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || isGuest || user?.role !== 'client' || user.id === freelancer.userId || !consent || !snapshotId || sending) return;
    setSending(true);
    setError(null);
    let response: Response;
    try {
      response = await authFetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          freelancerUserId: freelancer.userId,
          snapshotId,
          note,
          consentConfirmed: true,
        }),
      });
    } catch {
      setError('Network error sending brief.');
      setSending(false);
      return;
    }

    let data: {
      ok?: boolean;
      conversation?: { id: string };
      error?: string;
      message?: string;
    } = {};
    try {
      data = await response.json();
    } catch {
      // Non-JSON server errors are reported from the HTTP status below.
    }
    if (!response.ok || !data.ok || !data.conversation) {
      setError(
        data.message ??
          data.error ??
          (response.status >= 500
            ? 'The server could not send your brief. Please try again.'
            : 'Could not send brief.'),
      );
      setSending(false);
      return;
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(draftKey);
    }
    router.push(`/inbox/${data.conversation.id}`);
    setSending(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Send brief to ${freelancer.displayName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/45 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-forest/20 bg-cream p-5 text-xs text-forestDeep shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">
            Send brief to {freelancer.displayName}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded p-1 hover:bg-creamSoft cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="rounded-xl border border-forest/15 bg-white p-3 space-y-1">
          <p className="font-semibold">What is shared</p>
          <p className="text-forestDeep/80">
            Your confirmed brief snapshot, scope summary, and visual direction.
          </p>
        </div>

        {loading ? (
          <p role="status">Checking your session…</p>
        ) : isGuest ? (
          <div className="space-y-3">
            <p className="text-forestDeep/85">
              {user?.guest
                ? 'Create an account to send your brief and chat with freelancers. Your message draft is kept.'
                : 'Your signed-in account could not be verified. Please sign in again before sending this brief.'}
            </p>
            <textarea
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (typeof window !== 'undefined') {
                  window.sessionStorage.setItem(draftKey, e.target.value);
                }
              }}
              placeholder="Optional note for the freelancer..."
              className="w-full rounded-xl border border-forest/20 bg-white p-2.5 text-xs"
            />
            <div className="flex flex-wrap justify-end gap-2">
              {user?.guest ? (
                <Link
                  href={`/register?next=${encodeURIComponent(returnPath)}`}
                  className="inline-flex min-h-9 items-center rounded-xl bg-forest px-4 py-1.5 text-xs font-semibold text-cream"
                >
                  Create an account
                </Link>
              ) : null}
              <Link href={`/login?next=${encodeURIComponent(returnPath)}`} className="inline-flex items-center underline">Sign in instead</Link>
              <Button
                variant="secondary"
                className="min-h-9! px-3! py-1.5! text-xs!"
                onClick={onClose}
              >
                Close
              </Button>
            </div>
          </div>
        ) : user.role !== 'client' || user.id === freelancer.userId ? (
          <p role="alert">Use a separate client account to send a brief to a freelancer.</p>
        ) : !snapshotId ? (
          <div className="space-y-3">
            <p className="text-[#B8432F]">
              Save a brief snapshot from the Brief step first before sending it.
            </p>
            <div className="flex justify-end">
              <Link
                href="/workspace"
                className="inline-flex min-h-9 items-center rounded-xl bg-forest px-4 py-1.5 text-xs font-semibold text-cream"
              >
                Go to Brief
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
            <label className="block space-y-1">
              <span className="font-medium">Note (optional)</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  window.sessionStorage.setItem(draftKey, e.target.value);
                }}
                placeholder="Anything helpful to share alongside your brief..."
                className="w-full rounded-xl border border-forest/20 bg-white p-2.5 text-xs"
              />
            </label>

            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                required
              />
              <span>
                I understand this shares my immutable brief snapshot with{' '}
                {freelancer.displayName}.
              </span>
            </label>

            {error ? (
              <p role="alert" className="font-medium text-[#B8432F]">
                {error}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                className="min-h-9! px-3! py-1.5! text-xs!"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={!consent || sending}
                className="min-h-9! px-4! py-1.5! text-xs!"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {sending ? 'Sending...' : 'Send my brief'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
