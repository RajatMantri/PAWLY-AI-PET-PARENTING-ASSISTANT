import type { PlanItem } from './schemas';

/** Rows of the public.ai_care_plans table (snake_case columns). */
export interface CarePlanRow {
  id: string;
  user_id: string;
  pet_id: string;
  instruction_text: string;
  preferences: string | null;
  plan_title: string;
  summary: string | null;
  items: PlanItem[];
  approved_items: PlanItem[] | null;
  status: 'draft' | 'activated';
  activated_at: string | null;
  created_at: string;
  updated_at: string;
}

export type PlanItemCategory =
  | 'feeding'
  | 'walking'
  | 'medication'
  | 'grooming'
  | 'health'
  | 'other';

export interface GeneratedPlan {
  planTitle: string;
  summary: string;
  items: PlanItem[];
  notAdded: Array<{ text: string; reason: string }>;
}

export interface GenerateArgs {
  petId: string;
  instructions: string;
  preferences: string;
}

export interface ActivateResult {
  inserted: number;
  skipped: number;
}

/** Planner error codes returned by the Edge Function. */
export type PlannerErrorCode =
  | 'invalid_body'
  | 'unauthorized'
  | 'pet_not_found'
  | 'rate_limited'
  | 'not_configured'
  | 'upstream_unavailable'
  | 'invalid_model_output'
  | 'server_error'
  | 'unknown';

export class PlannerError extends Error {
  readonly code: PlannerErrorCode;
  readonly message: string;

  constructor(code: PlannerErrorCode, message: string) {
    super(message);
    this.code = code;
    this.message = message;
  }
}
