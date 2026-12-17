import type { LoanRequest } from '@/types';
import { addDays, daysBetween, toISODate } from './format';

export const today = () => toISODate(new Date());

export function isOverdue(r: Pick<LoanRequest, 'status' | 'endDate'>) {
  return r.status === 'handed_out' && r.endDate < today();
}

/** "Retur i dag", "Retur om 3 dage", "2 dage forsinket"… */
export function returnText(r: Pick<LoanRequest, 'endDate'>) {
  const t = today();
  if (r.endDate === t) return 'Skal afleveres i dag';
  if (r.endDate === toISODate(addDays(new Date(), 1))) return 'Skal afleveres i morgen';
  if (r.endDate > t) return `Skal afleveres om ${daysBetween(t, r.endDate) - 1} dage`;
  const late = daysBetween(r.endDate, t) - 1;
  return `${late} ${late === 1 ? 'dag' : 'dage'} forsinket`;
}

/** Can be handed out from the day before the start date (pickup the evening before). */
export function canHandOutNow(r: Pick<LoanRequest, 'startDate'>) {
  return r.startDate <= toISODate(addDays(new Date(), 1));
}
