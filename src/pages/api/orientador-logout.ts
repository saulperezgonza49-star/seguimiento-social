import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';
import { COOKIE_ACCESO, borrarSesion } from '../../lib/sesion';

export const prerender = false;

export const POST: APIRoute = async ({ cookies, redirect }) => {
  const acceso = cookies.get(COOKIE_ACCESO)?.value;
  if (acceso) {
    // Invalida también los refresh tokens en Supabase (si falla, igual se borran las cookies).
    await getSupabaseAdmin().auth.admin.signOut(acceso).catch(() => {});
  }
  borrarSesion(cookies);
  return redirect('/orientador/login', 303);
};
