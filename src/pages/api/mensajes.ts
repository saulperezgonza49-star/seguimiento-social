import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';

export const prerender = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Hilo de mensajes de un caso. Ruta protegida por el middleware (solo orientadores con sesión).
export const GET: APIRoute = async ({ url }) => {
  const casoId = url.searchParams.get('caso_id') ?? '';

  if (!UUID.test(casoId)) {
    return new Response(JSON.stringify({ ok: false, error: 'Caso no válido.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { data, error } = await getSupabaseAdmin()
    .from('mensajes')
    .select('id, remitente, contenido, created_at')
    .eq('caso_id', casoId)
    .order('created_at', { ascending: true });

  if (error) {
    return new Response(JSON.stringify({ ok: false, error: 'No se pudieron cargar los mensajes.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ ok: true, mensajes: data ?? [] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};
