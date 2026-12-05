import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Pet } from './types';
import type { PetFormValues } from './schemas';

const PETS_QUERY_KEY = 'pets';

function petStoragePath(userId: string, petId: string, file: File): string {
  const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')) : '';
  return `${userId}/${petId}${ext}`;
}

export async function fetchPets(): Promise<Pet[]> {
  const { data, error } = await supabase
    .from('pets')
    .select('*')
    .filter('deleted_at', 'is', null)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as Pet[];
}

export function usePets() {
  return useQuery({
    queryKey: [PETS_QUERY_KEY],
    queryFn: fetchPets,
  });
}

export function usePet(petId: string) {
  return useQuery({
    queryKey: [PETS_QUERY_KEY, petId],
    queryFn: async (): Promise<Pet | null> => {
      const { data, error } = await supabase
        .from('pets')
        .select('*')
        .eq('id', petId)
        .filter('deleted_at', 'is', null)
        .maybeSingle();

      if (error) throw error;
      return (data as Pet) ?? null;
    },
    enabled: petId.length > 0,
  });
}

export function useSavePet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      petId,
      values,
      photoFile,
    }: {
      petId?: string;
      values: PetFormValues;
      photoFile?: File | null;
    }): Promise<Pet> => {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error('You need to sign in first.');

      const payload = {
        name: values.name,
        species: values.species,
        breed: values.breed,
        birth_date: values.birth_date,
        sex: values.sex,
        weight_kg: values.weight_kg ? Number(values.weight_kg) : null,
        activity_level: values.activity_level,
        notes: values.notes || null,
      };

      let saved: Pet;

      if (petId) {
        const { data, error } = await supabase
          .from('pets')
          .update(payload)
          .eq('id', petId)
          .select()
          .single();
        if (error) throw error;
        saved = data as Pet;
      } else {
        const { data, error } = await supabase
          .from('pets')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        saved = data as Pet;
      }

      if (photoFile && photoFile.size > 0) {
        const path = petStoragePath(user.id, saved.id, photoFile);
        const { error: uploadError } = await supabase.storage
          .from('pet-photos')
          .upload(path, photoFile, { upsert: true, contentType: photoFile.type });
        if (uploadError) throw uploadError;

        const { data: updated, error: updateError } = await supabase
          .from('pets')
          .update({ photo_path: path })
          .eq('id', saved.id)
          .select()
          .single();
        if (updateError) throw updateError;
        saved = updated as Pet;
      }

      return saved;
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: [PETS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [PETS_QUERY_KEY, saved.id] });
    },
  });
}

export function useArchivePet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (petId: string): Promise<void> => {
      const { error } = await supabase
        .from('pets')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', petId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PETS_QUERY_KEY] });
    },
  });
}

export function usePetPhotoUrl(photoPath: string | null) {
  return useQuery({
    queryKey: ['pet-photo', photoPath],
    queryFn: async (): Promise<string | null> => {
      if (!photoPath) return null;
      const { data, error } = await supabase.storage
        .from('pet-photos')
        .createSignedUrl(photoPath, 3600);
      if (error) return null;
      return data?.signedUrl ?? null;
    },
    enabled: Boolean(photoPath),
    staleTime: 55 * 60 * 1000,
  });
}
