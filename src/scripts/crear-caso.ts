import { mostrarError, ocultarError, LIMITE_MENSAJE, EVENTO_ABRIR_SEGUIMIENTO } from './ui';

export function initCrearCaso() {
  const form = document.getElementById('form-crear-caso') as HTMLFormElement | null;
  const mensajeInput = document.getElementById('mensaje') as HTMLTextAreaElement | null;
  const charCount = document.getElementById('char-count');
  const btnEnviar = document.getElementById('btn-enviar-caso') as HTMLButtonElement | null;
  const errorEl = document.getElementById('error-crear');
  const resultado = document.getElementById('resultado-codigo');
  const codigoEl = document.getElementById('codigo-generado');
  const btnIrSeguimiento = document.getElementById('btn-ir-seguimiento');

  let codigoGenerado = '';

  const actualizarContador = () => {
    if (charCount) charCount.textContent = `${mensajeInput?.value.length ?? 0} / ${LIMITE_MENSAJE}`;
  };

  mensajeInput?.addEventListener('input', actualizarContador);

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    ocultarError(errorEl);
    resultado?.classList.add('hidden');

    const categoria = (document.getElementById('categoria') as HTMLSelectElement | null)?.value.trim() ?? '';
    const mensaje = mensajeInput?.value.trim() ?? '';
    const orientador_id =
      (document.getElementById('orientador_id') as HTMLInputElement | null)?.value.trim() || null;

    if (!categoria || !mensaje) {
      mostrarError(errorEl, 'Completa la categoría y el mensaje.');
      return;
    }
    if (mensaje.length > LIMITE_MENSAJE) {
      mostrarError(errorEl, 'El mensaje supera el límite de 3,000 caracteres.');
      return;
    }

    if (btnEnviar) btnEnviar.disabled = true;

    try {
      const res = await fetch('/api/crear-caso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoria, mensaje, orientador_id }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        mostrarError(errorEl, data.error || 'No se pudo enviar el reporte.');
        return;
      }

      codigoGenerado = data.codigo_seguimiento;
      if (codigoEl) codigoEl.textContent = codigoGenerado;
      resultado?.classList.remove('hidden');
      form.reset();
      actualizarContador();
    } catch {
      mostrarError(errorEl, 'Error de conexión al enviar el reporte.');
    } finally {
      if (btnEnviar) btnEnviar.disabled = false;
    }
  });

  btnIrSeguimiento?.addEventListener('click', () => {
    if (!codigoGenerado) return;
    document.dispatchEvent(new CustomEvent(EVENTO_ABRIR_SEGUIMIENTO, { detail: { codigo: codigoGenerado } }));
  });
}
