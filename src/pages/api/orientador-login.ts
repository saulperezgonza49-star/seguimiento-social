import type { APIRoute } from 'astro';
import { getSupabaseAuth } from '../../lib/supabase';
import { esOrientadorActivo, guardarSesion } from '../../lib/sesion';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData().catch(() => null);
  const email = String(form?.get('email') ?? '').trim().toLowerCase();
  const password = String(form?.get('password') ?? '');

  if (!email || !password) return redirect('/orientador/login?error=1', 303);

  try {
    const { data, error } = await getSupabaseAuth().auth.signInWithPassword({ email, password });

    if (error || !data.session || !data.user) {
      await new Promise((r) => setTimeout(r, 1000)); // frena fuerza bruta básica
      return redirect('/orientador/login?error=1', 303);
    }

    // Credenciales válidas, pero ¿es un orientador dado de alta y activo?
    if (!(await esOrientadorActivo(data.user.id))) {
      return redirect('/orientador/login?error=permiso', 303);
    }

    guardarSesion(cookies, {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_in: data.session.expires_in,
    });
    return redirect('/panel', 303);
  } catch {
    return redirect('/orientador/login?error=config', 303);
  }
};
