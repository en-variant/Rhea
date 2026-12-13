'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, Scale, Send, X } from 'lucide-react';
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
  const snapshotId = searchParams.get('snapshot');
  const { loading: authLoading, user } = useAuth();
  const [snapshot, setSnapshot] = useState<BriefSnapshotRecord | null>(null);
  const [snapshotError, setSnapshotError] = useState("");
  useEffect(() => {
    if (authLoading || !snapshotId || !user || user.guest) return;
    let cancelled = false;
    fetch('/api/snapshots/' + encodeURIComponent(snapshotId), { cache: 'no-store' })
      .then(async r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => { if (!cancelled) { setSnapshot(data.snapshot); setSnapshotError(""); } })
      .catch(() => { if (!cancelled) setSnapshotError("Could not load the attached brief. Return to your project and reopen it before sending."); });
    return () => { cancelled = true; };
  }, [authLoading, snapshotId, user]);

  const [profiles, setProfiles] = useState<PublicFreelancerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [industry, setIndustry] = useState<string>('All');
  const [service, setService] = useState<string>('All');
  const [availability, setAvailability] = useState<string>('All');
  const [currencyFilter, setCurrencyFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'match' | 'price_asc' | 'price_desc'>('match');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [sendTarget, setSendTarget] = useState<PublicFreelancerProfile | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/freelancers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { profiles?: PublicFreelancerProfile[] } | null) => {
        if (!cancelled) {
          setProfiles(data?.profiles ?? []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const summary = snapshot?.id === snapshotId ? snapshot.summary : null;
  const confirmedCount = summary?.confirmedCount ?? 0;
  const pagesCount = summary?.pagesCount ?? 0;
  const sectionsCount = summary?.sectionsCount ?? 0;

  const filtered = useMemo(() => {
    const list = profiles.filter((p) => {
      if (industry !== 'All' && !p.industries.includes(industry as never)) {
        return false;
      }
      if (service !== 'All' && !p.services.includes(service as never)) {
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
  }, [profiles, industry, service, availability, currencyFilter, sortBy]);

  const compareList = useMemo(
    () => profiles.filter((p) => compareIds.includes(p.userId)),
    [profiles, compareIds],
  );

  const toggleCompare = (userId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(userId)) return prev.filter((id) => id !== userId);
      if (prev.length >= 3) return prev;
      return [...prev, userId];
    });
  };

  return (
    <main className="min-h-dvh bg-cream text-forestDeep px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-forestDeep hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to workspace
            </Link>
            <h1 className="font-display text-3xl font-semibold text-forestDeep">
              Freelancer directory
            </h1>
            <p className="text-sm text-forestDeep/80">
              Estimates are calculated from your confirmed scope and each freelancer&apos;s rate.
            </p>
          </div>
          {snapshotId ? (
            <span className="rounded-xl border border-forest/20 bg-white px-3 py-1.5 font-mono text-xs text-forestDeep">
              Brief attached: {snapshotId}
            </span>
          ) : null}
        </div>

        {snapshotError && <p role="alert" className="text-sm text-coralInk">{snapshotError}</p>}
        {/* Filters */}
        <div className="grid gap-3 rounded-2xl border border-forest/15 bg-creamSoft/60 p-4 sm:grid-cols-2 lg:grid-cols-5 text-xs">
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
              <option value="match">Best match</option>
              <option value="price_asc">Rate: low to high (same currency)</option>
              <option value="price_desc">Rate: high to low (same currency)</option>
            </select>
          </label>
        </div>

        {/* Directory list */}
        {loading ? (
          <p className="text-sm text-forestDeep/75">Loading freelancers...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-forest/25 bg-white p-8 text-center space-y-2">
            <p className="font-display text-lg font-semibold">
              No freelancers match yet
            </p>
            <p className="text-xs text-forestDeep/75">
              Try clearing one of the filters or check back later.
            </p>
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
                  className="flex flex-col justify-between rounded-2xl border border-forest/15 bg-white p-5 shadow-sm space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-display text-lg font-semibold text-forestDeep">
                          {p.displayName}
                        </h2>
                        <p className="text-xs text-forestDeep/80">{p.headline}</p>
                      </div>
                      <span className="rounded-md bg-creamSoft px-2 py-0.5 text-[11px] capitalize text-forestDeep">
                        {p.availability}
                      </span>
                    </div>

                    {p.isDemo ? (
                      <span className="inline-block rounded-md bg-forest/10 px-2 py-0.5 text-[11px] font-medium text-forest">
                        Demo freelancer
                      </span>
                    ) : null}

                    {p.bio ? (
                      <p className="text-xs leading-relaxed text-forestDeep/85">
                        {p.bio}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap gap-1">
                      {p.services.map((s) => (
                        <span
                          key={s}
                          className="rounded bg-creamSoft px-2 py-0.5 text-[11px] text-forestDeep"
                        >
                          {s}
                        </span>
                      ))}
                    </div>

                    <div className="rounded-xl bg-creamSoft/60 p-3 text-xs space-y-1">
                      <p className="font-semibold text-forest">{estimateText}</p>
                      <p className="text-[11px] text-forestDeep/75">
                        Why this match: Covers {p.industries[0]} and {p.services[0]}.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-forest/10">
                    <Button
                      variant="primary"
                      className="min-h-9! flex-1 px-3! py-1.5! text-xs!"
                      disabled={Boolean(snapshotId && user && !user.guest && !summary)}
                      onClick={() => setSendTarget(p)}
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      Send my brief
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={!isCompared && compareIds.length >= 3}
                      className="min-h-9! px-3! py-1.5! text-xs!"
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
            aria-label="Compare freelancers"
            className="rounded-2xl border border-forest/20 bg-white p-5 shadow-md space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">
                Comparing {compareList.length} of 3
              </h2>
              <button
                type="button"
                onClick={() => setCompareIds([])}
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
          </section>
        ) : null}

        {sendTarget ? (
          <SendBriefModal
            freelancer={sendTarget}
            snapshotId={snapshotId}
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
