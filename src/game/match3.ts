export const COLS = 6;
export const ROWS = 6;
export const MOVE_LIMIT = 35;
export const SCORE_TARGET = 1500;

/** Cores base das pedras simples */
export type ColorId = 0 | 1 | 2 | 3 | 4; // pink, blue, purple, orange, green
export type SpecialType =
  | 'none'
  | 'hline'
  | 'vline'
  | 'bomb'
  | 'lightning'
  | 'rocket';

export type Cell = {
  id: string;
  color: ColorId;
  special: SpecialType;
};

type Board = (Cell | null)[][];
export type Pos = { r: number; c: number };

const COLOR_COUNT = 5;

let idSeq = 1;
function nid() {
  return `t${idSeq++}`;
}

export const COLOR_HEX: Record<ColorId, string> = {
  0: '#ff4d9a',
  1: '#4da6ff',
  2: '#9b5cff',
  3: '#ff9a3c',
  4: '#4dff88',
};

export const COLOR_NAMES: Record<ColorId, string> = {
  0: 'pink',
  1: 'blue',
  2: 'purple',
  3: 'orange',
  4: 'green',
};

function randColor(): ColorId {
  return Math.floor(Math.random() * COLOR_COUNT) as ColorId;
}

function emptyBoard(): Board {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => null),
  );
}

function cloneBoard(board: Board): Board {
  return board.map((row) =>
    row.map((c) => (c ? { ...c } : null)),
  );
}

function assertFull(board: Board): Cell[][] {
  return board.map((row) =>
    row.map(
      (c) => c ?? { id: nid(), color: randColor(), special: 'none' as const },
    ),
  );
}

function sameColor(a: Cell | null | undefined, color: ColorId): boolean {
  return !!a && a.special !== 'rocket' && a.color === color;
}

function wouldMatchAt(
  board: Board,
  r: number,
  c: number,
  color: ColorId,
): boolean {
  let left = 0;
  for (let x = c - 1; x >= 0; x--) {
    if (sameColor(board[r]?.[x], color)) left++;
    else break;
  }
  let right = 0;
  for (let x = c + 1; x < COLS; x++) {
    if (sameColor(board[r]?.[x], color)) right++;
    else break;
  }
  if (left + right >= 2) return true;

  let up = 0;
  for (let y = r - 1; y >= 0; y--) {
    if (sameColor(board[y]?.[c], color)) up++;
    else break;
  }
  let down = 0;
  for (let y = r + 1; y < ROWS; y++) {
    if (sameColor(board[y]?.[c], color)) down++;
    else break;
  }
  return up + down >= 2;
}

export function createBoard(): Cell[][] {
  const board = emptyBoard();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      let color = randColor();
      let guard = 0;
      while (guard++ < 24 && wouldMatchAt(board, r, c, color)) {
        color = randColor();
      }
      board[r][c] = { id: nid(), color, special: 'none' };
    }
  }
  const full = assertFull(board);
  if (!hasPossibleMove(full)) return shuffleBoard(full);
  return full;
}

export function swapCells(board: Cell[][], a: Pos, b: Pos): Cell[][] {
  const next = cloneBoard(board) as Cell[][];
  const tmp = next[a.r][a.c];
  next[a.r][a.c] = next[b.r][b.c];
  next[b.r][b.c] = tmp;
  return next;
}

export function isAdjacent(a: Pos, b: Pos): boolean {
  return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
}

type Run = {
  cells: Pos[];
  color: ColorId;
  axis: 'h' | 'v';
};

