const tabCrear = document.getElementById('tab-crear');
const tabSeguimiento = document.getElementById('tab-seguimiento');
const panelCrear = document.getElementById('panel-crear');
const panelSeguimiento = document.getElementById('panel-seguimiento');

const formCrear = document.getElementById('form-crear-caso') as HTMLFormElement | null;
const mensajeInput = document.getElementById('mensaje') as HTMLTextAreaElement | null;
const charCount = document.getElementById('char-count');
const btnEnviarCaso = document.getElementById('btn-enviar-caso') as HTMLButtonElement | null;
const errorCrear = document.getElementById('error-crear');
const resultadoCodigo = document.getElementById('resultado-codigo');
const codigoGeneradoEl = document.getElementById('codigo-generado');
const btnIrSeguimiento = document.getElementById('btn-ir-seguimiento');

const formBuscar = document.getElementById('form-buscar-codigo') as HTMLFormElement | null;
const codigoInput = document.getElementById('codigo-input') as HTMLInputElement | null;
const errorSeguimiento = document.getElementById('error-seguimiento');
const chatArea = document.getElementById('chat-area');
const resumenCaso = document.getElementById('resumen-caso');
const listaMensajes = document.getElementById('lista-mensajes');
const formMensaje = document.getElementById('form-enviar-mensaje') as HTMLFormElement | null;
const nuevoMensajeInput = document.getElementById('nuevo-mensaje') as HTMLTextAreaElement | null;

interface MensajeCaso {
  remitente?: string;
  contenido?: string;
}

let codigoActivo = '';

function cambiarPestana(pestana: 'crear' | 'seguimiento') {
  const esCrear = pestana === 'crear';

  tabCrear?.classList.toggle('active', esCrear);
  tabSeguimiento?.classList.toggle('active', !esCrear);

  tabCrear?.classList.toggle('bg-[#1f5c4a]', esCrear);
  tabCrear?.classList.toggle('text-white', esCrear);
  tabCrear?.classList.toggle('text-[#1b2420]', !esCrear);

  tabSeguimiento?.classList.toggle('bg-[#1f5c4a]', !esCrear);
  tabSeguimiento?.classList.toggle('text-white', !esCrear);
  tabSeguimiento?.classList.toggle('text-[#1b2420]', esCrear);

  panelCrear?.classList.toggle('hidden', !esCrear);
  panelSeguimiento?.classList.toggle('hidden', esCrear);
}

tabCrear?.addEventListener('click', () => cambiarPestana('crear'));
tabSeguimiento?.addEventListener('click', () => cambiarPestana('seguimiento'));

mensajeInput?.addEventListener('input', () => {
  const len = mensajeInput.value.length;
  if (charCount) charCount.textContent = `${len} / 3000`;
});

function mostrarError(el: HTMLElement | null, msg: string) {
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
}

function ocultarError(el: HTMLElement | null) {
  if (!el) return;
  el.textContent = '';
  el.classList.add('hidden');
}

formCrear?.addEventListener('submit', async (e) => {
  e.preventDefault();
  ocultarError(errorCrear);
  resultadoCodigo?.classList.add('hidden');

  const categoriaEl = document.getElementById('categoria') as HTMLSelectElement | null;
  const orientadorEl = document.getElementById('orientador_id') as HTMLInputElement | null;

  const categoria = categoriaEl?.value?.trim() || '';
  const mensaje = mensajeInput?.value?.trim() || '';
  const orientadorRaw = orientadorEl?.value?.trim() || '';
  const orientador_id = orientadorRaw ? orientadorRaw : null;

  if (!categoria || !mensaje) {
    mostrarError(errorCrear, 'Completa la categoría y el mensaje.');
    return;
  }

  if (mensaje.length > 3000) {
    mostrarError(errorCrear, 'El mensaje supera el límite de 3,000 caracteres.');
    return;
  }

  if (btnEnviarCaso) btnEnviarCaso.disabled = true;

  try {
    const res = await fetch('/api/crear-caso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categoria, mensaje, orientador_id }),
    });

    const data = await res.json();

    if (!res.ok || !data.ok) {
      mostrarError(errorCrear, data.error || 'No se pudo enviar el reporte.');
      return;
    }

    codigoActivo = data.codigo_seguimiento;
    if (codigoGeneradoEl) codigoGeneradoEl.textContent = codigoActivo;
    resultadoCodigo?.classList.remove('hidden');
    formCrear.reset();
    if (charCount) charCount.textContent = '0 / 3000';
  } catch {
    mostrarError(errorCrear, 'Error de conexión al enviar el reporte.');
  } finally {
    if (btnEnviarCaso) btnEnviarCaso.disabled = false;
  }
});

