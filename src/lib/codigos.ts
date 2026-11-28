// Caracteres sin ambigüedad visual (sin 0, O, 1, I)
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generarBloque(longitud: number): string {
  const bytes = new Uint8Array(longitud);
  globalThis.crypto.getRandomValues(bytes);
  let resultado = '';

  for (let i = 0; i < longitud; i++) {
    const indice = bytes[i] % ALFABETO.length;
    resultado += ALFABETO[indice];
  }

  return resultado;
}

export function generarCodigoSeguimiento(): string {
  return `BZN-${generarBloque(4)}-${generarBloque(4)}`;
}

export function normalizarCodigoSeguimiento(codigo: string): string {
  return codigo.trim().toUpperCase();
}

export function esCodigoValido(codigo: string): boolean {
  const normalizado = normalizarCodigoSeguimiento(codigo);
  return /^BZN-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(normalizado);
}