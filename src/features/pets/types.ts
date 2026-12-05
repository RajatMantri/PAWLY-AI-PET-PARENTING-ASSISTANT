export type PetSpecies = 'dog' | 'cat' | 'other';
export type PetSex = 'male' | 'female' | 'unknown';
export type PetActivityLevel = 'low' | 'moderate' | 'high';

export interface Pet {
  id: string;
  user_id: string;
  name: string;
  species: PetSpecies;
  breed: string;
  birth_date: string;
  sex: PetSex;
  weight_kg: number | null;
  activity_level: PetActivityLevel;
  photo_path: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const SPECIES_LABELS: Record<PetSpecies, string> = {
  dog: 'Dog',
  cat: 'Cat',
  other: 'Other',
};

export const SEX_LABELS: Record<PetSex, string> = {
  male: 'Male',
  female: 'Female',
  unknown: 'Unknown',
};

export const ACTIVITY_LABELS: Record<PetActivityLevel, string> = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
};

export const SPECIES_OPTIONS = Object.entries(SPECIES_LABELS) as [PetSpecies, string][];
export const SEX_OPTIONS = Object.entries(SEX_LABELS) as [PetSex, string][];
export const ACTIVITY_OPTIONS = Object.entries(ACTIVITY_LABELS) as [PetActivityLevel, string][];

export function petAgeLabel(birthDate: string): string {
  const birth = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return '—';

  const now = new Date();
  let months =
    (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (now.getDate() < birth.getDate()) months -= 1;
  months = Math.max(0, months);

  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return rest <= 1 ? `${rest} mo` : `${rest} mos`;
  const yearPart = years === 1 ? '1 yr' : `${years} yrs`;
  if (rest === 0) return yearPart;
  return `${yearPart} ${rest} mo`;
}