function collectRuns(board: Cell[][]): Run[] {
  const runs: Run[] = [];

  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      const cell = board[r][c];
      if (!cell || cell.special === 'rocket') {
        c++;
        continue;
      }
      const color = cell.color;
      let end = c + 1;
      while (end < COLS && sameColor(board[r][end], color)) end++;
      if (end - c >= 3) {
        const cells: Pos[] = [];
        for (let x = c; x < end; x++) cells.push({ r, c: x });
        runs.push({ cells, color, axis: 'h' });
      }
      c = end;
    }
  }

  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      const cell = board[r][c];
      if (!cell || cell.special === 'rocket') {
        r++;
        continue;
      }
      const color = cell.color;
      let end = r + 1;
      while (end < ROWS && sameColor(board[end][c], color)) end++;
      if (end - r >= 3) {
        const cells: Pos[] = [];
        for (let y = r; y < end; y++) cells.push({ r: y, c });
        runs.push({ cells, color, axis: 'v' });
      }
      r = end;
    }
  }

  return runs;
}

function keyOf(p: Pos) {
  return `${p.r},${p.c}`;
}

function parseKey(k: string): Pos {
  const [r, c] = k.split(',').map(Number);
  return { r, c };
}

/** Detecta L/T (5+ células em cruz de runs H+V da mesma cor). */
function findLShapes(runs: Run[]): { cells: Set<string>; color: ColorId }[] {
  const byColor = new Map<ColorId, { h: Run[]; v: Run[] }>();
  for (const run of runs) {
    if (!byColor.has(run.color)) byColor.set(run.color, { h: [], v: [] });
    const bag = byColor.get(run.color)!;
    if (run.axis === 'h') bag.h.push(run);
    else bag.v.push(run);
  }

  const shapes: { cells: Set<string>; color: ColorId }[] = [];
  for (const [color, { h, v }] of byColor) {
    for (const hr of h) {
      for (const vr of v) {
        const hSet = new Set(hr.cells.map(keyOf));
        const vSet = new Set(vr.cells.map(keyOf));
        let corner: string | null = null;
        for (const k of hSet) {
          if (vSet.has(k)) {
            corner = k;
            break;
          }
        }
        if (!corner) continue;
        const union = new Set([...hSet, ...vSet]);
        if (union.size >= 5) {
          shapes.push({ cells: union, color });
        }
      }
    }
  }
  return shapes;
}

export type MatchPlan = {
  clear: Set<string>;
  spawn: { pos: Pos; special: SpecialType; color: ColorId } | null;
  effect: 'match' | 'hline' | 'vline' | 'bomb' | 'lightning' | 'rocket';
  scoreGain: number;
};

/**
 * Analisa o tabuleiro e decide o que limpar + qual especial spawnar.
 * Prioridade: foguete (6+) > raio (5 linha) > bomba (L) > linha H/V (4) > simples (3)
 */
export function planMatches(board: Cell[][]): MatchPlan | null {
  const runs = collectRuns(board);
  if (runs.length === 0) return null;

  // 6+ → foguete
  const longRun = [...runs].sort((a, b) => b.cells.length - a.cells.length)[0];
  if (longRun && longRun.cells.length >= 6) {
    const clear = new Set(longRun.cells.map(keyOf));
    const mid = longRun.cells[Math.floor(longRun.cells.length / 2)];
    return {
      clear,
      spawn: { pos: mid, special: 'rocket', color: longRun.color },
      effect: 'rocket',
      scoreGain: clear.size * 50 + 300,
    };
  }

  // 5 em linha → relâmpago
  const fiveLine = runs.find((r) => r.cells.length >= 5);
  if (fiveLine) {
    const clear = new Set(fiveLine.cells.map(keyOf));
    const mid = fiveLine.cells[Math.floor(fiveLine.cells.length / 2)];
    return {
      clear,
      spawn: { pos: mid, special: 'lightning', color: fiveLine.color },
      effect: 'lightning',
      scoreGain: clear.size * 50 + 220,
    };
  }

  // L de 5 → bomba
  const lShapes = findLShapes(runs);
  if (lShapes.length > 0) {
    const shape = lShapes.sort((a, b) => b.cells.size - a.cells.size)[0];
    const clear = new Set(shape.cells);
    // canto / centro aproximado
    let spawnPos = parseKey([...clear][0]);
    for (const k of clear) {
      const p = parseKey(k);
      const neighbors = [...clear].filter((ok) => {
        const o = parseKey(ok);
        return Math.abs(o.r - p.r) + Math.abs(o.c - p.c) === 1;
      }).length;
      if (neighbors >= 2) {
        spawnPos = p;
        break;
      }
    }
    return {
      clear,
      spawn: { pos: spawnPos, special: 'bomb', color: shape.color },
      effect: 'bomb',
      scoreGain: clear.size * 50 + 180,
    };
  }

  // 4 em linha → hline / vline
  const four = runs.find((r) => r.cells.length >= 4);
  if (four) {
    const clear = new Set(four.cells.map(keyOf));
    const mid = four.cells[Math.floor(four.cells.length / 2)];
    const special: SpecialType = four.axis === 'h' ? 'hline' : 'vline';
    return {
      clear,
      spawn: { pos: mid, special, color: four.color },
      effect: special,
      scoreGain: clear.size * 50 + 120,
    };
  }

  // 3+ simples (pode haver vários runs)
  const clear = new Set<string>();
  for (const run of runs) {
    for (const p of run.cells) clear.add(keyOf(p));
  }
  return {
    clear,
    spawn: null,
    effect: 'match',
    scoreGain: clear.size * 50,
  };
}

