// Brazilian Portuguese formatting shared by every tool.

const numberFormat = new Intl.NumberFormat('pt-BR');

/** 46661 → "46.661". */
export function formatNumber(n: number): string {
  return numberFormat.format(n);
}

/** 4.86 with 1 digit → "4,9". */
export function formatDecimal(n: number, digits: number): string {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

/** "2026-10-23" → "23/10/2026". Returns the input unchanged if it is not an ISO date. */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/** An ISO date `years` later. 29 February becomes 1 March in a year without one. */
export function addYears(iso: string, years: number): string {
  const year = Number(iso.slice(0, 4)) + years;
  const rest = iso.slice(4);
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return rest === '-02-29' && !leap ? `${year}-03-01` : `${year}${rest}`;
}

/** Whole days from one ISO date to another, or to today (UTC). */
export function daysSince(iso: string, today: Date = new Date()): number {
  const from = Date.parse(`${iso}T00:00:00Z`);
  const to = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.floor((to - from) / 86_400_000);
}

/** "1 resultado", "2 resultados": picks the form by count. */
export function plural(n: number, one: string, many: string): string {
  return `${formatNumber(n)} ${n === 1 ? one : many}`;
}

/** Lowercase without accents, for matching typed text: "estacao" finds "Estação". */
export function foldAccents(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** For file names: "Travessia Petrópolis–Teresópolis" → "travessia-petropolis-teresopolis". */
export function slug(text: string, maxLength = 40): string {
  return (
    foldAccents(text)
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, maxLength)
      .replace(/^-+|-+$/g, '') || 'sem-nome'
  );
}
