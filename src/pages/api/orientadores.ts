import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';

export const prerender = false;

// Lista pública para el formulario del alumno: solo id y nombre de orientadores activos.
export const GET: APIRoute = async () => {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('orientadores')
      .select('id, nombre')
      .eq('activo', true)
      .order('nombre', { ascending: true });

    if (error) throw error;

    return new Response(JSON.stringify({ ok: true, orientadores: data ?? [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, orientadores: [] }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
