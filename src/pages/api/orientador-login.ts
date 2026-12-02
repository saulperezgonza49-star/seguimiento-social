import type { APIRoute } from 'astro';
import {
  COOKIE_SESION,
  DURACION_SESION_SEG,
  crearToken,
  passwordCorrecta,
} from '../../lib/sesion';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData().catch(() => null);
  const intento = String(form?.get('password') ?? '');

  let ok = false;
  try {
    ok = intento.length > 0 && (await passwordCorrecta(intento));
  } catch {
    return redirect('/orientador/login?error=config', 303);
  }

  if (!ok) {
    await new Promise((r) => setTimeout(r, 1000)); // frena fuerza bruta básica
    return redirect('/orientador/login?error=1', 303);
  }

  cookies.set(COOKIE_SESION, await crearToken(), {
    path: '/',
    httpOnly: true,
    secure: import.meta.env.PROD,
    sameSite: 'strict',
    maxAge: DURACION_SESION_SEG,
  });
  return redirect('/panel', 303);
};
