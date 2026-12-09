import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL as string;
const supabaseServiceRoleKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined;
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl) {
  throw new Error('Falta PUBLIC_SUPABASE_URL en las variables de entorno.');
}
export const supabase = createClient(supabaseUrl, supabaseAnonKey ?? '');
// Cliente privilegiado exclusivo para endpoints SSR / servidor
export function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseServiceRoleKey) {
    throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en el entorno del servidor.');
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

// Cliente con anon key para operaciones de Auth en el servidor (login, refresh, validar token).
export function getSupabaseAuth(): SupabaseClient {
  if (!supabaseAnonKey) {
    throw new Error('Falta PUBLIC_SUPABASE_ANON_KEY en las variables de entorno.');
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