btnIrSeguimiento?.addEventListener('click', () => {
  if (!codigoActivo) return;
  cambiarPestana('seguimiento');
  if (codigoInput) codigoInput.value = codigoActivo;
  cargarSeguimiento(codigoActivo);
});

function renderMensajes(mensajes: MensajeCaso[] = []) {
  if (!listaMensajes) return;
  listaMensajes.innerHTML = '';

  if (!Array.isArray(mensajes) || mensajes.length === 0) {
    listaMensajes.innerHTML = '<p class="hint">Aún no hay mensajes en este caso.</p>';
    return;
  }

  for (const m of mensajes) {
    const div = document.createElement('div');
    const remitente = m.remitente === 'orientador' ? 'orientador' : 'alumno';

    div.className =
      remitente === 'orientador'
        ? 'max-w-[85%] self-start rounded-xl border border-[#d7dfdb] bg-white px-3.5 py-2.5 text-sm text-[#1b2420] shadow-2xs'
        : 'max-w-[85%] self-end rounded-xl border border-[#b8d4c8] bg-[#eaf3ef] px-3.5 py-2.5 text-sm text-[#1b2420]';

    const meta = document.createElement('div');
    meta.className = 'mb-1 text-xs font-semibold text-[#55635c]';
    meta.textContent = remitente === 'orientador' ? 'Orientación' : 'Tú';

    const body = document.createElement('div');
    body.className = 'whitespace-pre-wrap break-words';
    body.textContent = m.contenido ?? '';

    div.appendChild(meta);
    div.appendChild(body);
    listaMensajes.appendChild(div);
  
  }

  listaMensajes.scrollTop = listaMensajes.scrollHeight;
}

async function cargarSeguimiento(codigo: string) {
  ocultarError(errorSeguimiento);
  chatArea?.classList.add('hidden');

  try {
    const res = await fetch(`/api/seguimiento?codigo=${encodeURIComponent(codigo)}`);
    const data = await res.json();

    if (!res.ok) {
      mostrarError(errorSeguimiento, data.error || 'No se encontró el código.');
      return;
    }

    codigoActivo = (data.caso?.codigo_seguimiento || codigo).toUpperCase();
    if (resumenCaso && data.caso) {
      resumenCaso.textContent = `Código: ${codigoActivo} · Estado: ${data.caso.estado || 'activo'}`;
    } else if (resumenCaso) {
      resumenCaso.textContent = `Código: ${codigoActivo}`;
    }

    renderMensajes(data.mensajes || []);
    chatArea?.classList.remove('hidden');

    if (formMensaje && data.caso?.estado === 'cerrado') {
      formMensaje.classList.add('hidden');
      mostrarError(errorSeguimiento, 'Este caso ya fue cerrado por orientación.');
    } else {
      formMensaje?.classList.remove('hidden');
    }
  } catch {
    mostrarError(errorSeguimiento, 'No se pudo consultar el seguimiento.');
  }
}

formBuscar?.addEventListener('submit', (e) => {
  e.preventDefault();
  const codigo = codigoInput?.value?.trim() || '';
  if (!codigo) return;
  cargarSeguimiento(codigo);
});

formMensaje?.addEventListener('submit', async (e) => {
  e.preventDefault();
  ocultarError(errorSeguimiento);
  const mensaje = nuevoMensajeInput?.value?.trim() || '';
  const codigo = codigoActivo || codigoInput?.value?.trim() || '';

  if (!codigo || !mensaje) return;
  if (mensaje.length > 3000) {
    mostrarError(errorSeguimiento, 'El mensaje supera el límite de 3,000 caracteres.');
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
      mostrarError(errorSeguimiento, data.error || 'No se pudo enviar el mensaje.');
      return;
    }

    if (nuevoMensajeInput) nuevoMensajeInput.value = '';
    await cargarSeguimiento(codigo);
  } catch {
    mostrarError(errorSeguimiento, 'Error de conexión al enviar el mensaje.');
  }
});