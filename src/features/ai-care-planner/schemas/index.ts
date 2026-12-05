import { z } from 'zod';
import { timeOfDaySchema } from '@/lib/validation';

export const PLAN_ITEM_CATEGORIES = [
  'feeding',
  'walking',
  'medication',
  'grooming',
  'health',
  'other',
] as const;
export type PlanItemCategory = (typeof PLAN_ITEM_CATEGORIES)[number];

export const PLAN_ITEM_FREQUENCIES = ['once', 'daily', 'weekly', 'custom'] as const;
export type PlanItemFrequency = (typeof PLAN_ITEM_FREQUENCIES)[number];

export const planItemSchema = z.object({
  title: z.string().max(80),
  description: z.string().max(160).nullable(),
  category: z.enum(PLAN_ITEM_CATEGORIES),
  frequency: z.enum(PLAN_ITEM_FREQUENCIES),
  daysOfWeek: z.array(z.number().int().min(1).max(7)),
  timeOfDay: timeOfDaySchema.nullable(),
  notes: z.string().max(240).nullable(),
  sourceText: z.string().max(300).nullable(),
  needsReview: z.boolean(),
  reviewReason: z.string().max(400).nullable(),
});
export type PlanItem = z.infer<typeof planItemSchema>;

export const generatedPlanSchema = z.object({
  planTitle: z.string().max(120),
  summary: z.string().max(400),
  items: z.array(planItemSchema),
  notAdded: z.array(z.object({ text: z.string(), reason: z.string() })),
});
export type GeneratedPlan = z.infer<typeof generatedPlanSchema>;

/** Form values for the planner input panel. */
export const plannerFormSchema = z.object({
  petId: z.string().uuid('Choose a pet'),
  instructions: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters')
    .max(2000, 'Keep it under 2000 characters'),
  preferences: z.string().trim().max(200, 'Keep it under 200 characters'),
});
export type PlannerFormValues = z.infer<typeof plannerFormSchema>;

/** Editable meta fields in the review editor. */
export const planMetaSchema = z.object({
  planTitle: z.string().trim().min(1, 'Give the plan a title').max(120, 'Keep it under 120 characters'),
  summary: z.string().trim().max(400, 'Keep it under 400 characters'),
});
export type PlanMetaValues = z.infer<typeof planMetaSchema>;
