import { useQuery } from '@tanstack/react-query';
import { useAuth } from './AuthProvider';

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
}

/**
 * Display-name resolution order:
 * 1. profiles.display_name  2. auth metadata full_name
 * 3. auth metadata name     4. email username
 */
export function resolveDisplayName(
  profile: Pick<Profile, 'display_name'> | null | undefined,
  meta: Record<string, unknown> | undefined,
  email: string | undefined,
): string {
  const fromProfile = profile?.display_name?.trim();
  if (fromProfile) return fromProfile;

  const fullName = typeof meta?.full_name === 'string' ? meta.full_name.trim() : '';
  if (fullName) return fullName;

  const name = typeof meta?.name === 'string' ? meta.name.trim() : '';
  if (name) return name;

  const username = email?.split('@')[0]?.trim();
  return username || 'there';
}

export function useProfile() {
  const { session, supabase } = useAuth();
  const userId = session?.user?.id;

  return useQuery({
    queryKey: ['profile', userId],
    queryFn: async (): Promise<Profile | null> => {
      if (!supabase || !userId) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_url')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        // Log diagnostics server-side (console); surface a graceful fallback in UI.
        console.error('Failed to load profile', { userId, message: error.message });
        return null;
      }
      return data;
    },
    enabled: Boolean(supabase && userId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useDisplayName(): string {
  const { session } = useAuth();
  const { data: profile } = useProfile();
  return resolveDisplayName(
    profile,
    session?.user?.user_metadata as Record<string, unknown> | undefined,
    session?.user?.email,
  );
}