export function findMatches(board: Cell[][]): Set<string> {
  return planMatches(board)?.clear ?? new Set();
}

function nullOut(board: Board, keys: Iterable<string>) {
  for (const k of keys) {
    const { r, c } = parseKey(k);
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) board[r][c] = null;
  }
}

export function clearAndCollapse(
  board: Cell[][],
  keys: Iterable<string>,
): Cell[][] {
  const next = cloneBoard(board);
  nullOut(next, keys);
  return collapseAndFill(next);
}

function collapseAndFill(board: Board): Cell[][] {
  const next = emptyBoard();
  for (let c = 0; c < COLS; c++) {
    const stack: Cell[] = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      const cell = board[r][c];
      if (cell) stack.push(cell);
    }
    let r = ROWS - 1;
    for (const cell of stack) {
      next[r][c] = cell;
      r--;
    }
    while (r >= 0) {
      next[r][c] = { id: nid(), color: randColor(), special: 'none' };
      r--;
    }
  }
  return assertFull(next);
}

function applyPlan(board: Cell[][], plan: MatchPlan): Board {
  const next = cloneBoard(board);
  nullOut(next, plan.clear);
  if (plan.spawn) {
    next[plan.spawn.pos.r][plan.spawn.pos.c] = {
      id: nid(),
      color: plan.spawn.color,
      special: plan.spawn.special,
    };
  }
  return next;
}

/** Expande o efeito de um especial ativado. */
export function expandSpecial(
  board: Cell[][],
  pos: Pos,
  combineColor?: ColorId,
): { clear: Set<string>; effect: MatchPlan['effect']; scoreGain: number } {
  const cell = board[pos.r]?.[pos.c];
  const clear = new Set<string>();
  if (!cell) {
    return { clear, effect: 'match', scoreGain: 0 };
  }

  if (cell.special === 'hline') {
    for (let c = 0; c < COLS; c++) clear.add(keyOf({ r: pos.r, c }));
    return { clear, effect: 'hline', scoreGain: clear.size * 40 };
  }
  if (cell.special === 'vline') {
    for (let r = 0; r < ROWS; r++) clear.add(keyOf({ r, c: pos.c }));
    return { clear, effect: 'vline', scoreGain: clear.size * 40 };
  }
  if (cell.special === 'bomb') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = pos.r + dr;
        const c = pos.c + dc;
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS) clear.add(keyOf({ r, c }));
      }
    }
    return { clear, effect: 'bomb', scoreGain: clear.size * 45 };
  }
  if (cell.special === 'lightning') {
    const color = combineColor ?? cell.color;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (sameColor(board[r][c], color) || (r === pos.r && c === pos.c)) {
          clear.add(keyOf({ r, c }));
        }
      }
    }
    return { clear, effect: 'lightning', scoreGain: clear.size * 40 };
  }
  if (cell.special === 'rocket') {
    const color = combineColor ?? cell.color;
    clear.add(keyOf(pos));
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (sameColor(board[r][c], color)) clear.add(keyOf({ r, c }));
      }
    }
    return { clear, effect: 'rocket', scoreGain: clear.size * 50 + 100 };
  }

  clear.add(keyOf(pos));
  return { clear, effect: 'match', scoreGain: 40 };
}

