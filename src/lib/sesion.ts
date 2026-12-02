// Sesión de orientadores: cookie firmada con HMAC-SHA256 (sin dependencias extra).
export const COOKIE_SESION = 'orientador_sesion';
export const DURACION_SESION_SEG = 60 * 60 * 8; // 8 horas

const enc = new TextEncoder();

function secreto(): string {
  const s = import.meta.env.PANEL_SESSION_SECRET as string | undefined;
  if (!s || s.length < 16) {
    throw new Error('Falta PANEL_SESSION_SECRET (mínimo 16 caracteres).');
  }
  return s;
}

function aHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function firmar(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secreto()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return aHex(await crypto.subtle.sign('HMAC', key, enc.encode(payload)));
}

function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function passwordCorrecta(intento: string): Promise<boolean> {
  const real = import.meta.env.PANEL_PASSWORD as string | undefined;
  if (!real) throw new Error('Falta PANEL_PASSWORD.');
  // Comparamos hashes de igual longitud para no filtrar la longitud real.
  const [h1, h2] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(intento)),
    crypto.subtle.digest('SHA-256', enc.encode(real)),
  ]);
  return iguales(aHex(h1), aHex(h2));
}

export async function crearToken(): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + DURACION_SESION_SEG;
  const payload = String(exp);
  return `${payload}.${await firmar(payload)}`;
}

export async function tokenValido(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const [payload, firma] = token.split('.');
  if (!payload || !firma) return false;
  const exp = Number(payload);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  return iguales(firma, await firmar(payload));
}
