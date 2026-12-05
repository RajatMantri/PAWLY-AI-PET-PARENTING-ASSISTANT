import { z } from 'zod';
import { daysOfWeekSchema, timeOfDaySchema, uuidSchema } from '@/lib/validation';

export const feedingScheduleSchema = z.object({
  petId: uuidSchema,
  foodName: z.string().trim().min(1, 'Food name is required').max(120, 'Keep it under 120 characters'),
  portion: z.string().trim().max(120, 'Keep it under 120 characters'),
  timeOfDay: timeOfDaySchema,
  daysOfWeek: daysOfWeekSchema,
});
export type FeedingScheduleFormValues = z.infer<typeof feedingScheduleSchema>;

export const walkingScheduleSchema = z.object({
  petId: uuidSchema,
  timeOfDay: timeOfDaySchema,
  durationMinutes: z.coerce
    .number({ invalid_type_error: 'Enter the walk duration' })
    .int('Use whole minutes')
    .min(1, 'At least 1 minute')
    .max(480, 'Keep walks under 8 hours'),
  intensity: z.enum(['low', 'moderate', 'high']),
  daysOfWeek: daysOfWeekSchema,
});
export type WalkingScheduleFormValues = z.infer<typeof walkingScheduleSchema>;

export const careTaskSchema = z.object({
  petId: uuidSchema,
  title: z.string().trim().min(1, 'Give the task a name').max(120, 'Keep it under 120 characters'),
  notes: z.string().trim().max(500, 'Keep notes under 500 characters'),
  timeOfDay: z.union([timeOfDaySchema, z.literal('')]),
  daysOfWeek: daysOfWeekSchema,
});
export type CareTaskFormValues = z.infer<typeof careTaskSchema>;
