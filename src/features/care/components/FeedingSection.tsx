import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePets } from '@/features/pets/hooks';
import { useDeleteFeedingSchedule, useFeedingSchedules, useSaveFeedingSchedule } from '../hooks';
import type { FeedingSchedule } from '../types';
import { formatDaysLabel, formatTimeLabel } from './formatHelpers';
import { FeedingScheduleForm } from './FeedingScheduleForm';

export function FeedingSection() {
  const { data: pets, isPending: petsLoading } = usePets();
  const schedulesQuery = useFeedingSchedules();
  const save = useSaveFeedingSchedule();
  const remove = useDeleteFeedingSchedule();

  if (petsLoading || schedulesQuery.isPending) {
    return <Skeleton className="h-48 rounded-2xl" />;
  }
  if (schedulesQuery.isError) {
    return (
      <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive">
        We couldn't load your feeding schedules right now. Please try again in a moment.
      </p>
    );
  }
  if (!pets || pets.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-card/60 p-6 text-sm text-muted-foreground">
        Add a pet first — then their feeding times will live here.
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
                <p className="text-sm text-muted-foreground">No feeding times yet.</p>
              ) : (
                <ul className="space-y-2">
                  {petSchedules.map((schedule) => (
                    <li
                      key={schedule.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{schedule.food_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatTimeLabel(schedule.time_of_day)} ·{' '}
                          {formatDaysLabel(schedule.days_of_week)}
                          {schedule.portion ? ` · ${schedule.portion}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <FeedingScheduleForm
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

      <FeedingScheduleForm saving={save.isPending} triggerLabel="Add feeding time" />
      {save.isError || remove.isError ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive">
          We couldn't save that change. Please try again in a moment.
        </p>
      ) : null}
    </div>
  );
}

export function feedingScheduleToInput(schedule: FeedingSchedule) {
  return {
    petId: schedule.pet_id,
    foodName: schedule.food_name,
    portion: schedule.portion ?? '',
    timeOfDay: schedule.time_of_day.slice(0, 5),
    daysOfWeek: schedule.days_of_week,
  };
}