export type CascadeStep = {
  clear: Set<string>;
  board: Cell[][];
  scoreGain: number;
  effect: MatchPlan['effect'];
  spawned?: { pos: Pos; special: SpecialType; color: ColorId };
};

/** Uma rodada de matches naturais (com spawn de especiais). */
export function cascadeOnce(board: Cell[][]): CascadeStep | null {
  const plan = planMatches(board);
  if (!plan) return null;
  const after = applyPlan(board, plan);
  return {
    clear: plan.clear,
    board: collapseAndFill(after),
    scoreGain: plan.scoreGain,
    effect: plan.effect,
    spawned: plan.spawn ?? undefined,
  };
}

/** Ativa especial e faz gravidade (sem resolver cascata seguinte). */
export function activateSpecialOnce(
  board: Cell[][],
  pos: Pos,
  combineColor?: ColorId,
): CascadeStep | null {
  const cell = board[pos.r]?.[pos.c];
  if (!cell || cell.special === 'none') return null;
  const expanded = expandSpecial(board, pos, combineColor);
  const next = cloneBoard(board);
  nullOut(next, expanded.clear);
  return {
    clear: expanded.clear,
    board: collapseAndFill(next),
    scoreGain: expanded.scoreGain,
    effect: expanded.effect,
  };
}

export function resolveBoard(board: Cell[][]): {
  board: Cell[][];
  scoreGain: number;
} {
  let current = board;
  let total = 0;
  for (let i = 0; i < 40; i++) {
    const step = cascadeOnce(current);
    if (!step) break;
    total += step.scoreGain;
    current = step.board;
  }
  if (!hasPossibleMove(current)) current = shuffleBoard(current);
  return { board: current, scoreGain: total };
}

/**
 * Troca jogável: especiais ativam ao trocar com qualquer vizinho.
 * Relâmpago/foguete usam a cor da peça combinada.
 */
