import { WEEKDAY_LABELS } from '@/features/care/types';

/** Like the care forms' DaysField, but an empty selection is allowed —
 * review items may have no days yet (the user must pick before activation). */
export function FlexibleDaysField({
  value,
  onChange,
  error,
}: {
  value: number[];
  onChange: (days: number[]) => void;
  error?: string;
}) {
  function toggle(day: number) {
    const next = value.includes(day)
      ? value.filter((d) => d !== day)
      : [...value, day].sort((a, b) => a - b);
    onChange(next);
  }

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium text-foreground">Days</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Days of the week">
        {WEEKDAY_LABELS.map((label, index) => {
          const day = index + 1;
          const active = value.includes(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => toggle(day)}
              aria-pressed={active}
              aria-label={WEEKDAY_LABELS[index]}
              className={
                active
                  ? 'min-h-[36px] min-w-[44px] rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors'
                  : 'min-h-[36px] min-w-[44px] rounded-full border border-border bg-background px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground'
              }
            >
              {label}
            </button>
          );
        })}
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
