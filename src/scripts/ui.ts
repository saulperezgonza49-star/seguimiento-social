export function mostrarError(el: HTMLElement | null, msg: string) {
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
}

export function ocultarError(el: HTMLElement | null) {
  if (!el) return;
  el.textContent = '';
  el.classList.add('hidden');
}

export const LIMITE_MENSAJE = 3000;
export const EVENTO_ABRIR_SEGUIMIENTO = 'abrir-seguimiento';