export function trySwap(
  board: Cell[][],
  a: Pos,
  b: Pos,
): { board: Cell[][]; scoreGain: number; valid: boolean; steps?: CascadeStep[] } {
  const cellA = board[a.r]?.[a.c];
  const cellB = board[b.r]?.[b.c];
  if (!cellA || !cellB) return { board, scoreGain: 0, valid: false };

  // Ativar especial ao trocar
  if (cellA.special !== 'none' || cellB.special !== 'none') {
    const specialPos =
      cellA.special !== 'none' && cellB.special === 'none'
        ? a
        : cellB.special !== 'none' && cellA.special === 'none'
          ? b
          : cellA.special !== 'none'
            ? a
            : b;
    const other = specialPos === a ? b : a;
    const otherCell = board[other.r][other.c];
    const combineColor =
      board[specialPos.r][specialPos.c].special === 'lightning' ||
      board[specialPos.r][specialPos.c].special === 'rocket'
        ? otherCell.color
        : undefined;

    // Se ambos especiais: limpa união
    if (cellA.special !== 'none' && cellB.special !== 'none') {
      const ea = expandSpecial(board, a, cellB.color);
      const eb = expandSpecial(board, b, cellA.color);
      const clear = new Set([...ea.clear, ...eb.clear]);
      const next = cloneBoard(board);
      nullOut(next, clear);
      let current = collapseAndFill(next);
      let total = clear.size * 45;
      const steps: CascadeStep[] = [
        {
          clear,
          board: current,
          scoreGain: total,
          effect: 'bomb',
        },
      ];
      for (let i = 0; i < 40; i++) {
        const step = cascadeOnce(current);
        if (!step) break;
        total += step.scoreGain;
        current = step.board;
        steps.push(step);
      }
      return { board: current, scoreGain: total, valid: true, steps };
    }

    const first = activateSpecialOnce(board, specialPos, combineColor);
    if (!first) return { board, scoreGain: 0, valid: false };
    let current = first.board;
    let total = first.scoreGain;
    const steps: CascadeStep[] = [first];
    for (let i = 0; i < 40; i++) {
      const step = cascadeOnce(current);
      if (!step) break;
      total += step.scoreGain;
      current = step.board;
      steps.push(step);
    }
    return { board: current, scoreGain: total, valid: true, steps };
  }

  const swapped = swapCells(board, a, b);
  const plan = planMatches(swapped);
  if (!plan) return { board, scoreGain: 0, valid: false };

  let current = collapseAndFill(applyPlan(swapped, plan));
  let total = plan.scoreGain;
  const steps: CascadeStep[] = [
    {
      clear: plan.clear,
      board: current,
      scoreGain: plan.scoreGain,
      effect: plan.effect,
      spawned: plan.spawn ?? undefined,
    },
  ];
  for (let i = 0; i < 40; i++) {
    const step = cascadeOnce(current);
    if (!step) break;
    total += step.scoreGain;
    current = step.board;
    steps.push(step);
  }
  return { board: current, scoreGain: total, valid: true, steps };
}

export function removeCell(
  board: Cell[][],
  r: number,
  c: number,
): CascadeStep {
  const clear = new Set([keyOf({ r, c })]);
  const next = cloneBoard(board);
  nullOut(next, clear);
  return {
    clear,
    board: collapseAndFill(next),
    scoreGain: 80,
    effect: 'match',
  };
}

export function hammerTile(
  board: Cell[][],
  r: number,
  c: number,
): { board: Cell[][]; scoreGain: number } {
  const cell = board[r]?.[c];
  if (!cell) return { board, scoreGain: 0 };
  if (cell.special !== 'none') {
    const act = activateSpecialOnce(board, { r, c });
    if (!act) return { board, scoreGain: 0 };
    const resolved = resolveBoard(act.board);
    return {
      board: resolved.board,
      scoreGain: act.scoreGain + resolved.scoreGain,
    };
  }
  const removed = removeCell(board, r, c);
  const resolved = resolveBoard(removed.board);
  return {
    board: resolved.board,
    scoreGain: removed.scoreGain + resolved.scoreGain,
  };
}

function hasPossibleMove(board: Cell[][]): boolean {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c].special !== 'none') return true;
      if (c + 1 < COLS) {
        const swapped = swapCells(board, { r, c }, { r, c: c + 1 });
        if (planMatches(swapped)) return true;
      }
      if (r + 1 < ROWS) {
        const swapped = swapCells(board, { r, c }, { r: r + 1, c });
        if (planMatches(swapped)) return true;
      }
    }
  }
  return false;
}

function shuffleBoard(board: Cell[][]): Cell[][] {
  const cells = board.flat().map((c) => ({
    ...c,
    id: nid(),
    special: 'none' as SpecialType,
  }));
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const next: Cell[][] = [];
  let idx = 0;
  for (let r = 0; r < ROWS; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < COLS; c++) row.push(cells[idx++]);
    next.push(row);
  }
  let current = next;
  let guard = 0;
  while (guard++ < 20) {
    const step = cascadeOnce(current);
    if (!step) break;
    current = step.board;
  }
  return current;
}

// Compat aliases usados pela UI antiga
export type TileKind = ColorId;
export const TILE_COLORS = COLOR_HEX;
