// "Palavras": suffixes that spell a short Portuguese word or name. The list is
// curated by hand: plain A–Z (accents dropped where the word still reads,
// as in MAE for mãe), nothing offensive, nothing negative. Suffixes starting
// with Q, three-letter ones starting with Z and the forbidden ones (PAN, SOS)
// are left out: nobody can request them. Two-letter words only exist for
// classes A and B.
import { FOREIGNER_LETTER } from './rules-data.ts';
import { isForbiddenSuffix, normalize } from './rules.ts';
import { cellsInScope, type SearchScope } from './search.ts';
import type { CallsignIndex } from './status.ts';
import type { Cell } from './view.ts';

export const WORDS: readonly string[] = `
AI AO AR AS CA DA DE DO EI EM EU FA FE HA IR JA LA LE LI LU ME MI NA NO OI
OS OU PA PE PO RE SE SI SO TE TI TU UM VE VI VO ZE

ABA ACO ALA ALI ALO AMA AMO ANA ANO ARI ARO ASA ATE ATO AVE AVO
BAR BAU BEL BEM BIA BIS BOA BOI BOM
CAI CAL CAO CEU CHA COM COR CRU
DAR DEU DEZ DIA DIZ DOM DOU DUO
ECO EDU EGO ELA ELE ELI ELO EMA ERA EVA
FAZ FEZ FIM FIO FOI FOZ
GAS GEL GIL GIZ GOL GUI
IAN IDA IMA ISA IVO
LAR LEI LEO LER LIA LIZ LUA LUZ
MAE MAR MAX MEL MEU MIA MIL
NAO NEM NEY NOS NOZ
OBA OCA OCO OLA OPA ORA OVO
PAI PAO PAR PAZ PIA PIO PIX POP POR PRA
REI RIO RIR ROL RUA RUI RUM
SAI SAL SAO SEI SEM SER SEU SIM SOL SOM SOU SUA SUL
TAL TEM TEO TEU TIA TIO TOM TOP TRI TUA
UAI UAU UFA UVA
VAI VEM VER VEU VIA VIU VOU VOZ
XIS
`
  .trim()
  .split(/\s+/);

/** Whether a word can be a suffix someone may request (see the header). */
export const isRequestableWord = (w: string) =>
  /^[A-Z]{2,3}$/.test(w) && w[0] !== 'Q' && !(w.length === 3 && w[0] === FOREIGNER_LETTER) && !isForbiddenSuffix(w);

/** Words from the list that contain the letters typed (all of them for none). */
export function matchingWords(filter: string): string[] {
  const letters = normalize(filter).replace(/[^A-Z]/g, '');
  return WORDS.filter((w) => w.includes(letters));
}

/** Callsigns in the scope that spell a word from the list, narrowed to words containing `filter`. */
export function wordCells(filter: string, scope: SearchScope, index: CallsignIndex): Cell[] {
  return cellsInScope(matchingWords(filter), scope, index);
}
