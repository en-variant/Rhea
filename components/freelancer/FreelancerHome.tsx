'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Briefcase, CheckCircle2, CircleDashed, FileText, FolderKanban, MessageSquare, UserCheck } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button, Card } from '@/components/ui/AuthPrimitives';
import type { AuthUser } from '@/lib/auth';
import { isCompleteFreelancerProfile, type FreelancerProfileRecord } from '@/lib/freelancers/schema';
import type { JobRecord, ProjectRecord, ProposalRecord } from '@/lib/marketplace/schema';
import type { ConversationRecord } from '@/lib/chat/schema';
import { recommendJobs } from '@/lib/freelancers/recommendations';
import { getAcceptedConversationsWithoutProjects } from '@/lib/marketplace/project-display';

interface HomeSummary {
  profile: FreelancerProfileRecord | null;
  jobs: JobRecord[];
  openJobsCount: number;
  proposals: ProposalRecord[];
  projects: ProjectRecord[];
  conversations: ConversationRecord[];
  unreadMessages: number;
}

export function FreelancerHome({ user }: { user: AuthUser }) {
  const { authFetch } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<HomeSummary>({
    profile: null,
    jobs: [],
    openJobsCount: 0,
    proposals: [],
    projects: [],
    conversations: [],
    unreadMessages: 0,
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [profileRes, jobsRes, proposalsRes, projectsRes, convRes] = await Promise.all([
          authFetch('/api/freelancers/me', { cache: 'no-store' }),
          authFetch('/api/jobs', { cache: 'no-store' }),
          authFetch('/api/proposals', { cache: 'no-store' }),
          authFetch('/api/projects', { cache: 'no-store' }),
          authFetch('/api/conversations', { cache: 'no-store' }),
        ]);

        const [profileData, jobsData, proposalsData, projectsData, convData] = await Promise.all([
          profileRes.ok ? profileRes.json() : null,
          jobsRes.ok ? jobsRes.json() : null,
          proposalsRes.ok ? proposalsRes.json() : null,
          projectsRes.ok ? projectsRes.json() : null,
          convRes.ok ? convRes.json() : null,
        ]);

        if (!active) return;

        const jobs: JobRecord[] = Array.isArray(jobsData?.jobs) ? jobsData.jobs : [];
        const proposals: ProposalRecord[] = Array.isArray(proposalsData?.proposals) ? proposalsData.proposals : [];
        const projects: ProjectRecord[] = Array.isArray(projectsData?.projects) ? projectsData.projects : [];
        const conversations: ConversationRecord[] = Array.isArray(convData?.conversations) ? convData.conversations : [];
        const unreadMessages =
          typeof convData?.unreadTotal === 'number'
            ? convData.unreadTotal
            : conversations.reduce((sum, c) => sum + (c.freelancerUnread ?? 0), 0);

        setSummary({
          profile: profileData?.profile ?? null,
          jobs,
          openJobsCount: jobs.length,
          proposals,
          projects,
          conversations,
          unreadMessages,
        });
      } catch {
        if (active) setError('Could not load your freelancer overview. Please refresh to try again.');
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [authFetch]);

  const profileComplete = Boolean(summary.profile && isCompleteFreelancerProfile(summary.profile));
  const pendingProposals = summary.proposals.filter((p) => p.status === 'submitted');
  const activeProjects = summary.projects.filter((p) => p.status !== 'completed' && p.status !== 'cancelled');
  const acceptedConversations = getAcceptedConversationsWithoutProjects(summary.projects, summary.conversations);
  const activeProjectCount = activeProjects.length + acceptedConversations.length;
  const appliedJobIds = new Set(summary.proposals.map((proposal) => proposal.jobId));
  const activeJobIds = new Set(activeProjects.map((project) => project.jobId));
  const suggestedJobs = recommendJobs(
    summary.jobs.filter((job) => !appliedJobIds.has(job.id) && !activeJobIds.has(job.id)),
    summary.profile,
  );

  const refreshWork = useCallback(async () => {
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
        throw new Error('Could not refresh your projects.');
      }
      if (!conversationsResponse.ok || !Array.isArray(conversationsData.conversations)) {
        throw new Error('Could not refresh your accepted conversations.');
      }
      const conversations: ConversationRecord[] = conversationsData.conversations;
      const unreadMessages = typeof conversationsData.unreadTotal === 'number'
        ? conversationsData.unreadTotal
        : conversations.reduce((sum, conversation) => sum + (conversation.freelancerUnread ?? 0), 0);
      setSummary((current) => ({
        ...current,
        projects: projectsData.projects,
        conversations,
        unreadMessages,
      }));
      setError(null);
    } catch {
      setError('Could not refresh your work. Please check your connection and retry.');
    }
  }, [authFetch]);

  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) void refreshWork();
    };
    const interval = window.setInterval(refresh, 15_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [refreshWork]);

  return (
    <main className="space-y-7">
      <section className="overflow-hidden rounded-3xl border border-forest/10 bg-gradient-to-br from-creamSoft/80 via-cream to-[#e9efe5] p-5 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-widest text-coralText">
          Your freelancer workspace
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="font-display text-3xl font-semibold text-forestDeep sm:text-4xl">
              Welcome, {user.name}!
            </h1>
            <p className="mt-2 max-w-2xl text-base leading-relaxed text-forestDeep/75">
              {loading
                ? 'We’re getting your workspace ready.'
                : profileComplete
                ? 'Good to have you here. We’ve gathered opportunities that fit your skills and put your ongoing work up front.'
                : 'Let’s get your profile ready, then find client briefs that fit the work you do best.'}
            </p>
          </div>
          {!loading && profileComplete && (
            <Link href="/freelancer/profile" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-forest/20 bg-white/80 px-4 py-2 text-sm font-semibold text-forestDeep transition-colors hover:bg-white">
              <UserCheck className="h-4 w-4 text-forest" aria-hidden="true" />
              Profile ready · Edit
            </Link>
          )}
        </div>
      </section>

      {error && (
        <Card tone="soft" role="alert" className="border-coral/40 text-sm text-coralInk">
          {error}
        </Card>
      )}

      <section aria-label="Your work at a glance" className="grid gap-3 sm:grid-cols-3">
        <Link href="/freelancer/projects" className="group rounded-2xl border border-forest/15 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-md sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-forestDeep/65">Active projects</p>
              <p className="mt-1 font-display text-3xl font-semibold text-forestDeep">{loading ? '—' : activeProjectCount}</p>
              <p className="mt-1 text-xs text-forestDeep/65">{activeProjectCount ? 'Keep your current work moving' : 'Your next project can start here'}</p>
            </div>
            <span className="grid size-10 place-items-center rounded-xl bg-forest/10 text-forest transition-colors group-hover:bg-forest group-hover:text-cream">
              <FolderKanban className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
        </Link>
        <Link href="/freelancer/proposals" className="group rounded-2xl border border-forest/15 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-md sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-forestDeep/65">Proposals to hear back on</p>
              <p className="mt-1 font-display text-3xl font-semibold text-forestDeep">{loading ? '—' : pendingProposals.length}</p>
              <p className="mt-1 text-xs text-forestDeep/65">Check your latest submissions</p>
            </div>
            <span className="grid size-10 place-items-center rounded-xl bg-forest/10 text-forest transition-colors group-hover:bg-forest group-hover:text-cream">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
        </Link>
        <Link href="/inbox" className="group rounded-2xl border border-forest/15 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-md sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-forestDeep/65">Unread messages</p>
              <p className="mt-1 font-display text-3xl font-semibold text-forestDeep">{loading ? '—' : summary.unreadMessages}</p>
              <p className="mt-1 text-xs text-forestDeep/65">{summary.unreadMessages ? 'A client may be waiting for you' : 'Stay in touch with clients'}</p>
            </div>
            <span className="grid size-10 place-items-center rounded-xl bg-forest/10 text-forest transition-colors group-hover:bg-forest group-hover:text-cream">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
        </Link>
      </section>

      {!loading && profileComplete && (
        <section aria-labelledby="suggested-jobs-title" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-coralText">Recommended for you</p>
              <h2 id="suggested-jobs-title" className="mt-1 font-display text-2xl font-semibold text-forestDeep">
                Projects that fit your skills
              </h2>
              <p className="mt-1 text-sm text-forestDeep/70">A shortlist based on the services and industries in your profile.</p>
            </div>
            <Link href="/freelancer/find-work" className="text-sm font-semibold text-forest underline underline-offset-4">
              Browse all briefs
            </Link>
          </div>
          {suggestedJobs.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-3">
              {suggestedJobs.map((job) => (
                <Card key={job.id} tone="cream" className="flex flex-col justify-between gap-4 border-forest/20 shadow-md">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex rounded-full bg-forest/10 px-2.5 py-1 font-mono text-[11px] font-medium text-forestDeep">{job.projectType}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f1e7] px-2.5 py-1 text-[10px] font-semibold text-forest">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Skill match
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-forestDeep">{job.title}</h3>
                    <p className="line-clamp-3 text-sm leading-relaxed text-forestDeep/75">{job.summary}</p>
                  </div>
                  <Link href="/freelancer/find-work" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-cream transition-colors hover:bg-forestDeep">
                    Explore this project <Briefcase className="ml-1 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <Card tone="soft" className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-forestDeep/80">
                No new matching briefs right now. We’ll show them here as clients post work.
              </p>
              <Link href="/freelancer/find-work" className="text-sm font-semibold text-forest underline underline-offset-4">
                Browse all open briefs
              </Link>
            </Card>
          )}
        </section>
      )}

      {/* Keep profile setup prominent only until the freelancer profile is complete. */}
      <section aria-label="Freelancer shortcuts" className={`grid gap-4 ${!loading && !profileComplete ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        {!loading && !profileComplete && (
        <Card tone="cream" className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-forest">Your next step</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-coral/15 px-2.5 py-0.5 font-mono text-xs font-medium text-coralText">
                <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
                Setup needed
              </span>
            </div>
            <h2 className="font-display text-xl font-semibold text-forestDeep">
              Set up your profile
            </h2>
            <p className="text-sm leading-relaxed text-forestDeep/80">
              Add your skills, pricing, portfolio and availability. Your profile must be complete before you can send proposals.
            </p>
          </div>
          <Link href="/freelancer/profile">
            <Button variant="primary" className="w-full">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              <span>Complete setup</span>
            </Button>
          </Link>
        </Card>
        )}

        <Card tone="cream" className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-forest">Explore opportunities</span>
              <span className="rounded-full bg-forest/10 px-2.5 py-0.5 font-mono text-xs font-medium text-forestDeep">
                {loading ? '...' : `${summary.openJobsCount} open`}
              </span>
            </div>
            <h2 className="font-display text-xl font-semibold text-forestDeep">
              Find open client briefs
            </h2>
            <p className="text-sm leading-relaxed text-forestDeep/80">
              Browse project summaries posted by clients with scope, timeline and features—no external link needed.
            </p>
          </div>
          <Link href="/freelancer/find-work">
            <Button variant={profileComplete ? 'primary' : 'secondary'} className="w-full">
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              <span>Browse open briefs</span>
            </Button>
          </Link>
        </Card>

        <Card tone="cream" className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-forest">Your work</span>
              <span className="rounded-full bg-forest/10 px-2.5 py-0.5 font-mono text-xs font-medium text-forestDeep">
                {loading ? '...' : `${activeProjects.length} active`}
              </span>
            </div>
            <h2 className="font-display text-xl font-semibold text-forestDeep">
              Manage proposals &amp; projects
            </h2>
            <p className="text-sm leading-relaxed text-forestDeep/80">
              Track sent proposals, chat with clients, and deliver work once a client accepts your proposal.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/freelancer/proposals" className="flex-1">
              <Button variant="secondary" className="w-full">
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Proposals ({pendingProposals.length})</span>
              </Button>
            </Link>
            <Link href="/freelancer/projects" className="flex-1">
              <Button variant="secondary" className="w-full">
                <FolderKanban className="h-4 w-4" aria-hidden="true" />
                <span>Projects</span>
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      <Card tone="soft" className="flex flex-wrap items-center justify-between gap-4 border border-forest/15 p-5">
        <div className="flex items-start gap-3">
          <MessageSquare className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-semibold text-forestDeep">Client messages</h2>
            <p className="mt-1 text-sm text-forestDeep/75">
              {loading ? 'Checking for new messages…' : summary.unreadMessages > 0
                ? `You have ${summary.unreadMessages} unread message${summary.unreadMessages === 1 ? '' : 's'} from clients.`
                : 'Open your inbox to continue conversations and respond to brief requests.'}
            </p>
          </div>
        </div>
        <Link href="/inbox">
          <Button variant="primary">
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>Open messages</span>
          </Button>
        </Link>
      </Card>

    </main>
  );
}
