import type { APIRoute } from 'astro';
import { COOKIE_SESION } from '../../lib/sesion';

export const prerender = false;

export const POST: APIRoute = async ({ cookies, redirect }) => {
  cookies.delete(COOKIE_SESION, { path: '/' });
  return redirect('/orientador/login', 303);
};
