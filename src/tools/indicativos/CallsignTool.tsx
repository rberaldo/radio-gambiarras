// The callsign tool's interactive part: loads the data, then search (by
// callsign, word or name), filters, the grid and the detail panel.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import {
  UF_NAMES,
  blockCells,
  blockChoices,
  countStatuses,
  initialsCells,
  initialsSuffixes,
  matchingWords,
  search,
  wordCells,
  type CallsignIndex,
  type Cell,
  type StatusCounts,
} from '../../lib/callsigns/index.ts';
import { formatNumber, plural } from '../../lib/format.ts';
import { EmptyState } from '../../ui/EmptyState.tsx';
import { Loading, LoadError } from '../../ui/LoadState.tsx';
import { SearchField } from '../../ui/SearchField.tsx';
import { Segmented } from '../../ui/Segmented.tsx';
import { useUrlState } from '../../ui/useUrlState.ts';
import { CellButton } from './CellButton.tsx';
import { DetailPanel } from './DetailPanel.tsx';
import { FilterBar } from './FilterBar.tsx';
import { applyShow } from './filters.ts';
import { HowItWorks } from './HowItWorks.tsx';
import { Legend } from './Legend.tsx';
import { StaleNotice } from './StaleNotice.tsx';
import { useCallsignIndex } from './useCallsignIndex.ts';
import { DEFAULT_STATE, MAX_QUERY, readState, writeState, type Mode } from './urlState.ts';
import { VirtualGrid } from './VirtualGrid.tsx';
import './callsigns.css';

/** "261 livres, 289 talvez em quarentena, 8.907 em uso" for a set of cells. */
function countsLine(counts: StatusCounts): ComponentChildren {
  const maybe = counts['quarentena-incerta'] + counts.quarentena;
  const taken = counts['em-uso'] + counts.vencida;
  return (
    <>
      <strong>{formatNumber(counts.livre)}</strong> livres, {formatNumber(maybe)} talvez em quarentena, {formatNumber(taken)}{' '}
      em uso
    </>
  );
}

const MODE_OPTIONS = [
  { value: 'indicativo', label: 'Indicativo' },
  { value: 'palavras', label: 'Palavras' },
  { value: 'iniciais', label: 'Iniciais' },
] as const satisfies readonly { value: Mode; label: string }[];

/** The search box for each mode. */
const FIELD: Record<Mode, { label: string; placeholder: string; hint: ComponentChildren; autocapitalize: 'characters' | 'words' }> = {
  indicativo: {
    label: 'Buscar',
    placeholder: 'PY2RB, RBR, PY2?AB, *RB',
    hint: (
      <>
        Digite um indicativo, só o sufixo, ou use <kbd>?</kbd> para uma letra qualquer e <kbd>*</kbd> para várias.
      </>
    ),
    autocapitalize: 'characters',
  },
  palavras: {
    label: 'Filtrar',
    placeholder: 'BOA, LUZ, MAR',
    hint: 'Sufixos que formam palavras ou nomes curtos. Digite letras para filtrar a lista.',
    autocapitalize: 'characters',
  },
  iniciais: {
    label: 'Nome',
    placeholder: 'Maria da Silva Santos',
    hint: 'Sufixos com as iniciais do nome e, quando já estiverem em uso, com uma letra a mais.',
    autocapitalize: 'words',
  },
};

