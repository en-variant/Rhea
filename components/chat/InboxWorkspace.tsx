'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  Check,
  ChevronLeft,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  Flag,
  FolderOpen,
  Image as ImageIcon,
  Info,
  LockKeyhole,
  MoreHorizontal,
  Paperclip,
  Search,
  Send,
  ShieldBan,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DECLINE_REASONS,
  type ConversationRecord,
  type MessageRecord,
} from '@/lib/chat/schema';
import type { ConversationMessagePreview } from '@/lib/chat/repo';
import type { AttachmentData, DesignReference } from '@/lib/chat/attachments';
import type { BriefSnapshotRecord } from '@/lib/snapshots/schema';
import { MAX_FILE_BYTES } from '@/lib/chat/attachments';
import { parseDesignDoc } from '@/lib/studio/schema';
import { ReadOnlyStudio } from '@/components/studio/ReadOnlyStudio';
import { useAuth } from '@/components/auth/AuthProvider';
import { messageIsMine, resolveMessageSenderId, sameIdentityId } from '@/lib/chat/identity';

type InboxConversation = ConversationRecord & {
  projectTitle?: string;
  lastMessage?: ConversationMessagePreview | null;
};
type InboxFilter = 'all' | 'unread' | 'requests';
type DesignPayload = Extract<AttachmentData, { kind: 'design' }>['reference'];

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase() || '?';
}

function formatTime(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatDay(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Earlier';
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
}

function messagePreview(message?: ConversationMessagePreview | null) {
  if (!message) return 'Brief shared';
  if (message.attachment) return message.attachment.title;
  if (message.kind === 'brief') return `Project brief · ${message.body}`;
  if (message.kind === 'system') return message.body;
  return message.body;
}

function compareMessages(a: MessageRecord, b: MessageRecord) {
  const sequenceDifference = (a.sequence ?? 0) - (b.sequence ?? 0);
  return sequenceDifference || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);
}

function mergeMessages(current: MessageRecord[], incoming: MessageRecord[]) {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort(compareMessages);
}

function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full border border-forest/15 bg-[#e6ede7] font-semibold tracking-wide text-forest ${
        small ? 'size-9 text-[11px]' : 'size-10 text-xs'
      }`}
    >
      {initials(name)}
    </span>
  );
}

function StatusPill({ status }: { status: ConversationRecord['status'] }) {
  const label = status === 'requested' ? 'Request' : status;
  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${
      status === 'accepted'
        ? 'bg-[#e6ede7] text-forest'
        : status === 'requested'
          ? 'bg-[#fff1d2] text-[#765b20]'
          : 'bg-[#f4e4dd] text-[#98412f]'
    }`}>
      {label}
    </span>
  );
}

function formatBytes(bytes?: number) {
  if (!bytes) return 'File';
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function displayBriefValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || typeof value === 'number' || typeof value === 'boolean') return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return 'Details unavailable';
  }
}

function DesignPreview({ reference }: { reference: DesignReference }) {
  const palette = {
    forest: { page: '#f4f0e4', ink: '#1f4d3a', accent: '#a5b88a' },
    ocean: { page: '#eaf2f4', ink: '#24485a', accent: '#82b8bf' },
    ink: { page: '#ebe9e6', ink: '#252525', accent: '#b5a68d' },
    sand: { page: '#f3eadc', ink: '#735c43', accent: '#cfaa78' },
  }[reference.proposal.palette];
  const blocks = reference.proposal.visual?.sections ?? ['hero'];
  return (
    <div
      className="relative h-28 overflow-hidden rounded-xl border border-forest/10 p-2.5"
      style={{ backgroundColor: palette.page }}
      aria-label={`Design direction preview: ${reference.proposal.title}`}
    >
      <div className="flex items-center justify-between">
        <span className="max-w-24 truncate text-[8px] font-semibold" style={{ color: palette.ink }}>
          {reference.proposal.title}
        </span>
        <span className="flex gap-1" aria-hidden="true">
          <i className="size-1 rounded-full bg-current opacity-30" />
          <i className="size-1 rounded-full bg-current opacity-30" />
          <i className="size-1 rounded-full bg-current opacity-30" />
        </span>
      </div>
      <div className="mt-2 grid h-[76px] grid-cols-[1.15fr_.85fr] gap-1.5">
        <div className="flex flex-col justify-center rounded-md px-2" style={{ backgroundColor: palette.ink }}>
          <span className="line-clamp-2 text-[8px] font-semibold leading-tight text-white">
            {reference.proposal.headline}
          </span>
          <span className="mt-1 h-1 w-8 rounded-full" style={{ backgroundColor: palette.accent }} />
        </div>
        <div className="grid grid-cols-2 gap-1">
          {blocks.slice(0, 4).map((section, index) => (
            <span
              key={`${section}-${index}`}
              className="rounded-sm"
              style={{ backgroundColor: index === 0 ? palette.accent : `${palette.ink}18` }}
            />
          ))}
        </div>
      </div>
      <span className="absolute bottom-1.5 right-2 text-[8px] font-medium" style={{ color: palette.ink }}>
        Direction preview
      </span>
    </div>
  );
}

