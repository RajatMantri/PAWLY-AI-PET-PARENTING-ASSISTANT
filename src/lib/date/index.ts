import { format, isAfter, isBefore, addDays, startOfDay } from 'date-fns';

export type DueStatus = 'overdue' | 'due-soon' | 'ok';

/** ISO weekday: 1 = Monday … 7 = Sunday (matches database days_of_week). */
export function isoWeekday(date: Date): number {
  const jsDay = date.getDay();
  return jsDay === 0 ? 7 : jsDay;
}

export function toDueStatus(nextDueDate: Date | string, soonDays = 30): DueStatus {
  const due = startOfDay(new Date(nextDueDate));
  const today = startOfDay(new Date());
  if (isBefore(due, today)) return 'overdue';
  if (isBefore(due, addDays(today, soonDays))) return 'due-soon';
  return 'ok';
}

export function formatDate(date: Date | string, pattern = 'MMM d, yyyy'): string {
  return format(new Date(date), pattern);
}

export function isToday(date: Date | string): boolean {
  return format(new Date(date), 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
}

export function isPast(date: Date | string): boolean {
  return isBefore(new Date(date), new Date());
}

export { isAfter, isBefore };
