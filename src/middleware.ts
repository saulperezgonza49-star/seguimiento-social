import { defineMiddleware } from 'astro:middleware';
import { verificarSesion } from './lib/sesion';

// Rutas que solo puede usar un orientador con sesión.
const esRutaProtegida = (p: string) =>
  p === '/panel' || p.startsWith('/panel/') || p === '/api/responder' || p === '/api/mensajes';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  if (!esRutaProtegida(pathname)) return next();

  let valido = false;
  try {
    valido = await verificarSesion(context.cookies);
  } catch {
    valido = false; // configuración incompleta o Supabase caído => se niega el acceso
  }

  if (valido) {
    const res = await next();
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  if (pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'No autorizado.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return context.redirect('/orientador/login');
});
