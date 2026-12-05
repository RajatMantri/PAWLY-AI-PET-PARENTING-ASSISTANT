import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  activatePlan,
  deleteDraft,
  fetchDrafts,
  generateCarePlan,
  persistDraft,
} from '../services/plannerService';
import type { GenerateArgs, GeneratedPlan } from '../types';

export const PLANNER_QUERY_KEYS = {
  drafts: (petId: string) => ['ai-care-plans', petId] as const,
};

export function useDrafts(petId: string) {
  return useQuery({
    queryKey: PLANNER_QUERY_KEYS.drafts(petId),
    queryFn: () => fetchDrafts(petId),
    enabled: petId.length > 0,
  });
}

export function useGeneratePlan() {
  return useMutation({
    mutationFn: (args: GenerateArgs) => generateCarePlan(args),
    mutationKey: ['generate-care-plan'],
  });
}

export function useSaveDraft() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      planId: string | null;
      petId: string;
      instructionText: string;
      preferences: string;
      plan: GeneratedPlan;
    }) =>
      persistDraft(args.planId, args.petId, args.instructionText, args.preferences, args.plan),
    onSuccess: (_planId, args) => {
      queryClient.invalidateQueries({ queryKey: PLANNER_QUERY_KEYS.drafts(args.petId) });
    },
  });
}

export function useDeleteDraft() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (args: { planId: string; petId: string }) => deleteDraft(args.planId),
    onSuccess: (_result, args) => {
      queryClient.invalidateQueries({ queryKey: PLANNER_QUERY_KEYS.drafts(args.petId) });
    },
  });
}

export function useActivatePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: activatePlan,
    onSuccess: (_result, args) => {
      queryClient.invalidateQueries({ queryKey: ['care'] });
      queryClient.invalidateQueries({ queryKey: PLANNER_QUERY_KEYS.drafts(args.petId) });
    },
  });
}
