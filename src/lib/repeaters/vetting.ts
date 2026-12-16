// Vetting: the maintainer checks repeaters on the air and records when. The
// status each repeater shows comes from the overlay's onAir and checked
// fields. Checks are made in a hidden sheet (/repetidoras/conferir), exported
// as JSON and merged into the overlay by scripts/repeaters/apply-checks.ts.
// See docs/overlay.md.
import { daysSince } from '../format.ts';
import type { Repeater } from './merge.ts';
import { CTCSS_TONES, MODES, type Mode, type OverlayEntry, type OverlayFile } from './overlay.ts';

export type VettingStatus = 'fora-do-ar' | 'relatada' | 'recente' | 'antiga' | 'nunca';

/** A check this many days old or less counts as recent. */
export const RECENT_DAYS = 90;

/** A failed test newer than the last good one (or with none), which the status and its text take into account. */
export const failedSince = (r: Pick<Repeater, 'checked' | 'failed'>) => !!r.failed && (!r.checked || r.failed > r.checked);

/**
 * How confident we are that it works (the maintainer's model, 2026-11-14).
 * Off the air wins and never goes stale; an unconfirmed report of it is
 * told apart. Otherwise the last check: recent, or old once 90 days pass or
 * a later test fails. A failed test alone says little (distance, terrain,
 * the radio), so it never makes a repeater worse than "antiga" or "nunca".
 */
export function vettingStatus(r: Pick<Repeater, 'onAir' | 'offAirUnconfirmed' | 'checked' | 'failed'>, today: Date = new Date()): VettingStatus {
  if (r.onAir === false) return r.offAirUnconfirmed ? 'relatada' : 'fora-do-ar';
  if (!r.checked) return 'nunca';
  return daysSince(r.checked, today) <= RECENT_DAYS && !failedSince(r) ? 'recente' : 'antiga';
}

export const VETTING_TEXT: Record<VettingStatus, string> = {
  'fora-do-ar': 'fora do ar',
  relatada: 'relatada fora do ar, não confirmada',
  recente: 'conferida',
  antiga: 'conferida há mais de 3 meses',
  nunca: 'nunca conferida',
};

/**
 * "Não abriu" records a failed test, which may only mean out of reach; "fora
 * do ar" is for a repeater known to be down (the maintainer's call,
 * 2026-11-14, replacing "não abriu counts as off the air"). "Ouvida" is a
 * repeater heard on the air (its identification, a QSO) that did not open
 * for us: it is on the air, so it counts as checked, and the failed test is
 * kept beside it (2026-11-15).
 */
export type CheckResult = 'abriu' | 'ouvida' | 'nao-abriu' | 'fora-do-ar';

export const CHECK_RESULTS: Record<CheckResult, string> = {
  abriu: 'Abriu',
  ouvida: 'Ouvi no ar, não abriu',
  'nao-abriu': 'Não abriu',
  'fora-do-ar': 'Fora do ar (desligada)',
};

/** One row of the vetting sheet: what the maintainer found on a given day. */
export interface Check {
  date: string;
  result?: CheckResult;
  /** Where the test was made from: a place name or "lat, lon". */
  from?: string;
  tone?: number | 'none';
  dcs?: string;
  lat?: number;
  lon?: number;
  modes?: Mode[];
  /** For the maintainer and whoever applies the file; never published. */
  comment?: string;
}

export interface ChecksFile {
  format: 1;
  kind: 'conferencias';
  exportedAt: string;
  /** Repeater id → its check. */
  checks: Record<string, Check>;
}

/**
 * How a check reads in the overlay: what happened, then from where. "abriu,
 * de Alto da Boa Vista", "ouvida sem abrir", "de Niterói" (off the air or a
 * failed test, which the status already names); empty when there is nothing
 * to add. Until 2026-11-15 a check also said how it was made (own test,
 * listening, someone's report): older entries keep that wording.
 */
export function howText(c: Pick<Check, 'result' | 'from'>): string {
  const what = c.result === 'abriu' ? 'abriu' : c.result === 'ouvida' ? 'ouvida sem abrir' : '';
  const where = c.from?.trim() ? `de ${c.from.trim()}` : '';
  return [what, where].filter(Boolean).join(', ');
}

const ID = /^[A-Z0-9]{4,7}@\d{2,3}\.\d{3}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (v: unknown) => typeof v === 'string' && ISO_DATE.test(v) && !Number.isNaN(Date.parse(v));

