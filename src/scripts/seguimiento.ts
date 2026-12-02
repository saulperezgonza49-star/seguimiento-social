import { mostrarError, ocultarError, LIMITE_MENSAJE, EVENTO_ABRIR_SEGUIMIENTO } from './ui';
import { cambiarPestana } from './pestanas';

interface MensajeCaso {
  remitente?: string;
  contenido?: string;
}

const CLASE_BURBUJA = {
  orientador:
    'max-w-[85%] self-start rounded-xl border border-[#d7dfdb] bg-white px-3.5 py-2.5 text-sm text-[#1b2420] shadow-2xs',
  alumno:
    'max-w-[85%] self-end rounded-xl border border-[#b8d4c8] bg-[#eaf3ef] px-3.5 py-2.5 text-sm text-[#1b2420]',
} as const;

export function initSeguimiento() {
  const formBuscar = document.getElementById('form-buscar-codigo') as HTMLFormElement | null;
  const codigoInput = document.getElementById('codigo-input') as HTMLInputElement | null;
  const errorEl = document.getElementById('error-seguimiento');
  const chatArea = document.getElementById('chat-area');
  const resumen = document.getElementById('resumen-caso');
  const lista = document.getElementById('lista-mensajes');
  const formMensaje = document.getElementById('form-enviar-mensaje') as HTMLFormElement | null;
  const nuevoMensajeInput = document.getElementById('nuevo-mensaje') as HTMLTextAreaElement | null;

  let codigoActivo = '';

  function renderMensajes(mensajes: MensajeCaso[]) {
    if (!lista) return;
    lista.replaceChildren();

    if (mensajes.length === 0) {
      const vacio = document.createElement('p');
      vacio.className = 'text-xs text-[#55635c]';
      vacio.textContent = 'Aún no hay mensajes en este caso.';
      lista.appendChild(vacio);
      return;
    }

    for (const m of mensajes) {
      const remitente = m.remitente === 'orientador' ? 'orientador' : 'alumno';

      const burbuja = document.createElement('div');
      burbuja.className = CLASE_BURBUJA[remitente];

      const meta = document.createElement('div');
      meta.className = 'mb-1 text-xs font-semibold text-[#55635c]';
      meta.textContent = remitente === 'orientador' ? 'Orientación' : 'Tú';

      const cuerpo = document.createElement('div');
      cuerpo.className = 'whitespace-pre-wrap break-words';
      cuerpo.textContent = m.contenido ?? '';

      burbuja.append(meta, cuerpo);
      lista.appendChild(burbuja);
    }

    lista.scrollTop = lista.scrollHeight;
  }

  async function cargarSeguimiento(codigo: string) {
    ocultarError(errorEl);
    chatArea?.classList.add('hidden');

    try {
      const res = await fetch(`/api/seguimiento?codigo=${encodeURIComponent(codigo)}`);
      const data = await res.json();

      if (!res.ok) {
        mostrarError(errorEl, data.error || 'No se encontró el código.');
        return;
      }

      codigoActivo = (data.caso?.codigo_seguimiento || codigo).toUpperCase();
      if (resumen) {
        resumen.textContent = data.caso
          ? `Código: ${codigoActivo} · Estado: ${data.caso.estado || 'activo'}`
          : `Código: ${codigoActivo}`;
      }

      renderMensajes(data.mensajes || []);
      chatArea?.classList.remove('hidden');

      const cerrado = data.caso?.estado === 'cerrado';
      formMensaje?.classList.toggle('hidden', cerrado);
      if (cerrado) mostrarError(errorEl, 'Este caso ya fue cerrado por orientación.');
    } catch {
      mostrarError(errorEl, 'No se pudo consultar el seguimiento.');
    }
  }

  formBuscar?.addEventListener('submit', (e) => {
    e.preventDefault();
    const codigo = codigoInput?.value.trim() ?? '';
    if (codigo) cargarSeguimiento(codigo);
  });

  formMensaje?.addEventListener('submit', async (e) => {
    e.preventDefault();
    ocultarError(errorEl);
    const mensaje = nuevoMensajeInput?.value.trim() ?? '';
    const codigo = codigoActivo || codigoInput?.value.trim() || '';

    if (!codigo || !mensaje) return;
    if (mensaje.length > LIMITE_MENSAJE) {
      mostrarError(errorEl, 'El mensaje supera el límite de 3,000 caracteres.');
      return;
    }

    try {
      const res = await fetch('/api/seguimiento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo, mensaje }),
      });
      const data = await res.json();

      if (!res.ok) {
        mostrarError(errorEl, data.error || 'No se pudo enviar el mensaje.');
        return;
      }

      if (nuevoMensajeInput) nuevoMensajeInput.value = '';
      await cargarSeguimiento(codigo);
    } catch {
      mostrarError(errorEl, 'Error de conexión al enviar el mensaje.');
    }
  });

  // Lo dispara el formulario de "crear caso" al pulsar "Abrir seguimiento"
  document.addEventListener(EVENTO_ABRIR_SEGUIMIENTO, (e) => {
    const codigo = (e as CustomEvent<{ codigo: string }>).detail.codigo;
    cambiarPestana('seguimiento');
    if (codigoInput) codigoInput.value = codigo;
    cargarSeguimiento(codigo);
  });
}
