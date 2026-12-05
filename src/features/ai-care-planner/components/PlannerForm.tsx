import { Lightbulb, Lock, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PetSelect } from '@/features/care/components/ScheduleFormControls';
import type { PlannerFormValues } from '../schemas';

const EXAMPLE_TEXT =
  'My Labrador needs breakfast at 8 AM, dinner at 7 PM, two walks every day, a bath every Saturday, and regular nail trimming.';

interface PlannerFormProps {
  values: PlannerFormValues;
  errors: { petId?: string; instructions?: string; preferences?: string };
  onChange: (values: PlannerFormValues) => void;
  onSubmit: () => void;
  running: boolean;
}

export function PlannerForm({ values, errors, onChange, onSubmit, running }: PlannerFormProps) {
  const canSubmit =
    !running &&
    values.petId.length > 0 &&
    values.instructions.trim().length >= 10 &&
    values.instructions.trim().length <= 2000 &&
    values.preferences.trim().length <= 200;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) onSubmit();
      }}
      className="space-y-5 rounded-card border border-accent/30 bg-secondary/20 p-5 shadow-card"
      noValidate
    >
      <PetSelect
        value={values.petId}
        onChange={(petId) => onChange({ ...values, petId })}
        error={errors.petId}
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="planner-instructions">What does your pet need?</Label>
          <span className="text-xs text-muted-foreground">
            {values.instructions.trim().length}/2000
          </span>
        </div>
        <Textarea
          id="planner-instructions"
          value={values.instructions}
          onChange={(e) => onChange({ ...values, instructions: e.target.value })}
          rows={6}
          placeholder="e.g. Feed him twice a day at 8 and 6, and brush his coat on weekends."
          className="min-h-[44px] rounded-[10px] border-border bg-background text-foreground"
          aria-invalid={Boolean(errors.instructions)}
        />
        {errors.instructions ? (
          <p className="text-sm text-destructive">{errors.instructions}</p>
        ) : null}
        <button
          type="button"
          onClick={() => onChange({ ...values, instructions: EXAMPLE_TEXT })}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          Use example
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="planner-preferences">Care preferences (optional)</Label>
          <span className="text-xs text-muted-foreground">
            {values.preferences.trim().length}/200
          </span>
        </div>
        <Textarea
          id="planner-preferences"
          value={values.preferences}
          onChange={(e) => onChange({ ...values, preferences: e.target.value })}
          rows={2}
          placeholder="e.g. We prefer short walks in the evening."
          className="min-h-[44px] rounded-[10px] border-border bg-background text-foreground"
          aria-invalid={Boolean(errors.preferences)}
        />
        {errors.preferences ? (
          <p className="text-sm text-destructive">{errors.preferences}</p>
        ) : null}
      </div>

      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Your text is sent to Google's AI (Gemini). Do not type names, phone numbers or
        addresses.
      </p>

      <Button
        type="submit"
        disabled={!canSubmit}
        className="min-h-[48px] w-full rounded-full bg-accent text-base text-accent-foreground hover:bg-accent/90 sm:w-auto"
      >
        {running ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Creating your plan…
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Generate care plan
          </>
        )}
      </Button>
    </form>
  );
}
