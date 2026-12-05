import { getSupabaseClient } from './client';
import type { SupabaseClient } from '@supabase/supabase-js';

const client = getSupabaseClient();

if (!client) {
  throw new Error(
    'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
  );
}

export const supabase: SupabaseClient = client;
