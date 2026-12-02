import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const codigo = (url.searchParams.get('codigo') ?? '').trim().toUpperCase();

  if (!codigo) {
    return new Response(
      JSON.stringify({ error: 'Debes proporcionar un código de seguimiento.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const supabaseAdmin = getSupabaseAdmin();

  const { data: caso, error: errorCaso } = await supabaseAdmin
    .from('casos')
    .select('id, codigo_seguimiento, categoria, estado, leido_por_alumno, created_at')
    .eq('codigo_seguimiento', codigo)
    .maybeSingle();

  if (errorCaso || !caso) {
    return new Response(
      JSON.stringify({ error: 'Código no encontrado. Verifica que esté bien escrito.' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const { data: mensajes, error: errorMensajes } = await supabaseAdmin
    .from('mensajes')
    .select('id, caso_id, remitente, contenido, created_at')
    .eq('caso_id', caso.id)
    .order('created_at', { ascending: true });

  if (errorMensajes) {
    return new Response(
      JSON.stringify({ error: 'No se pudieron cargar los mensajes.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // Marcar como leído por el alumno si tenía respuestas sin leer
  if (!caso.leido_por_alumno) {
    await supabaseAdmin
      .from('casos')
      .update({ leido_por_alumno: true })
      .eq('id', caso.id);
  }

  return new Response(
    JSON.stringify({ ok: true, caso: { ...caso, leido_por_alumno: true }, mensajes }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const codigo = String(body.codigo ?? '').trim().toUpperCase();
    const mensaje = String(body.mensaje ?? '').trim();

    if (!codigo || !mensaje) {
      return new Response(
        JSON.stringify({ error: 'El código y el mensaje son obligatorios.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (mensaje.length > 3000) {
      return new Response(
        JSON.stringify({ error: 'El mensaje excede el límite de 3000 caracteres.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();

    const { data: caso } = await supabaseAdmin
      .from('casos')
      .select('id, estado')
      .eq('codigo_seguimiento', codigo)
      .maybeSingle();

    if (!caso) {
      return new Response(
        JSON.stringify({ error: 'Caso no encontrado.' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (caso.estado === 'cerrado') {
      return new Response(
        JSON.stringify({ error: 'Este caso ya fue cerrado por orientación.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { data: nuevoMensaje, error: errorInsert } = await supabaseAdmin
      .from('mensajes')
      .insert({
        caso_id: caso.id,
        remitente: 'alumno',
        contenido: mensaje,
      })
      .select('id, caso_id, remitente, contenido, created_at')
      .single();

    if (errorInsert || !nuevoMensaje) {
      return new Response(
        JSON.stringify({ error: 'No se pudo enviar la respuesta.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, mensaje: nuevoMensaje }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(
      JSON.stringify({ error: 'Solicitud inválida.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
};