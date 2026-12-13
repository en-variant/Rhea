export interface EstimateInput {
  confirmedCount: number;
  pagesCount: number;
  sectionsCount: number;
  rateAmount?: number | null;
  currency?: string | null;
  hoursPerPageOverride?: number | null;
}

export interface EstimateRange {
  hasHours: boolean;
  minHours: number;
  maxHours: number;
  rateAmount: number | null;
  currency: string;
  minMoney: number | null;
  maxMoney: number | null;
}

export function calcEstimateRange(input: EstimateInput): EstimateRange {
  const pages = Math.max(0, Math.round(input.pagesCount));
  const sections = Math.max(0, Math.round(input.sectionsCount));
  const confirmed = Math.max(0, Math.round(input.confirmedCount));
  const currency = input.currency?.trim() || 'USD';
  const rateAmount =
    typeof input.rateAmount === 'number' &&
    Number.isFinite(input.rateAmount) &&
    input.rateAmount > 0
      ? input.rateAmount
      : null;

  if (pages === 0 && sections === 0 && confirmed === 0) {
    return {
      hasHours: false,
      minHours: 0,
      maxHours: 0,
      rateAmount,
      currency,
      minMoney: null,
      maxMoney: null,
    };
  }

  const perPage =
    typeof input.hoursPerPageOverride === 'number' &&
    input.hoursPerPageOverride > 0
      ? input.hoursPerPageOverride
      : 4;

  const baseHours = Math.max(4, pages * perPage + sections * 1.5 + confirmed * 1.5);
  const minHours = Math.round(baseHours);
  const maxHours = Math.round(baseHours * 1.35);

  return {
    hasHours: true,
    minHours,
    maxHours,
    rateAmount,
    currency,
    minMoney: rateAmount ? Math.round(minHours * rateAmount) : null,
    maxMoney: rateAmount ? Math.round(maxHours * rateAmount) : null,
  };
}
