import { describe, expect, it } from 'vitest';
import { WORDS, buildIndex, initialsCells, initialsSuffixes, isRequestableWord, wordCells } from '../src/lib/callsigns';

const index = buildIndex({ format: 1, active: { PY1: 'RB BOA' }, expired: {} }, { format: 1, released: {} });

describe('word list', () => {
  it('holds only suffixes someone may request, once each', () => {
    expect(WORDS.filter((w) => !isRequestableWord(w))).toEqual([]);
    expect(new Set(WORDS).size).toBe(WORDS.length);
  });

  it('knows what nobody may request', () => {
    expect(isRequestableWord('QUE')).toBe(false);
    expect(isRequestableWord('ZOO')).toBe(false);
    expect(isRequestableWord('PAN')).toBe(false);
    expect(isRequestableWord('ZE')).toBe(true);
  });
});

describe('wordCells', () => {
  it('lists words in the scope, free first, and filters by letters', () => {
    const cells = wordCells('bo', { licenseClass: 'AB', uf: 'RJ' }, index);
    expect(cells.every((c) => c.suffix.includes('BO'))).toBe(true);
    expect(cells.map((c) => c.callsign)).toContain('PY1BOM');
    // Taken, so after the free ones.
    expect(cells.at(-1)).toMatchObject({ callsign: 'PY1BOA', status: 'em-uso' });
  });

  it('has two-letter words only for classes A and B', () => {
    expect(wordCells('', { licenseClass: 'C', uf: 'RJ' }, index).some((c) => c.suffix.length === 2)).toBe(false);
    expect(wordCells('', { licenseClass: 'AB', uf: 'RJ' }, index).some((c) => c.callsign === 'PY1OI')).toBe(true);
  });
});

describe('initialsSuffixes', () => {
  it('keeps the first and last names first, then longer picks', () => {
    expect(initialsSuffixes('Rafael Augusto Beraldo').best).toEqual(['RAB', 'RB', 'RA', 'AB']);
  });

  it('skips particles and accents', () => {
    const s = initialsSuffixes('Érica da Ávila e Souza');
    expect(s.initials).toBe('EAS');
    expect(s.best[0]).toBe('EAS');
  });

  it('adds one letter to the two-letter initials', () => {
    const { best, more } = initialsSuffixes('Rafael Beraldo');
    expect(best).toEqual(['RB']);
    expect(more.slice(0, 2)).toEqual(['RBA', 'RBB']);
    expect(more).toContain('RAB');
    expect(more).toHaveLength(51); // RBB counted once
  });

  it('uses short names as they are, and a single name by its first letters', () => {
    expect(initialsSuffixes('Ana Souza').best).toEqual(['AS', 'ANA']);
    expect(initialsSuffixes('Rafael').best).toEqual(['RAF', 'RA']);
  });

  it('is empty without letters', () => {
    expect(initialsSuffixes(' 123 ').best).toEqual([]);
    expect(initialsSuffixes('').initials).toBe('');
  });
});

describe('initialsCells', () => {
  it('puts the initials before the ones with a letter more', () => {
    const cells = initialsCells('Rafael Beraldo', { licenseClass: 'AB', uf: 'RJ' }, index);
    const first = cells.findIndex((c) => c.suffix.length === 3);
    expect(cells.slice(0, first).every((c) => c.suffix === 'RB')).toBe(true);
    expect(cells.find((c) => c.callsign === 'PY1RB')?.status).toBe('em-uso');
  });
});
