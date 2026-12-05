import { Cat, Check, Dog, PawPrint } from 'lucide-react';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/shared/ErrorState';
import { EmptyState } from '@/components/shared/EmptyState';
import { useCareTasks } from '../hooks';
import { usePetPhotoUrl, usePets } from '@/features/pets/hooks';
import type { Pet } from '@/features/pets/types';
import { useRecentCompletions } from '../hooks';
import { formatTimeLabel } from '../service';
import { CATEGORY_LABELS, type CareTaskCategory, type TaskCompletion } from '../types';

interface HistoryRow {
  id: string;
  title: string;
  category: CareTaskCategory;
  petName: string;
  petSpecies: Pet['species'];
  petPhotoPath: string | null;
  dueDate: string;
  completedAt: string;
}

function formatHistoryDate(dateStr: string): string {
  const today = format(new Date(), 'yyyy-MM-dd');
  const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');
  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';
  return format(new Date(`${dateStr}T12:00:00`), 'MMM d');
}

function completedTime(completedAt: string): string {
  return format(new Date(completedAt), 'HH:mm');
}

export function CareHistoryPage() {
  const completions = useRecentCompletions();

  if (completions.isPending) {
    return (
      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 rounded-2xl" />
        ))}
      </div>
    );
  }
  if (completions.isError) {
    return (
      <ErrorState
        message="We couldn't load your care history. Please try again in a moment."
        onRetry={() => void completions.refetch()}
      />
    );
  }

  const rows = completions.data ?? [];
  return <HistoryList rows={rows} />;
}

function HistoryList({ rows }: { rows: TaskCompletion[] }) {
  const { data: tasks } = useCareTasks();
  const { data: pets } = usePets();

  if (!tasks || !pets) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 rounded-2xl" />
        ))}
      </div>
    );
  }

  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const petsById = new Map(pets.map((pet) => [pet.id, pet]));

  const hydrated: HistoryRow[] = [];
  for (const completion of rows) {
    const task = tasksById.get(completion.care_task_id);
    if (!task) continue;
    const pet = petsById.get(task.pet_id);
    if (!pet) continue;
    hydrated.push({
      id: completion.id,
      title: task.title,
      category: task.category,
      petName: pet.name,
      petSpecies: pet.species,
      petPhotoPath: pet.photo_path,
      dueDate: completion.due_date,
      completedAt: completion.completed_at,
    });
  }

  if (hydrated.length === 0) {
    return (
      <EmptyState
        icon={Check}
        title="No completed care yet"
        description="Completed tasks from your daily checklist will appear here for the past week."
      />
    );
  }

  return (
    <ul className="space-y-2">
      {hydrated.map((row) => (
        <li
          key={row.id}
          className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-card"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary/25">
            {row.petPhotoPath ? (
              <HistoryPetPhoto photoPath={row.petPhotoPath} petName={row.petName} />
            ) : row.petSpecies === 'cat' ? (
              <Cat className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            ) : row.petSpecies === 'dog' ? (
              <Dog className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            ) : (
              <PawPrint className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{row.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.petName} · {CATEGORY_LABELS[row.category]}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-medium text-foreground">{formatHistoryDate(row.dueDate)}</p>
            <p className="text-xs text-muted-foreground">{formatTimeLabel(completedTime(row.completedAt))}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function HistoryPetPhoto({ photoPath, petName }: { photoPath: string; petName: string }) {
  return <PetPhotoImg photoPath={photoPath} petName={petName} />;
}

function PetPhotoImg({ photoPath, petName }: { photoPath: string; petName: string }) {
  const { data } = usePetPhotoUrl(photoPath);
  if (!data) return null;
  return <img src={data} alt={`Photo of ${petName}`} className="h-full w-full object-cover" />;
}
