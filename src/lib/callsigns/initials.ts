// "Iniciais": suffixes built from a person's name. "Rafael Augusto Beraldo"
// gives RAB and RB first (the initials, keeping the first and last names
// where it can), then the initials with one letter more (RBA…, RAB…), since
// class C only has three-letter suffixes. Short words of the name count too
// (ANA, LEO); a single name gives its first letters (RA, RAF).
import { foldAccents } from '../format.ts';
import { cellsInScope, type SearchScope } from './search.ts';
import type { CallsignIndex } from './status.ts';
import type { Cell } from './view.ts';

/** Words skipped when taking initials: "Maria da Silva" is MS. */
const PARTICLES = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'DI', 'DU', 'E']);

/** Enough for any real name, and it keeps the combinations few. */
const MAX_NAMES = 6;

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export interface InitialsSuffixes {
  /** The name's initials, "RAB"; empty when the text has no letters. */
  initials: string;
  /** Closest suggestions, best first. */
  best: string[];
  /** The best two-letter ones with one letter more, for when those are taken. */
  more: string[];
}

/** Ordered picks of 2 or 3 letters from the initials, e.g. RAB → RAB, RA, RB, AB. */
function picks(letters: string): string[] {
  const out: string[] = [];
  const n = letters.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      out.push(letters[i]! + letters[j]!);
      for (let k = j + 1; k < n; k++) out.push(letters[i]! + letters[j]! + letters[k]!);
    }
  }
  return out;
}

export function initialsSuffixes(name: string): InitialsSuffixes {
  const words = foldAccents(name).toUpperCase().split(/[^A-Z]+/).filter(Boolean);
  const names = (words.some((w) => !PARTICLES.has(w)) ? words.filter((w) => !PARTICLES.has(w)) : words).slice(0, MAX_NAMES);
  if (names.length === 0) return { initials: '', best: [], more: [] };

  const initials = names.map((w) => w[0]!).join('');
  const first = initials[0]!;
  const last = initials.at(-1)!;
  // Keeping the first and the last name reads most like the person; then longer before shorter.
  const score = (s: string) => (s[0] === first ? 0 : 4) + (s.at(-1) === last ? 0 : 2) + (s.length === 3 ? 0 : 1);
  const ranked = names.length === 1 ? [names[0]!.slice(0, 3), names[0]!.slice(0, 2)] : picks(initials).sort((a, b) => score(a) - score(b));
  const shortWords = names.filter((w) => w.length >= 2 && w.length <= 3);
  const best = [...new Set([...ranked, ...shortWords].filter((s) => s.length >= 2))];

  const pairs = best.filter((s) => s.length === 2 && s[0] === first);
  const more = new Set<string>();
  for (const pair of pairs) {
    for (const l of LETTERS) more.add(pair + l);
    for (const l of LETTERS) more.add(pair[0] + l + pair[1]);
  }
  for (const s of best) more.delete(s);
  return { initials, best, more: [...more] };
}

/** Callsigns in the scope for a name: the best suggestions, then the ones with a letter more. */
export function initialsCells(name: string, scope: SearchScope, index: CallsignIndex): Cell[] {
  const { best, more } = initialsSuffixes(name);
  return [...cellsInScope(best, scope, index), ...cellsInScope(more, scope, index)];
}
