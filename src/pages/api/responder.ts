import type { APIRoute } from 'astro';
import { getSupabaseAdmin } from '../../lib/supabase';

export const prerender = false;

const ESTADOS_PERMITIDOS = new Set(['nuevo', 'en_proceso', 'resuelto']);
const MAX_CONTENIDO_CHARS = 3000;

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request }) => {
  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ error: 'Formato de solicitud inválido.' }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'JSON inválido en el cuerpo de la solicitud.' }, 400);
  }

  const casoId = String(body.caso_id ?? '').trim();
  const contenido = String(body.contenido ?? body.mensaje ?? '').trim();
  const nuevoEstadoRaw =
    body.estado !== undefined && body.estado !== null ? String(body.estado).trim() : null;

  if (!casoId || !contenido) {
    return jsonResponse(
      { error: 'El caso_id y el contenido de la respuesta son obligatorios.' },
      400
    );
  }

  if (contenido.length > MAX_CONTENIDO_CHARS) {
    return jsonResponse(
      { error: `La respuesta excede el límite de ${MAX_CONTENIDO_CHARS} caracteres.` },
      400
    );
  }

  if (nuevoEstadoRaw && !ESTADOS_PERMITIDOS.has(nuevoEstadoRaw)) {
    return jsonResponse({ error: 'Estado de caso no válido.' }, 400);
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();

    const { data: casoExistente, error: errorConsulta } = await supabaseAdmin
      .from('casos')
      .select('id, estado, orientador_id')
      .eq('id', casoId)
      .maybeSingle();

    if (errorConsulta) {
      return jsonResponse({ error: `Error al consultar el caso: ${errorConsulta.message}` }, 500);
    }

    if (!casoExistente) {
      return jsonResponse({ error: 'El caso indicado no existe.' }, 404);
    }

    const { data: mensajeInsertado, error: errorMensaje } = await supabaseAdmin
      .from('mensajes')
      .insert({
        caso_id: casoId,
        remitente: 'orientador',
        contenido,
      })
      .select('id, caso_id, remitente, contenido, created_at')
      .single();

    if (errorMensaje || !mensajeInsertado) {
      return jsonResponse(
        { error: 'No se pudo guardar la respuesta del orientador.' },
        500
      );
    }

    const estadoFinal =
      nuevoEstadoRaw ?? (casoExistente.estado === 'nuevo' ? 'en_proceso' : casoExistente.estado);

    const { data: casoActualizado, error: errorUpdate } = await supabaseAdmin
      .from('casos')
      .update({
        leido_por_alumno: false,
        estado: estadoFinal,
      })
      .eq('id', casoId)
      .select('id, codigo_seguimiento, categoria, estado, orientador_id, leido_por_alumno')
      .single();

    if (errorUpdate) {
      return jsonResponse(
        {
          error: 'Mensaje guardado, pero falló la actualización del caso.',
          mensaje: mensajeInsertado,
        },
        500
      );
    }

    return jsonResponse(
      {
        ok: true,
        mensaje: mensajeInsertado,
        caso: casoActualizado,
      },
      201
    );
  } catch {
    return jsonResponse({ error: 'Error interno al procesar la respuesta.' }, 500);
  }
};