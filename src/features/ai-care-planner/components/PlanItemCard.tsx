import { useState } from 'react';
import { ArrowDown, ArrowUp, BadgeCheck, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { formatTimeLabel, formatDaysLabel, CATEGORY_LABELS } from '@/features/care/types';
import type { PlanItemCategory } from '@/features/ai-care-planner/schemas';
import { PLAN_ITEM_CATEGORIES } from '@/features/ai-care-planner/schemas';
import { FlexibleDaysField } from './FlexibleDaysField';

/** Maps the model-facing categories to readable labels (care-task labels plus
 * the planner-only ones). */
const PLANNER_CATEGORY_LABELS: Record<PlanItemCategory, string> = {
  ...CATEGORY_LABELS,
  medication: 'Medication',
  other: 'Other',
};

interface PlanItemCardProps {
  item: PlanItemCardData;
  index: number;
  total: number;
  onChange: (item: PlanItemCardData) => void;
  onDelete: () => void;
  onMove: (direction: -1 | 1) => void;
}

export interface PlanItemCardData {
  title: string;
  description: string | null;
  category: PlanItemCategory;
  frequency: 'once' | 'daily' | 'weekly' | 'custom';
  daysOfWeek: number[];
  timeOfDay: string | null;
  notes: string | null;
  sourceText: string | null;
  needsReview: boolean;
  reviewReason: string | null;
}

export function PlanItemCard({
  item,
  index,
  total,
  onChange,
  onDelete,
  onMove,
}: PlanItemCardProps) {
  const [editOpen, setEditOpen] = useState(false);
  return (
    <div className="rounded-card border border-border bg-card p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-foreground">{item.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {PLANNER_CATEGORY_LABELS[item.category]}
            {' · '}
            {item.timeOfDay ? formatTimeLabel(item.timeOfDay) : 'No time'}
            {' · '}
            {item.daysOfWeek.length === 7
              ? 'Every day'
              : item.daysOfWeek.length
                ? formatDaysLabel(item.daysOfWeek)
                : 'No days picked'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`Move ${item.title} up`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary/20 hover:text-foreground disabled:opacity-40"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label={`Move ${item.title} down`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary/20 hover:text-foreground disabled:opacity-40"
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            aria-label={`Edit ${item.title}`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary/20 hover:text-foreground"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${item.title}`}
            className="flex h-11 w-11 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {item.sourceText ? (
        <p className="mt-2 rounded-lg bg-secondary/10 px-3 py-2 text-xs italic text-muted-foreground">
          From your words: “{item.sourceText}”
        </p>
      ) : null}

      {item.needsReview ? (
        <div className="mt-3 rounded-lg border border-honey/60 bg-honey/15 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge className="bg-warning text-warning-foreground hover:bg-warning/90">
              Please check
            </Badge>
            <Button
              type="button"
              variant="ghost"
              className="min-h-[36px] rounded-full px-3 text-xs text-foreground"
              onClick={() => onChange({ ...item, needsReview: false, reviewReason: null })}
            >
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              I checked this
            </Button>
          </div>
          {item.reviewReason ? (
            <p className="mt-1 text-xs text-foreground">{item.reviewReason}</p>
          ) : null}
        </div>
      ) : null}

      {editOpen ? (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          <div className="space-y-1.5">
            <label htmlFor={`item-title-${index}`} className="text-sm font-medium text-foreground">
              Task name
            </label>
            <Input
              id={`item-title-${index}`}
              value={item.title}
              maxLength={80}
              onChange={(e) => onChange({ ...item, title: e.target.value })}
              className="min-h-[44px] rounded-[10px] bg-background"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`item-category-${index}`} className="text-sm font-medium text-foreground">
              Category
            </label>
            <select
              id={`item-category-${index}`}
              value={item.category}
              onChange={(e) =>
                onChange({ ...item, category: e.target.value as PlanItemCategory })
              }
              className="min-h-[44px] w-full rounded-[10px] border border-border bg-background px-3 text-sm text-foreground"
            >
              {PLAN_ITEM_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {PLANNER_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`item-time-${index}`} className="text-sm font-medium text-foreground">
              Time (optional)
            </label>
            <Input
              id={`item-time-${index}`}
              type="time"
              value={item.timeOfDay ?? ''}
              onChange={(e) => onChange({ ...item, timeOfDay: e.target.value || null })}
              className="min-h-[44px] rounded-[10px] bg-background"
            />
          </div>
          <FlexibleDaysField
            value={item.daysOfWeek}
            onChange={(daysOfWeek) => onChange({ ...item, daysOfWeek })}
          />
          <div className="space-y-1.5">
            <label htmlFor={`item-notes-${index}`} className="text-sm font-medium text-foreground">
              Notes (optional)
            </label>
            <Input
              id={`item-notes-${index}`}
              value={item.notes ?? ''}
              maxLength={240}
              onChange={(e) => onChange({ ...item, notes: e.target.value || null })}
              className="min-h-[44px] rounded-[10px] bg-background"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Days are saved as shown. The task frequency updates automatically: all seven
            days means daily.
          </p>
          <Button
            type="button"
            variant="ghost"
            className="min-h-[40px] rounded-full"
            onClick={() => setEditOpen(false)}
          >
            Done
          </Button>
        </div>
      ) : null}
    </div>
  );
}
