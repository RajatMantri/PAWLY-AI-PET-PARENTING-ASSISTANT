import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePets } from '@/features/pets/hooks';
import { useDeleteWalkingSchedule, useSaveWalkingSchedule, useWalkingSchedules } from '../hooks';
import { formatDaysLabel, formatTimeLabel } from './formatHelpers';
import { INTENSITY_LABELS } from '../types';
import { WalkingScheduleForm } from './WalkingScheduleForm';

export function WalkingSection() {
  const { data: pets, isPending: petsLoading } = usePets();
  const schedulesQuery = useWalkingSchedules();
  const save = useSaveWalkingSchedule();
  const remove = useDeleteWalkingSchedule();

  if (petsLoading || schedulesQuery.isPending) {
    return <Skeleton className="h-48 rounded-2xl" />;
  }
  if (schedulesQuery.isError) {
    return (
      <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive">
        We couldn't load your walking schedules right now. Please try again in a moment.
      </p>
    );
  }
  if (!pets || pets.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
        Add a pet first — then their walk times will live here.
      </p>
    );
  }

  const schedules = schedulesQuery.data ?? [];

  return (
    <div className="space-y-4">
      {pets.map((pet) => {
        const petSchedules = schedules.filter((s) => s.pet_id === pet.id);
        return (
          <Card key={pet.id} className="rounded-2xl border-border shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="font-display text-lg">{pet.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {petSchedules.length === 0 ? (
                <p className="text-sm text-muted-foreground">No walks scheduled yet.</p>
              ) : (
                <ul className="space-y-2">
                  {petSchedules.map((schedule) => (
                    <li
                      key={schedule.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {schedule.duration_minutes} min · {INTENSITY_LABELS[schedule.intensity]}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatTimeLabel(schedule.time_of_day)} ·{' '}
                          {formatDaysLabel(schedule.days_of_week)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <WalkingScheduleForm
                          schedule={schedule}
                          saving={save.isPending}
                          triggerLabel="Edit"
                        />
                        <button
                          type="button"
                          onClick={() => remove.mutate(schedule.id)}
                          disabled={remove.isPending}
                          className="min-h-[36px] rounded-full px-3 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        );
      })}

      <WalkingScheduleForm saving={save.isPending} triggerLabel="Add walk time" />
      {save.isError || remove.isError ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive">
          We couldn't save that change. Please try again in a moment.
        </p>
      ) : null}
    </div>
  );
}
