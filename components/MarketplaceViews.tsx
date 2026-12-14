'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { AlertCircle, Briefcase, CheckCircle2, ExternalLink, FileText, FolderKanban, MessageSquare, Search, Send, UserCheck } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button, Card } from '@/components/ui/AuthPrimitives';
import { isCompleteFreelancerProfile, type FreelancerProfileRecord } from '@/lib/freelancers/schema';
import type { JobRecord, ProjectRecord, ProposalRecord } from '@/lib/marketplace/schema';
import type { ConversationRecord } from '@/lib/chat/schema';
import { getAcceptedConversationsWithoutProjects } from '@/lib/marketplace/project-display';
import { normalizePortfolioUrl } from '@/lib/marketplace/portfolio-url';

export function FindWorkView() {
  const { authFetch } = useAuth();
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [myProposals, setMyProposals] = useState<ProposalRecord[]>([]);
  const [profile, setProfile] = useState<FreelancerProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [typeFilter, setTypeFilter] = useState<'all' | 'website' | 'branding'>('all');
  const [query, setQuery] = useState('');

  const [selectedJob, setSelectedJob] = useState<JobRecord | null>(null);
  const [price, setPrice] = useState('');
  const [timeline, setTimeline] = useState('');
  const [message, setMessage] = useState('');
  const [selectedPortfolio, setSelectedPortfolio] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [jobsRes, propsRes, profileRes] = await Promise.all([
          authFetch('/api/jobs', { cache: 'no-store' }),
          authFetch('/api/proposals', { cache: 'no-store' }),
          authFetch('/api/freelancers/me', { cache: 'no-store' }),
        ]);
        const [jobsData, propsData, profileData] = await Promise.all([
          jobsRes.json().catch(() => ({})),
          propsRes.json().catch(() => ({})),
          profileRes.json().catch(() => ({})),
        ]);
        if (!active) return;
        if (!jobsRes.ok) throw new Error(jobsData.message || 'Could not load open briefs.');
        if (!propsRes.ok) throw new Error(propsData.message || 'Could not load your proposals.');
        if (!profileRes.ok) throw new Error(profileData.message || 'Could not load your freelancer profile.');
        setJobs(Array.isArray(jobsData.jobs) ? jobsData.jobs : []);
        setMyProposals(Array.isArray(propsData.proposals) ? propsData.proposals : []);
        setProfile(profileData.profile ?? null);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load jobs.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [authFetch]);

  const profileComplete = Boolean(profile && isCompleteFreelancerProfile(profile));
  const proposalByJobId = useMemo(() => {
    const map = new Map<string, ProposalRecord>();
    for (const p of myProposals) {
      map.set(p.jobId, p);
    }
    return map;
  }, [myProposals]);

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (typeFilter !== 'all' && job.projectType.toLowerCase() !== typeFilter) return false;
      if (!q) return true;
      return `${job.title} ${job.summary} ${job.scope} ${job.timeline}`.toLowerCase().includes(q);
    });
  }, [jobs, query, typeFilter]);

  async function submitProposal(event: FormEvent) {
    event.preventDefault();
    if (!selectedJob) return;
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const currency = profile?.currency ?? 'INR';
      const res = await authFetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: selectedJob.id,
          price: Number(price),
          currency,
          timeline: timeline.trim(),
          message: message.trim(),
          portfolioLinks: selectedPortfolio.map(normalizePortfolioUrl).filter((link): link is string => link !== null),
        }),
      });
      const data = (await res.json()) as { proposal?: ProposalRecord; message?: string };
      if (!res.ok || !data.proposal) {
        setError(data.message || 'Could not submit proposal.');
      } else {
        setMyProposals((prev) => [data.proposal!, ...prev]);
        setSelectedJob(null);
        setPrice('');
        setTimeline('');
        setMessage('');
        setSelectedPortfolio([]);
        setNotice('Proposal sent! You can track or withdraw it in Proposals.');
      }
    } catch {
      setError('Network error submitting proposal.');
    } finally {
      setSubmitting(false);
    }
  }

  const portfolioOptions = (profile?.portfolio ?? []).flatMap((item) => {
    const url = normalizePortfolioUrl(item.link);
    return url ? [{ ...item, url }] : [];
  });
  const hasInvalidPortfolioLinks = (profile?.portfolio ?? []).some(
    (item) => item.link.trim() && !normalizePortfolioUrl(item.link),
  );

  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-1">
        <p className="font-mono text-xs uppercase tracking-widest text-coralText">
          Open Job Board
        </p>
        <h1 className="font-display text-3xl font-semibold text-forestDeep">Find work</h1>
        <p className="text-sm text-forestDeep/80">
          Browse anonymized client briefs. Client contact details are shared only after your proposal is accepted.
        </p>
      </div>

      {!loading && !profileComplete && (
        <Card tone="soft" className="flex flex-wrap items-center justify-between gap-3 border-coral/35 p-4">
          <div className="flex items-start gap-2.5 text-sm text-forestDeep">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-coralText" aria-hidden="true" />
            <span>
              Complete your profile (bio, location, languages, and rates) before submitting proposals.
            </span>
          </div>
          <Link href="/freelancer/profile">
            <Button variant="primary" className="min-h-10! px-4! py-2! text-xs!">
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Complete profile</span>
            </Button>
          </Link>
        </Card>
      )}

      {notice && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-forest/30 bg-forest/10 px-4 py-3 text-sm text-forestDeep">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 text-forest" aria-hidden="true" />
            {notice}
          </span>
          <Link href="/freelancer/proposals" className="text-xs font-semibold text-forest underline">
            View My proposals
          </Link>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm font-medium text-coralInk">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-forest/15 bg-white p-4 sm:grid-cols-3">
        <label className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-forest/20 bg-cream px-3 py-2 text-sm">
          <Search className="h-4 w-4 text-forest/70" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, scope, or timeline..."
            aria-label="Filter open briefs"
            className="w-full bg-transparent text-forestDeep outline-none"
          />
        </label>
        <select
          value={typeFilter}
          aria-label="Filter by project type"
          onChange={(e) => setTypeFilter(e.target.value as 'all' | 'website' | 'branding')}
          className="rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
        >
          <option value="all">All project types</option>
          <option value="website">Website projects</option>
          <option value="branding">Branding projects</option>
        </select>
      </div>

      {loading ? (
        <Card tone="cream" className="text-sm text-forestDeep/75">
          Loading open client briefs...
        </Card>
      ) : filteredJobs.length === 0 ? (
        <Card tone="cream" className="text-center space-y-2 py-10">
          <Briefcase className="mx-auto h-8 w-8 text-forest/60" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-forestDeep">No open briefs match right now</h2>
          <p className="text-sm text-forestDeep/75">
            When clients publish a brief to the board, it appears here with project type, scope, and timeline.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredJobs.map((job) => {
            const existingProposal = proposalByJobId.get(job.id);
            return (
              <Card key={job.id} tone="cream" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs uppercase tracking-wider text-forestDeep/70">
                    {job.projectType} · {job.timeline} · Brief v{job.briefVersion}
                  </span>
                  {existingProposal && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-0.5 font-mono text-xs font-medium text-forestDeep">
                      <CheckCircle2 className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                      Proposal {existingProposal.status} ({existingProposal.currency} {existingProposal.price.toLocaleString()})
                    </span>
                  )}
                </div>

                <h2 className="font-display text-xl font-semibold text-forestDeep">{job.title}</h2>
                <p className="text-sm leading-relaxed text-forestDeep/85">{job.summary}</p>
                <p className="text-xs font-medium text-forestDeep/75">Scope: {job.scope}</p>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {existingProposal ? (
                    <Link href="/freelancer/proposals">
                      <Button variant="secondary" className="min-h-10! px-4! py-2! text-xs!">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View in My proposals</span>
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      variant="primary"
                      disabled={!profileComplete}
                      className="min-h-10! px-4! py-2! text-xs!"
                      onClick={() => {
                        setSelectedJob(job);
                        setTimeline(job.timeline);
                        setError('');
                      }}
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Submit proposal</span>
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {selectedJob && (
        <Card tone="soft" className="border-forest/25">
          <form onSubmit={(e) => void submitProposal(e)} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-forestDeep">
                Proposal for {selectedJob.title}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="text-xs font-medium text-forestDeep underline cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <label className="space-y-1">
                <span className="font-medium text-forestDeep">
                  Quote price ({profile?.currency ?? 'INR'})
                </span>
                <input
                  className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
                  type="number"
                  min={1}
                  max={100000}
                  required
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-forestDeep">Estimated timeline</span>
                <input
                  className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
                  minLength={2}
                  maxLength={100}
                  required
                  value={timeline}
                  onChange={(event) => setTimeline(event.target.value)}
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-forestDeep">Message to client (min 20 characters)</span>
              <textarea
                className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
                rows={4}
                minLength={20}
                maxLength={3000}
                required
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Explain your approach, what is included in the quote, and any clarifying questions."
              />
            </label>

            {portfolioOptions.length > 0 && (
              <div className="space-y-1.5 text-xs">
                <span className="font-medium text-forestDeep">Attach relevant portfolio links</span>
                <div className="flex flex-wrap gap-2">
                  {portfolioOptions.map((item) => {
                    const checked = selectedPortfolio.includes(item.url);
                    return (
                      <label
                        key={item.url}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 cursor-pointer ${
                          checked ? 'border-forest bg-forest/10 text-forestDeep' : 'border-forest/20 bg-white'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedPortfolio((prev) =>
                              prev.includes(item.url)
                                ? prev.filter((l) => l !== item.url)
                                : [...prev, item.url].slice(0, 5),
                            )
                          }
                          className="accent-forest"
                        />
                        <span>{item.title}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
            {hasInvalidPortfolioLinks && (
              <p className="text-xs text-forestDeep/70">
                Some saved portfolio links are invalid and won’t be attached. You can update them in your profile; this won’t prevent sending your proposal.
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" type="submit" disabled={submitting} className="min-h-10! px-5! py-2! text-xs!">
                {submitting ? 'Sending...' : 'Send proposal'}
              </Button>
              <Button variant="secondary" type="button" onClick={() => setSelectedJob(null)} className="min-h-10! px-4! py-2! text-xs!">
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}
    </main>
  );
}

export function FreelancerProposalsView() {
  const { authFetch } = useAuth();
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await authFetch('/api/proposals', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Could not load proposals.');
        setProposals(data.proposals ?? []);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Could not load proposals.');
      } finally {
        setLoading(false);
      }
    })();
  }, [authFetch]);

  async function withdraw(id: string) {
    setError('');
    setNotice('');
    setWithdrawingId(id);
    try {
      const res = await authFetch(`/api/proposals/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setProposals((items) => items.map((item) => (item.id === id ? { ...item, status: 'withdrawn' } : item)));
        setNotice('Proposal withdrawn.');
      } else {
        setError(data.message || 'Could not withdraw proposal.');
      }
    } catch {
      setError('Network error withdrawing proposal. Please retry.');
    } finally {
      setWithdrawingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-1">
        <p className="font-mono text-xs uppercase tracking-widest text-coralText">Proposals</p>
        <h1 className="font-display text-3xl font-semibold text-forestDeep">My proposals</h1>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coralInk">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-forest/30 bg-forest/10 px-4 py-3 text-sm text-forestDeep">
          {notice}
        </div>
      )}

      {loading ? (
        <Card tone="cream" className="text-sm text-forestDeep/75">Loading your proposals...</Card>
      ) : proposals.length === 0 ? (
        <Card tone="cream" className="text-center space-y-3 py-10">
          <FileText className="mx-auto h-8 w-8 text-forest/60" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-forestDeep">No proposals sent yet</h2>
          <p className="text-sm text-forestDeep/75">
            Browse open client briefs on Find work and send your first quote.
          </p>
          <Link href="/freelancer/find-work" className="inline-block">
            <Button variant="primary" className="min-h-10! px-4! py-2! text-xs!">Browse open briefs</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4">
          {proposals.map((item) => (
            <Card key={item.id} tone="cream" className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-display text-lg font-semibold text-forestDeep">
                  {item.currency} {item.price.toLocaleString()} · {item.timeline}
                </p>
                <span className="rounded-full bg-creamSoft px-2.5 py-0.5 font-mono text-xs font-medium capitalize text-forestDeep">
                  {item.status}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-forestDeep/85">{item.message}</p>
              {item.status === 'submitted' && (
                <div className="pt-2">
                  <Button
                    variant="secondary"
                    disabled={Boolean(withdrawingId)}
                    className="min-h-9! px-3! py-1.5! text-xs!"
                    onClick={() => void withdraw(item.id)}
                  >
                    {withdrawingId === item.id ? 'Withdrawing...' : 'Withdraw proposal'}
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}

export function ProjectsView() {
  const { authFetch } = useAuth();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const projectLoadInFlight = useRef(false);

  const loadProjects = useCallback(async (backgroundRefresh = false) => {
    if (projectLoadInFlight.current) return;
    projectLoadInFlight.current = true;
    if (!backgroundRefresh) setLoading(true);
    try {
      const [projectsResponse, conversationsResponse] = await Promise.all([
        authFetch('/api/projects', { cache: 'no-store' }),
        authFetch('/api/conversations', { cache: 'no-store' }),
      ]);
      const [projectsData, conversationsData] = await Promise.all([
        projectsResponse.json().catch(() => ({})),
        conversationsResponse.json().catch(() => ({})),
      ]);
      if (!projectsResponse.ok || !Array.isArray(projectsData.projects)) {
        throw new Error(projectsData.message || 'Could not load projects.');
      }
      if (!conversationsResponse.ok || !Array.isArray(conversationsData.conversations)) {
        throw new Error(conversationsData.message || 'Could not load accepted conversations.');
      }
      setProjects(projectsData.projects);
      setConversations(conversationsData.conversations);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load projects.');
    } finally {
      projectLoadInFlight.current = false;
      setLoading(false);
    }
  }, [authFetch]);

  const acceptedConversations = getAcceptedConversationsWithoutProjects(projects, conversations);

  useEffect(() => {
    queueMicrotask(() => void loadProjects());
    const refresh = () => {
      if (!document.hidden) void loadProjects(true);
    };
    const interval = window.setInterval(refresh, 15_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [loadProjects]);

  async function update(id: string, status: ProjectRecord['status']) {
    setError('');
    setNotice('');
    setUpdatingId(id);
    try {
      const res = await authFetch(`/api/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.project) {
        setProjects((items) => items.map((item) => (item.id === id ? data.project : item)));
        setNotice('Project status updated.');
      } else {
        setError(data.message || 'Could not update project status.');
      }
    } catch {
      setError('Network error updating project status. Please retry.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-1">
        <p className="font-mono text-xs uppercase tracking-widest text-coralText">Active Work</p>
        <h1 className="font-display text-3xl font-semibold text-forestDeep">Projects</h1>
        <Link href="/freelancer/projects/estimator" className="inline-flex mt-3 rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm font-semibold text-forestDeep">Import an external brief</Link>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coralInk">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-forest/30 bg-forest/10 px-4 py-3 text-sm text-forestDeep">
          {notice}
        </div>
      )}

      {loading ? (
        <Card tone="cream" className="text-sm text-forestDeep/75">Loading your projects...</Card>
      ) : projects.length === 0 && acceptedConversations.length === 0 ? (
        <Card tone="cream" className="text-center space-y-3 py-10">
          <FolderKanban className="mx-auto h-8 w-8 text-forest/60" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-forestDeep">No accepted projects yet</h2>
          <p className="text-sm text-forestDeep/75">
            Accepted proposals and inbox briefs you take on appear here with a link to the full brief and client chat.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {projects.map((project) => {
            const conversation = conversations.find(c => c.status === 'accepted' && c.projectId === project.id && c.snapshotId === project.snapshotId);
            return (
            <Card key={project.id} tone="cream" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-forestDeep/75">
                  Revision rounds used: {project.revisionRound}
                </span>
                <span className="rounded-full bg-forest/10 px-2.5 py-0.5 font-mono text-xs font-semibold capitalize text-forestDeep">
                  {project.status.replace('_', ' ')}
                </span>
              </div>


              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link href={`/brief/${encodeURIComponent(project.snapshotId)}/print`}>
                  <Button variant="secondary" className="min-h-9! px-3! py-1.5! text-xs!">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open full brief</span>
                  </Button>
                </Link>
                {conversation && <Link href={`/freelancer/projects/estimator#received=${encodeURIComponent(conversation.snapshotId)}&conversation=${encodeURIComponent(conversation.id)}&project=${encodeURIComponent(project.id)}`} className="rounded-xl border border-forest/20 bg-white px-3 py-2 text-xs font-semibold">Brief, estimate &amp; design</Link>}
                <Link href={conversation ? `/inbox/${encodeURIComponent(conversation.id)}` : "/inbox"}>
                  <Button variant="secondary" className="min-h-9! px-3! py-1.5! text-xs!">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Messages</span>
                  </Button>
                </Link>
                {project.status === 'accepted' && (
                  <Button variant="primary" disabled={Boolean(updatingId)} className="min-h-9! px-3! py-1.5! text-xs!" onClick={() => void update(project.id, 'in_progress')}>
                    {updatingId === project.id ? 'Updating...' : 'Start work'}
                  </Button>
                )}
                {project.status === 'in_progress' && (
                  <Button variant="primary" disabled={Boolean(updatingId)} className="min-h-9! px-3! py-1.5! text-xs!" onClick={() => void update(project.id, 'in_review')}>
                    {updatingId === project.id ? 'Updating...' : 'Submit for review'}
                  </Button>
                )}
              </div>
            </Card>
          );})}
          {acceptedConversations.map((conversation) => (
            <Card key={conversation.id} tone="cream" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-forestDeep">
                  Brief from {conversation.clientName}
                </h2>
                <span className="rounded-full bg-forest/10 px-2.5 py-0.5 font-mono text-xs font-semibold capitalize text-forestDeep">
                  Accepted
                </span>
              </div>
              <p className="text-sm text-forestDeep/75">
                This brief was accepted in your inbox. Continue planning and coordinating with your client there.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link href={`/brief/${encodeURIComponent(conversation.snapshotId)}/print`}>
                  <Button variant="secondary" className="min-h-9! px-3! py-1.5! text-xs!">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open full brief</span>
                  </Button>
                </Link>
                <Link href={`/inbox/${encodeURIComponent(conversation.id)}`}>
                  <Button variant="primary" className="min-h-9! px-3! py-1.5! text-xs!">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open conversation</span>
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}

export function ClientProposalsView() {
  const { authFetch } = useAuth();
  const [jobs, setJobs] = useState<JobRecord[]>([]);
  const [proposals, setProposals] = useState<Record<string, ProposalRecord[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await authFetch('/api/client/jobs', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Could not load published briefs.');
        const loadedJobs: JobRecord[] = data.jobs ?? [];
        const entries = await Promise.all(
          loadedJobs.map(async (job) => {
            const pRes = await authFetch(`/api/proposals?jobId=${encodeURIComponent(job.id)}`, { cache: 'no-store' });
            const pData = await pRes.json().catch(() => ({}));
            if (!pRes.ok) {
              throw new Error(pData.message || `Could not load proposals for "${job.title}".`);
            }
            return [job.id, pData.proposals ?? []] as const;
          }),
        );
        setJobs(loadedJobs);
        setProposals(Object.fromEntries(entries));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Could not load proposals.');
      } finally {
        setLoading(false);
      }
    })();
  }, [authFetch]);

  async function accept(jobId: string, proposalId: string) {
    setError('');
    setNotice('');
    setPendingAction(`${jobId}:accept`);
    try {
      const res = await authFetch(`/api/jobs/${jobId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setJobs((items) => items.filter((job) => job.id !== jobId));
        setNotice('Proposal accepted! Other proposals were closed and the full brief is now shared with your chosen freelancer.');
      } else {
        setError(data.message || 'Could not accept proposal.');
      }
    } catch {
      setError('Network error accepting proposal. Please retry.');
    } finally {
      setPendingAction(null);
    }
  }

  async function withdrawJob(jobId: string) {
    setError('');
    setNotice('');
    setPendingAction(`${jobId}:withdraw`);
    try {
      const res = await authFetch(`/api/jobs/${jobId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (res.ok) {
        setJobs((items) => items.filter((job) => job.id !== jobId));
        setNotice('Job withdrawn from the open board.');
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.message || 'Could not withdraw job.');
      }
    } catch {
      setError('Network error withdrawing job. Please retry.');
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 space-y-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/workspace" className="text-xs font-semibold text-forest underline">
            Back to workspace
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold text-forestDeep">
            Published briefs &amp; proposals
          </h1>
        </div>
      </div>

      {notice && (
        <div role="status" className="rounded-xl border border-forest/30 bg-forest/10 px-4 py-3 text-sm font-medium text-forestDeep">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coralInk">
          {error}
        </div>
      )}

      {loading ? (
        <Card tone="cream" className="text-sm text-forestDeep/75">Loading published briefs...</Card>
      ) : jobs.length === 0 ? (
        <Card tone="cream" className="text-center space-y-2 py-10">
          <h2 className="font-display text-xl font-semibold text-forestDeep">No open briefs published yet</h2>
          <p className="text-sm text-forestDeep/75">
            From your brief step, click &ldquo;Publish to freelancers&rdquo; to post an anonymized summary and receive proposals.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {jobs.map((job) => (
            <Card key={job.id} tone="cream" className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-forest/15 pb-3">
                <div>
                  <p className="font-mono text-xs text-forestDeep/70">
                    {job.projectType} · {job.timeline}
                  </p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-forestDeep">{job.title}</h2>
                </div>
                <Button
                  variant="secondary"
                  disabled={pendingAction?.startsWith(`${job.id}:`) ?? false}
                  className="min-h-9! px-3! py-1.5! text-xs!"
                  onClick={() => void withdrawJob(job.id)}
                >
                  {pendingAction === `${job.id}:withdraw` ? 'Withdrawing...' : 'Withdraw job'}
                </Button>
              </div>

              {(proposals[job.id] ?? []).length === 0 ? (
                <p className="text-sm text-forestDeep/75">No proposals submitted yet.</p>
              ) : (
                <div className="grid gap-3">
                  {(proposals[job.id] ?? []).map((item) => (
                    <div key={item.id} className="rounded-xl border border-forest/15 bg-white p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-forestDeep">
                          {item.freelancerName} · {item.currency} {item.price.toLocaleString()} ({item.timeline})
                        </p>
                        <span className="rounded-full bg-creamSoft px-2.5 py-0.5 font-mono text-xs capitalize text-forestDeep">
                          {item.status}
                        </span>
                      </div>
                      <p className="text-sm text-forestDeep/85">{item.message}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Link href={`/freelancer/profile/${encodeURIComponent(item.freelancerUserId)}`}>
                          <Button variant="secondary" className="min-h-9! px-3! py-1.5! text-xs!">
                            View profile &amp; projects
                          </Button>
                        </Link>
                        {item.status === 'submitted' && (
                          <Button
                            variant="primary"
                            disabled={pendingAction?.startsWith(`${job.id}:`) ?? false}
                            className="min-h-9! px-3! py-1.5! text-xs!"
                            onClick={() => void accept(job.id, item.id)}
                          >
                            {pendingAction === `${job.id}:accept` ? 'Accepting...' : 'Accept proposal'}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
