'use client';

import { Button } from '@/components/ui/Button';


import { useState } from 'react';
import type { ChecklistOption } from '@/lib/schemas';
import { formatEstimate, validateRate, type CurrencyCode, type FreelancerRate } from '@/lib/cost';
import { useRheaStore } from '@/lib/store';

export function CostPanel({ option }: { option: ChecklistOption }) {
  const rate = useRheaStore((state) => state.rate);
  if (!rate || !option.typicalHours) return null;
  return (
    <p className="text-xs text-neutral-800" aria-label="Estimate, not a quote">
      <span className="font-semibold">Estimate:</span> {formatEstimate(option.typicalHours, rate)}, {option.typicalHours[0]} to {option.typicalHours[1]} hours × {rate.hourly} {rate.currency}/hour. Not a quote.
    </p>
  );
}

export function RateControl() {
  const rate = useRheaStore((state) => state.rate);
  const setRate = useRheaStore((state) => state.setRate);
  const clearRate = useRheaStore((state) => state.clearRate);
  const [open, setOpen] = useState(false);
  const [currency, setCurrency] = useState<CurrencyCode>(rate?.currency ?? 'INR');
  const [hourly, setHourly] = useState(rate ? String(rate.hourly) : '');
  const [error, setError] = useState('');

  function save() {
    const next: FreelancerRate = { currency, hourly: Number(hourly) };
    const message = validateRate(next);
    if (message) {
      setError(message);
      clearRate();
      return;
    }
    setError('');
    setRate(next);
  }

  return (
    <section className="mt-4 border-t border-neutral-300 pt-3">
      <Button type="button" aria-expanded={open} aria-controls="freelancer-rate-fields" onClick={() => setOpen((value) => !value)} className="border border-neutral-400 bg-white px-3 py-2 text-xs font-medium text-neutral-900 focus-visible:outline-2 focus-visible:outline-[#1F4D3A]">
        Freelancer rate (demo)
      </Button>
      {open && (
        <div id="freelancer-rate-fields" className="mt-3 grid gap-3 border border-neutral-300 bg-white p-3 sm:grid-cols-3">
          <label className="text-xs text-neutral-900">Currency
            <select value={currency} onChange={(event) => setCurrency(event.target.value as CurrencyCode)} className="mt-1 block w-full border border-neutral-400 px-2 py-2 text-sm">
              <option value="INR">INR</option><option value="USD">USD</option>
            </select>
          </label>
          <label className="text-xs text-neutral-900">Hourly rate
            <input type="number" min="0.01" max="100000" step="any" value={hourly} onChange={(event) => setHourly(event.target.value)} className="mt-1 block w-full border border-neutral-400 px-2 py-2 text-sm" />
          </label>
          <div className="flex items-end gap-2">
            <Button type="button" onClick={save} className="border border-[#1F4D3A] bg-[#1F4D3A] px-3 py-2 text-xs font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]">Save rate</Button>
            {rate && <Button type="button" onClick={() => { clearRate(); setHourly(''); }} className="border border-neutral-400 px-3 py-2 text-xs text-neutral-900">Clear</Button>}
          </div>
          {error && <p className="text-xs text-[#14352A] sm:col-span-3" role="alert">{error}</p>}
        </div>
      )}
    </section>
  );
}
