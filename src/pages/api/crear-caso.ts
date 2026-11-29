import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';
import { generarCodigoSeguimiento } from '../../lib/codigos';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const categoria = String(body.categoria ?? '').trim();
    const mensaje = String(body.mensaje ?? '').trim();
    const orientadorId = body.orientador_id ? String(body.orientador_id).trim() : null;

    if (!categoria || !mensaje) {
      return new Response(
        JSON.stringify({ ok: false, error: 'La categoría y el mensaje son obligatorios.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (mensaje.length > 3000) {
      return new Response(
        JSON.stringify({ ok: false, error: 'El mensaje excede el límite de 3000 caracteres.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    let codigo = generarCodigoSeguimiento();

    // Garantizar que el código sea único en caso de colisión
    let intentos = 0;
    while (intentos < 5) {
      const { data: existente } = await supabaseAdmin
        .from('casos')
        .select('id')
        .eq('codigo_seguimiento', codigo)
        .maybeSingle();

      if (!existente) break;
      codigo = generarCodigoSeguimiento();
      intentos++;
    }

    // 1. Insertar el caso
    const { data: casoCreado, error: errorCaso } = await supabaseAdmin
      .from('casos')
      .insert({
        codigo_seguimiento: codigo,
        categoria,
        orientador_id: orientadorId || null,
        estado: 'nuevo',
        leido_por_alumno: true,
      })
      .select('id, codigo_seguimiento, categoria, orientador_id, estado, created_at')
      .single();

    if (errorCaso || !casoCreado) {
      return new Response(
        JSON.stringify({ ok: false, error: 'No se pudo registrar el reporte.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Insertar el primer mensaje del alumno
    const { error: errorMensaje } = await supabaseAdmin.from('mensajes').insert({
      caso_id: casoCreado.id,
      remitente: 'alumno',
      contenido: mensaje,
    });

    if (errorMensaje) {
      // Revertir caso si falló el mensaje
      await supabaseAdmin.from('casos').delete().eq('id', casoCreado.id);
      return new Response(
        JSON.stringify({ ok: false, error: 'Error al guardar el contenido del reporte.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        codigo_seguimiento: casoCreado.codigo_seguimiento,
        caso: casoCreado,
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: 'No se pudo registrar el reporte.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};