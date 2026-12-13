import type { EstimateRange } from './calc';

export function formatMoney(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString('en-US')}`;
}

export function formatEstimateLine(est: EstimateRange): string {
  if (!est.hasHours) {
    return 'Ask for a quote';
  }
  if (!est.rateAmount || est.minMoney === null || est.maxMoney === null) {
    return 'Rate on request';
  }
  return `${formatMoney(est.minMoney, est.currency)} – ${formatMoney(est.maxMoney, est.currency)} (${est.minHours}–${est.maxHours} hrs)`;
}
