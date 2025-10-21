import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  GRID_COLS,
  GRID_ROWS,
  computeLawnSize,
  getGridTemplates,
} from "../config/layout";

type CellState = 0 | 1 | 2; // 0 empty, 1 tender grass, 2 deep grass
const EMPTY: CellState = 0;
const TENDER: CellState = 1;
const DEEP: CellState = 2;

type Cell = {
  id: number;
  state: CellState;
  masked: boolean;
};

export default function GrassLand() {
  const ROWS = GRID_ROWS;
  const COLS = GRID_COLS;

  // Stable id generator for cells across rolls
  const nextId = useRef(0);

  const randomState = (): CellState =>
    Math.floor(Math.random() * 3) as CellState;

  // Create a clustered bottom row based on the row above; guarantees at least 4/6 masked
  const makeBottomRowClustered = (above: Cell[]): Cell[] => {
    const masked: boolean[] = above.map((cell) => {
      // 70% chance to follow above mask to promote clustering, otherwise bias to masked
      if (Math.random() < 0.7) return cell.masked;
      return Math.random() < 0.6;
    });
    // Ensure at least 4 masked
    let count = masked.reduce((acc, m) => acc + (m ? 1 : 0), 0);
    if (count < 4) {
      // Prefer masking columns where above is masked to keep chunks
      const indices = Array.from({ length: COLS }, (_, i) => i).sort(
        (a, b) =>
          (above[b].masked ? 1 : 0) - (above[a].masked ? 1 : 0) ||
          Math.random() - 0.5,
      );
      for (const idx of indices) {
        if (!masked[idx]) {
          masked[idx] = true;
          count++;
          if (count >= 4) break;
        }
      }
    }
    return masked.map((m) => ({
      id: nextId.current++,
      state: m ? randomState() : Math.random() < 0.5 ? TENDER : DEEP,
      masked: m,
    }));
  };

  // Build initial rows with clustered masks across the top 6x6, and clustered bottom row
  const buildInitialRowsClustered = (): Cell[][] => {
    // Start with all unmasked; fill clusters in rows 0..ROWS-2 using a neighbor-biased process
    const mask: boolean[][] = Array.from({ length: ROWS - 1 }, () =>
      Array.from({ length: COLS }, () => false),
    );
    const iterations = (ROWS - 1) * COLS * 3;
    for (let t = 0; t < iterations; t++) {
      const r = Math.floor(Math.random() * (ROWS - 1));
      const c = Math.floor(Math.random() * COLS);
      let neighborMasked = false;
      if (r > 0 && mask[r - 1][c]) neighborMasked = true;
      if (r < ROWS - 2 && mask[r + 1][c]) neighborMasked = true;
      if (c > 0 && mask[r][c - 1]) neighborMasked = true;
      if (c < COLS - 1 && mask[r][c + 1]) neighborMasked = true;
      const p = neighborMasked ? 0.7 : 0.15; // bias toward growing existing clusters
      if (Math.random() < p) mask[r][c] = true;
    }
    // Build top 6 rows with generated masks
    const rowsArr: Cell[][] = Array.from({ length: ROWS - 1 }, (_, r) =>
      Array.from({ length: COLS }, (_, c) => ({
        id: nextId.current++,
        state: randomState(),
        masked: mask[r][c],
      })),
    );

    // Bottom row clustered relative to row above and with at least 4 masked

    let bottom = makeBottomRowClustered(rowsArr[ROWS - 2]);

    // Safety: ensure no unmasked cell is empty in the initial bottom row
    bottom = bottom.map((cell) =>
      cell.masked || cell.state !== EMPTY ? cell : { ...cell, state: TENDER },
    );
    rowsArr.push(bottom);

    return rowsArr;
  };

  // Initial grid: 6x7 with clustered masks
  const [rows, setRows] = useState<Cell[][]>(() => buildInitialRowsClustered());

  // Debug lines output (append-only list)
  const [debug, setDebug] = useState<string[]>([]);
  const stateName = (s: CellState) =>
    s === EMPTY ? "EMPTY" : s === TENDER ? "TENDER" : "DEEP";

  // Responsive lawn size (fit to viewport while keeping aspect COLS/ROWS)
  const [lawnSize, setLawnSize] = useState(() => {
    const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
    const vh = typeof window !== "undefined" ? window.innerHeight : 768;
    return computeLawnSize(vw, vh);
  });

  // Scroll viewport to bottom (so the "ground" starts at the bottom)
  const viewportRef = useRef<HTMLDivElement>(null);

  // Handle responsive sizing
  useEffect(() => {
    const onResize = () => {
      setLawnSize(computeLawnSize(window.innerWidth, window.innerHeight));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Keep scrolled to bottom when rows change or size updates
  useEffect(() => {
    const el = viewportRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [rows, lawnSize]);

  // Grid templates derived from config
  const { columns: gridColumns, rows: gridRows } = getGridTemplates(COLS, ROWS);

  // Visual style by state
  const bgByState = (s: CellState) =>
    s === EMPTY
      ? "bg-lime-50"
      : s === TENDER
        ? "bg-lime-200"
        : "bg-emerald-500";

  // Append a line to debug log (capped for memory)
  const pushDebug = (line: string) => {
    setDebug((d) => {
      const next = [...d, line];
      // cap at 200 lines
      if (next.length > 200) next.shift();
      return next;
    });
  };

  // debug container useRef
  const debugContainer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (debugContainer.current) {
      debugContainer.current.scrollTop = debugContainer.current.scrollHeight;
    }
  }, [debug]);

  return (
    <>
      {/* Tiny one-shot scale animation used on state change */}
      <style>
        {`
          @keyframes cell-pop {
            0%   { transform: scale(0.94); }
            100% { transform: scale(1); }
          }
          .cell-pop {
            animation: cell-pop 120ms ease-out;
          }
        `}
      </style>

      <div className="weeding-ground w-full h-full flex flex-col items-center justify-center">
        {/* Responsive lawn viewport */}
        <div
          ref={viewportRef}
          className="overflow-y-auto border border-emerald-600 rounded-lg bg-emerald-50"
          style={{ width: lawnSize.width, height: lawnSize.height }}
        >
          {/* Grid fills entire lawn viewport; compact cells stretch to their tracks */}
          <div
            className="grassland grid w-full h-full gap-0"
            style={{
              gridTemplateColumns: gridColumns,
              gridTemplateRows: gridRows,
            }}
          >
            {rows.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const isBottomRow = rIdx === rows.length - 1;

                const onDig = () => {
                  setRows((prev) => {
                    const prevCell = prev[rIdx][cIdx];
                    const prevState = prevCell.state;

                    // Masked cell: cannot be dug
                    if (prevCell.masked) {
                      pushDebug(`cell(${rIdx},${cIdx}) MASKED - blocked`);
                      return prev;
                    }

                    // Empty cell: roll if it's bottom and unmasked; otherwise no-op
                    if (prevState === EMPTY) {
                      if (isBottomRow && !prevCell.masked) {
                        const updated = prev.slice(1);
                        updated.push(makeBottomRowClustered(updated[ROWS - 2]));
                        pushDebug(
                          `cell(${rIdx},${cIdx}) ${stateName(prevState)} -> ${stateName(
                            prevState,
                          )} [roll]`,
                        );
                        return updated;
                      }
                      pushDebug(
                        `cell(${rIdx},${cIdx}) ${stateName(prevState)} -> ${stateName(
                          prevState,
                        )} (no-op)`,
                      );
                      return prev;
                    }

                    // Determine next state (deep -> tender -> empty)
                    const nextState: CellState =
                      prevState === DEEP ? TENDER : EMPTY;

                    // Build updated grid immutably; replace clicked cell and any neighbors to unmask
                    let updated: Cell[][] = prev.map((r) => r.slice());
                    updated[rIdx] = updated[rIdx].slice();
                    updated[rIdx][cIdx] = {
                      ...updated[rIdx][cIdx],
                      state: nextState,
                    };

                    // Rule 4.2: If it digs to empty, unmask 4-direction neighbors (up, down, left, right)
                    if (nextState === EMPTY) {
                      const touchedRows = new Set<number>();

                      const unmaskedCoords: string[] = [];

                      const dirs: Array<[number, number]> = [
                        [-1, 0],
                        [1, 0],
                        [0, -1],
                        [0, 1],
                      ];
                      for (const [dr, dc] of dirs) {
                        const nr = rIdx + dr;

                        const nc = cIdx + dc;

                        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS)
                          continue;

                        const neighbor = updated[nr][nc];

                        if (neighbor.masked) {
                          if (!touchedRows.has(nr)) {
                            updated[nr] = updated[nr].slice();

                            touchedRows.add(nr);
                          }
                          updated[nr][nc] = { ...neighbor, masked: false };

                          unmaskedCoords.push(`(${nr},${nc})`);
                        }
                      }
                      if (unmaskedCoords.length) {
                        pushDebug(
                          `unmask neighbors of (${rIdx},${cIdx}): ${unmaskedCoords.join(" ")}`,
                        );
                      }
                    }

                    // Roll up if bottom cell became empty OR if the orthogonal bottom neighbor is empty after unmasking

                    let rolled = false;

                    let rollReason = "";

                    if (!isBottomRow && nextState === EMPTY) {
                      // Only consider the bottom orthogonal neighbor (down)
                      const nr = rIdx + 1;
                      const nc = cIdx;
                      if (nr === ROWS - 1 && nc >= 0 && nc < COLS) {
                        const neighbor2 = updated[nr][nc];

                        if (
                          neighbor2 &&
                          neighbor2.state === EMPTY &&
                          !neighbor2.masked
                        ) {
                          updated = updated.slice(1);

                          updated.push(
                            makeBottomRowClustered(updated[ROWS - 2]),
                          );

                          rolled = true;

                          rollReason = "bottom neighbor empty";
                        }
                      }
                    }
                    if (isBottomRow && nextState === EMPTY) {
                      updated = updated.slice(1);

                      updated.push(makeBottomRowClustered(updated[ROWS - 2])); // bottom row: at least 4/6 masked

                      rolled = true;

                      rollReason = "bottom cell emptied";
                    }

                    // Append dig transition line
                    pushDebug(
                      `cell(${rIdx},${cIdx}) ${stateName(prevState)} -> ${stateName(
                        nextState,
                      )}${rolled ? ` [roll: ${rollReason}]` : ""}`,
                    );

                    return updated;
                  });
                };

                return (
                  <button
                    // Remount when state changes to trigger the one-shot animation
                    key={`${cell.id}-${cell.state}`}
                    type="button"
                    className={[
                      "relative w-full h-full border border-green-700 overflow-hidden",
                      "transition-transform duration-150 ease-out",
                      "active:scale-95 will-change-transform select-none",
                      "cell-pop", // one-shot pop on state change
                      bgByState(cell.state),
                      cell.masked ? "cursor-not-allowed" : "cursor-pointer",
                    ].join(" ")}
                    aria-label={`cell-${rIdx}-${cIdx}`}
                    onClick={onDig}
                  >
                    {cell.masked && (
                      <div className="absolute inset-0 bg-gray-950/40 pointer-events-none" />
                    )}
                  </button>
                );
              }),
            )}
          </div>
        </div>

        <div
          ref={debugContainer}
          className="debug w-[320px] max-w-[60vw] max-h-24 overflow-auto text-xs font-mono bg-white/70 border border-gray-300 rounded mt-2 p-2"
        >
          {debug.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      </div>
    </>
  );
}
