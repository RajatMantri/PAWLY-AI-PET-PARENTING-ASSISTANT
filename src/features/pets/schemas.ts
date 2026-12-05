import { z } from 'zod';

export const petFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give your pet a name.')
    .max(120, 'Names must be 120 characters or fewer.'),
  species: z.enum(['dog', 'cat', 'other'], { message: 'Pick a species.' }),
  breed: z.string().trim().max(120, 'Breed must be 120 characters or fewer.'),
  birth_date: z
    .string()
    .min(1, 'Pick a birth date.')
    .refine((value) => {
      const date = new Date(`${value}T00:00:00`);
      if (Number.isNaN(date.getTime())) return false;
      return date <= new Date();
    }, 'Birth date cannot be in the future.'),
  sex: z.enum(['male', 'female', 'unknown'], { message: 'Pick a sex.' }),
  weight_kg: z
    .string()
    .trim()
    .optional()
    .refine((value) => {
      if (!value) return true;
      const num = Number(value);
      return Number.isFinite(num) && num > 0 && num <= 500;
    }, 'Weight must be between 0 and 500 kg.'),
  activity_level: z.enum(['low', 'moderate', 'high'], {
    message: 'Pick an activity level.',
  }),
  notes: z.string().trim().max(2000, 'Notes must be 2000 characters or fewer.'),
});

export type PetFormValues = z.infer<typeof petFormSchema>;

export function emptyPetForm(): PetFormValues {
  return {
    name: '',
    species: 'dog',
    breed: '',
    birth_date: '',
    sex: 'unknown',
    weight_kg: '',
    activity_level: 'moderate',
    notes: '',
  };
}
