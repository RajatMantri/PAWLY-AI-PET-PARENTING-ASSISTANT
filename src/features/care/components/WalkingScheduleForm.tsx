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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSaveWalkingSchedule } from '../hooks';
import { walkingScheduleSchema, type WalkingScheduleFormValues } from '../schemas';
import type { WalkingSchedule } from '../types';
import { DaysField, FormShell, PetSelect, TimeField } from './ScheduleFormControls';
interface FormErrors {
  petId?: string;
  timeOfDay?: string;
  durationMinutes?: string;
  intensity?: string;
  daysOfWeek?: string;
  form?: string;
}

const EMPTY: WalkingScheduleFormValues = {
  petId: '',
  timeOfDay: '18:00',
  durationMinutes: 30,
  intensity: 'moderate' as WalkingScheduleFormValues['intensity'],
  daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
};

export function WalkingScheduleForm({
  schedule,
  saving,
  triggerLabel,
}: {
  schedule?: WalkingSchedule;
  saving: boolean;
  triggerLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<WalkingScheduleFormValues>(
    schedule
      ? {
          petId: schedule.pet_id,
          timeOfDay: schedule.time_of_day.slice(0, 5),
          durationMinutes: schedule.duration_minutes,
          intensity: schedule.intensity,
          daysOfWeek: schedule.days_of_week,
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const save = useSaveWalkingSchedule();

  function set<K extends keyof WalkingScheduleFormValues>(key: K, value: WalkingScheduleFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function handleSubmit() {
    const parsed = walkingScheduleSchema.safeParse(values);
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
          timeOfDay: parsed.data.timeOfDay,
          durationMinutes: parsed.data.durationMinutes,
          intensity: parsed.data.intensity,
          daysOfWeek: parsed.data.daysOfWeek,
        },
      });
      setOpen(false);
      setValues(EMPTY);
      setErrors({});
    } catch (cause) {
      console.error('walking schedule save failed', cause);
      setErrors({ form: "We couldn't save that walk. Please try again." });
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
            {schedule ? 'Edit walk' : 'Add walk time'}
          </DialogTitle>
          <DialogDescription>
            Walks appear on the daily checklist for the days you pick.
          </DialogDescription>
        </DialogHeader>
        <FormShell
          title={schedule ? 'Update the walk details' : 'New walk'}
          submitting={saving || save.isPending}
          submitLabel={schedule ? 'Save changes' : 'Add walk'}
          error={errors.form}
          onSubmit={handleSubmit}
          onCancel={() => setOpen(false)}
        >
          <div className="space-y-2">
            <Label>Pet</Label>
            <PetSelect value={values.petId} onChange={(petId) => set('petId', petId)} error={errors.petId} />
          </div>
          <TimeField
            id="walking-time"
            label="Time"
            value={values.timeOfDay}
            onChange={(timeOfDay) => set('timeOfDay', timeOfDay)}
            error={errors.timeOfDay}
          />
          <div className="space-y-2">
            <Label htmlFor="walk-duration">Duration (minutes)</Label>
            <input
              id="walk-duration"
              type="number"
              min="1"
              max="480"
              value={values.durationMinutes}
              onChange={(e) => set('durationMinutes', Number(e.target.value))}
              className="min-h-[44px] w-full rounded-[10px] border border-border bg-background px-3 text-foreground"
            />
            {errors.durationMinutes ? (
              <p className="text-sm text-destructive">{errors.durationMinutes}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label>Intensity</Label>
            <Select
              value={values.intensity}
              onValueChange={(intensity) => set('intensity', intensity as WalkingScheduleFormValues['intensity'])}
            >
              <SelectTrigger className="min-h-[44px] rounded-[10px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>          <DaysField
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