function DesignProposalCard({
  message,
  projectTitle,
  authFetch,
}: {
  message: MessageRecord;
  projectTitle: string;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}) {
  const [reference, setReference] = useState<DesignPayload | null>(null);
  const href = `/inbox/${message.conversationId}/proposal/${message.id}`;

  useEffect(() => {
    let active = true;
    void authFetch(`/api/conversations/${message.conversationId}/attachments/${message.id}`, {
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) return;
        const result = await response.json() as {
          data?: { kind?: string; reference?: DesignPayload };
        };
        if (active && result.data?.kind === 'design' && result.data.reference) {
          setReference(result.data.reference);
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [authFetch, message.conversationId, message.id]);

  return (
    <article className="w-full max-w-[420px] overflow-hidden rounded-2xl border border-forest/15 bg-white text-forestDeep shadow-sm">
      <div className="flex items-start gap-3 p-3.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#f2e9d8] text-forest">
          <Sparkles size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[.13em] text-forest/70">Design proposal</p>
          <h3 className="mt-0.5 truncate text-sm font-semibold">{projectTitle}</h3>
          <p className="mt-1 text-xs text-forestDeep/70">{message.attachment?.detail ?? 'Shared design direction'}</p>
        </div>
      </div>
      <div className="px-3.5 pb-3.5">
        {reference ? (
          <>
            <DesignPreview reference={reference} />
            <p className="mt-2 truncate text-xs font-medium">{reference.proposal.title} · {reference.proposal.headline}</p>
            <p className="mt-1 text-[11px] text-forestDeep/65">
              {reference.cost} design effort · {reference.scenarioCost} project scenario
            </p>
          </>
        ) : (
          <div className="grid h-28 place-items-center rounded-xl border border-dashed border-forest/15 bg-cream/50 text-xs text-forestDeep/60">
            Preview loads securely with the shared proposal
          </div>
        )}
        <Link href={href} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-3 py-2.5 text-xs font-semibold text-cream transition hover:bg-forestDeep">
          View proposal <ExternalLink size={13} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function AttachmentCard({
  message,
  projectTitle,
  authFetch,
}: {
  message: MessageRecord;
  projectTitle: string;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}) {
  const attachment = message.attachment;
  if (!attachment) return null;
  if (attachment.kind === 'change_request') {
    const changeData = message.attachmentData?.kind === 'change_request'
      ? message.attachmentData
      : null;
    return (
      <article className="w-full max-w-[420px] overflow-hidden rounded-2xl border border-gold/40 bg-white text-forestDeep shadow-sm">
        <div className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[.13em] text-coralInk">Scope Guard</p>
          <h3 className="mt-1 font-display text-lg font-semibold">{attachment.title}</h3>
          <p className="mt-1 text-xs text-forestDeep/70">{attachment.detail}</p>
        </div>
        {changeData ? (
          <Link
            href={`/projects/${encodeURIComponent(changeData.projectId)}/scope#${encodeURIComponent(changeData.changeRequestId)}`}
            className="flex items-center justify-between border-t border-forest/10 bg-cream/45 px-4 py-2.5 text-xs font-semibold text-forest hover:bg-cream"
          >
            Open change request <ExternalLink size={13} aria-hidden="true" />
          </Link>
        ) : null}
      </article>
    );
  }
  if (attachment.kind === 'design') {
    return <DesignProposalCard message={message} projectTitle={projectTitle} authFetch={authFetch} />;
  }
  if (attachment.kind === 'estimate') {
    return (
      <article className="w-full max-w-[420px] overflow-hidden rounded-2xl border border-forest/15 bg-white text-forestDeep shadow-sm">
        <div className="flex items-start gap-3 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e6ede7] text-forest">
            <FileText size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[.13em] text-forest/70">Shared estimate · draft</p>
            <h3 className="mt-1 truncate font-display text-lg font-semibold">{projectTitle}</h3>
            <p className="mt-1 text-sm font-semibold">{attachment.detail.replace(/\s*·\s*draft$/i, '')}</p>
            <p className="mt-1 text-[11px] text-forestDeep/65">Estimate, not a quote. Unresolved work may be excluded.</p>
          </div>
        </div>
        <div className="border-t border-forest/10 bg-cream/45 p-3">
          <Link href={`/inbox/${message.conversationId}/proposal/${message.id}`} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-forest/20 bg-white px-3 py-2.5 text-xs font-semibold hover:bg-cream">
            View estimate <ExternalLink size={13} aria-hidden="true" />
          </Link>
        </div>
      </article>
    );
  }

  const href = `/api/conversations/${message.conversationId}/attachments/${message.id}`;
  const isImage = attachment.mime === 'image/png' || attachment.mime === 'image/jpeg';
  return (
    <article className="w-full max-w-[380px] overflow-hidden rounded-2xl border border-forest/15 bg-white text-forestDeep shadow-sm">
      {isImage ? (
        <a href={`${href}?preview=1`} target="_blank" rel="noreferrer" aria-label={`Open image ${attachment.title}`}>
          {/* Native img sends the participant's session cookie to the authorized, no-store preview endpoint. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${href}?preview=1`}
            alt={`Shared image: ${attachment.title}`}
            className="max-h-56 w-full object-cover"
            loading="lazy"
          />
        </a>
      ) : null}
      <div className="flex items-center gap-3 p-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f2e9d8] text-forest">
          {isImage ? <ImageIcon size={18} aria-hidden="true" /> : <FileText size={18} aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{attachment.title}</p>
          <p className="mt-0.5 text-xs text-forestDeep/65">{formatBytes(attachment.size)} · Shared file</p>
        </div>
        <a href={href} aria-label={`Download ${attachment.title}`} className="grid size-9 shrink-0 place-items-center rounded-lg border border-forest/15 hover:bg-cream">
          <Download size={15} aria-hidden="true" />
        </a>
      </div>
      {isImage ? (
        <div className="border-t border-forest/10 px-3.5 py-2">
          <a href={`${href}?preview=1`} target="_blank" rel="noreferrer" className="text-xs font-medium text-forest underline underline-offset-2">Open full image</a>
        </div>
      ) : null}
    </article>
  );
}

function MessageCard({
  message,
  mine,
  senderKnown,
  firstInGroup,
  projectTitle,
  authFetch,
  snapshotId,
}: {
  message: MessageRecord;
  mine: boolean;
  senderKnown: boolean;
  firstInGroup: boolean;
  projectTitle: string;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  snapshotId: string;
}) {
  if (message.kind !== 'system' && !senderKnown) {
    return (
      <div className="my-3 flex justify-center">
        <div className="max-w-[90%] rounded-xl border border-forest/10 bg-white px-3.5 py-2.5 text-xs text-forestDeep/75">
          <p>{message.body || message.attachment?.title || 'Older message'}</p>
          <p className="mt-1 text-[10px] text-forestDeep/50">Sender not recorded for this older message</p>
          <time className="mt-1 block text-[10px] text-forestDeep/50">{formatTime(message.createdAt)}</time>
        </div>
      </div>
    );
  }

  if (message.attachment) {
    return (
      <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${firstInGroup ? 'mt-4' : 'mt-1'}`}>
        <div className="max-w-[min(88%,440px)]">
          <AttachmentCard message={message} projectTitle={projectTitle} authFetch={authFetch} />
          <MessageMeta message={message} mine={mine} />
        </div>
      </div>
    );
  }

  if (message.kind === 'system') {
    return (
      <div className="my-3 flex justify-center">
        <div className="flex max-w-[90%] items-start gap-2 rounded-xl border border-gold/35 bg-[#fff9eb] px-3.5 py-2.5 text-xs text-forestDeep/80">
          <Clock3 size={14} className="mt-0.5 shrink-0 text-[#9a752f]" aria-hidden="true" />
          <div><p>{message.body}</p><p className="mt-1 text-[10px] text-forestDeep/55">{formatTime(message.createdAt)}</p></div>
        </div>
      </div>
    );
  }

  if (message.kind === 'brief') {
    return (
      <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${firstInGroup ? 'mt-4' : 'mt-1'}`}>
        <article className="w-full max-w-[min(88%,440px)] overflow-hidden rounded-2xl border border-forest/15 bg-white shadow-sm">
          <div className="flex items-center gap-3 p-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e6ede7] text-forest">
              <FolderOpen size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[.13em] text-forest/70">Project brief</p>
              <h3 className="truncate text-sm font-semibold text-forestDeep">{projectTitle}</h3>
            </div>
          </div>
          {message.body ? <p className="px-3.5 pb-3 text-xs leading-relaxed text-forestDeep/75">{message.body}</p> : null}
          <Link href={`/brief/${snapshotId}/print`} className="flex items-center justify-between border-t border-forest/10 bg-cream/45 px-3.5 py-2.5 text-xs font-semibold text-forest hover:bg-cream">
            Open original brief <ExternalLink size={13} aria-hidden="true" />
          </Link>
          <MessageMeta message={message} mine={mine} />
        </article>
      </div>
    );
  }

  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${firstInGroup ? 'mt-4' : 'mt-1'}`}>
      <div className="max-w-[min(78%,600px)]">
        <div className={`rounded-[1.25rem] px-4 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words shadow-[0_1px_2px_rgba(20,53,42,.06)] ${
          mine
            ? 'rounded-br-md bg-forest text-cream'
            : 'rounded-bl-md border border-forest/[.07] bg-white text-forestDeep'
        }`}>
          {message.body}
        </div>
        <MessageMeta message={message} mine={mine} />
      </div>
    </div>
  );
}

function MessageMeta({ message, mine }: { message: MessageRecord; mine: boolean }) {
  return (
    <div className={`mt-1 flex items-center gap-1.5 px-1 text-[10px] text-forestDeep/55 ${mine ? 'justify-end' : 'justify-start'}`}>
      {message.label ? <span>{message.label}</span> : null}
      <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
      {mine ? <span className="inline-flex items-center gap-0.5"><Check size={11} aria-hidden="true" /> Sent</span> : null}
    </div>
  );
}

function ProjectPanel({
  conversation,
  snapshot,
  loading,
  messages,
  userId,
  reviewed,
  onReview,
  onClose,
}: {
  conversation: InboxConversation;
  snapshot: BriefSnapshotRecord | null;
  loading: boolean;
  messages: MessageRecord[];
  userId: string;
  reviewed: boolean;
  onReview: (reviewed: boolean) => void;
  onClose: () => void;
}) {
  const shared = messages.filter((message) => message.attachment);
  const freelancerOwnsThread = sameIdentityId(conversation.freelancerUserId, userId);
  const parsedPrototype = useMemo(
    () => snapshot?.state.design ? parseDesignDoc(snapshot.state.design) : null,
    [snapshot],
  );
  const analysisItems = snapshot?.state.analysisItems ?? [];
  const answers = snapshot?.state.answers ?? [];
  const editedBriefValues = snapshot?.state.editedBriefValues ?? {};
  const [prototypeOpen, setPrototypeOpen] = useState(false);
  const hasPrototype = parsedPrototype?.ok === true;
  return (
    <>
      <button type="button" className="fixed inset-0 z-30 bg-forestDeep/35 md:absolute lg:hidden" aria-label="Close project information" onClick={onClose} />
      <aside aria-label="Project information" className="fixed inset-y-0 right-0 z-40 flex min-h-0 max-h-full w-[min(88vw,360px)] flex-col overflow-hidden lg:h-full border-l border-forest/10 bg-[#fffdf8] shadow-2xl md:absolute md:w-[340px] lg:static lg:z-auto lg:w-[300px] lg:shadow-none">
        <div className="flex shrink-0 items-center justify-between border-b border-forest/10 px-4 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-forest/65">Project space</p>
            <h2 className="mt-1 max-w-[240px] truncate font-display text-lg font-semibold">{conversation.projectTitle ?? 'Project brief'}</h2>
          </div>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-lg hover:bg-cream" aria-label="Close project information">
            <X size={17} />
          </button>
        </div>
        <div className="min-h-0 flex-1 basis-0 space-y-5 overflow-y-auto overscroll-contain p-4">
          <section className="rounded-2xl border border-forest/10 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Project status</span>
              <StatusPill status={conversation.status} />
            </div>
            <p className="mt-3 text-xs text-forestDeep/65">
              {snapshot ? `${snapshot.state.projectType === 'website' ? 'Website' : 'Branding'} project · Brief v${snapshot.version}` : 'Shared project conversation'}
            </p>
            {snapshot ? (
              <div className="mt-3 grid grid-cols-3 gap-1 border-t border-forest/10 pt-3 text-center">
                <div><strong className="block text-sm">{snapshot.summary.confirmedCount}</strong><span className="text-[9px] text-forestDeep/60">confirmed</span></div>
                <div><strong className="block text-sm">{snapshot.summary.unclearCount}</strong><span className="text-[9px] text-forestDeep/60">unclear</span></div>
                <div><strong className="block text-sm">{snapshot.summary.missingCount}</strong><span className="text-[9px] text-forestDeep/60">open</span></div>
              </div>
            ) : loading ? <p className="mt-3 text-xs text-forestDeep/55">Loading project details…</p> : null}
          </section>

          <section>
            <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[.14em] text-forestDeep/55">Project details</h3>
            {loading ? (
              <div className="h-16 animate-pulse rounded-xl bg-cream/70" />
            ) : snapshot ? (
              <div className="rounded-xl border border-forest/10 bg-white p-3">
                <h4 className="text-[11px] font-semibold">Original client request</h4>
                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-forestDeep/75">{snapshot.state.text}</p>
                {analysisItems.length ? (
                  <div className="mt-3 space-y-2 border-t border-forest/10 pt-3">
                    <h4 className="text-[11px] font-semibold">Requirements</h4>
                    {analysisItems.map((item) => {
                      const answer = answers.find((value) => value.itemId === item.id);
                      return (
                        <div key={item.id} className="rounded-lg bg-cream/55 p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium">{item.topicId}</span>
                            <span className="text-[9px] capitalize text-forestDeep/60">{item.label}</span>
                          </div>
                          {item.quote?.text ? <p className="mt-1 text-[10px] italic text-forestDeep/60">“{item.quote.text}”</p> : null}
                          {typeof item.evidence === 'string' ? <p className="mt-1 text-[10px] text-forestDeep/65">{item.evidence}</p> : null}
                          {answer && typeof answer.value !== 'undefined' ? (
                            <p className="mt-1 text-[10px] text-forestDeep/75"><strong>Client answer:</strong> {displayBriefValue(answer.value)}</p>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
                {Object.keys(editedBriefValues).length ? (
                  <div className="mt-3 border-t border-forest/10 pt-3">
                    <h4 className="text-[11px] font-semibold">Confirmed brief details</h4>
                    <dl className="mt-1 space-y-1.5">
                      {Object.entries(editedBriefValues).map(([label, value]) => (
                        <div key={label} className="text-[10px]">
                          <dt className="font-medium text-forestDeep/70">{label}</dt>
                          <dd className="whitespace-pre-wrap break-words text-forestDeep/80">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : null}
                <div className="mt-3 space-y-2">
                  <Link href={`/brief/${conversation.snapshotId}/print`} className="flex items-center justify-between gap-2 rounded-lg bg-cream/70 px-3 py-2.5 text-xs font-semibold hover:bg-cream">
                    Open original brief <ExternalLink size={13} />
                  </Link>
                  {hasPrototype ? (
                    <button type="button" onClick={() => setPrototypeOpen(true)} className="flex w-full items-center justify-between gap-2 rounded-lg border border-forest/15 px-3 py-2.5 text-left text-xs font-medium hover:bg-cream/50">
                      View client prototype <ExternalLink size={13} />
                    </button>
                  ) : null}
                  {freelancerOwnsThread && conversation.status === 'accepted' && conversation.projectId ? (
                    <Link href={`/freelancer/projects/estimator#received=${encodeURIComponent(conversation.snapshotId)}&conversation=${encodeURIComponent(conversation.id)}&project=${encodeURIComponent(conversation.projectId)}`} className="flex items-center justify-between gap-2 rounded-lg border border-forest/15 px-3 py-2.5 text-xs font-medium hover:bg-cream/50">
                      Open in estimator <ExternalLink size={13} />
                    </Link>
                  ) : null}
                </div>
                {freelancerOwnsThread && conversation.status === 'requested' ? (
                  <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg border border-forest/15 bg-[#f1f4ef] p-2.5 text-[10px] leading-relaxed">
                    <input
                      type="checkbox"
                      checked={reviewed}
                      onChange={(event) => onReview(event.currentTarget.checked)}
                      className="mt-0.5 accent-[#1f4d3a]"
                    />
                    <span>I reviewed the original request, client answers, and shared design direction.</span>
                  </label>
                ) : null}
              </div>
            ) : (
              <p className="rounded-xl bg-cream/60 p-3 text-xs text-forestDeep/60">Project details are unavailable.</p>
            )}
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[10px] font-semibold uppercase tracking-[.14em] text-forestDeep/55">Shared in this chat</h3>
              <span className="text-[10px] text-forestDeep/50">{shared.length}</span>
            </div>
            {shared.length ? (
              <ul className="space-y-2">
                {shared.map((message) => (
                  <li key={message.id}>
                    <Link
                      href={message.attachment?.kind === 'file'
                        ? `/api/conversations/${message.conversationId}/attachments/${message.id}`
                        : `/inbox/${message.conversationId}/proposal/${message.id}`}
                      className="flex min-w-0 items-center gap-2.5 rounded-xl border border-forest/10 bg-white p-2.5 hover:bg-cream/45"
                    >
                      {message.attachment?.kind === 'design'
                        ? <Sparkles size={15} className="shrink-0 text-forest" />
                        : message.attachment?.kind === 'file'
                          ? <FileText size={15} className="shrink-0 text-forest" />
                          : <FolderOpen size={15} className="shrink-0 text-forest" />}
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">{message.attachment?.title}</span>
                      <span className="shrink-0 text-[10px] text-forestDeep/50">{formatTime(message.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-forest/15 p-3 text-xs text-forestDeep/55">Estimates, proposals and files shared here will stay together.</p>
            )}
          </section>
        </div>
        <p className="shrink-0 border-t border-forest/10 px-4 py-3 text-[10px] leading-relaxed text-forestDeep/55">
          Shared estimates and proposals are immutable snapshots. Review the original before agreeing scope.
        </p>
      </aside>
      {prototypeOpen && parsedPrototype?.ok ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-forestDeep/65 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="Client prototype">
          <div className="mx-auto max-w-7xl rounded-2xl bg-[#fffdf8] p-3 shadow-2xl sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[.15em] text-forest/65">Read-only client prototype</p>
                <h2 className="truncate font-display text-xl font-semibold">{conversation.projectTitle ?? 'Project brief'}</h2>
              </div>
              <button type="button" onClick={() => setPrototypeOpen(false)} aria-label="Close client prototype" className="grid size-10 shrink-0 place-items-center rounded-xl border border-forest/10 hover:bg-cream"><X size={17} /></button>
            </div>
            <ReadOnlyStudio doc={parsedPrototype.doc} answers={[]} />
          </div>
        </div>
      ) : null}
    </>
  );
}

export function InboxView({ initialConversationId = null }: { initialConversationId?: string | null }) {
  const { user, authFetch } = useAuth();
  const [conversations, setConversations] = useState<InboxConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [failedBody, setFailedBody] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [menuOpen, setMenuOpen] = useState(false);
  const [showProjectInfo, setShowProjectInfo] = useState(false);
  const [reviewedRequestId, setReviewedRequestId] = useState<string | null>(null);
  const [projectLoad, setProjectLoad] = useState<{
    snapshotId: string;
    snapshot: BriefSnapshotRecord | null;
  } | null>(null);
  const projectLoadRef = useRef<typeof projectLoad>(null);
  const [newMessageCount, setNewMessageCount] = useState(0);
  const [actionBusy, setActionBusy] = useState(false);
  const activeIdRef = useRef(selectedId);
  const reviewPanelOpenedFor = useRef<string | null>(null);
  const sendingRef = useRef(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const scrollAfterUpdateRef = useRef(true);
  const lastMsgId = messages.at(-1)?.id ?? null;

  useLayoutEffect(() => { activeIdRef.current = selectedId; }, [selectedId]);

  const fetchInbox = useCallback(async () => {
    try {
      const response = await authFetch('/api/conversations', { cache: 'no-store' });
      if (!response.ok) {
        setErrorMsg('Could not refresh your conversations.');
        return;
      }
      const data = await response.json() as { ok?: boolean; viewerId?: string; conversations?: InboxConversation[] };
      if (data.ok && Array.isArray(data.conversations)) {
        if (data.viewerId) setViewerId(data.viewerId);
        setConversations(current => data.conversations!.map(incoming => {
          const previous = current.find(item => item.id === incoming.id);
          return previous && (previous.updatedAt > incoming.updatedAt || (previous.status === "accepted" && incoming.status === "requested"))
            ? { ...incoming, ...previous }
            : { ...incoming, projectId: incoming.projectId ?? previous?.projectId };
        }));
        setErrorMsg(null);
      }
    } catch {
      setErrorMsg('Network error refreshing your conversations.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  const fetchMessages = useCallback(async (conversationId: string, after?: string | null) => {
    try {
      const cursor = after ? `?afterId=${encodeURIComponent(after)}` : '';
      const response = await authFetch(`/api/conversations/${conversationId}/messages${cursor}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not refresh messages.');
      const data = await response.json() as {
        ok?: boolean;
        conversation?: ConversationRecord;
        viewerId?: string;
        messages?: MessageRecord[];
      };
      if (activeIdRef.current !== conversationId || !data.ok || !Array.isArray(data.messages)) return;
      if (data.viewerId) setViewerId(data.viewerId);
      setErrorMsg(null);
      if (after) {
        setMessages((current) => {
          const currentIds = new Set(current.map((message) => message.id));
          const added = data.messages!.filter((message) => !currentIds.has(message.id));
          if (added.length && !nearBottomRef.current) {
            setNewMessageCount((count) => count + added.length);
          } else if (added.length) {
            scrollAfterUpdateRef.current = true;
          }
          return mergeMessages(current, data.messages!);
        });
      } else {
        scrollAfterUpdateRef.current = true;
        setNewMessageCount(0);
        setMessages(mergeMessages([], data.messages));
      }
      if (data.conversation) {
        if (
          data.conversation.status === 'requested' &&
          data.conversation.freelancerUserId === user?.id &&
          reviewPanelOpenedFor.current !== data.conversation.id
        ) {
          reviewPanelOpenedFor.current = data.conversation.id;
          setShowProjectInfo(true);
        }
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === data.conversation!.id
              ? ((conversation.updatedAt > data.conversation!.updatedAt || (conversation.status === "accepted" && data.conversation!.status === "requested")) ? conversation : { ...conversation, ...data.conversation, projectId: data.conversation!.projectId ?? conversation.projectId })
              : conversation,
          ),
        );
      }
    } catch {
      setErrorMsg('Could not refresh messages. They will retry automatically.');
    }
  }, [authFetch, user]);

  useEffect(() => {
    queueMicrotask(() => { void fetchInbox(); });
    const timer = window.setInterval(() => {
      if (!document.hidden) void fetchInbox();
    }, 15_000);
    const onVisibility = () => { if (!document.hidden) void fetchInbox(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchInbox]);

  useEffect(() => {
    if (!selectedId) return;
    queueMicrotask(() => { void fetchMessages(selectedId, null); });
    let timer = 0;
    let stopped = false;
    const schedule = () => {
      if (stopped) return;
      timer = window.setTimeout(() => {
        if (!document.hidden) void fetchMessages(selectedId, lastMsgId).finally(schedule);
        else schedule();
      }, 3_000);
    };
    schedule();
    const onVisibility = () => {
      if (!document.hidden) void fetchMessages(selectedId, lastMsgId);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchMessages, lastMsgId, selectedId]);

  useEffect(() => {
    const container = messagesRef.current;
    if (container && scrollAfterUpdateRef.current) {
      container.scrollTop = container.scrollHeight;
      nearBottomRef.current = true;
      scrollAfterUpdateRef.current = false;
    }
  }, [messages]);

  const activeConv = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedId) ?? null,
    [conversations, selectedId],
  );
  const activeSnapshotId = activeConv?.snapshotId;
  const projectSnapshot = projectLoad && projectLoad.snapshotId === activeSnapshotId
    ? projectLoad.snapshot
    : null;
  const projectLoading = Boolean(
    selectedId &&
    showProjectInfo &&
    activeSnapshotId &&
    projectLoad?.snapshotId !== activeSnapshotId,
  );
  useEffect(() => {
    if (!selectedId || !showProjectInfo || !activeSnapshotId) return;
    if (projectLoadRef.current?.snapshotId === activeSnapshotId && projectLoadRef.current.snapshot) return;
    let active = true;
    void authFetch(`/api/snapshots/${encodeURIComponent(activeSnapshotId)}`, { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json() as { snapshot?: BriefSnapshotRecord; message?: string };
        if (!response.ok || !data.snapshot) throw new Error(data.message ?? 'Project details could not be loaded.');
        if (active) {
          const result = { snapshotId: activeSnapshotId, snapshot: data.snapshot };
          projectLoadRef.current = result;
          setProjectLoad(result);
        }
      })
      .catch(() => {
        if (active) {
          const result = { snapshotId: activeSnapshotId, snapshot: null };
          projectLoadRef.current = result;
          setProjectLoad(result);
        }
      });
    return () => { active = false; };
  }, [activeSnapshotId, authFetch, selectedId, showProjectInfo]);
  const unreadTotal = conversations.reduce((sum, conversation) => (
    sum + (user?.id === conversation.clientUserId ? conversation.clientUnread : conversation.freelancerUnread)
  ), 0);
  const visibleConversations = useMemo(() => conversations.filter((conversation) => {
    const unread = user?.id === conversation.clientUserId ? conversation.clientUnread : conversation.freelancerUnread;
    if (filter === 'unread' && unread < 1) return false;
    if (filter === 'requests' && conversation.status !== 'requested') return false;
    const participant = user?.id === conversation.clientUserId ? conversation.freelancerName : conversation.clientName;
    const searchable = `${participant} ${conversation.projectTitle ?? ''} ${messagePreview(conversation.lastMessage)}`.toLowerCase();
    return searchable.includes(query.trim().toLowerCase());
  }), [conversations, filter, query, user?.id]);

  const isFreelancer = Boolean(activeConv && sameIdentityId(activeConv.freelancerUserId, viewerId ?? user?.id));
  // Repair legacy accepted conversations once, without making users accept twice.
  useEffect(() => {
    if (!activeConv || !isFreelancer || activeConv.status !== 'accepted' || activeConv.projectId) return;
    const id = activeConv.id;
    let live = true;
    void authFetch(`/api/conversations/${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) return;
        const result = await response.json() as { conversation?: ConversationRecord };
        if (live && result.conversation?.projectId) setConversations(current => current.map(item =>
          item.id === id ? { ...item, ...result.conversation } : item));
      }).catch(() => {});
    return () => { live = false; };
  }, [activeConv?.id, activeConv?.status, activeConv?.projectId, isFreelancer, authFetch]);
  const isReadOnly = !activeConv ||
    Boolean(activeConv.blockedBy) ||
    activeConv.status === 'closed' ||
    activeConv.status === 'declined' ||
    activeConv.status === 'withdrawn';

  const selectConversation = (conversationId: string) => {
    if (sendingRef.current) return;
    setSelectedId(conversationId);
    reviewPanelOpenedFor.current = null;
    setMessages([]);
    setViewerId(null);
    setFile(null);
    setDraft('');
    setErrorMsg(null);
    setDeclineOpen(false);
    setReviewedRequestId(null);
    setMenuOpen(false);
    setNewMessageCount(0);
    nearBottomRef.current = true;
    scrollAfterUpdateRef.current = true;
  };

  const sendText = async (text: string): Promise<boolean> => {
    if (!selectedId || !text.trim() || sendingRef.current) return false;
    const conversationId = selectedId;
    sendingRef.current = true;
    setSending(true);
    setErrorMsg(null);
    setFailedBody(null);
    try {
      const response = await authFetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: text.trim() }),
      });
      const data = await response.json() as { ok?: boolean; message?: MessageRecord | string; error?: string };
      if (!response.ok || !data.ok || !data.message || typeof data.message !== 'object') {
        setFailedBody(text);
        setErrorMsg(typeof data.message === 'string' ? data.message : data.error ?? 'Could not send message.');
        return false;
      }
      const sentMessage = data.message;
      setDraft('');
      setMessages((current) => mergeMessages(current, [sentMessage]));
      scrollAfterUpdateRef.current = true;
      void fetchMessages(conversationId, sentMessage.id);
      return true;
    } catch {
      setFailedBody(text);
      setErrorMsg('Network error sending message.');
      return false;
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const sendFile = async () => {
    if (!selectedId || !file || sendingRef.current || isReadOnly) return;
    const conversationId = selectedId;
    const attachmentFile = file;
    sendingRef.current = true;
    setSending(true);
    setErrorMsg(null);
    try {
      if (!attachmentFile.size || attachmentFile.size > MAX_FILE_BYTES) {
        throw new Error('Choose a supported file up to 2 MB.');
      }
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
        reader.onerror = () => reject(new Error('Could not read this file.'));
        reader.readAsDataURL(attachmentFile);
      });
      const response = await authFetch(`/api/conversations/${conversationId}/attachments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'file', name: attachmentFile.name, base64 }),
      });
      const data = await response.json() as { ok?: boolean; message?: MessageRecord | string; error?: string };
      if (!response.ok || !data.ok || !data.message || typeof data.message !== 'object') {
        throw new Error(typeof data.message === 'string' ? data.message : data.error ?? 'Could not send this file.');
      }
      const sentMessage = data.message;
      setMessages((current) => mergeMessages(current, [sentMessage]));
      setFile(null);
      scrollAfterUpdateRef.current = true;
      void fetchMessages(conversationId, sentMessage.id);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Could not send this file.');
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const submitComposer = async () => {
    if (sendingRef.current || isReadOnly) return;
    if (draft.trim()) {
      const sent = await sendText(draft);
      if (!sent) return;
    }
    if (file) await sendFile();
  };

  const runAction = async (
    action: 'accept' | 'decline' | 'withdraw' | 'block' | 'report' | 'hide',
    reason?: string,
  ) => {
    if (!selectedId || actionBusy) return;
    if (
      action === 'accept' &&
      activeConv?.status === 'requested' &&
      isFreelancer &&
      reviewedRequestId !== activeConv.id
    ) {
      setErrorMsg('Please review and confirm the project requirements before accepting this request.');
      setShowProjectInfo(true);
      return;
    }
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const response = await authFetch(`/api/conversations/${selectedId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      });
      const result = await response.json() as { conversation?: ConversationRecord; viewerId?: string; projectId?: string; message?: string };
      if (!response.ok || !result.conversation) {
        setErrorMsg(result.message ?? 'Could not update this conversation.');
        return;
      }
      if (result.viewerId) setViewerId(result.viewerId);
      setConversations((current) => current.map((conversation) =>
        conversation.id === selectedId
          ? { ...conversation, ...result.conversation, projectId: result.projectId ?? result.conversation?.projectId ?? conversation.projectId }
          : conversation,
      ));
      setDeclineOpen(false);
      setMenuOpen(false);
      if (action === 'hide') setSelectedId(null);
    } catch {
      setErrorMsg('Network error updating this conversation.');
    } finally {
      setActionBusy(false);
    }
  };

  const groupedByDay = useMemo(() => {
    const groups: Array<{ day: string; items: MessageRecord[] }> = [];
    for (const message of messages) {
      if (message.conversationId !== selectedId) continue;
      const day = formatDay(message.createdAt);
      const last = groups.at(-1);
      if (last?.day === day) last.items.push(message);
      else groups.push({ day, items: [message] });
    }
    return groups;
  }, [messages, selectedId]);

  const onComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submitComposer();
    }
  };

  const unreadFor = (conversation: InboxConversation) =>
    user?.id === conversation.clientUserId ? conversation.clientUnread : conversation.freelancerUnread;
  const participantFor = (conversation: InboxConversation) =>
    user?.id === conversation.clientUserId ? conversation.freelancerName : conversation.clientName;

  const desktopColumns = showProjectInfo
    ? 'lg:grid-cols-[minmax(245px,310px)_minmax(0,1fr)_300px]'
    : 'lg:grid-cols-[minmax(245px,310px)_minmax(0,1fr)]';

  return (
    <main className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-[#f5f0e5] text-forestDeep">
      <header className="z-10 flex h-14 shrink-0 items-center justify-between border-b border-forest/10 bg-[#fbf8f0] px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={user?.role === 'freelancer' ? '/freelancer' : '/workspace'} className="grid size-9 shrink-0 place-items-center rounded-xl border border-forest/10 bg-white text-forest hover:bg-cream" aria-label="Back to workspace">
            <ArrowLeft size={16} aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-none">Rhea <span className="font-sans text-sm font-medium text-forestDeep/65">Inbox</span></p>
            <p className="mt-1 hidden text-[10px] text-forestDeep/55 sm:block">Projects, decisions and conversations together</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {unreadTotal > 0 ? <span className="hidden rounded-full bg-[#e6ede7] px-2.5 py-1 text-[10px] font-semibold text-forest sm:inline">{unreadTotal} unread</span> : null}
          <span className="hidden size-2 rounded-full bg-coral sm:block" aria-hidden="true" />
          <span className="hidden text-[10px] font-semibold uppercase tracking-[.12em] text-forestDeep/60 sm:block">
            {(activeConv ? isFreelancer : user?.role === 'freelancer') ? 'Freelancer workspace' : 'Client workspace'}
          </span>
        </div>
      </header>

      <div className={`relative grid min-h-0 flex-1 basis-0 grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden bg-white md:grid-cols-[minmax(245px,300px)_minmax(0,1fr)] ${desktopColumns}`}>
        <aside
          aria-label="Conversations list"
          className={`min-h-0 flex-col border-r border-forest/10 bg-[#fcfaf5] ${
            selectedId ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="shrink-0 border-b border-forest/10 px-4 pb-3 pt-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[.16em] text-forest/65">Your workspace</p>
                <h1 className="mt-1 font-display text-2xl font-semibold">Messages</h1>
              </div>
              <span className="pb-1 text-[11px] text-forestDeep/50">{conversations.length} projects</span>
            </div>
            <label className="mt-4 flex h-10 items-center gap-2.5 rounded-xl border border-forest/10 bg-white px-3 text-forestDeep/50 focus-within:border-forest/35 focus-within:ring-2 focus-within:ring-forest/10">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search people or projects"
                aria-label="Search conversations"
                className="min-w-0 flex-1 bg-transparent text-xs text-forestDeep outline-none placeholder:text-forestDeep/45"
              />
              {query ? <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button> : null}
            </label>
            <div className="mt-3 flex gap-1 rounded-xl bg-[#f0ecdf] p-1" role="group" aria-label="Conversation filters">
              {([
                ['all', 'All'],
                ['unread', 'Unread'],
                ['requests', 'Requests'],
              ] as const).map(([id, label]) => {
                const count = id === 'unread'
                  ? unreadTotal
                  : id === 'requests'
                    ? conversations.filter((conversation) => conversation.status === 'requested').length
                    : 0;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={filter === id}
                    onClick={() => setFilter(id)}
                    className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-semibold transition ${
                      filter === id ? 'bg-white text-forest shadow-sm' : 'text-forestDeep/60 hover:text-forest'
                    }`}
                  >
                    {label}{count > 0 ? <span className="rounded-full bg-coral/15 px-1.5 text-[9px] text-coralInk">{count}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5">
            {loading ? (
              <div className="space-y-2 p-1" role="status" aria-label="Loading conversations">
                {[0, 1, 2].map((item) => <div key={item} className="h-[88px] animate-pulse rounded-2xl bg-cream/75" />)}
              </div>
            ) : visibleConversations.length === 0 ? (
              <div className="mx-auto flex max-w-[260px] flex-col items-center px-4 py-14 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-[#e6ede7] text-forest"><Search size={19} /></span>
                <h2 className="mt-4 font-display text-lg font-semibold">{conversations.length ? 'No matching conversations' : 'Your projects start here'}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-forestDeep/60">
                  {conversations.length ? 'Try another search or filter.' : 'When a brief is shared, its conversation and project details will appear here.'}
                </p>
              </div>
            ) : (
              <ul className="space-y-1">
                {visibleConversations.map((conversation) => {
                  const unread = unreadFor(conversation);
                  const name = participantFor(conversation);
                  const preview = messagePreview(conversation.lastMessage);
                  return (
                    <li key={conversation.id}>
                      <button
                        type="button"
                        aria-current={selectedId === conversation.id ? 'true' : undefined}
                        onClick={() => selectConversation(conversation.id)}
                        className={`group flex w-full items-start gap-3 rounded-2xl border px-3 py-3 text-left transition ${
                          selectedId === conversation.id
                            ? 'border-forest/20 bg-[#eaf0e9] shadow-[inset_3px_0_0_#1f4d3a]'
                            : 'border-transparent hover:border-forest/10 hover:bg-white'
                        }`}
                      >
                        <Avatar name={name} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-semibold">{name}</span>
                            <span className="shrink-0 text-[10px] text-forestDeep/50">{formatTime(conversation.lastMessage?.createdAt ?? conversation.updatedAt)}</span>
                          </span>
                          <span className="mt-1 block truncate text-[11px] font-semibold text-forest/80">{conversation.projectTitle ?? 'Project brief'}</span>
                          <span className="mt-1.5 flex items-center justify-between gap-2">
                            <span className="min-w-0 truncate text-[11px] text-forestDeep/58">{preview}</span>
                            {unread > 0 ? <span aria-label={`${unread} unread messages`} className="grid min-w-5 shrink-0 place-items-center rounded-full bg-coral px-1.5 py-0.5 text-[9px] font-bold text-white">{unread}</span> : null}
                          </span>
                          <span className="mt-2 flex items-center gap-1.5">
                            <StatusPill status={conversation.status} />
                            {conversation.isDemo ? <span className="text-[9px] text-forestDeep/45">Demo</span> : null}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="shrink-0 border-t border-forest/10 px-4 py-3 text-[10px] text-forestDeep/50">
            <LockKeyhole size={12} className="mr-1 inline" aria-hidden="true" />
            Private conversations stay between project participants.
          </div>
        </aside>

        <section
          aria-label="Conversation thread"
          className={`min-h-0 min-w-0 flex-col bg-[#faf9f5] ${
            selectedId ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!activeConv ? (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-8 text-center">
              <div className="relative grid size-20 place-items-center rounded-[28px] border border-forest/10 bg-[#eaf0e9] text-forest">
                <FolderOpen size={30} strokeWidth={1.5} />
                <span className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full border-4 border-[#faf9f5] bg-coral text-white"><Sparkles size={13} /></span>
              </div>
              <h2 className="mt-6 font-display text-2xl font-semibold">A clearer way to work together</h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-forestDeep/60">Choose a project to see its messages, brief, shared estimates and files in one place.</p>
            </div>
          ) : (
            <>
              <header className="flex shrink-0 items-center justify-between gap-3 border-b border-forest/10 bg-white px-3 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button type="button" onClick={() => setSelectedId(null)} className="grid size-9 shrink-0 place-items-center rounded-xl hover:bg-cream md:hidden" aria-label="Back to conversations">
                    <ChevronLeft size={20} />
                  </button>
                  <Avatar name={participantFor(activeConv)} />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold">{participantFor(activeConv)}</h2>
                    <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-forestDeep/60">
                      <span className="truncate">{activeConv.projectTitle ?? 'Project brief'}</span>
                      <span aria-hidden="true">·</span>
                      <StatusPill status={activeConv.status} />
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowProjectInfo((open) => !open)}
                    aria-expanded={showProjectInfo}
                    className={`grid size-9 place-items-center rounded-xl border text-forest transition ${showProjectInfo ? 'border-forest/20 bg-[#eaf0e9]' : 'border-transparent hover:border-forest/10 hover:bg-cream'}`}
                    aria-label="Project information"
                  >
                    <Info size={17} />
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setMenuOpen((open) => !open)}
                      aria-expanded={menuOpen}
                      aria-label="Conversation actions"
                      className="grid size-9 place-items-center rounded-xl border border-transparent hover:border-forest/10 hover:bg-cream"
                    >
                      <MoreHorizontal size={19} />
                    </button>
                    {menuOpen ? (
                      <div className="absolute right-0 top-11 z-20 w-48 rounded-xl border border-forest/10 bg-white p-1.5 shadow-xl" role="menu">
                        <button type="button" role="menuitem" disabled={actionBusy} onClick={() => void runAction('block')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs hover:bg-cream disabled:opacity-50">
                          <ShieldBan size={14} /> Block participant
                        </button>
                        <button type="button" role="menuitem" disabled={actionBusy} onClick={() => void runAction('report', 'Inappropriate content')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs hover:bg-cream disabled:opacity-50">
                          <Flag size={14} /> Report conversation
                        </button>
                        <button type="button" role="menuitem" disabled={actionBusy} onClick={() => void runAction('hide')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-coralInk hover:bg-[#fcf0ea] disabled:opacity-50">
                          <X size={14} /> Hide for me
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </header>

              <section className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-forest/10 bg-[#f1f4ef] px-4 py-3">
                <div>
                  <span className="text-xs font-semibold">Shared project brief</span>
                  {isFreelancer && activeConv.status === 'accepted' && <p className="mt-1 text-[11px] text-forestDeep/70">Review the brief, prepare a project estimate and create a design proposal.</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/brief/${encodeURIComponent(activeConv.snapshotId)}/print`} className="rounded-lg bg-forest px-3 py-2 text-xs font-semibold text-cream">Open brief</Link>
                  {isFreelancer && activeConv.status === 'requested' && (
                    <button type="button" onClick={() => setShowProjectInfo(true)} className="rounded-lg border border-forest/20 bg-white px-3 py-2 text-xs font-semibold">Review requirements</button>
                  )}
                  {activeConv.status === 'accepted' && activeConv.projectId && (
                    <>
                      {isFreelancer && <Link href={`/freelancer/projects/estimator#received=${encodeURIComponent(activeConv.snapshotId)}&conversation=${encodeURIComponent(activeConv.id)}&project=${encodeURIComponent(activeConv.projectId)}`} className="inline-flex items-center gap-2 rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-cream shadow-sm hover:bg-forestDeep">Open in estimator <ExternalLink size={14} /></Link>}
                      <Link href={`/projects/${encodeURIComponent(activeConv.projectId)}/scope`} className="rounded-lg border border-forest/20 bg-white px-3 py-2 text-xs font-semibold">Scope Guard</Link>
                    </>
                  )}
                </div>
              </section>
              {activeConv.isDemo ? (
                <div className="flex shrink-0 items-center gap-2 border-b border-[#e7d8b8] bg-[#fff7e6] px-4 py-2 text-[11px] text-[#765b20]">
                  <Sparkles size={13} aria-hidden="true" /> Demo freelancer · replies are automated.
                </div>
              ) : null}

              {activeConv.status === 'requested' ? (
                <div className="shrink-0 border-b border-forest/10 bg-[#f1f4ef] px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold">{isFreelancer ? 'A new project request is ready for review' : 'Your brief is with the freelancer'}</p>
                      <p className="mt-0.5 text-[11px] text-forestDeep/60">{isFreelancer ? 'Review and confirm the requirements before accepting to start chatting.' : 'You’ll be notified here when they respond.'}</p>
                    </div>
                    <div className="flex gap-2">
                      {activeConv.viewerCanAccept ? (
                        <>
                          <button type="button" disabled={actionBusy} onClick={() => void runAction('accept')} className="rounded-xl bg-forest px-3.5 py-2 text-[11px] font-semibold text-cream hover:bg-forestDeep disabled:opacity-50">{actionBusy ? 'Updating…' : 'Accept request'}</button>
                          {activeConv.viewerCanDecline ? <button type="button" disabled={actionBusy} onClick={() => setDeclineOpen((open) => !open)} className="rounded-xl border border-forest/15 bg-white px-3.5 py-2 text-[11px] font-semibold hover:bg-cream disabled:opacity-50">Decline</button> : null}
                        </>
                      ) : activeConv.viewerCanWithdraw ? (
                        <button type="button" disabled={actionBusy} onClick={() => void runAction('withdraw')} className="rounded-xl border border-forest/15 bg-white px-3.5 py-2 text-[11px] font-semibold hover:bg-cream disabled:opacity-50">Withdraw request</button>
                      ) : null}

                    </div>
                  </div>
                  {declineOpen ? (
                    <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Decline reason">
                      {DECLINE_REASONS.map((reason) => (
                        <button key={reason} type="button" onClick={() => void runAction('decline', reason)} className="rounded-full border border-forest/15 bg-white px-3 py-1.5 text-[10px] hover:bg-cream">{reason}</button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {activeConv.status === 'accepted' && isFreelancer && !activeConv.projectId ? (
                <div className="shrink-0 border-b border-forest/10 bg-[#f1f4ef] px-4 py-2.5 sm:px-5">
                  <button type="button" disabled={actionBusy} onClick={() => void runAction('accept')} className="rounded-xl border border-forest/15 bg-white px-3.5 py-2 text-[11px] font-semibold hover:bg-cream disabled:opacity-50">
                    {actionBusy ? 'Preparing project…' : 'Retry project setup'}
                  </button>
                </div>
              ) : null}

              <div
                ref={messagesRef}
                onScroll={(event) => {
                  const container = event.currentTarget;
                  nearBottomRef.current = container.scrollHeight - container.scrollTop - container.clientHeight < 120;
                  if (nearBottomRef.current) setNewMessageCount(0);
                }}
                className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-6 sm:py-5"
                aria-label="Messages"
                aria-live="polite"
              >
                {groupedByDay.length === 0 ? (
                  <div className="flex h-full min-h-44 items-center justify-center">
                    <div className="max-w-xs rounded-2xl border border-forest/10 bg-white px-5 py-4 text-center shadow-sm">
                      <p className="font-display text-lg font-semibold">Start with the project</p>
                      <p className="mt-1 text-xs leading-relaxed text-forestDeep/60">Share a clear next step or ask a question about the brief.</p>
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto max-w-3xl space-y-3">
                    {groupedByDay.map((group) => (
                      <section key={group.day} aria-label={group.day}>
                        <div className="sticky top-0 z-[1] mb-3 flex justify-center py-1">
                          <span className="rounded-full border border-forest/10 bg-[#faf9f5]/95 px-3 py-1 text-[10px] font-medium text-forestDeep/55 shadow-sm">{group.day}</span>
                        </div>
                        {group.items.map((message, index) => {
                          const previous = group.items[index - 1];
                          const senderId = resolveMessageSenderId(message, activeConv);
                          const mine = typeof message.isMine === 'boolean'
                            ? message.isMine
                            : messageIsMine(message, activeConv, viewerId ?? user?.id) === true;
                          return (
                            <MessageCard
                              key={message.id}
                              message={message}
                              mine={mine}
                              senderKnown={senderId !== null}
                              firstInGroup={!previous || !sameIdentityId(
                                resolveMessageSenderId(previous, activeConv),
                                senderId,
                              )}
                              projectTitle={activeConv.projectTitle ?? 'Project brief'}
                              authFetch={authFetch}
                              snapshotId={activeConv.snapshotId}
                            />
                          );
                        })}
                      </section>
                    ))}
                    <div aria-hidden="true" />
                  </div>
                )}
                {newMessageCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      const container = messagesRef.current;
                      if (container) container.scrollTop = container.scrollHeight;
                      nearBottomRef.current = true;
                      setNewMessageCount(0);
                    }}
                    className="sticky bottom-2 left-1/2 z-10 mx-auto flex -translate-x-1/2 items-center gap-2 rounded-full bg-forest px-4 py-2 text-[11px] font-semibold text-cream shadow-lg"
                  >
                    <ArrowDown size={13} /> {newMessageCount} new {newMessageCount === 1 ? 'message' : 'messages'}
                  </button>
                ) : null}
              </div>

              <div className="shrink-0 border-t border-forest/10 bg-white px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-5 sm:pt-3">
                {errorMsg ? (
                  <div className="mb-2 flex items-start justify-between gap-3 rounded-lg bg-[#fcf0ea] px-3 py-2 text-[11px] text-coralInk" role="alert">
                    <span>{errorMsg}</span>
                    {failedBody ? <button type="button" onClick={() => void sendText(failedBody)} className="shrink-0 font-semibold underline underline-offset-2">Retry</button> : null}
                  </div>
                ) : null}
                {isReadOnly ? (
                  <div className="flex items-center gap-2 rounded-xl bg-cream/65 px-3 py-3 text-xs text-forestDeep/65">
                    <LockKeyhole size={14} /> This conversation is read-only.
                  </div>
                ) : (
                  <>
                    {file ? (
                      <div className="mb-2 flex items-center gap-3 rounded-xl border border-forest/10 bg-[#f8f6ef] p-2.5">
                        {file.type.startsWith('image/') ? (
                          <span className="grid size-10 place-items-center rounded-lg bg-white text-forest"><ImageIcon size={17} /></span>
                        ) : (
                          <span className="grid size-10 place-items-center rounded-lg bg-white text-forest"><FileText size={17} /></span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold">{file.name}</p>
                          <p className="text-[10px] text-forestDeep/55">{formatBytes(file.size)} · Ready to send</p>
                        </div>
                        <button type="button" disabled={sending} onClick={() => setFile(null)} aria-label="Cancel attachment" className="grid size-8 place-items-center rounded-lg hover:bg-white disabled:opacity-50"><X size={15} /></button>
                      </div>
                    ) : null}
                    <form
                      onSubmit={(event) => { event.preventDefault(); void submitComposer(); }}
                      className="flex items-end gap-2"
                    >
                      {activeConv.status === 'accepted' ? (
                        <label className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-forest/10 bg-[#faf9f5] text-forest transition hover:bg-cream has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50" aria-label="Attach file">
                          <Paperclip size={17} aria-hidden="true" />
                          <input
                            type="file"
                            aria-label="Attach file"
                            className="sr-only"
                            accept=".pdf,.docx,.png,.jpg,.jpeg"
                            disabled={sending}
                            onChange={(event) => {
                              const selected = event.target.files?.[0];
                              event.target.value = '';
                              if (selected) {
                                setFile(selected);
                                setErrorMsg(null);
                              }
                            }}
                          />
                        </label>
                      ) : null}
                      <textarea
                        value={draft}
                        maxLength={2000}
                        rows={1}
                        disabled={sending}
                        onChange={(event) => {
                          setDraft(event.target.value);
                          event.currentTarget.style.height = 'auto';
                          event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 120)}px`;
                        }}
                        onKeyDown={onComposerKeyDown}
                        placeholder={activeConv.status === 'requested' ? 'Message about the project…' : 'Write a message…'}
                        aria-label="Message"
                        className="max-h-[120px] min-h-10 min-w-0 flex-1 resize-none rounded-xl border border-forest/10 bg-[#faf9f5] px-3.5 py-2.5 text-[13px] leading-relaxed outline-none transition placeholder:text-forestDeep/40 focus:border-forest/30 focus:bg-white focus:ring-2 focus:ring-forest/10 disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={sending || (!draft.trim() && !file)}
                        aria-label={sending ? 'Sending message' : 'Send message'}
                        className="grid size-10 shrink-0 place-items-center rounded-xl bg-forest text-cream transition hover:bg-forestDeep disabled:cursor-not-allowed disabled:bg-forest/25"
                      >
                        {sending ? <span className="size-4 animate-spin rounded-full border-2 border-cream/40 border-t-cream" /> : <Send size={16} aria-hidden="true" />}
                      </button>
                    </form>
                    <div className="mt-2 flex items-center justify-between gap-3 px-1">
                      <p className="text-[10px] text-forestDeep/45">
                        {file ? `${formatBytes(file.size)} attached` : 'Enter to send · Shift + Enter for a new line'}
                      </p>
                      <p className="flex shrink-0 items-center gap-1 text-[10px] text-forestDeep/45"><LockKeyhole size={10} /> Keep passwords and payment details out of chat</p>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </section>

        {activeConv && showProjectInfo ? (
          <ProjectPanel
            conversation={activeConv}
            snapshot={projectSnapshot}
            loading={projectLoading}
            messages={messages}
            userId={viewerId ?? user?.id ?? ''}
            reviewed={reviewedRequestId === activeConv.id}
            onReview={(reviewed) => setReviewedRequestId(reviewed ? activeConv.id : null)}
            onClose={() => setShowProjectInfo(false)}
          />
        ) : null}
      </div>
    </main>
  );
}
