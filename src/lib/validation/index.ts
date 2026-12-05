import { z } from 'zod';

export const uuidSchema = z.string().uuid();

export const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a HH:mm time');

export const daysOfWeekSchema = z
  .array(z.number().int().min(1).max(7))
  .min(1)
  .max(7)
  .refine((days) => new Set(days).size === days.length, 'Duplicate weekdays');

export const weightKgSchema = z.coerce
  .number()
  .positive()
  .max(500);

export const passwordSchema = z.string().min(8, 'At least 8 characters');

export const emailSchema = z.string().email('Enter a valid email address');
