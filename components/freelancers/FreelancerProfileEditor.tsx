'use client';

import { useEffect, useState } from 'react';
import { Check, CircleDashed, Eye, Plus, Save, Trash2 } from 'lucide-react';
import { ClientProfileView } from '@/components/freelancer/ClientProfileView';
import { Button } from '@/components/ui/AuthPrimitives';
import { authFetch } from '@/lib/authFetch';
import { calcEstimateRange } from '@/lib/estimate/calc';
import { formatEstimateLine } from '@/lib/estimate/format';
import {
  FREELANCER_AVAILABILITY,
  FREELANCER_CURRENCIES,
  FREELANCER_INDUSTRIES,
  FREELANCER_SERVICES,
  isCompleteFreelancerProfile,
  type FreelancerProfileInput,
  type FreelancerProfileRecord,
} from '@/lib/freelancers/schema';

type PortfolioDraft = {
  title: string;
  role: string;
  description: string;
  link: string;
  imageUrl: string;
};

const STEPS = [
  { id: 1, label: '1. Basics' },
  { id: 2, label: '2. Skills' },
  { id: 3, label: '3. Rates' },
  { id: 4, label: '4. Projects' },
  { id: 5, label: '5. Publish' },
] as const;

export function FreelancerProfileEditor({
  defaultName,
}: {
  defaultName: string;
}) {
  const [step, setStep] = useState<number>(1);
  const [previewMode, setPreviewMode] = useState(false);

  const [displayName, setDisplayName] = useState(defaultName || 'Freelancer');
  const [headline, setHeadline] = useState('Web designer & frontend developer');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [languagesInput, setLanguagesInput] = useState('English');

  const [industries, setIndustries] = useState<string[]>(['Hospitality & Food']);
  const [services, setServices] = useState<string[]>(['Full Website']);

  const [hourlyRate, setHourlyRate] = useState<string>('');
  const [currency, setCurrency] = useState<(typeof FREELANCER_CURRENCIES)[number]>('INR');
  const [servicePrices, setServicePrices] = useState<Record<string, string>>({});

  const [portfolio, setPortfolio] = useState<PortfolioDraft[]>([]);
  const [availability, setAvailability] =
    useState<(typeof FREELANCER_AVAILABILITY)[number]>('available');
  const [showInDirectory, setShowInDirectory] = useState(true);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await authFetch('/api/freelancers/me');
        const data = (await response.json().catch(() => ({}))) as {
          profile?: FreelancerProfileInput | null;
          message?: string;
        };
        if (!response.ok) {
          throw new Error(data.message || 'Could not load your saved freelancer profile.');
        }
        if (cancelled || !data.profile) return;
        const p = data.profile;
        setDisplayName(p.displayName);
        setHeadline(p.headline);
        setBio(p.bio);
        setLocation(p.location ?? '');
        setLanguagesInput((p.languages ?? []).join(', ') || 'English');
        setIndustries([...p.industries]);
        setServices([...p.services]);
        setHourlyRate(p.hourlyRate ? String(p.hourlyRate) : '');
        setCurrency(p.currency ?? 'INR');
        const nextPrices: Record<string, string> = {};
        for (const sp of p.servicePrices ?? []) {
          nextPrices[sp.service] = String(sp.amount);
        }
        setServicePrices(nextPrices);
        setPortfolio(
          (p.portfolio ?? []).map((item) => ({
            title: item.title,
            role: item.role ?? '',
            description: item.description ?? '',
            link: item.link ?? '',
            imageUrl: item.images?.[0] ?? '',
          })),
        );
        setAvailability(p.availability);
        setShowInDirectory(p.showInDirectory);
      } catch (cause) {
        if (!cancelled) {
          setLoadError(
            cause instanceof Error
              ? cause.message
              : 'Could not load your saved freelancer profile.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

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

  const languages = languagesInput
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);

  const parsedRate =
    hourlyRate.trim() && Number.isFinite(Number(hourlyRate.trim()))
      ? Math.round(Number(hourlyRate.trim()))
      : null;

  const normalizedServicePrices = services
    .map((srv) => {
      const raw = servicePrices[srv]?.trim() ?? '';
      const num = Number(raw);
      if (!raw || !Number.isFinite(num) || num < 1) return null;
      return {
        service: srv as (typeof FREELANCER_SERVICES)[number],
        amount: Math.min(100_000, Math.round(num)),
      };
    })
    .filter((item): item is { service: (typeof FREELANCER_SERVICES)[number]; amount: number } => Boolean(item));

  const normalizedPortfolio = portfolio
    .map((item) => ({
      title: item.title.trim(),
      role: item.role.trim(),
      description: item.description.trim(),
      link: item.link.trim(),
      images: item.imageUrl.trim() ? [item.imageUrl.trim()] : [],
    }))
    .filter((item) => item.title.length > 0);

  const draftRecord: FreelancerProfileRecord = {
    userId: 'preview',
    displayName: displayName.trim(),
    headline: headline.trim(),
    bio: bio.trim(),
    location: location.trim(),
    languages,
    industries: industries as FreelancerProfileRecord['industries'],
    services: services as FreelancerProfileRecord['services'],
    hourlyRate: parsedRate,
    currency,
    availability,
    showInDirectory,
    hoursPerPageOverride: null,
    portfolio: normalizedPortfolio,
    servicePrices: normalizedServicePrices,
    isDemo: false,
    updatedAt: '',
  };

  const complete = isCompleteFreelancerProfile(draftRecord);
  const previewEstimate = formatEstimateLine(
    calcEstimateRange({
      confirmedCount: 4,
      pagesCount: 3,
      sectionsCount: 8,
      rateAmount: parsedRate,
      currency,
    }),
  );

  const addProject = () => {
    if (portfolio.length >= 10) return;
    setPortfolio((prev) => [
      ...prev,
      { title: '', role: '', description: '', link: '', imageUrl: '' },
    ]);
  };

  const updateProject = (idx: number, patch: Partial<PortfolioDraft>) => {
    setPortfolio((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const removeProject = (idx: number) => {
    setPortfolio((prev) => prev.filter((_, i) => i !== idx));
  };

  const retryProfileLoad = () => {
    setLoadError('');
    setLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    setErrorMsg(null);
    try {
      const res = await authFetch('/api/freelancers/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim(),
          headline: headline.trim(),
          bio: bio.trim(),
          location: location.trim(),
          languages,
          industries,
          services,
          hourlyRate: parsedRate,
          currency,
          availability,
          showInDirectory,
          hoursPerPageOverride: null,
          portfolio: normalizedPortfolio,
          servicePrices: normalizedServicePrices,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.message ?? data.error ?? 'Could not save profile. Check required fields (name, headline, location).');
      } else {
        setStatus('Freelancer profile saved.');
      }
    } catch {
      setErrorMsg('Network error saving profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="My freelancer profile"
      className="rounded-2xl border border-forest/15 bg-white p-6 shadow-sm space-y-6"
    >
      {/* Top bar: completeness status + Edit / Client Preview switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-forest/15 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-forestDeep">
              Guided profile setup
            </h2>
            {complete ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-forest/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-forestDeep">
                <Check className="h-3 w-3 text-forest" aria-hidden="true" />
                Ready for proposals
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-coral/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-coralText">
                <CircleDashed className="h-3 w-3" aria-hidden="true" />
                Complete bio, location &amp; rates to send proposals
              </span>
            )}
          </div>
          {loading && <p role="status" className="text-xs text-forestDeep/70">Loading saved profile...</p>}
          {loadError ? (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-xs text-coralInk">
              <span>{loadError}</span>
              <button
                type="button"
                disabled={loading}
                className="font-semibold underline"
                onClick={retryProfileLoad}
              >
                {loading ? 'Loading...' : 'Retry loading'}
              </button>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          aria-pressed={previewMode}
          onClick={() => setPreviewMode((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium cursor-pointer ${
            previewMode
              ? 'border-forest bg-forest text-cream'
              : 'border-forest/25 bg-cream text-forestDeep hover:bg-creamSoft'
          }`}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{previewMode ? 'Back to editor' : 'Preview as client'}</span>
        </button>
      </div>

      {previewMode ? (
        <div className="space-y-4">
          <p className="text-xs text-forestDeep/80">
            This is how clients see your rates, skills, and showcased projects.
          </p>
          <ClientProfileView
            profile={{
              id: 'preview',
              name: displayName || 'Freelancer',
              headline,
              bio,
              location,
              languages,
              skills: services,
              servicePrices: normalizedServicePrices.map((sp) => ({ ...sp, currency })),
              hourlyRate: parsedRate ? { amount: parsedRate, currency } : undefined,
              experienceYears: 0,
              availability: availability === 'booked' ? 'unavailable' : availability,
              portfolioUrl: '',
              completedProjects: normalizedPortfolio.length,
              portfolioProjects: normalizedPortfolio.map((item) => ({
                title: item.title,
                description: item.description,
                url: item.link,
                role: item.role,
                images: item.images,
              })),
              rheaCompleted: 0,
            }}
          />
        </div>
      ) : (
        <>
          {/* Step pills */}
          <nav aria-label="Profile setup steps" className="flex flex-wrap gap-2">
            {STEPS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={step === item.id ? 'step' : undefined}
                onClick={() => setStep(item.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-medium cursor-pointer ${
                  step === item.id
                    ? 'bg-forest text-cream'
                    : 'border border-forest/20 bg-cream text-forestDeep hover:bg-creamSoft'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Step 1: Basics & Location */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-forestDeep">Display name *</span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={60}
                    className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-forestDeep">Headline *</span>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    maxLength={100}
                    placeholder="e.g. Web designer for small businesses"
                    className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-forestDeep">Location *</span>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    maxLength={100}
                    placeholder="e.g. Bengaluru, India"
                    className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="font-medium text-forestDeep">Languages (comma-separated) *</span>
                  <input
                    type="text"
                    value={languagesInput}
                    onChange={(e) => setLanguagesInput(e.target.value)}
                    placeholder="e.g. English, Hindi, Kannada"
                    className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="font-medium text-forestDeep">Short bio *</span>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={300}
                  rows={3}
                  placeholder="Describe what you build, how you work, and the types of businesses you help."
                  className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
                />
              </label>
            </div>
          )}

          {/* Step 2: Skills & Industries */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="text-xs font-medium text-forestDeep">
                  Industries you work with (1–5)
                </span>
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

              <div className="space-y-2">
                <span className="text-xs font-medium text-forestDeep">
                  Services &amp; skills offered (1–6)
                </span>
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
            </div>
          )}

          {/* Step 3: Pricing & Rates */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 text-xs">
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
                  <span className="font-medium text-forestDeep">Hourly rate ({currency})</span>
                  <input
                    type="number"
                    min={5}
                    max={100000}
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    placeholder="e.g. 1500"
                    className="w-full rounded-xl border border-forest/20 px-3 py-2 text-sm text-forestDeep"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-forestDeep">
                  Starting price per service ({currency}, optional)
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {services.map((srv) => (
                    <label key={srv} className="flex items-center justify-between gap-3 rounded-xl border border-forest/15 bg-creamSoft/50 px-3 py-2 text-xs">
                      <span className="font-medium text-forestDeep">{srv}</span>
                      <input
                        type="number"
                        min={1}
                        max={100000}
                        placeholder="Starting price"
                        value={servicePrices[srv] ?? ''}
                        onChange={(e) =>
                          setServicePrices((prev) => ({ ...prev, [srv]: e.target.value }))
                        }
                        className="w-32 rounded-lg border border-forest/20 bg-white px-2.5 py-1.5 text-sm text-forestDeep"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-forest/15 bg-creamSoft/60 p-3 text-xs">
                <span className="font-mono text-[10px] uppercase tracking-wider text-forestDeep/70">
                  Client estimate preview
                </span>
                <p className="mt-1 font-semibold text-forest">{previewEstimate}</p>
              </div>
            </div>
          )}

          {/* Step 4: Portfolio Projects */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-forestDeep">
                    Past projects ({portfolio.length}/10)
                  </h3>
                  <p className="text-xs text-forestDeep/75">
                    Showcase projects with your role, summary, preview image URL, and live link so clients can review your work.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  disabled={portfolio.length >= 10}
                  className="min-h-10! px-3.5! py-2! text-xs!"
                  onClick={addProject}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add project</span>
                </Button>
              </div>

              {portfolio.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-forest/25 bg-creamSoft/40 p-6 text-center space-y-3">
                  <p className="text-sm font-medium text-forestDeep">
                    No portfolio projects added yet
                  </p>
                  <p className="text-xs text-forestDeep/75">
                    Adding 1–3 real projects helps clients see your style and increases proposal acceptance.
                  </p>
                  <Button
                    variant="primary"
                    className="min-h-10! px-4! py-2! text-xs!"
                    onClick={addProject}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add your first project</span>
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {portfolio.map((proj, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-forest/15 bg-creamSoft/40 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-forest">
                          Project #{idx + 1}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove project ${idx + 1}`}
                          onClick={() => removeProject(idx)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-coralText hover:bg-coral/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 text-xs">
                        <label className="space-y-1">
                          <span className="font-medium text-forestDeep">Project title *</span>
                          <input
                            type="text"
                            maxLength={80}
                            value={proj.title}
                            onChange={(e) => updateProject(idx, { title: e.target.value })}
                            placeholder="e.g. Corner Bakehouse Website"
                            className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-medium text-forestDeep">Your role</span>
                          <input
                            type="text"
                            maxLength={80}
                            value={proj.role}
                            onChange={(e) => updateProject(idx, { role: e.target.value })}
                            placeholder="e.g. Design & Frontend Build"
                            className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
                          />
                        </label>
                      </div>

                      <label className="block space-y-1 text-xs">
                        <span className="font-medium text-forestDeep">Description</span>
                        <textarea
                          rows={2}
                          maxLength={300}
                          value={proj.description}
                          onChange={(e) => updateProject(idx, { description: e.target.value })}
                          placeholder="What problem you solved, key features built, and outcome."
                          className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
                        />
                      </label>

                      <div className="grid gap-3 sm:grid-cols-2 text-xs">
                        <label className="space-y-1">
                          <span className="font-medium text-forestDeep">Live project URL (optional)</span>
                          <input
                            type="url"
                            maxLength={500}
                            value={proj.link}
                            onChange={(e) => updateProject(idx, { link: e.target.value })}
                            placeholder="https://example.com"
                            className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-medium text-forestDeep">Preview image URL (optional)</span>
                          <input
                            type="url"
                            maxLength={1000}
                            value={proj.imageUrl}
                            onChange={(e) => updateProject(idx, { imageUrl: e.target.value })}
                            placeholder="https://images.unsplash.com/..."
                            className="w-full rounded-xl border border-forest/20 bg-white px-3 py-2 text-sm text-forestDeep"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 5: Availability & Publish */}
          {step === 5 && (
            <div className="space-y-4">
              <label className="block max-w-xs space-y-1 text-xs">
                <span className="font-medium text-forestDeep">Current availability</span>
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

              <label className="flex items-start gap-2.5 rounded-xl border border-forest/15 bg-creamSoft/40 p-3 text-sm text-forestDeep cursor-pointer">
                <input
                  type="checkbox"
                  checked={showInDirectory}
                  onChange={(e) => setShowInDirectory(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-forest"
                />
                <span>
                  <strong className="block font-semibold">Show me in the client directory</strong>
                  <span className="text-xs text-forestDeep/75">
                    Clients browsing freelancers will see your headline, rates, skills, and portfolio projects.
                  </span>
                </span>
              </label>
            </div>
          )}

          {/* Footer actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-forest/15 pt-4">
            <div className="flex items-center gap-2">
              {step > 1 && (
                <Button
                  variant="secondary"
                  className="min-h-10! px-4! py-2! text-xs!"
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                >
                  Previous step
                </Button>
              )}
              {step < 5 && (
                <Button
                  variant="secondary"
                  className="min-h-10! px-4! py-2! text-xs!"
                  onClick={() => setStep((s) => Math.min(5, s + 1))}
                >
                  Next step
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {errorMsg && (
                <span role="alert" className="text-xs font-medium text-coralInk">
                  {errorMsg}
                </span>
              )}
              {status && (
                <span role="status" className="inline-flex items-center gap-1 text-xs font-medium text-forest">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {status}
                </span>
              )}
              <Button
                variant="primary"
                disabled={saving || loading || Boolean(loadError)}
                className="min-h-10! px-5! py-2! text-xs!"
                onClick={() => void handleSave()}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {saving ? 'Saving...' : 'Save profile'}
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
