// Sesión de orientadores con Supabase Auth (correo + contraseña).
// Los tokens viven en cookies httpOnly; el acceso solo se concede si el usuario
// está vinculado a una fila ACTIVA de la tabla `orientadores` (columna user_id).
import type { AstroCookies } from 'astro';
import { getSupabaseAdmin, getSupabaseAuth } from './supabase';

export const COOKIE_ACCESO = 'sb-access-token';
export const COOKIE_REFRESCO = 'sb-refresh-token';
const DURACION_REFRESCO_SEG = 60 * 60 * 24 * 7; // 7 días

type Sesion = { access_token: string; refresh_token: string; expires_in: number };

export function guardarSesion(cookies: AstroCookies, s: Sesion) {
  const base = {
    path: '/',
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: 'lax' as const,
  };
  cookies.set(COOKIE_ACCESO, s.access_token, { ...base, maxAge: s.expires_in });
  cookies.set(COOKIE_REFRESCO, s.refresh_token, { ...base, maxAge: DURACION_REFRESCO_SEG });
}

export function borrarSesion(cookies: AstroCookies) {
  cookies.delete(COOKIE_ACCESO, { path: '/' });
  cookies.delete(COOKIE_REFRESCO, { path: '/' });
}

// ¿Este usuario de Auth es un orientador dado de alta y activo?
export async function esOrientadorActivo(userId: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .from('orientadores')
    .select('id')
    .eq('user_id', userId)
    .eq('activo', true)
    .maybeSingle();
  return !error && !!data;
}

// Valida la sesión de la petición; si el token expiró, lo renueva con el refresh token.
export async function verificarSesion(cookies: AstroCookies): Promise<boolean> {
  const acceso = cookies.get(COOKIE_ACCESO)?.value;
  const refresco = cookies.get(COOKIE_REFRESCO)?.value;
  const auth = getSupabaseAuth();

  let userId: string | undefined;

  if (acceso) {
    const { data } = await auth.auth.getUser(acceso);
    userId = data.user?.id;
  }

  if (!userId && refresco) {
    const { data, error } = await auth.auth.refreshSession({ refresh_token: refresco });
    if (!error && data.session) {
      userId = data.session.user.id;
      guardarSesion(cookies, {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
      });
    }
  }

  if (!userId) return false;
  return esOrientadorActivo(userId);
}
