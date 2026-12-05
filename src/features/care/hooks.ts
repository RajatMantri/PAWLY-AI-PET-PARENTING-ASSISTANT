import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchPets } from '@/features/pets/hooks';
import {
  completeTaskOccurrence,
  createCareTask,
  createFeedingSchedule,
  createWalkingSchedule,
  deleteCareTask,
  deleteFeedingSchedule,
  deleteWalkingSchedule,
  fetchCareTasks,
  fetchFeedingSchedules,
  fetchRecentCompletions,
  fetchWalkingSchedules,
  localDateString,
  setCareTaskActive,
  setScheduleActive,
  undoTaskOccurrence,
  updateCareTask,
  updateFeedingSchedule,
  updateWalkingSchedule,
} from './service';
import type {
  CareTaskInput,
  FeedingScheduleInput,
  WalkingScheduleInput,
} from './types';

export const CARE_QUERY_KEYS = {
  feeding: ['care', 'feeding-schedules'] as const,
  walking: ['care', 'walking-schedules'] as const,
  tasks: ['care', 'tasks'] as const,
  completions: ['care', 'completions'] as const,
};

export function useFeedingSchedules() {
  return useQuery({ queryKey: CARE_QUERY_KEYS.feeding, queryFn: fetchFeedingSchedules });
}

export function useWalkingSchedules() {
  return useQuery({ queryKey: CARE_QUERY_KEYS.walking, queryFn: fetchWalkingSchedules });
}

export function useCareTasks() {
  return useQuery({ queryKey: CARE_QUERY_KEYS.tasks, queryFn: fetchCareTasks });
}

export function useRecentCompletions() {
  return useQuery({ queryKey: CARE_QUERY_KEYS.completions, queryFn: () => fetchRecentCompletions() });
}

function useInvalidateCare() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of Object.values(CARE_QUERY_KEYS)) {
      queryClient.invalidateQueries({ queryKey: key });
    }
  };
}

export function useSaveFeedingSchedule() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: async ({
      scheduleId,
      input,
    }: {
      scheduleId?: string;
      input: FeedingScheduleInput;
    }) => {
      if (scheduleId) await updateFeedingSchedule(scheduleId, input);
      else await createFeedingSchedule(input);
    },
    onSuccess: invalidate,
  });
}

export function useDeleteFeedingSchedule() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: (scheduleId: string) => deleteFeedingSchedule(scheduleId),
    onSuccess: invalidate,
  });
}

export function useSaveWalkingSchedule() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: async ({
      scheduleId,
      input,
    }: {
      scheduleId?: string;
      input: WalkingScheduleInput;
    }) => {
      if (scheduleId) await updateWalkingSchedule(scheduleId, input);
      else await createWalkingSchedule(input);
    },
    onSuccess: invalidate,
  });
}

export function useDeleteWalkingSchedule() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: (scheduleId: string) => deleteWalkingSchedule(scheduleId),
    onSuccess: invalidate,
  });
}

export function useSaveCareTask() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: async ({ taskId, input }: { taskId?: string; input: CareTaskInput }) => {
      if (taskId) await updateCareTask(taskId, input);
      else await createCareTask(input);
    },
    onSuccess: invalidate,
  });
}

export function useDeleteCareTask() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: (taskId: string) => deleteCareTask(taskId),
    onSuccess: invalidate,
  });
}

export function useToggleScheduleActive() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: ({
      type,
      scheduleId,
      active,
    }: {
      type: 'feeding' | 'walking';
      scheduleId: string;
      active: boolean;
    }) => setScheduleActive(type, scheduleId, active),
    onSuccess: invalidate,
  });
}

export function useToggleCareTaskActive() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: ({ taskId, active }: { taskId: string; active: boolean }) =>
      setCareTaskActive(taskId, active),
    onSuccess: invalidate,
  });
}

export function useToggleCompletion() {
  const invalidate = useInvalidateCare();
  return useMutation({
    mutationFn: async ({
      taskId,
      dueDate,
      completed,
    }: {
      taskId: string;
      dueDate: string;
      completed: boolean;
    }) => {
      if (completed) await undoTaskOccurrence(taskId, dueDate);
      else await completeTaskOccurrence(taskId, dueDate);
    },
    onSuccess: invalidate,
  });
}

/** Combined checklist source loader; the four queries share one cache region. */
export function useChecklistSource() {
  const petsQuery = useQuery({
    queryKey: ['pets'],
    queryFn: fetchPets,
  });
  const feeding = useFeedingSchedules();
  const walking = useWalkingSchedules();
  const tasks = useCareTasks();
  const completions = useRecentCompletions();

  return {
    pets: petsQuery.data ?? [],
    feeding: feeding.data ?? [],
    walking: walking.data ?? [],
    tasks: tasks.data ?? [],
    completions: completions.data ?? [],
    isPending:
      petsQuery.isPending || feeding.isPending || walking.isPending || tasks.isPending || completions.isPending,
    isError: petsQuery.isError || feeding.isError || walking.isError || tasks.isError || completions.isError,
    refetch: () => {
      void petsQuery.refetch();
      void feeding.refetch();
      void walking.refetch();
      void tasks.refetch();
      void completions.refetch();
    },
  };
}

export { localDateString };
