import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useSaveFeedingSchedule } from '../hooks';
import { feedingScheduleSchema, type FeedingScheduleFormValues } from '../schemas';
import type { FeedingSchedule } from '../types';
import { DaysField, FormShell, PetSelect, TimeField } from './ScheduleFormControls';

interface FormErrors {
  petId?: string;
  foodName?: string;
  portion?: string;
  timeOfDay?: string;
  daysOfWeek?: string;
  form?: string;
}

const EMPTY: FeedingScheduleFormValues = {
  petId: '',
  foodName: '',
  portion: '',
  timeOfDay: '08:00',
  daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
};

export function FeedingScheduleForm({
  schedule,
  saving,
  triggerLabel,
}: {
  schedule?: FeedingSchedule;
  saving: boolean;
  triggerLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FeedingScheduleFormValues>(
    schedule
      ? {
          petId: schedule.pet_id,
          foodName: schedule.food_name,
          portion: schedule.portion ?? '',
          timeOfDay: schedule.time_of_day.slice(0, 5),
          daysOfWeek: schedule.days_of_week,
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const save = useSaveFeedingSchedule();

  function set<K extends keyof FeedingScheduleFormValues>(key: K, value: FeedingScheduleFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function handleSubmit() {
    const parsed = feedingScheduleSchema.safeParse(values);
    if (!parsed.success) {
      const next: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FormErrors;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    try {
      await save.mutateAsync({
        scheduleId: schedule?.id,
        input: {
          petId: parsed.data.petId,
          foodName: parsed.data.foodName,
          portion: parsed.data.portion || null,
          timeOfDay: parsed.data.timeOfDay,
          daysOfWeek: parsed.data.daysOfWeek,
        },
      });
      setOpen(false);
      setValues(EMPTY);
      setErrors({});
    } catch (cause) {
      console.error('feeding schedule save failed', cause);
      setErrors({ form: "We couldn't save that feeding time. Please try again." });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-full">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">
            {schedule ? 'Edit feeding time' : 'Add feeding time'}
          </DialogTitle>
          <DialogDescription>
            Meals appear on the daily checklist for the days you pick.
          </DialogDescription>
        </DialogHeader>
        <FormShell
          title={schedule ? 'Update the meal details' : 'New meal'}
          submitting={saving || save.isPending}
          submitLabel={schedule ? 'Save changes' : 'Add meal'}
          error={errors.form}
          onSubmit={handleSubmit}
          onCancel={() => setOpen(false)}
        >
          <PetSelect value={values.petId} onChange={(petId) => set('petId', petId)} error={errors.petId} />
          <div className="space-y-2">
            <label htmlFor="food-name" className="text-sm font-medium text-foreground">
              Food
            </label>
            <input
              id="food-name"
              value={values.foodName}
              onChange={(e) => set('foodName', e.target.value)}
              placeholder="e.g. Salmon kibble"
              className="min-h-[44px] w-full rounded-[10px] border border-border bg-background px-3 text-foreground"
            />
            {errors.foodName ? <p className="text-sm text-destructive">{errors.foodName}</p> : null}
          </div>
          <div className="space-y-2">
            <label htmlFor="food-portion" className="text-sm font-medium text-foreground">
              Portion (optional)
            </label>
            <input
              id="food-portion"
              value={values.portion}
              onChange={(e) => set('portion', e.target.value)}
              placeholder="e.g. 1 cup"
              className="min-h-[44px] w-full rounded-[10px] border border-border bg-background px-3 text-foreground"
            />
            {errors.portion ? <p className="text-sm text-destructive">{errors.portion}</p> : null}
          </div>
          <TimeField
            id="feeding-time"
            label="Time"
            value={values.timeOfDay}
            onChange={(timeOfDay) => set('timeOfDay', timeOfDay)}
            error={errors.timeOfDay}
          />
          <DaysField
            value={values.daysOfWeek}
            onChange={(daysOfWeek) => set('daysOfWeek', daysOfWeek)}
            error={errors.daysOfWeek}
          />
          {schedule ? (
            <p className="text-xs text-muted-foreground">The pet can't be changed after creation.</p>
          ) : null}
        </FormShell>
      </DialogContent>
    </Dialog>
  );
}