/** Problems in an exported file, as readable messages; empty when it can be applied. */
export function validateChecks(file: unknown): string[] {
  const f = file as Partial<ChecksFile> | null;
  if (!f || typeof f !== 'object' || f.kind !== 'conferencias' || f.format !== 1) return ['não é um arquivo de conferências (formato 1)'];
  if (!f.checks || typeof f.checks !== 'object') return ['falta a lista de conferências (checks)'];
  const errors: string[] = [];
  for (const [id, c] of Object.entries(f.checks)) {
    const err = (msg: string) => errors.push(`${id}: ${msg}`);
    if (!ID.test(id)) err('id deve ser INDICATIVO@frequência com 3 casas');
    if (!isDate(c.date)) err('data deve ser AAAA-MM-DD');
    if (c.result !== undefined && !(c.result in CHECK_RESULTS)) err(`resultado ${c.result} desconhecido`);
    if (c.from !== undefined && (typeof c.from !== 'string' || !c.from.trim() || c.from.length > 80)) err('"de onde" deve ter de 1 a 80 caracteres');
    if (c.tone !== undefined && c.tone !== 'none' && !CTCSS_TONES.includes(c.tone)) err(`tom ${c.tone} não é um tom CTCSS padrão`);
    if (c.dcs !== undefined && !/^[0-7]{3}$/.test(c.dcs)) err(`DCS ${c.dcs} deve ter três dígitos octais`);
    if (c.tone !== undefined && c.dcs !== undefined) err('use tom ou DCS, não os dois');
    if ((c.lat === undefined) !== (c.lon === undefined)) err('latitude e longitude vão juntas');
    if (c.lat !== undefined && (typeof c.lat !== 'number' || typeof c.lon !== 'number')) err('latitude e longitude devem ser números');
    if (c.modes !== undefined && (!Array.isArray(c.modes) || c.modes.some((m) => !MODES.includes(m)))) err('modos desconhecidos');
  }
  return errors;
}

/** What applying one check did, for the summary the script prints. */
export interface CheckOutcome {
  id: string;
  /** Plain description: "abriu (teste no ar), subtom 88,5". */
  applied: string[];
  comment?: string;
}

/**
 * The overlay with the checks applied. "Abriu", "ouvida" and "fora do ar" set
 * onAir and the check date; a report from someone else counts as a check.
 * "Não abriu" only records the failed test, and a later "abriu" clears it;
 * "ouvida" records both, the check and the failed test, on the same day. Tone, position
 * and modes replace what was there. An imported (`unverified`) entry stays so
 * while its imported position is not confirmed, so the map keeps calling it
 * "provável"; a failed test alone confirms nothing.
 */
export function applyChecks(file: OverlayFile, checks: Record<string, Check>): { file: OverlayFile; outcomes: CheckOutcome[] } {
  const entries = { ...file.entries };
  const outcomes: CheckOutcome[] = [];
  for (const [id, c] of Object.entries(checks)) {
    const before: OverlayEntry | undefined = entries[id];
    const e: OverlayEntry = { ...(before ?? { source: '', date: c.date }) };
    const how = howText(c);
    const where = howText({ from: c.from });
    const applied: string[] = [];
    /** Sets a text field, or drops it when there is nothing to say. */
    const text = (key: 'checkedHow' | 'failedHow', value: string) => {
      if (value) e[key] = value;
      else delete e[key];
    };

    if (c.result === 'nao-abriu') {
      e.failed = c.date;
      text('failedHow', where);
      applied.push(`não abriu${where ? ` (${where})` : ''}`);
    } else if (c.result) {
      e.onAir = c.result !== 'fora-do-ar';
      e.onAirDate = c.date;
      e.checked = c.date;
      text('checkedHow', how);
      delete e.offAirUnconfirmed;
      if (c.result === 'ouvida') {
        // Same day as the check, so it does not count as failing since.
        e.failed = c.date;
        text('failedHow', where);
      } else if (c.result === 'abriu' && e.failed && e.failed <= c.date) {
        delete e.failed;
        delete e.failedHow;
      }
      applied.push(`${c.result === 'fora-do-ar' ? 'fora do ar' : 'no ar'}${how ? ` (${how})` : ''}`);
    }
    if (c.tone !== undefined) {
      e.tone = c.tone;
      delete e.dcs;
      applied.push(`subtom ${c.tone === 'none' ? 'nenhum' : c.tone}`);
    }
    if (c.dcs !== undefined) {
      e.dcs = c.dcs;
      delete e.tone;
      applied.push(`DCS ${c.dcs}`);
    }
    if (c.lat !== undefined && c.lon !== undefined) {
      e.lat = c.lat;
      e.lon = c.lon;
      delete e.probablePosition;
      applied.push(`posição ${c.lat}, ${c.lon}`);
    }
    if (c.modes?.length) {
      e.modes = c.modes;
      applied.push(`modos ${c.modes.join(', ')}`);
    }

    if (applied.length) {
      // While an imported position is unconfirmed, the import's source still describes it.
      const keepsImportedPosition = before?.unverified && before.lat !== undefined && c.lat === undefined;
      const onlyFailed = c.result === 'nao-abriu' && applied.length === 1;
      if (!before || (!keepsImportedPosition && !onlyFailed)) {
        delete e.unverified;
        e.source = where ? `Conferência (${where})` : 'Conferência';
        e.date = c.date;
      }
      entries[id] = e;
    }
    outcomes.push({ id, applied, ...(c.comment?.trim() && { comment: c.comment.trim() }) });
  }
  // Sorted keys keep diffs small and the file stable.
  const sorted = Object.fromEntries(Object.keys(entries).sort().map((k) => [k, entries[k]!]));
  return { file: { ...file, entries: sorted }, outcomes };
}