function Browser({ index, dataDate }: { index: CallsignIndex; dataDate?: string }) {
  const [state, set] = useUrlState(readState, writeState, DEFAULT_STATE);
  const { query, selected } = state;
  const select = (callsign: string | undefined) => set({ selected: callsign });

  const uf = state.uf === 'todos' ? undefined : state.uf;
  const blocks = uf ? blockChoices(uf, state.licenseClass, state.licenseClass === 'AB' ? state.length : undefined) : [];
  const block = blocks.find((b) => b.prefix === state.prefix) ?? blocks[0];

  const { mode } = state;
  const typed = query.trim() !== '';
  const searching = mode === 'indicativo' && typed;
  // Words and names list callsigns across the state's prefixes, as a search does.
  const listing = mode !== 'indicativo';
  const initials = mode === 'iniciais' ? initialsSuffixes(query).initials : '';
  const result = useMemo(
    () => (searching ? search(query, { licenseClass: state.licenseClass, uf }, index) : null),
    [searching, query, state.licenseClass, uf, index],
  );
  const baseCells = useMemo(() => {
    const scope = { licenseClass: state.licenseClass, uf };
    if (mode === 'palavras') return wordCells(query, scope, index);
    if (mode === 'iniciais') return initials ? initialsCells(query, scope, index) : [];
    return searching ? (result?.cells ?? []) : block ? blockCells(block, index) : [];
  }, [mode, query, initials, state.licenseClass, uf, searching, result, block?.id, index]);
  const counts = useMemo(() => countStatuses(baseCells), [baseCells]);
  const cells = useMemo(() => applyShow(baseCells, state.show), [baseCells, state.show]);

  // Typing a complete callsign selects it, so its properties show up. On the
  // first render a selection that came in the URL (ind=) wins.
  const exact = result?.exact?.callsign;
  const lastExact = useRef(selected ? exact : undefined);
  useEffect(() => {
    if (exact && exact !== lastExact.current) select(exact);
    lastExact.current = exact;
  }, [exact]);

  const cellButton = (cell: Cell) => (
    <CellButton cell={cell} index={index} selected={selected === cell.callsign} onSelect={select} />
  );

  const where = uf ? UF_NAMES[uf] : 'todos os estados';
  let summary: ComponentChildren;
  if (mode === 'palavras')
    summary = (
      <>
        {plural(baseCells.length, 'indicativo', 'indicativos')} {typed ? <>com “{query.trim().toUpperCase()}”</> : 'que formam palavras'} em{' '}
        {where}: {countsLine(counts)}.
      </>
    );
  else if (mode === 'iniciais' && !initials)
    summary = typed ? <>Digite um nome com letras.</> : <>Digite um nome para ver sufixos com as iniciais.</>;
  else if (mode === 'iniciais')
    summary = (
      <>
        Iniciais <strong>{initials}</strong>: {plural(baseCells.length, 'indicativo', 'indicativos')} em {where}: {countsLine(counts)}.
      </>
    );
  else if (searching && !result) summary = <>Busca inválida: use letras, números, <kbd>?</kbd> e <kbd>*</kbd>.</>;
  else if (searching) summary = <>{plural(baseCells.length, 'resultado', 'resultados')} em {where}: {countsLine(counts)}.</>;
  else if (block)
    summary = (
      <>
        <strong>{block.prefix}</strong> · {where}: {countsLine(counts)}, de {formatNumber(baseCells.length)}.
      </>
    );
  else summary = <>Escolha um estado para ver a grade, ou faça uma busca.</>;

  return (
    <div class="tool-root">
      <StaleNotice dataDate={dataDate} />
      <div class="cs-mode">
        <Segmented label="Buscar por" name="cs-mode" options={MODE_OPTIONS} value={mode} onChange={(m) => set({ mode: m, query: '' })} />
      </div>
      <SearchField
        key={mode}
        id="cs-query"
        value={query}
        onInput={(q) => set({ query: q.slice(0, MAX_QUERY) })}
        {...FIELD[mode]}
      />
      <FilterBar state={state} set={set} prefixes={searching || listing ? [] : blocks.map((b) => b.prefix)} showLength={!listing} />

      <p class="tool-summary" aria-live="polite">
        {summary}
      </p>

      <div class={selected ? 'tool-main tool-main--detail' : 'tool-main'}>
        <div class="tool-main__grid">
          {cells.length > 0 ? (
            <VirtualGrid
              count={cells.length}
              minCellWidth={84}
              rowHeight={34}
              label={searching ? 'Resultados da busca' : `Indicativos ${block?.prefix ?? ''}`}
              renderCell={(i) => cellButton(cells[i]!)}
            />
          ) : (
            (searching || (listing ? typed : block)) &&
            (baseCells.length > 0 ? (
              <EmptyState action={{ label: 'Mostrar todos', onClick: () => set({ show: 'todos' }) }}>
                Nenhum indicativo nesta situação aqui.
              </EmptyState>
            ) : (
              <EmptyState
                action={
                  mode === 'palavras' && !(uf && matchingWords(query).length)
                    ? { label: 'Limpar filtro', onClick: () => set({ query: '' }) }
                    : uf
                    ? { label: 'Buscar em todos os estados', onClick: () => set({ uf: 'todos', prefix: undefined }) }
                    : { label: 'Limpar busca', onClick: () => set({ query: '' }) }
                }
              >
                {mode === 'palavras' && !matchingWords(query).length ? (
                  <>Nenhuma palavra da lista tem “{query.trim().toUpperCase()}”.</>
                ) : mode === 'palavras' ? (
                  <>
                    As palavras com “{query.trim().toUpperCase()}” não cabem nos sufixos desta classe em {where}.
                  </>
                ) : (
                  <>Nenhum indicativo encontrado para “{query.trim()}” em {where}.</>
                )}
              </EmptyState>
            ))
          )}
        </div>
        {selected && <DetailPanel callsign={selected} index={index} onClose={() => select(undefined)} renderCell={cellButton} />}
      </div>

      <Legend />
      <HowItWorks />
    </div>
  );
}

export default function CallsignTool({ dataDate }: { dataDate?: string }) {
  const data = useCallsignIndex();
  if (data.state === 'loading') return <Loading message="Carregando a base de indicativos…" />;
  if (data.state === 'error') return <LoadError detail={data.message} onRetry={data.retry} />;
  return <Browser index={data.index} dataDate={dataDate} />;
}
