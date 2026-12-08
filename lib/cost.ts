import type { Answer, ChecklistOption, ChecklistTopic, OptionId } from '@/lib/schemas';

export type CurrencyCode = 'INR' | 'USD';
export interface FreelancerRate {
  currency: CurrencyCode;
  hourly: number;
}

export interface HourDifference {
  low: number;
  high: number;
}

export function validateRate(rate: FreelancerRate): string | null {
  if (!Number.isFinite(rate.hourly) || rate.hourly <= 0 || rate.hourly > 100_000) {
    return 'Enter an hourly rate greater than 0 and no more than 100,000.';
  }
  if (rate.currency !== 'INR' && rate.currency !== 'USD') return 'Choose INR or USD.';
  return null;
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatHours(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

export function formatEstimate(hours: [number, number], rate: FreelancerRate): string {
  return `${formatCurrency(hours[0] * rate.hourly, rate.currency)} to ${formatCurrency(hours[1] * rate.hourly, rate.currency)}`;
}

export function differenceHours(a: [number, number] | undefined, b: [number, number] | undefined): HourDifference | null {
  if (!a || !b || a.some((hour) => !Number.isFinite(hour)) || b.some((hour) => !Number.isFinite(hour))) return null;
  const differences = [b[0] - a[0], b[1] - a[1]]
    .map((hour) => Number(hour.toFixed(2)))
    .sort((left, right) => left - right);
  return { low: differences[0], high: differences[1] };
}

export interface ChosenEstimate {
  topicId: string;
  option: ChecklistOption & { typicalHours: [number, number] };
}

export function chosenEstimates(topics: ChecklistTopic[], answers: Answer[]): ChosenEstimate[] {
  return answers.flatMap((answer) => {
    if (answer.status !== 'confirmed' || !['A', 'B', 'C'].includes(answer.choice)) return [];
    const topic = topics.find((item) => item.id === answer.topicId);
    const option = topic?.options.find((item) => item.id === answer.choice as OptionId);
    return option?.typicalHours ? [{ topicId: answer.topicId, option: { ...option, typicalHours: option.typicalHours } }] : [];
  });
}

export function summarizeChosenEstimates(topics: ChecklistTopic[], answers: Answer[]): string | null {
  const estimates = chosenEstimates(topics, answers);
  if (estimates.length < 2) return null;
  const low = estimates.reduce((total, item) => total + item.option.typicalHours[0], 0);
  const high = estimates.reduce((total, item) => total + item.option.typicalHours[1], 0);
  return `Estimated effort for the decisions made: ${formatHours(low)} to ${formatHours(high)} hours (decisions without estimates are not counted).`;
}
