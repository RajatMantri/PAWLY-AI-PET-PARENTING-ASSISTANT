import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { generatedPlanSchema } from '../schemas';
import type { PlanItem } from '../schemas';
import type {
  ActivateResult,
  CarePlanRow,
  GenerateArgs,
  GeneratedPlan,
  PlannerErrorCode,
} from '../types';
import { PlannerError } from '../types';

const FRIENDLY_MESSAGES: Record<PlannerErrorCode, string> = {
  invalid_body: 'Choose a pet and write between 10 and 2000 characters.',
  unauthorized: 'Please sign in again, then try once more.',
  pet_not_found: 'We could not find that pet. It may have been archived.',
  rate_limited: 'You have made 10 plans in the last hour. Please try again later.',
  not_configured: 'The AI planner is not set up yet. Please add the Gemini API key first.',
  upstream_unavailable: 'The AI service is not answering right now. Please try again shortly.',
  invalid_model_output: 'The AI gave an unclear answer. Please try again.',
  server_error: 'Something went wrong. Please try again.',
  unknown: 'Something went wrong. Please try again.',
};

function toPlannerError(code: string | null): PlannerError {
  const key = (code ?? 'unknown') as PlannerErrorCode;
  return new PlannerError(key, FRIENDLY_MESSAGES[key] ?? FRIENDLY_MESSAGES.unknown);
}

async function errorFromResponse(error: unknown): Promise<PlannerError> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = (await error.context.json()) as { error?: { code?: string } };
      return toPlannerError(body?.error?.code ?? null);
    } catch {
      return toPlannerError(null);
    }
  }
  if (error instanceof PlannerError) return error;
  return toPlannerError(null);
}

function ownerText(instructions: string, preferences: string): string {
  return preferences ? `${instructions}\n${preferences}` : instructions;
}

/** Ask the Edge Function to turn the owner's words into a plan. */
export async function generateCarePlan(args: GenerateArgs): Promise<GeneratedPlan> {
  let raw: unknown;
  try {
    const { data, error } = await supabase.functions.invoke('generate-care-plan', {
      body: {
        petId: args.petId,
        instructions: args.instructions,
        preferences: args.preferences,
      },
    });
    if (error) throw await errorFromResponse(error);
    raw = data;
  } catch (cause) {
    throw cause instanceof PlannerError ? cause : await errorFromResponse(cause);
  }

  const parsed = generatedPlanSchema.safeParse(
    (raw as { plan?: unknown } | null)?.plan ?? null,
  );
  if (!parsed.success) {
    throw new PlannerError('invalid_model_output', FRIENDLY_MESSAGES.invalid_model_output);
  }
  return parsed.data;
}

/* ------------------------------------------------------------------ */
/* Draft persistence (ai_care_plans)                                   */
/* ------------------------------------------------------------------ */

function draftPayload(plan: GeneratedPlan) {
  return {
    plan_title: plan.planTitle,
    summary: plan.summary,
    items: plan.items,
  };
}

/** Save a plan as a new draft row. instruction_text is written once and never changed. */
export async function saveDraft(
  petId: string,
  instructionText: string,
  preferences: string,
  plan: GeneratedPlan,
): Promise<CarePlanRow> {
  const { data, error } = await supabase
    .from('ai_care_plans')
    .insert({
      pet_id: petId,
      instruction_text: ownerText(instructionText, preferences),
      preferences: preferences || null,
      ...draftPayload(plan),
    })
    .select()
    .single();
  if (error) throw error;
  return data as CarePlanRow;
}

export async function updateDraft(planId: string, plan: GeneratedPlan): Promise<void> {
  const { error } = await supabase
    .from('ai_care_plans')
    .update(draftPayload(plan))
    .eq('id', planId);
  if (error) throw error;
}

/** Save or update, depending on whether the draft row already exists. */
export async function persistDraft(
  existingId: string | null,
  petId: string,
  instructionText: string,
  preferences: string,
  plan: GeneratedPlan,
): Promise<string> {
  if (existingId) {
    await updateDraft(existingId, plan);
    return existingId;
  }
  const row = await saveDraft(petId, instructionText, preferences, plan);
  return row.id;
}

export async function fetchDrafts(petId: string, limit = 5): Promise<CarePlanRow[]> {
  const { data, error } = await supabase
    .from('ai_care_plans')
    .select('*')
    .eq('pet_id', petId)
    .eq('status', 'draft')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as CarePlanRow[];
}

export async function deleteDraft(planId: string): Promise<void> {
  const { error } = await supabase.from('ai_care_plans').delete().eq('id', planId);
  if (error) throw error;
}

/* ------------------------------------------------------------------ */
/* Activation                                                          */
/* ------------------------------------------------------------------ */

/** Categories as stored in care_tasks (model-facing enum maps to the DB enum). */
function dbCategory(category: PlanItem['category']): 'feeding' | 'walking' | 'grooming' | 'health' | 'custom' {
  if (category === 'medication') return 'health';
  if (category === 'other') return 'custom';
  return category;
}

function itemNotes(item: PlanItem): string | null {
  const parts = [item.description, item.notes].filter((part): part is string => Boolean(part));
  const joined = parts.join('. ').slice(0, 240);
  return joined || null;
}

/** Only items with at least one day can become daily-checklist tasks. */
export function activatableItems(items: PlanItem[]): PlanItem[] {
  return items.filter((item) => item.frequency !== 'once' && item.daysOfWeek.length > 0);
}

export function toRpcItems(items: PlanItem[]) {
  return activatableItems(items).map((item) => ({
    title: item.title,
    category: dbCategory(item.category),
    timeOfDay: item.timeOfDay,
    daysOfWeek: [...new Set(item.daysOfWeek)].sort((a, b) => a - b),
    notes: itemNotes(item),
  }));
}

/** Save the draft first, then activate it in one database transaction. */
export async function activatePlan(args: {
  planId: string | null;
  petId: string;
  instructionText: string;
  preferences: string;
  plan: GeneratedPlan;
}): Promise<ActivateResult> {
  const planId = await persistDraft(
    args.planId,
    args.petId,
    args.instructionText,
    args.preferences,
    args.plan,
  );
  const items = toRpcItems(args.plan.items);
  const { data, error } = await supabase.rpc('activate_care_plan', {
    p_plan_id: planId,
    p_items: items,
  });
  if (error) throw error;
  const result = data as { inserted?: number; skipped?: number } | null;
  return { inserted: result?.inserted ?? 0, skipped: result?.skipped ?? 0 };
}
