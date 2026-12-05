import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePets } from '@/features/pets/hooks';
import { WEEKDAY_LABELS } from '../types';

const inputClasses =
  'min-h-[44px] rounded-[10px] border-border bg-background text-foreground focus-visible:ring-2 focus-visible:ring-ring';

interface PetSelectProps {
  value: string;
  onChange: (petId: string) => void;
  error?: string;
}

export function PetSelect({ value, onChange, error }: PetSelectProps) {
  const { data: pets, isPending } = usePets();

  if (isPending) {
    return <div className="h-11 animate-pulse rounded-[10px] bg-secondary/30" />;
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="schedule-pet">Pet</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id="schedule-pet" className={inputClasses} aria-invalid={Boolean(error)}>
          <SelectValue placeholder="Choose a pet" />
        </SelectTrigger>
        <SelectContent>
          {(pets ?? []).map((pet) => (
            <SelectItem key={pet.id} value={pet.id}>
              {pet.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

export function TimeField({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClasses}
        aria-invalid={Boolean(error)}
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

export function DaysField({
  value,
  onChange,
  error,
}: {
  value: number[];
  onChange: (days: number[]) => void;
  error?: string;
}) {
  function toggle(day: number) {
    if (value.includes(day)) {
      const next = value.filter((d) => d !== day);
      if (next.length > 0) onChange(next);
    } else {
      onChange([...value, day].sort((a, b) => a - b));
    }
  }

  return (
    <div className="space-y-2">
      <Label>Repeats on</Label>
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
              className={
                active
                  ? 'min-h-[36px] min-w-[44px] rounded-full bg-primary px-3 text-sm font-medium text-primary-foreground'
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

export interface FormShellProps {
  title: string;
  submitting: boolean;
  submitLabel: string;
  error?: string;
  onSubmit: () => void;
  onCancel: () => void;
  children: React.ReactNode;
}

export function FormShell({
  title,
  submitting,
  submitLabel,
  error,
  onSubmit,
  onCancel,
  children,
}: FormShellProps) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="space-y-5"
      noValidate
    >
      <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
        {title}
      </h3>
      {children}
      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
          <p className="text-sm font-medium text-destructive">{error}</p>
        </div>
      ) : null}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={onCancel} className="rounded-full">
          Cancel
        </Button>
        <Button type="submit" disabled={submitting} className="min-w-[120px] rounded-full">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Draft form state shared by dialog forms in this folder. */
export function useDraft<T extends Record<string, unknown>>(initial: T) {
  const [draft, setDraft] = useState<T>(initial);
  useEffect(() => setDraft(initial), [initial]);
  function set<K extends keyof T>(key: K, value: T[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }
  return { draft, set, reset: () => setDraft(initial) };
}
