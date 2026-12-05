import { Link } from 'react-router-dom';
import { ArrowRight, ListChecks, PawPrint, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatTimeLabel, formatDaysLabel } from '@/features/care/types';
import type { GeneratedPlan, PlanItem } from '../schemas';
import { planMetaSchema } from '../schemas';
import { PlanItemCard } from './PlanItemCard';

interface PlanReviewProps {
  plan: GeneratedPlan;
  onChange: (plan: GeneratedPlan) => void;
  disabled?: boolean;
}

/** Titles that only differ by case/spacing count as the same for activation. */
function sameTitle(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function sameTime(a: string | null, b: string | null): boolean {
  return (a ?? '').slice(0, 5) === (b ?? '').slice(0, 5);
}

function overlaps(a: number[], b: number[]): boolean {
  return a.some((day) => b.includes(day));
}

export function planBlockers(plan: GeneratedPlan): string[] {
  const activatable = plan.items.filter(
    (item) => item.frequency !== 'once' && item.daysOfWeek.length > 0,
  );
  const reasons: string[] = [];

  if (activatable.length === 0) {
    reasons.push('Add at least one task with a day picked.');
    return reasons;
  }
  if (activatable.some((item) => !item.title.trim())) {
    reasons.push('Every task needs a name.');
  }
  if (activatable.some((item) => item.needsReview)) {
    reasons.push('Every task marked “Please check” needs your confirmation.');
  }

  for (let i = 0; i < activatable.length; i++) {
    for (let j = i + 1; j < activatable.length; j++) {
      const a = activatable[i];
      const b = activatable[j];
      if (
        sameTitle(a.title, b.title) &&
        sameTime(a.timeOfDay, b.timeOfDay) &&
        overlaps(a.daysOfWeek, b.daysOfWeek)
      ) {
        reasons.push(
          `Two tasks share the name “${a.title.trim()}” at the same time on the same day — rename one (for example “Morning walk” and “Evening walk”).`,
        );
      }
    }
  }
  return reasons;
}

function itemUpdater(index: number, item: PlanItem, plan: GeneratedPlan): GeneratedPlan {
  const items = [...plan.items];
  let frequency = item.frequency;
  if (frequency !== 'once') {
    frequency = item.daysOfWeek.length === 7 ? 'daily' : 'weekly';
  }
  items[index] = { ...item, frequency };
  return { ...plan, items };
}

export function PlanReview({ plan, onChange, disabled }: PlanReviewProps) {
  const daily: Array<{ item: PlanItem; index: number }> = [];
  const weekly: Array<{ item: PlanItem; index: number }> = [];
  const once: Array<{ item: PlanItem; index: number }> = [];

  plan.items.forEach((item, index) => {
    if (item.frequency === 'once' || item.daysOfWeek.length === 0) once.push({ item, index });
    else if (item.daysOfWeek.length === 7) daily.push({ item, index });
    else weekly.push({ item, index });
  });

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= plan.items.length) return;
    const items = [...plan.items];
    [items[index], items[target]] = [items[target], items[index]];
    onChange({ ...plan, items });
  }

  function removeItem(index: number) {
    onChange({ ...plan, items: plan.items.filter((_, i) => i !== index) });
  }

  function updateItem(index: number, item: PlanItem) {
    onChange(itemUpdater(index, item, plan));
  }

  function addItem() {
    if (plan.items.length >= 21) return;
    onChange({
      ...plan,
      items: [
        ...plan.items,
        {
          title: 'New task',
          description: null,
          category: 'custom',
          frequency: 'daily',
          daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
          timeOfDay: null,
          notes: null,
          sourceText: null,
          needsReview: false,
          reviewReason: null,
        },
      ],
    });
  }

  const blockers = planBlockers(plan);

  function renderGroup(
    label: string,
    entries: Array<{ item: PlanItem; index: number }>,
    hint?: string,
  ) {
    if (entries.length === 0) return null;
    return (
      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
          {label}
        </h3>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        <div className="space-y-3">
          {entries.map(({ item, index }) => (
            <PlanItemCard
              key={`${item.title}-${index}`}
              item={item}
              index={index}
              total={plan.items.length}
              onChange={(next) => updateItem(index, next)}
              onDelete={() => removeItem(index)}
              onMove={(direction) => move(index, direction)}
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4 rounded-card border border-border bg-card p-5 shadow-card">
        <div className="space-y-1.5">
          <Label htmlFor="plan-title">Plan name</Label>
          <Input
            id="plan-title"
            value={plan.planTitle}
            maxLength={120}
            onChange={(e) => onChange({ ...plan, planTitle: e.target.value })}
            className="min-h-[44px] rounded-[10px] bg-background"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="plan-summary">Summary</Label>
          <Textarea
            id="plan-summary"
            value={plan.summary}
            maxLength={400}
            rows={2}
            onChange={(e) => onChange({ ...plan, summary: e.target.value })}
            className="rounded-[10px] bg-background"
          />
        </div>
      </div>

      {renderGroup('Daily', daily)}
      {renderGroup('Weekly and custom', weekly)}
      {renderGroup(
        'Not for the daily checklist',
        once,
        'These one-time items are shown here only. They are never added to the daily checklist.',
      )}

      <Button
        type="button"
        variant="outline"
        onClick={addItem}
        disabled={disabled || plan.items.length >= 21}
        className="min-h-[44px] w-full rounded-full sm:w-auto"
      >
        <ListChecks className="h-4 w-4" aria-hidden="true" />
        Add task
        {plan.items.length >= 21 ? ' (max 21)' : ''}
      </Button>

      {plan.notAdded.length > 0 ? (
        <section className="space-y-3">
          <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
            Not added
          </h3>
          <ul className="space-y-2">
            {plan.notAdded.map((entry, index) => (
              <li
                key={index}
                className="rounded-card border border-border bg-card px-4 py-3 text-sm"
              >
                <p className="font-medium text-foreground">{entry.text}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{entry.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="flex items-start gap-2 rounded-card bg-secondary/10 p-4 text-xs leading-relaxed text-muted-foreground">
        <PawPrint className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Pawly organises your instructions. It is not veterinary advice. For health
        concerns, ask your vet.
      </p>

      {blockers.length > 0 ? (
        <div className="rounded-card border border-honey/60 bg-honey/15 p-4">
          <p className="text-sm font-medium text-foreground">Before you can activate:</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-foreground">
            {blockers.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <Link
        to="/app/care"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        See your daily checklist
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
