// Máscaras dos campos do perfil, iguais às do site.

export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export const unformatPhone = (value: string) => value.replace(/\D/g, '');

// "DD/MM/AAAA" enquanto digita.
export function maskDate(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

// ISO do servidor -> "DD/MM/AAAA" (pela data em UTC, como o site).
export function isoToBr(iso: string | null | undefined): string {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : '';
}

// "DD/MM/AAAA" -> "AAAA-MM-DD"; vazio -> ""; inválido -> null.
export function brToIso(value: string): string | null {
  if (!value) return '';
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, d, m, y] = match;
  const date = new Date(`${y}-${m}-${d}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.getUTCDate() !== Number(d) || date > new Date()) return null;
  return `${y}-${m}-${d}`;
}

// "72,5" -> "72.5"; vazio fica vazio.
export const decimal = (value: string) => value.replace(',', '.').replace(/[^\d.]/g, '');
