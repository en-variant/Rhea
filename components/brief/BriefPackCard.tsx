'use client';

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Copy, ExternalLink, FileCheck2, Globe, Printer, RefreshCw, Rocket } from 'lucide-react';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';
import { Button } from '@/components/ui/AuthPrimitives';
import type { BriefSnapshotRecord, BriefSnapshotState } from '@/lib/snapshots/schema';
import { useRheaStore } from '@/lib/store';
import { activeClientProject } from '@/lib/client-projects';
import { useDesignStore } from '@/lib/studio/store';
import { authFetch } from '@/lib/authFetch';

export function BriefPackCard() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const user = useRheaStore((s) => s.user);
  const analysis = useRheaStore((s) => s.analysis);
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const answers = useRheaStore((s) => s.answers);
  const editedBriefValues = useRheaStore((s) => s.editedBriefValues);
  const designSkipped = useRheaStore((s) => s.designSkipped);
  const changeRequests = useRheaStore((s) => s.changeRequests);
  const decisionLog = useRheaStore((s) => s.boardLog);
  const designDoc = useDesignStore((s) => s.doc);

  const [snapshot, setSnapshot] = useState<BriefSnapshotRecord | null>(null);
  const [prevSnapshot, setPrevSnapshot] = useState<BriefSnapshotRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedJobId, setPublishedJobId] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [sendPhase, setSendPhase] = useState<'idle' | 'flying' | 'sent'>('idle');
  const openTimer = useRef<number | null>(null);
  const sendTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (openTimer.current !== null) window.clearTimeout(openTimer.current);
      if (sendTimer.current !== null) window.clearTimeout(sendTimer.current);
    },
    [],
  );

  const confirmedSummary = answers
    .filter((a) => a.status === 'confirmed' && a.value)
    .slice(0, 4)
    .map((a) => `${a.topicId.replace(/_/g, ' ')}: ${a.value}`)
    .join('; ');
  const deadlineAns = answers.find((a) => a.topicId === 'deadline' && a.value)?.value;

  const [jobTitle, setJobTitle] = useState(() =>
    projectType === 'branding' ? 'Brand identity & visual direction project' : 'Custom website build project',
  );
  const [jobSummary, setJobSummary] = useState(() =>
    confirmedSummary.length >= 20
      ? `Looking for a freelancer for a ${projectType} project (${confirmedSummary}).`
      : `Looking for a freelancer to help design and build a ${projectType} project based on a structured Rhea brief.`,
  );
  const [jobScope, setJobScope] = useState(() => {
    const pagesCount = designDoc?.pages?.length ?? 0;
    const base = confirmedSummary || `${projectType} brief with structured answers`;
    return pagesCount > 0 ? `${pagesCount} pages · ${base}`.slice(0, 280) : base.slice(0, 280);
  });
  const [jobTimeline, setJobTimeline] = useState(() => deadlineAns || '2-4 weeks');

  const isGuest = !user || user.guest;
  const briefKey = (user && activeClientProject(user.id)?._id) || `${projectType}:${(analysis?.text || text || 'brief').slice(0, 24)}`;

  const buildCurrentState = (): BriefSnapshotState => ({
    projectType,
    text: analysis?.text || text || 'Project request',
    analysisItems: (analysis?.items ?? []).map((i) => ({
      id: i.id,
      topicId: i.topicId,
      label: i.label,
      ...(i.quote ? { quote: i.quote } : {}),
    })),
    answers: answers as unknown as Array<Record<string, unknown>>,
    editedBriefValues,
    changeRequests: changeRequests as unknown as Array<Record<string, unknown>>,
    decisionLog: decisionLog as unknown as Array<Record<string, unknown>>,
    design: designSkipped ? null : (designDoc as unknown as Record<string, unknown>) ?? null,
  });

  const createOrUpdateSnapshot = async (): Promise<BriefSnapshotRecord | null> => {
    if (isGuest) {
      setStatusMsg('Create an account to save versioned snapshots.');
      return null;
    }
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await authFetch('/api/snapshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          briefKey,
          title: user?.business ? `${user.business} Brief` : 'Project Brief',
          isPublic: false,
          state: buildCurrentState(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        snapshot?: BriefSnapshotRecord;
        error?: string;
        message?: string;
      };
      if (!res.ok || !data.ok || !data.snapshot) {
        setStatusMsg(data.message ?? data.error ?? 'Could not save snapshot.');
        return null;
      }
      if (snapshot) {
        setPrevSnapshot(snapshot);
      }
      setSnapshot(data.snapshot);
      setStatusMsg(`Saved snapshot v${data.snapshot.version}.`);
      return data.snapshot;
    } catch {
      setStatusMsg('Network error saving snapshot.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleFindFreelancer = async (): Promise<boolean> => {
    if (isGuest) {
      router.push('/freelancers');
      return true;
    }
    const snap = snapshot && JSON.stringify(snapshot.state) === JSON.stringify(buildCurrentState()) ? snapshot : await createOrUpdateSnapshot();
    if (snap) {
      router.push(`/freelancers?snapshot=${encodeURIComponent(snap.id)}`);
      return true;
    }
    return false;
  };

  const handlePublishJob = async () => {
    if (isGuest) {
      setStatusMsg('Create an account to publish your brief to freelancers.');
      return;
    }
    setPublishing(true);
    setStatusMsg(null);
    try {
      const snap =
        snapshot && JSON.stringify(snapshot.state) === JSON.stringify(buildCurrentState())
          ? snapshot
          : await createOrUpdateSnapshot();
      if (!snap) {
        setPublishing(false);
        return;
      }
      const res = await authFetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          snapshotId: snap.id,
          title: jobTitle.trim(),
          summary: jobSummary.trim(),
          projectType,
          scope: jobScope.trim(),
          timeline: jobTimeline.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; job?: { id: string }; message?: string; error?: string };
      if (!res.ok || !data.ok || !data.job) {
        setStatusMsg(data.message ?? data.error ?? 'Could not publish brief. Ensure title (3+) and summary (20+ chars) are filled.');
      } else {
        setPublishedJobId(data.job.id);
        setPublishOpen(false);
        setStatusMsg('Published to the freelancer job board!');
      }
    } catch {
      setStatusMsg('Network error publishing brief.');
    } finally {
      setPublishing(false);
    }
  };

  const printHref = snapshot ? `/brief/${snapshot.id}/print` : '/brief/local/print';
  const handleOpenPrint = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (
      prefersReducedMotion ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    if (opening || openTimer.current !== null) return;
    setOpening(true);
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null;
      router.push(printHref);
    }, 380);
  };

  const completeSend = async () => {
    setSendPhase('sent');
    const succeeded = await handleFindFreelancer();
    if (!succeeded) setSendPhase('idle');
  };

  const handleSendClick = () => {
    if (saving || sendPhase !== 'idle') return;
    if (prefersReducedMotion) {
      void completeSend();
      return;
    }

    setSendPhase('flying');
    sendTimer.current = window.setTimeout(() => {
      sendTimer.current = null;
      void completeSend();
    }, 760);
  };

  async function copyPrintLink() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable.');
      }
      await navigator.clipboard.writeText(`${window.location.origin}${printHref}`);
      setCopied(true);
      setStatusMsg('Brief link copied.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setStatusMsg(
        'Could not copy the brief link. Open the brief and copy its address instead.',
      );
    }
  }

  const whatChanged: string[] = [];
  if (prevSnapshot && snapshot) {
    if (prevSnapshot.state.text !== snapshot.state.text) {
      whatChanged.push('Original request text updated.');
    }
    if (
      JSON.stringify(prevSnapshot.state.answers) !==
      JSON.stringify(snapshot.state.answers)
    ) {
      whatChanged.push('Client answers updated.');
    }
    if (
      JSON.stringify(prevSnapshot.state.design) !==
      JSON.stringify(snapshot.state.design)
    ) {
      whatChanged.push('Visual layout or colours updated.');
    }
    if (whatChanged.length === 0) {
      whatChanged.push('New snapshot version recorded.');
    }
  }

  return (
    <section
      aria-label="Brief pack"
      className="mt-6 rounded-2xl border border-forest/20 bg-white p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-forest" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-forestDeep">
              Brief pack
            </h2>
            <span className="rounded-md bg-creamSoft px-2 py-0.5 font-mono text-[11px] text-forestDeep">
              {snapshot ? `v${snapshot.version}` : 'Local draft'}
            </span>
          </div>
          <p className="text-xs text-forestDeep/75">
            {snapshot
              ? 'Saved as a private, versioned brief.'
              : isGuest
                ? 'Guests can print locally. Sign in to save versioned snapshots.'
                : 'Save an immutable snapshot before sharing with a freelancer.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={printHref}
            onClick={handleOpenPrint}
            aria-busy={opening || undefined}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft"
          >
            <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
              <ExternalLink
                className={`h-3.5 w-3.5 ${
                  opening ? 'animate-brief-open-launch text-[#1A3C2B]' : ''
                }`}
                aria-hidden="true"
              />
            </span>
            <AnimatedButtonLabel
              idleText="Open"
              activeText="Opening…"
              isActive={opening}
            />
          </Link>
          <Link
            href={printHref}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </Link>
          <button
            type="button"
            onClick={() => void copyPrintLink()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            {copied ? 'Copied' : 'Copy print link'}
          </button>
          {!isGuest ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => void createOrUpdateSnapshot()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest/20 bg-cream px-3 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {snapshot ? 'Send an update' : 'Save snapshot'}
            </button>
          ) : null}
          {!isGuest ? (
            <button
              type="button"
              disabled={saving || publishing}
              onClick={() => setPublishOpen((prev) => !prev)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-forest bg-cream px-3.5 py-1.5 text-xs font-semibold text-forestDeep hover:bg-creamSoft disabled:opacity-50 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              {publishedJobId ? 'Published to board' : 'Publish to freelancers'}
            </button>
          ) : null}
          <button
            type="button"
            disabled={saving || sendPhase !== 'idle'}
            aria-busy={sendPhase === 'flying' || saving || undefined}
            onClick={handleSendClick}
            className="brief-rocket-button relative inline-flex min-h-10 items-center gap-1.5 overflow-visible rounded-xl bg-forest px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-forestDeep disabled:opacity-60 cursor-pointer"
          >
            <span className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center overflow-visible">
              <AnimatePresence mode="wait" initial={false}>
                {sendPhase === 'sent' ? (
                  <motion.span
                    key="sent-check"
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.7 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                    className="inline-flex"
                  >
                    <Check className="h-3.5 w-3.5 text-[#8FD3A8]" aria-hidden="true" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="send-rocket"
                    initial={false}
                    className={`relative inline-flex ${
                      sendPhase === 'flying' ? 'animate-brief-rocket-flight text-[#FCD34D]' : ''
                    }`}
                  >
                    {sendPhase === 'flying' ? (
                      <span
                        className="animate-brief-rocket-trail pointer-events-none absolute -left-0.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#F59E0B]/80 blur-[1px]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <Rocket className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <AnimatedButtonLabel
              idleText="Send to a freelancer"
              activeText="Sent!"
              isActive={sendPhase === 'sent'}
            />
          </button>
        </div>
      </div>

      {publishOpen && !isGuest ? (
        <div className="rounded-xl border border-forest/20 bg-creamSoft/50 p-4 space-y-3 text-xs">
          <div className="space-y-0.5">
            <h3 className="font-display text-base font-semibold text-forestDeep">
              Publish anonymized brief to open board
            </h3>
            <p className="text-forestDeep/75">
              Registered freelancers see only this summary (project type, scope, and timeline). Your name, email, and raw notes stay private until you accept a proposal.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-medium text-forestDeep">Project title</span>
              <input
                type="text"
                minLength={3}
                maxLength={120}
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-forestDeep">Target timeline</span>
              <input
                type="text"
                minLength={2}
                maxLength={100}
                value={jobTimeline}
                onChange={(e) => setJobTimeline(e.target.value)}
                className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="font-medium text-forestDeep">Scope &amp; features</span>
            <input
              type="text"
              minLength={2}
              maxLength={300}
              value={jobScope}
              onChange={(e) => setJobScope(e.target.value)}
              className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-medium text-forestDeep">Anonymized summary (min 20 characters)</span>
            <textarea
              rows={3}
              minLength={20}
              maxLength={1200}
              value={jobSummary}
              onChange={(e) => setJobSummary(e.target.value)}
              className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              disabled={publishing}
              className="min-h-10! px-4! py-2! text-xs!"
              onClick={() => void handlePublishJob()}
            >
              {publishing ? 'Publishing...' : 'Confirm & publish'}
            </Button>
            <Button
              variant="secondary"
              className="min-h-10! px-4! py-2! text-xs!"
              onClick={() => setPublishOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {publishedJobId ? (
        <p className="text-xs text-forestDeep">
          Your brief is live on the freelancer board.{' '}
          <Link href="/client/proposals" className="font-semibold text-forest underline">
            Compare incoming proposals
          </Link>
        </p>
      ) : null}

      {statusMsg ? (
        <p
          role={/could not|network error/i.test(statusMsg) ? 'alert' : 'status'}
          className={`text-xs font-medium ${
            /could not|network error/i.test(statusMsg)
              ? 'text-coralInk'
              : 'text-forest'
          }`}
        >
          {statusMsg}
        </p>
      ) : null}

      {whatChanged.length > 0 ? (
        <div className="rounded-xl border border-forest/15 bg-creamSoft/60 p-3 text-xs space-y-1">
          <p className="font-semibold text-forestDeep">What changed</p>
          <ul className="list-disc pl-5 text-forestDeep/85">
            {whatChanged.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
