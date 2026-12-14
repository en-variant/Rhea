'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Check,
  ExternalLink,
  Paperclip,
  FileText,
  Flag,
  Send,
  ShieldBan,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { Logo } from '@/components/Logo';
import {
  DECLINE_REASONS,
  type ConversationRecord,
  type MessageRecord,
} from '@/lib/chat/schema';
import { useAuth } from '@/components/auth/AuthProvider';

interface InboxViewProps {
  initialConversationId?: string | null;
}

export function InboxView({ initialConversationId = null }: InboxViewProps) {
  const { user, loading: authLoading, authFetch } = useAuth();
  const pathname = usePathname();
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialConversationId,
  );
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [file, setFile] = useState<File|null>(null);
  const [failedBody, setFailedBody] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const activeIdRef = useRef(selectedId);
  useLayoutEffect(() => { activeIdRef.current = selectedId; }, [selectedId]);
  const errorBackoffRef = useRef(false);
  const lastMsgId = messages.length > 0 ? messages[messages.length - 1].id : null;

  const fetchInbox = useCallback(async () => {
    if (authLoading) return;
    if (!user || user.guest) {
      setLoading(false);
      return;
    }
    try {
      const res = await authFetch('/api/conversations');
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        conversations?: ConversationRecord[];
      };
      if (data.ok && Array.isArray(data.conversations)) {
        setConversations(data.conversations);
        errorBackoffRef.current = false;
      }
    } catch {
      errorBackoffRef.current = true;
    } finally {
      setLoading(false);
    }
  }, [authFetch, authLoading, user]);

  const fetchMessages = useCallback(
    async (convId: string, after?: string | null) => {
      if (authLoading || !user || user.guest) return;
      try {
        const sp = after ? `?afterId=${encodeURIComponent(after)}` : '';
        const res = await authFetch(`/api/conversations/${convId}/messages${sp}`);
        if (!res.ok) {
          errorBackoffRef.current = true;
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          conversation?: ConversationRecord;
          messages?: MessageRecord[];
        };
        if (activeIdRef.current !== convId) return;
        if (data.ok && Array.isArray(data.messages)) {
          errorBackoffRef.current = false;
          if (after) {
            if (data.messages.length > 0) {
              setMessages((prev) => {
                const seen = new Set(prev.map((m) => m.id));
                const next = data.messages!.filter((m) => !seen.has(m.id));
                return next.length > 0 ? [...prev, ...next] : prev;
              });
            }
          } else {
            setMessages(data.messages);
          }
          if (data.conversation) {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === data.conversation!.id ? data.conversation! : c,
              ),
            );
          }
        }
      } catch {
        errorBackoffRef.current = true;
      }
    },
    [authFetch, authLoading, user],
  );

  // Initial load & 15s inbox polling (paused when hidden)
  useEffect(() => {
    if (authLoading) return;
    queueMicrotask(() => {
      void fetchInbox();
    });
    const tick = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void fetchInbox();
    };
    const id = window.setInterval(tick, 15_000);
    const onVis = () => {
      if (!document.hidden) void fetchInbox();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [authLoading, fetchInbox]);

  // Active chat load + 3s visibility-aware polling (30s backoff on error)
  useEffect(() => {
    if (authLoading || !user || user.guest || !selectedId) return;
    queueMicrotask(() => {
      void fetchMessages(selectedId, null);
    });

    let timerId = 0;
    let stopped = false;
    const scheduleNext = () => {
      if (stopped) return;
      const delay = errorBackoffRef.current ? 30_000 : 3_000;
      timerId = window.setTimeout(() => {
        if (typeof document === 'undefined' || !document.hidden) {
          void fetchMessages(selectedId, lastMsgId).finally(scheduleNext);
        } else {
          scheduleNext();
        }
      }, delay);
    };
    scheduleNext();

    const onVis = () => {
      if (!document.hidden) void fetchMessages(selectedId, lastMsgId);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stopped = true;
      window.clearTimeout(timerId);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [authLoading, user, selectedId, lastMsgId, fetchMessages]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === selectedId) ?? null,
    [conversations, selectedId],
  );

  const groupedByDay = useMemo(() => {
    const groups: Array<{ day: string; items: MessageRecord[] }> = [];
    for (const m of messages) {
      if (m.conversationId !== selectedId) continue;
      const day = new Date(m.createdAt).toLocaleDateString();
      const last = groups[groups.length - 1];
      if (last && last.day === day) last.items.push(m);
      else groups.push({ day, items: [m] });
    }
    return groups;
  }, [messages, selectedId]);

  const sendText = async (text: string) => {
    if (!selectedId || !text.trim()) return;
    setSending(true);
    setErrorMsg(null);
    setFailedBody(null);
    try {
      const res = await authFetch(`/api/conversations/${selectedId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: text.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: MessageRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.message) {
        setFailedBody(text);
        setErrorMsg(data.error ?? 'Could not send message.');
        return;
      }
      setDraft('');
      setMessages((prev) => prev.some(m => m.id === data.message!.id) ? prev : [...prev, data.message!]);
      void fetchMessages(selectedId, data.message.id);
    } catch {
      setFailedBody(text);
      setErrorMsg('Network error sending message.');
    } finally {
      setSending(false);
    }
  };

  const sendFile = async () => {
    if (!selectedId || !file || sending || activeConv?.status !== 'accepted' || activeConv.blockedBy) return;
    const convId = selectedId;
    setSending(true); setErrorMsg(null);
    try {
      if (file.size > 2 * 1024 * 1024 || !file.size) throw new Error('Choose a file up to 2 MB.');
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve,reject)=>{
        reader.onload = ()=>resolve(String(reader.result).split(',')[1] || '');
        reader.onerror = ()=>reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const res = await authFetch(`/api/conversations/${convId}/attachments`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'file',name:file.name,base64})});
      const data = await res.json();
      if (!res.ok || !data.message || !data.ok) throw new Error(data.message || 'Could not send file.');
      setMessages(prev=>prev.some(m=>m.id===data.message.id)?prev:[...prev,data.message]);
      setFile(null);
      void fetchMessages(convId,data.message.id);
    } catch(e) {setErrorMsg(e instanceof Error?e.message:'Could not send file.');}
    finally {setSending(false);}
  };

  const runAction = async (
    action: 'accept' | 'decline' | 'withdraw' | 'block' | 'report' | 'hide',
    reason?: string,
  ) => {
    if (!selectedId) return;
    const res = await authFetch(`/api/conversations/${selectedId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, reason }),
    });
    if (res.ok) {
      setDeclineOpen(false);
      await fetchInbox();
      if (action === 'hide') {
        setSelectedId(null);
      }
    }
  };

  const isFreelancer =
    Boolean(activeConv && user && activeConv.freelancerUserId === user.id);
  const isClient =
    Boolean(activeConv && user && activeConv.clientUserId === user.id);
  const isReadOnly =
    !activeConv ||
    (!isFreelancer && !isClient) ||
    Boolean(activeConv.blockedBy) ||
    activeConv.status === 'closed' ||
    activeConv.status === 'declined' ||
    activeConv.status === 'withdrawn';
  const navigation = user?.role === 'freelancer'
    ? [
        { href: '/freelancer', label: 'Home' },
        { href: '/freelancer/find-work', label: 'Find work' },
        { href: '/freelancer/projects', label: 'Projects' },
        { href: '/inbox', label: 'Messages' },
        { href: '/freelancer/profile', label: 'Profile' },
      ]
    : [
        { href: '/workspace', label: 'Workspace' },
        { href: '/freelancers', label: 'Find freelancers' },
        { href: '/inbox', label: 'Messages' },
      ];

  return (
    <div className="min-h-dvh bg-cream text-forestDeep">
      <header className="sticky top-0 z-30 border-b border-forest/15 bg-cream/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href={user?.role === 'freelancer' ? '/freelancer' : '/workspace'} aria-label="Rhea home">
            <Logo variant="light" width={96} />
          </Link>
          <nav aria-label="Main navigation" className="flex flex-wrap items-center justify-end gap-1">
            {navigation.map((item) => {
              const currentPath = pathname ?? '';
              const active = currentPath === item.href || (item.href !== '/inbox' && currentPath.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-xl px-2.5 py-2 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                    active ? 'bg-forest text-cream' : 'text-forestDeep hover:bg-forest/8'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {user && !user.guest ? (
              <Link href="/account" className="ml-1 hidden rounded-xl border border-forest/20 px-3 py-2 text-sm font-medium hover:bg-forest/5 sm:inline-flex">
                {user.name}
              </Link>
            ) : (
              <Link href="/login" className="ml-1 rounded-xl border border-forest/20 px-3 py-2 text-xs font-medium hover:bg-forest/5 sm:text-sm">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-coralText">Your conversations</p>
              <h1 className="mt-1 font-display text-3xl font-semibold">Inbox</h1>
              <p className="mt-1 text-sm text-forestDeep/70">
                {user?.role === 'freelancer' ? 'Stay connected with your clients and brief requests.' : 'Keep client and freelancer conversations in one place.'}
              </p>
            </div>
            <span className="rounded-full bg-forest/10 px-3 py-1.5 text-xs font-medium text-forestDeep">
              {conversations.length} {conversations.length === 1 ? 'conversation' : 'conversations'}
            </span>
          </div>

        <div className="grid min-h-[72vh] overflow-hidden rounded-2xl border border-forest/20 bg-white md:grid-cols-[320px_1fr]">
          {/* Left pane: list (hidden on mobile when a conversation is selected) */}
          <aside
            aria-label="Conversations list"
            className={`border-r border-forest/15 bg-creamSoft/35 p-3 space-y-2 ${
              selectedId ? 'hidden md:block' : 'block'
            }`}
          >
            {loading ? (
              <p className="p-2 text-xs text-forestDeep/70">Loading inbox...</p>
            ) : conversations.length === 0 ? (
              <p className="p-2 text-xs text-forestDeep/75">
                No conversations yet.
              </p>
            ) : (
              conversations.map((c) => {
                const unread =
                  user?.id === c.clientUserId ? c.clientUnread : c.freelancerUnread;
                const otherName =
                  user?.id === c.clientUserId ? c.freelancerName : c.clientName;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => { if(sending) return; setSelectedId(c.id); setFile(null); setMessages([]); setErrorMsg(null); }}
                    className={`w-full rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                      selectedId === c.id
                        ? 'border-forest bg-white shadow-sm'
                        : 'border-forest/15 bg-cream/60 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-forestDeep truncate">
                        {otherName}
                      </span>
                      {unread > 0 ? (
                        <span className="rounded-full bg-[#B8432F] px-2 py-0.5 text-[10px] font-bold text-white">
                          {unread}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-forestDeep/70">
                      <span className="capitalize">{c.status}</span>
                      {c.isDemo ? <span>Demo</span> : null}
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* Right pane: active thread */}
          <section
            aria-label="Conversation thread"
            className={`flex flex-col ${
              selectedId ? 'flex' : 'hidden md:flex'
            }`}
          >
            {!activeConv ? (
              <div className="flex flex-1 items-center justify-center p-8 text-xs text-forestDeep/70">
                Select a conversation to view messages.
              </div>
            ) : (
              <>
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/15 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {if (!sending) {setSelectedId(null);setFile(null);}}}
                      className="rounded-lg border border-forest/20 px-2 py-1 md:hidden cursor-pointer"
                    >
                      Back
                    </button>
                    <div>
                      <p className="font-semibold text-sm">
                        {user?.id === activeConv.clientUserId
                          ? activeConv.freelancerName
                          : activeConv.clientName}
                      </p>
                      <p className="text-[11px] text-forestDeep/70 capitalize">
                        Status: {activeConv.status}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/brief/${activeConv.snapshotId}/print`}
                      className="inline-flex items-center gap-1 rounded-lg border border-forest/20 px-2.5 py-1 hover:bg-creamSoft"
                    >
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      Open brief
                    </Link>
                    {user?.id === activeConv.freelancerUserId && (
                      <Link href={`/workspace#received=${encodeURIComponent(activeConv.snapshotId)}`} className="inline-flex items-center rounded-lg bg-forest px-2.5 py-1 text-cream">
                        Open in estimator
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => void runAction('block')}
                      className="inline-flex items-center gap-1 rounded-lg border border-forest/20 px-2.5 py-1 hover:bg-creamSoft cursor-pointer"
                    >
                      <ShieldBan className="h-3 w-3" aria-hidden="true" />
                      Block
                    </button>
                    <button
                      type="button"
                      onClick={() => void runAction('report', 'Inappropriate content')}
                      className="inline-flex items-center gap-1 rounded-lg border border-forest/20 px-2.5 py-1 hover:bg-creamSoft cursor-pointer"
                    >
                      <Flag className="h-3 w-3" aria-hidden="true" />
                      Report
                    </button>
                    <button
                      type="button"
                      onClick={() => void runAction('hide')}
                      className="inline-flex items-center gap-1 rounded-lg border border-forest/20 px-2.5 py-1 hover:bg-creamSoft cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Hide for me
                    </button>
                  </div>
                </header>

                {activeConv.isDemo ? (
                  <div className="border-b border-forest/15 bg-creamSoft px-4 py-2 text-xs font-medium text-forestDeep">
                    Demo freelancer. Replies are automated.
                  </div>
                ) : null}

                {/* Request card controls */}
                {activeConv.status === 'requested' ? (
                  <div className="border-b border-forest/15 bg-creamSoft/50 px-4 py-3 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">
                        {isFreelancer
                          ? 'New brief request awaiting your response'
                          : 'Request sent — awaiting freelancer response'}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {isFreelancer ? (
                          <>
                            <Button
                              variant="primary"
                              className="min-h-8! px-3! py-1! text-xs!"
                              onClick={() => void runAction('accept')}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Accept and chat
                            </Button>
                            <Button
                              variant="secondary"
                              className="min-h-8! px-3! py-1! text-xs!"
                              onClick={() => setDeclineOpen((v) => !v)}
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Decline
                            </Button>
                          </>
                        ) : isClient ? (
                          <Button
                            variant="secondary"
                            className="min-h-8! px-3! py-1! text-xs!"
                            onClick={() => void runAction('withdraw')}
                          >
                            Withdraw
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    {declineOpen ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {DECLINE_REASONS.map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => void runAction('decline', r)}
                            className="rounded-full border border-forest/20 bg-white px-2.5 py-1 text-[11px] hover:bg-creamSoft cursor-pointer"
                          >
                            {r}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {groupedByDay.map((group) => (
                    <div key={group.day} className="space-y-2">
                      <p className="text-center font-mono text-[10px] text-forestDeep/60">
                        {group.day}
                      </p>
                      {group.items.map((m) => {
                        const mine = user?.id === m.senderUserId;
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${
                              mine ? 'items-end' : 'items-start'
                            }`}
                          >
                            <div
                              className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs whitespace-pre-wrap break-words ${
                                mine
                                  ? 'bg-forest text-cream'
                                  : 'bg-creamSoft text-forestDeep'
                              }`}
                            >
                              {m.attachment ? <div className="min-w-0 space-y-2">
                                <div className="flex items-center gap-2"><FileText size={18}/><strong className="break-all">{m.attachment.title}</strong></div>
                                <p className="text-[11px] opacity-80">{m.attachment.detail}</p>
                                <a className="block rounded-lg border border-current px-3 py-1.5 text-center font-medium" href={m.attachment.kind === 'file' ? `/api/conversations/${m.conversationId}/attachments/${m.id}` : `/inbox/${m.conversationId}/proposal/${m.id}`}>{m.attachment.kind === 'file' ? 'Download file' : m.attachment.kind === 'estimate' ? 'View full estimate' : 'View design proposal'}</a>
                              </div> : m.body}
                            </div>
                            {m.label ? (
                              <span className="mt-0.5 text-[10px] text-forestDeep/70">
                                {m.label}
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Composer */}
                <div className="border-t border-forest/15 p-3 space-y-2">
                  <p className="text-[11px] text-forestDeep/70">
                    Never share passwords, bank details, or private keys in chat.
                  </p>
                  {errorMsg ? (
                    <div className="flex items-center justify-between text-xs text-[#B8432F]">
                      <span>{errorMsg}</span>
                      {failedBody ? (
                        <button
                          type="button"
                          onClick={() => void sendText(failedBody)}
                          className="underline cursor-pointer"
                        >
                          Retry
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  {isReadOnly ? (
                    <p className="text-xs font-medium text-forestDeep/75">
                      This conversation is read-only.
                    </p>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void sendText(draft);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        maxLength={2000}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Write a message..."
                        aria-label="Message"
                        className="flex-1 rounded-xl border border-forest/20 px-3 py-2 text-xs"
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={sending || !draft.trim()}
                        className="min-h-9! px-4! py-1.5! text-xs!"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Send
                      </Button>
                    </form>
                  )}
                  {!isReadOnly && activeConv.status === 'accepted' && <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-forest/20 px-3 py-2 text-xs"><Paperclip size={14}/> Attach file
                      <input type="file" aria-label="Attach file" className="sr-only" accept=".pdf,.docx,.png,.jpg,.jpeg" disabled={sending} onChange={e=>{const selected=e.target.files?.[0]; e.target.value=''; if(selected){setFile(selected);setErrorMsg(null);}}}/>
                    </label>
                    {file ? <><span className="max-w-[200px] truncate text-xs">{file.name}</span><Button type="button" disabled={sending} onClick={()=>void sendFile()}>Send file</Button><button type="button" disabled={sending} onClick={()=>setFile(null)} className="text-xs underline">Remove</button></> : <span className="text-xs text-forestDeep/70">PDF, Word or image · up to 2 MB</span>}
                  </div>}
                </div>
              </>
            )}
          </section>
        </div>
        </div>
      </main>
    </div>
  );
}
