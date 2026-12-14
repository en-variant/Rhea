'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, MapPin, Scale, Search, Send, X } from 'lucide-react';
import { SendBriefModal } from '@/components/chat/SendBriefModal';
import { Button } from '@/components/ui/AuthPrimitives';
import { calcEstimateRange } from '@/lib/estimate/calc';
import { formatEstimateLine } from '@/lib/estimate/format';
import {
  FREELANCER_AVAILABILITY,
  FREELANCER_CURRENCIES,
  FREELANCER_INDUSTRIES,
  FREELANCER_SERVICES,
  type PublicFreelancerProfile,
} from '@/lib/freelancers/schema';
import { useAuth } from '@/components/auth/AuthProvider';
import type { BriefSnapshotRecord } from '@/lib/snapshots/schema';

function FreelancersDirectoryContent() {
  const searchParams = useSearchParams();
  const routeSnapshotId = searchParams.get('snapshot');
  // Static-shell/client navigation can briefly omit the query. Recover the
  // exact ID from the address bar after hydration, never from a different brief.
  const [browserSnapshotId, setBrowserSnapshotId] = useState<string | null>(null);
  useEffect(() => {
    setBrowserSnapshotId(new URLSearchParams(window.location.search).get('snapshot'));
  }, [routeSnapshotId]);
  const attachedSnapshotId = routeSnapshotId ?? browserSnapshotId;
  const [briefSelection, setBriefSelection] = useState<{ attachedId: string | null; selectedId: string } | null>(null);
  const snapshotId = briefSelection?.attachedId === attachedSnapshotId ? briefSelection.selectedId : attachedSnapshotId;
  const { loading: authLoading, user, authFetch, refreshSession } = useAuth();
  const userId = user?.id;
  const isClient = user?.role === 'client' && !user.guest;
  const recoveredSession = useRef(false);
  const [checkingSession, setCheckingSession] = useState(false);
  useEffect(() => {
    if (authLoading || user || recoveredSession.current || !refreshSession) return;
    recoveredSession.current = true;
    setCheckingSession(true);
    void refreshSession().finally(() => setCheckingSession(false));
  }, [authLoading, user, refreshSession]);
  const [fetchedSnapshot, setFetchedSnapshot] = useState<BriefSnapshotRecord | null>(null);
  const [loadFailure, setLoadFailure] = useState<{ id: string; message: string } | null>(null);
  const [savedBriefs, setSavedBriefs] = useState<BriefSnapshotRecord[]>([]);
  const [briefListError, setBriefListError] = useState('');
  useEffect(() => {
    if (authLoading || !userId || !isClient) return;
    let cancelled = false;
    void authFetch('/api/snapshots', { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Could not load saved briefs.');
        const data = await response.json() as { snapshots?: BriefSnapshotRecord[] };
        if (!Array.isArray(data.snapshots)) throw new Error('Invalid saved brief response.');
        if (!cancelled) {
          setSavedBriefs(data.snapshots.filter(row => row.ownerUserId === userId));
          setBriefListError('');
        }
      })
      .catch(() => { if (!cancelled) setBriefListError('Could not load saved briefs. Refresh to retry.'); });
    return () => { cancelled = true; };
  }, [authFetch, authLoading, userId, isClient]);

  useEffect(() => {
    if (authLoading || !snapshotId || !userId || !isClient) return;
    let cancelled = false;
    authFetch('/api/snapshots/' + encodeURIComponent(snapshotId), { cache: 'no-store' })
      .then(async response => {
        const data = await response.json() as { snapshot?: BriefSnapshotRecord; message?: string };
        if (!response.ok || !data.snapshot || data.snapshot.id !== snapshotId || data.snapshot.ownerUserId !== userId) {
          throw new Error(data.message || 'Could not verify the attached brief (' + response.status + ').');
        }
        if (!cancelled) { setFetchedSnapshot(data.snapshot); setLoadFailure(null); }
      })
      .catch(error => {
        if (!cancelled) setLoadFailure({ id: snapshotId, message: error instanceof Error ? error.message : 'Could not load the attached brief.' });
      });
    return () => { cancelled = true; };
  }, [authFetch, authLoading, snapshotId, userId, isClient]);

  // The authenticated list is an independent authoritative source for the same
  // immutable snapshot (e.g. when the individual dynamic route fails).
  const snapshot = isClient && snapshotId && userId
    ? (fetchedSnapshot?.id === snapshotId && fetchedSnapshot.ownerUserId === userId
      ? fetchedSnapshot
      : savedBriefs.find(row => row.id === snapshotId && row.ownerUserId === userId) ?? null)
    : null;
  const snapshotError = !snapshot && loadFailure?.id === snapshotId ? loadFailure.message : '';
  const snapshotLoading = Boolean(authLoading || checkingSession || (snapshotId && isClient && !snapshotError && !snapshot));

  const [profiles, setProfiles] = useState<PublicFreelancerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshError, setRefreshError] = useState('');
  const [query, setQuery] = useState('');
  const [industry, setIndustry] = useState<string>('All');
  const [service, setService] = useState<string>('All');
  const [availability, setAvailability] = useState<string>('All');
  const [currencyFilter, setCurrencyFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'match' | 'price_asc' | 'price_desc'>('match');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareError, setCompareError] = useState('');
  const [sendTarget, setSendTarget] = useState<PublicFreelancerProfile | null>(null);

  useEffect(() => {
    let cancelled = false;
    let inFlight = false;

    async function refreshProfiles() {
      if (inFlight) return;
      inFlight = true;
      try {
        const response = await authFetch('/api/freelancers', { cache: 'no-store' });
        if (!response.ok) throw new Error('Could not refresh the freelancer directory.');
        const data = (await response.json()) as { profiles?: PublicFreelancerProfile[] };
        if (!Array.isArray(data.profiles)) {
          throw new Error('The freelancer directory returned invalid data.');
        }
        if (!cancelled) {
          setProfiles(data.profiles);
          setRefreshError('');
        }
      } catch {
        if (!cancelled) {
          setRefreshError('Could not refresh freelancers. Check your connection and try again.');
        }
      } finally {
        inFlight = false;
        if (!cancelled) setLoading(false);
      }
    }

    void refreshProfiles();
    const interval = window.setInterval(() => {
      if (!document.hidden) void refreshProfiles();
    }, 15_000);
    const handleVisibilityChange = () => {
      if (!document.hidden) void refreshProfiles();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authFetch]);

  const summary = snapshot?.id === snapshotId ? snapshot.summary : null;
  const confirmedCount = summary?.confirmedCount ?? 0;
  const pagesCount = summary?.pagesCount ?? 0;
  const sectionsCount = summary?.sectionsCount ?? 0;
  const canSendBrief = Boolean(isClient && snapshotId && snapshot?.id === snapshotId && snapshot.ownerUserId === userId);
  const prepareBriefHref = snapshotId && !isClient
    ? '/login?next=' + encodeURIComponent('/freelancers?snapshot=' + encodeURIComponent(snapshotId))
    : '/workspace';
  const hasActiveFilters = Boolean(
    query.trim() ||
    industry !== 'All' ||
    service !== 'All' ||
    availability !== 'All' ||
    currencyFilter !== 'All',
  );

  const filtered = useMemo(() => {
    const list = profiles.filter((p) => {
      const search = query.trim().toLocaleLowerCase();
      if (search) {
        const searchable = [
          p.displayName,
          p.headline,
          p.bio,
          p.location,
          ...p.industries,
          ...p.services,
          ...(p.skills ?? []),
        ].join(' ').toLocaleLowerCase();
        if (!searchable.includes(search)) return false;
      }
      if (industry !== 'All' && !p.industries.includes(industry as never) && !p.skills?.includes(industry)) {
        return false;
      }
      if (service !== 'All' && !p.services.includes(service as never) && !p.skills?.includes(service)) {
        return false;
      }
      if (availability !== 'All' && p.availability !== availability) {
        return false;
      }
      if (currencyFilter !== 'All' && p.currency !== currencyFilter) {
        return false;
      }
      return true;
    });

    if (sortBy === 'match') {
      if (!snapshot) return [...list].sort((a, b) => a.displayName.localeCompare(b.displayName));
      const briefServices = snapshot.state.projectType === 'branding'
        ? ['Branding & Logo', 'Design']
        : ['Full Website', 'Frontend Build', 'E-commerce', 'Booking Setup', 'Design'];
      return [...list].sort((a, b) => {
        const score = (profile: PublicFreelancerProfile) =>
          profile.services.filter((item) => briefServices.includes(item)).length;
        return score(b) - score(a) || a.displayName.localeCompare(b.displayName);
      });
    }

    if (sortBy === 'price_asc' || sortBy === 'price_desc') {
      // Never mix currencies when sorting by price: require a currency filter or group by currency
      const dir = sortBy === 'price_asc' ? 1 : -1;
      return [...list].sort((a, b) => {
        if (a.currency !== b.currency) {
          return a.currency.localeCompare(b.currency);
        }
        const ra = a.hourlyRate ?? Number.MAX_SAFE_INTEGER;
        const rb = b.hourlyRate ?? Number.MAX_SAFE_INTEGER;
        return (ra - rb) * dir;
      });
    }
    return list;
  }, [profiles, query, industry, service, availability, currencyFilter, sortBy, snapshot]);

  const compareList = useMemo(
    () => profiles.filter((p) => compareIds.includes(p.userId)),
    [profiles, compareIds],
  );

  const toggleCompare = (userId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(userId)) {
        setCompareError('');
        return prev.filter((id) => id !== userId);
      }
      if (prev.length >= 3) {
        setCompareError('Compare up to three freelancers at a time. Remove one to add another.');
        return prev;
      }
      setCompareError('');
      return [...prev, userId];
    });
  };

  return (
    <main className={`min-h-dvh bg-cream text-forestDeep px-4 py-6 sm:px-6 sm:py-8 ${compareList.length ? 'pb-28' : ''}`}>
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-3xl border border-forest/10 bg-gradient-to-br from-creamSoft/80 via-cream to-[#e9efe5] p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="space-y-1">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-forestDeep/75 hover:text-forest hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Workspace
            </Link>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-coralText">Find the right fit</p>
            <h1 className="font-display text-3xl font-semibold text-forestDeep sm:text-4xl">Freelancer directory</h1>
            <p className="max-w-2xl text-sm leading-relaxed text-forestDeep/75 sm:text-base">
              Compare skills, availability, and estimated costs. Send your brief to the freelancer you choose to start a conversation.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-forest/10 bg-white/75 px-4 py-3 text-sm shadow-sm">
            <span className="grid size-8 place-items-center rounded-full bg-forest text-xs font-bold text-cream">1</span>
            <span className="font-medium">Explore</span>
            <span className="text-forestDeep/35">→</span>
            <span className={`grid size-8 place-items-center rounded-full text-xs font-bold ${compareList.length ? 'bg-forest text-cream' : 'bg-forest/10 text-forestDeep'}`}>{compareList.length ? '✓' : '2'}</span>
            <span className="font-medium">Compare</span>
            <span className="text-forestDeep/35">→</span>
            <span className={`grid size-8 place-items-center rounded-full text-xs font-bold ${canSendBrief ? 'bg-forest text-cream' : 'bg-forest/10 text-forestDeep'}`}>3</span>
            <span className="font-medium">Connect</span>
          </div>
        </div>

        <div className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
          snapshotError ? 'border-coral/35 bg-coral/10' : canSendBrief ? 'border-forest/15 bg-white/75' : 'border-gold/35 bg-gold/10'
        }`}>
          <div>
            {canSendBrief && snapshot ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-wider text-forest">Brief ready to share</p>
                <p className="mt-0.5 text-sm font-medium">{snapshot.title}</p>
                <p className="mt-0.5 text-xs text-forestDeep/70">{confirmedCount} confirmed details · {pagesCount} pages · Estimates use your confirmed scope.</p>
              </>
            ) : snapshotError ? (
              <p role="alert" className="text-sm font-medium text-coralInk">{snapshotError}</p>
            ) : snapshotLoading ? (
              <>
                <p className="text-sm font-semibold">Loading your saved brief</p>
                <p className="mt-0.5 text-xs text-forestDeep/70">Your scope will be used to calculate estimates and shared only when you choose to send it.</p>
              </>
            ) : snapshotId && !isClient ? (
              <p role="alert" className="text-sm font-medium text-coralInk">Sign in with the client account that saved this brief to send it.</p>
            ) : (
              <>
                <p className="text-sm font-semibold">Start with a saved brief</p>
                <p className="mt-0.5 text-xs text-forestDeep/70">Select your saved brief below to send it directly to any freelancer. Comparing is optional.</p>
              </>
            )}
          </div>
          {user?.role === 'client' && !user.guest && savedBriefs.length > 0 && (
            <label className="block text-xs font-semibold">
              Select saved brief
              <select value={snapshotId ?? ''} onChange={event => {
                setLoadFailure(null);
                setBriefSelection({ attachedId: attachedSnapshotId, selectedId: event.target.value });
              }} className="mt-1 block max-w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm">
                <option value="">Choose a brief</option>
                {savedBriefs.map(brief => <option key={brief.id} value={brief.id}>{brief.title} · v{brief.version} · {new Date(brief.createdAt).toLocaleString()}</option>)}
              </select>
            </label>
          )}
          {briefListError && <p role="alert" className="text-xs text-coralInk">{briefListError}</p>}
          {snapshotLoading ? (
            <span role="status" className="text-sm font-medium text-forestDeep/70">Loading your saved brief…</span>
          ) : !canSendBrief && (
            <Link href={prepareBriefHref} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-cream hover:bg-forestDeep">
              {snapshotId && !isClient ? 'Sign in as client' : snapshotError ? 'Return to your brief' : 'Build your brief'} <Send className="ml-1 h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
        </section>

        {refreshError && <p role="alert" className="rounded-xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm text-coralInk">{refreshError}</p>}
        <section aria-label="Find freelancers" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">Find your match</h2>
            <p className="mt-1 text-sm text-forestDeep/70">
              {loading ? 'Loading freelancers…' : `${filtered.length} ${filtered.length === 1 ? 'freelancer' : 'freelancers'}${hasActiveFilters ? ' match your filters' : ' available to explore'}`}
            </p>
          </div>
          {hasActiveFilters && (
            <button type="button" onClick={() => {
              setQuery('');
              setIndustry('All');
              setService('All');
              setAvailability('All');
              setCurrencyFilter('All');
            }} className="text-sm font-semibold text-forest underline underline-offset-4">
              Clear filters
            </button>
          )}
        </div>
        <div className="grid gap-3 rounded-2xl border border-forest/15 bg-white/75 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6 text-xs">
          <label className="space-y-1 lg:col-span-2">
            <span className="font-medium">Search freelancers</span>
            <span className="flex min-h-10 items-center gap-2 rounded-xl border border-forest/20 bg-white px-3">
              <Search className="h-4 w-4 shrink-0 text-forestDeep/50" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search freelancers"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Name, skill, service, location..."
                className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-forestDeep/45"
              />
            </span>
          </label>
          <label className="space-y-1">
            <span className="font-medium">Industry</span>
            <select
              aria-label="Filter by industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full rounded-xl border border-forest/20 bg-white px-2.5 py-2"
            >
              <option value="All">All industries</option>
              {FREELANCER_INDUSTRIES.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium">Service</span>
            <select
              aria-label="Filter by service"
              value={service}
              onChange={(e) => setService(e.target.value)}
              className="w-full rounded-xl border border-forest/20 bg-white px-2.5 py-2"
            >
              <option value="All">All services</option>
              {FREELANCER_SERVICES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium">Availability</span>
            <select
              aria-label="Filter by availability"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full rounded-xl border border-forest/20 bg-white px-2.5 py-2"
            >
              <option value="All">Any availability</option>
              {FREELANCER_AVAILABILITY.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium">Currency</span>
            <select
              aria-label="Filter by currency"
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
              className="w-full rounded-xl border border-forest/20 bg-white px-2.5 py-2"
            >
              <option value="All">All currencies</option>
              {FREELANCER_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium">Sort</span>
            <select
              aria-label="Sort freelancers"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'match' | 'price_asc' | 'price_desc')
              }
              className="w-full rounded-xl border border-forest/20 bg-white px-2.5 py-2"
            >
              <option value="match">{snapshot ? 'Best fit for brief' : 'Name'}</option>
              <option value="price_asc">Rate: low to high (same currency)</option>
              <option value="price_desc">Rate: high to low (same currency)</option>
            </select>
          </label>
        </div>
        </section>

        {/* Directory list */}
        {loading ? (
          <div role="status" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-72 animate-pulse rounded-2xl border border-forest/10 bg-white/70" />
            ))}
            <span className="sr-only">Loading freelancers...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-forest/25 bg-white p-8 text-center space-y-2">
            <p className="font-display text-lg font-semibold">
              {profiles.length ? 'No freelancers match these filters' : 'No freelancers available yet'}
            </p>
            <p className="text-sm text-forestDeep/75">
              {profiles.length ? 'Try a different search or clear some filters to see more profiles.' : 'Check back soon as freelancers publish their profiles.'}
            </p>
            {hasActiveFilters && (
              <button type="button" onClick={() => {
                setQuery('');
                setIndustry('All');
                setService('All');
                setAvailability('All');
                setCurrencyFilter('All');
              }} className="mt-2 text-sm font-semibold text-forest underline underline-offset-4">Reset search and filters</button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => {
              const est = calcEstimateRange({
                confirmedCount,
                pagesCount,
                sectionsCount,
                rateAmount: p.hourlyRate,
                currency: p.currency,
                hoursPerPageOverride: p.hoursPerPageOverride,
              });
              const estimateText = formatEstimateLine(est);
              const isCompared = compareIds.includes(p.userId);
              return (
                <article
                  key={p.userId}
                  className="group flex flex-col justify-between rounded-3xl border border-forest/12 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-lg"
                >
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-forest text-lg font-semibold text-cream">
                        {p.displayName.trim().slice(0, 1).toLocaleUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="font-display text-xl font-semibold text-forestDeep">{p.displayName}</h2>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${
                            p.availability === 'available' ? 'bg-[#e6f1e7] text-forest' : p.availability === 'limited' ? 'bg-gold/20 text-forestDeep' : 'bg-forest/8 text-forestDeep/70'
                          }`}>
                            {p.availability === 'available' ? 'Available' : p.availability === 'limited' ? 'Limited' : 'Booked'}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-sm text-forestDeep/70">{p.headline}</p>
                        {p.location && <p className="mt-1 inline-flex items-center gap-1 text-xs text-forestDeep/60"><MapPin className="h-3 w-3" aria-hidden="true" />{p.location}</p>}
                      </div>
                    </div>

                    {p.isDemo ? (
                      <span className="inline-block rounded-full bg-forest/8 px-2.5 py-1 text-[10px] font-medium text-forestDeep/70">
                        Sample profile
                      </span>
                    ) : null}

                    {p.bio ? (
                      <p className="line-clamp-3 min-h-[3.75rem] text-sm leading-relaxed text-forestDeep/75">
                        {p.bio}
                      </p>
                    ) : <p className="min-h-[3.75rem] text-sm italic text-forestDeep/50">No introduction added yet.</p>}

                    <div className="flex flex-wrap gap-1.5">
                      {(p.services.length ? p.services : p.skills ?? []).slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="rounded-full bg-creamSoft px-2.5 py-1 text-[11px] font-medium text-forestDeep"
                        >
                          {s}
                        </span>
                      ))}
                      {(p.services.length ? p.services : p.skills ?? []).length > 4 && (
                        <span className="rounded-full border border-forest/15 px-2.5 py-1 text-[11px] text-forestDeep/70">
                          +{(p.services.length ? p.services : p.skills ?? []).length - 4}
                        </span>
                      )}
                    </div>

                    <div className="rounded-2xl bg-creamSoft/70 p-3.5 text-xs space-y-1.5">
                      <p className="font-semibold text-forestDeep">
                        {p.hourlyRate
                          ? `${p.currency} ${p.hourlyRate.toLocaleString()}/hr`
                          : 'Rate on request'}
                      </p>
                      <p className="text-sm font-semibold text-forest">
                        {canSendBrief ? estimateText : 'Save a brief to get a project estimate'}
                      </p>
                      {p.servicePrices && p.servicePrices.length > 0 && (
                        <p className="text-[11px] text-forestDeep/80">
                          Services from:{' '}
                          {p.servicePrices
                            .slice(0, 2)
                            .map((sp) => `${sp.service} (${p.currency} ${sp.amount.toLocaleString()})`)
                            .join(', ')}
                        </p>
                      )}
                      {p.portfolio && p.portfolio.length > 0 && <p className="text-[11px] text-forestDeep/70">{p.portfolio.length} portfolio {p.portfolio.length === 1 ? 'project' : 'projects'} to explore</p>}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-forest/10 pt-4">
                    <Link
                      href={`/freelancer/profile/${encodeURIComponent(p.userId)}`}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-forest/20 bg-cream px-3 py-2 text-xs font-semibold text-forestDeep transition-colors hover:border-forest/50 hover:bg-creamSoft"
                    >
                      View profile
                    </Link>
                    {canSendBrief ? (
                      <Button
                        variant="primary"
                        className="min-h-11! px-2! py-2! text-xs!"
                        onClick={() => setSendTarget(p)}
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Send brief
                      </Button>
                    ) : snapshotLoading ? (
                      <Button variant="primary" disabled className="min-h-11! px-2! py-2! text-xs!">Loading brief…</Button>
                    ) : (
                      <Link
                        href={prepareBriefHref}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-forest px-3 py-2 text-xs font-semibold text-cream hover:bg-forestDeep"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        {snapshotId && !isClient ? 'Sign in to send' : snapshotError ? 'Reopen brief' : 'Prepare brief'}
                      </Link>
                    )}
                    <Button
                      variant="secondary"
                      aria-pressed={isCompared}
                      disabled={!isCompared && compareIds.length >= 3}
                      title={!isCompared && compareIds.length >= 3 ? 'Remove a freelancer before adding another.' : undefined}
                      className="col-span-2 min-h-10! px-3! py-2! text-xs!"
                      onClick={() => toggleCompare(p.userId)}
                    >
                      {isCompared ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isCompared ? 'Comparing' : 'Compare'}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Compare drawer (up to 3) */}
        {compareList.length > 0 ? (
          <section
            id="compare"
            aria-label="Compare freelancers"
            className="scroll-mt-24 rounded-2xl border border-forest/20 bg-white p-5 shadow-md space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">
                Comparing {compareList.length} of 3
              </h2>
              <button
                type="button"
                onClick={() => {
                  setCompareIds([]);
                  setCompareError('');
                }}
                className="text-xs underline text-forest cursor-pointer"
              >
                Clear compare
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-3 text-xs">
              {compareList.map((p) => {
                const est = formatEstimateLine(
                  calcEstimateRange({
                    confirmedCount,
                    pagesCount,
                    sectionsCount,
                    rateAmount: p.hourlyRate,
                    currency: p.currency,
                    hoursPerPageOverride: p.hoursPerPageOverride,
                  }),
                );
                return (
                  <div
                    key={p.userId}
                    className="rounded-xl border border-forest/15 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <strong>{p.displayName}</strong>
                      <button
                        type="button"
                        aria-label={`Remove ${p.displayName} from compare`}
                        onClick={() => toggleCompare(p.userId)}
                        className="rounded p-1 hover:bg-creamSoft cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-forestDeep/80">{p.headline}</p>
                    <p className="font-medium text-forest">{est}</p>
                    <p className="text-forestDeep/75 capitalize">
                      Availability: {p.availability}
                    </p>
                  </div>
                );
              })}
            </div>
            {compareError && <p role="status" className="text-sm text-coralInk">{compareError}</p>}
          </section>
        ) : null}

        {compareList.length > 0 && (
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-forest/15 bg-cream/95 px-4 py-3 shadow-[0_-8px_24px_rgba(21,56,44,0.12)] backdrop-blur-sm">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold">Compare freelancers <span className="ml-1 rounded-full bg-forest px-2 py-0.5 text-xs text-cream">{compareList.length}/3</span></p>
                <p className="truncate text-xs text-forestDeep/65">{compareList.map((profile) => profile.displayName).join(' · ')}</p>
              </div>
              <a href="#compare" className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-cream hover:bg-forestDeep">
                Review comparison <ArrowLeft className="h-4 w-4 rotate-180" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {sendTarget ? (
          <SendBriefModal
            freelancer={sendTarget}
            snapshotId={canSendBrief ? snapshotId : null}
            onClose={() => setSendTarget(null)}
          />
        ) : null}
      </div>
    </main>
  );
}

export default function FreelancersPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-cream text-sm text-forestDeep">
          Loading directory...
        </main>
      }
    >
      <FreelancersDirectoryContent />
    </Suspense>
  );
}
