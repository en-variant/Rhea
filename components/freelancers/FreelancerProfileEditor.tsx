'use client';

import { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import { Button } from '@/components/ui/AuthPrimitives';
import { calcEstimateRange } from '@/lib/estimate/calc';
import { formatEstimateLine } from '@/lib/estimate/format';
import {
  FREELANCER_AVAILABILITY,
  FREELANCER_CURRENCIES,
  FREELANCER_INDUSTRIES,
  FREELANCER_SERVICES,
  type FreelancerProfileInput,
} from '@/lib/freelancers/schema';

export function FreelancerProfileEditor({
  defaultName,
}: {
  defaultName: string;
}) {
  const [displayName, setDisplayName] = useState(defaultName || 'Freelancer');
  const [headline, setHeadline] = useState('Web designer & frontend developer');
  const [bio, setBio] = useState('');
  const [industries, setIndustries] = useState<string[]>(['Hospitality & Food']);
  const [services, setServices] = useState<string[]>(['Full Website']);
  const [hourlyRate, setHourlyRate] = useState<string>('');
  const [currency, setCurrency] = useState<(typeof FREELANCER_CURRENCIES)[number]>('USD');
  const [availability, setAvailability] =
    useState<(typeof FREELANCER_AVAILABILITY)[number]>('available');
  const [showInDirectory, setShowInDirectory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/freelancers/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { profile?: FreelancerProfileInput | null } | null) => {
        if (cancelled || !data?.profile) return;
        const p = data.profile;
        setDisplayName(p.displayName);
        setHeadline(p.headline);
        setBio(p.bio);
        setIndustries([...p.industries]);
        setServices([...p.services]);
        setHourlyRate(p.hourlyRate ? String(p.hourlyRate) : '');
        setCurrency(p.currency);
        setAvailability(p.availability);
        setShowInDirectory(p.showInDirectory);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleItem = (
    list: string[],
    setList: (next: string[]) => void,
    item: string,
    max: number,
  ) => {
    if (list.includes(item)) {
      if (list.length <= 1) return;
      setList(list.filter((x) => x !== item));
    } else if (list.length < max) {
      setList([...list, item]);
    }
  };

  const parsedRate = hourlyRate.trim() ? Number(hourlyRate.trim()) : null;
  const previewEstimate = formatEstimateLine(
    calcEstimateRange({
      confirmedCount: 4,
      pagesCount: 3,
      sectionsCount: 8,
      rateAmount: parsedRate,
      currency,
    }),
  );

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/api/freelancers/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          headline,
          bio,
          industries,
          services,
          hourlyRate: parsedRate,
          currency,
          availability,
          showInDirectory,
          hoursPerPageOverride: null,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatus(data.error ?? 'Could not save profile.');
      } else {
        setStatus('Freelancer profile saved.');
      }
    } catch {
      setStatus('Network error saving profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="My freelancer profile"
      className="mt-8 rounded-2xl border border-forest/15 bg-white p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-forestDeep">
            My freelancer profile
          </h2>
          <p className="text-xs text-forestDeep/75">
            Appear in the public directory only when you turn the toggle on.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-forestDeep cursor-pointer">
          <input
            type="checkbox"
            checked={showInDirectory}
            onChange={(e) => setShowInDirectory(e.target.checked)}
          />
          <span>Show me in the directory</span>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-xs">
          <span className="font-medium text-forestDeep">Display name</span>
          <input
            type="text"
            maxLength={60}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-medium text-forestDeep">Headline</span>
          <input
            type="text"
            maxLength={100}
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
          />
        </label>
      </div>

      <label className="block space-y-1 text-xs">
        <span className="font-medium text-forestDeep">Short bio ({bio.length}/300)</span>
        <textarea
          rows={2}
          maxLength={300}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
        />
      </label>

      <div className="space-y-1.5 text-xs">
        <span className="font-medium text-forestDeep">Industries (up to 5)</span>
        <div className="flex flex-wrap gap-1.5">
          {FREELANCER_INDUSTRIES.map((ind) => {
            const active = industries.includes(ind);
            return (
              <button
                key={ind}
                type="button"
                onClick={() => toggleItem(industries, setIndustries, ind, 5)}
                className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                  active
                    ? 'bg-forest text-cream'
                    : 'bg-creamSoft text-forestDeep hover:bg-forest/10'
                }`}
              >
                {ind}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5 text-xs">
        <span className="font-medium text-forestDeep">Services</span>
        <div className="flex flex-wrap gap-1.5">
          {FREELANCER_SERVICES.map((srv) => {
            const active = services.includes(srv);
            return (
              <button
                key={srv}
                type="button"
                onClick={() => toggleItem(services, setServices, srv, 6)}
                className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                  active
                    ? 'bg-forest text-cream'
                    : 'bg-creamSoft text-forestDeep hover:bg-forest/10'
                }`}
              >
                {srv}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 text-xs">
        <label className="space-y-1">
          <span className="font-medium text-forestDeep">Hourly rate (optional)</span>
          <input
            type="number"
            min={5}
            max={1000}
            value={hourlyRate}
            onChange={(e) => setHourlyRate(e.target.value)}
            placeholder="Rate on request"
            className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
          />
        </label>
        <label className="space-y-1">
          <span className="font-medium text-forestDeep">Currency</span>
          <select
            value={currency}
            onChange={(e) =>
              setCurrency(e.target.value as (typeof FREELANCER_CURRENCIES)[number])
            }
            className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
          >
            {FREELANCER_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="font-medium text-forestDeep">Availability</span>
          <select
            value={availability}
            onChange={(e) =>
              setAvailability(
                e.target.value as (typeof FREELANCER_AVAILABILITY)[number],
              )
            }
            className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
          >
            {FREELANCER_AVAILABILITY.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Live card preview */}
      <div className="rounded-xl border border-forest/15 bg-creamSoft/50 p-4 text-xs space-y-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-forestDeep/70">
          Directory card preview
        </span>
        <div className="flex items-center justify-between gap-2">
          <strong className="text-sm text-forestDeep">{displayName}</strong>
          <span className="rounded bg-white px-2 py-0.5 capitalize text-[11px]">
            {availability}
          </span>
        </div>
        <p className="text-forestDeep/85">{headline}</p>
        <p className="font-medium text-forest">{previewEstimate}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          disabled={saving}
          className="min-h-10! px-4! py-1.5! text-xs!"
          onClick={() => void handleSave()}
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save profile'}
        </Button>
        {status ? (
          <span role="status" className="inline-flex items-center gap-1 text-xs text-forest">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {status}
          </span>
        ) : null}
      </div>
    </section>
  );
}
