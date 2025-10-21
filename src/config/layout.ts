/**
 * Layout configuration and utilities for the lawn and grid.
 *
 * Usage (example in a React component):
 *   import { computeLawnSize, GRID_COLS, GRID_ROWS, GRID_GAP_CLASS } from "@/config/layout";
 *   const { width, height } = computeLawnSize(window.innerWidth, window.innerHeight);
 *   <div style={{ width, height }} className="overflow-y-auto ...">
 *     <div className={`grid ${GRID_GAP_CLASS}`} style={{
 *       gridTemplateColumns: `repeat(${GRID_COLS}, 1fr)`,
 *       gridTemplateRows: `repeat(${GRID_ROWS}, 1fr)`,
 *     }}>
 *       ...
 *     </div>
 *   </div>
 */

/**
 * Number of columns in the grid.
 */
export const GRID_COLS = 6;

/**
 * Number of rows in the grid.
 */
export const GRID_ROWS = 7;

/**
 * Grid gap when using Tailwind (gap-0.5 equals 0.125rem).
 * If you prefer inline styles, use GRID_GAP_REM to compute spacing in px.
 */
export const GRID_GAP_CLASS = "gap-0.5";
export const GRID_GAP_REM = 0.125;

/**
 * Desired aspect ratio of the lawn viewport (width / height).
 * We align this to the grid's aspect to yield square-ish cells.
 */
export const LAWN_ASPECT = GRID_COLS / GRID_ROWS;

/**
 * Bounds and scaling factors for responsive sizing.
 * - WIDTH_VW: target max width as a fraction of the viewport width (e.g., 0.9 -> 90vw)
 * - HEIGHT_VH: target max height as a fraction of the viewport height (e.g., 0.8 -> 80vh)
 * - MIN/MAX widths act as hard clamps to keep the UI usable across devices
 */
export const LAWN_MIN_WIDTH = 280; // px
export const LAWN_MAX_WIDTH = 640; // px (cap to avoid oversized on very wide screens)
export const LAWN_WIDTH_VW = 0.9; // 90% of viewport width
export const LAWN_HEIGHT_VH = 0.8; // 80% of viewport height

export type LawnSize = {
  width: number; // px
  height: number; // px
};

export type ComputeLawnSizeOptions = {
  minWidth?: number;
  maxWidth?: number;
  widthVw?: number;
  heightVh?: number;
  aspect?: number; // width / height
};

/**
 * Clamp a numeric value between [min, max]
 */
export function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

/**
 * Compute a responsive lawn viewport size based on the current viewport
 * while respecting a target aspect ratio.
 *
 * Algorithm:
 * 1. Determine the max allowed width/height as fractions of viewport.
 * 2. Fit the rectangle to the target aspect ratio within those bounds.
 * 3. Clamp to min/max width to ensure usability.
 */
export function computeLawnSize(
  viewportWidth: number,
  viewportHeight: number,
  opts: ComputeLawnSizeOptions = {},
): LawnSize {
  const aspect = opts.aspect ?? LAWN_ASPECT;
  const minWidth = opts.minWidth ?? LAWN_MIN_WIDTH;
  const maxWidth = opts.maxWidth ?? LAWN_MAX_WIDTH;
  const widthVw = opts.widthVw ?? LAWN_WIDTH_VW;
  const heightVh = opts.heightVh ?? LAWN_HEIGHT_VH;

  // Max bounds based on viewport (accounting for some margin)
  const maxW = Math.max(0, viewportWidth * widthVw);
  const maxH = Math.max(0, viewportHeight * heightVh);

  // Fit by aspect: choose the largest size that fits within maxW x maxH
  let width = maxW;
  let height = width / aspect;

  if (height > maxH) {
    height = maxH;
    width = height * aspect;
  }

  // Clamp width to [minWidth, maxWidth] and adjust height to maintain aspect
  width = clamp(width, minWidth, maxWidth);
  height = width / aspect;

  // Round for crisp pixel values
  return {
    width: Math.round(width),
    height: Math.round(height),
  };
}

/**
 * Utility to generate CSS grid template strings for the configured grid.
 * If you prefer inline styles, you can use this to set gridTemplateColumns and gridTemplateRows.
 */
export function getGridTemplates(
  cols: number = GRID_COLS,
  rows: number = GRID_ROWS,
): { columns: string; rows: string } {
  return {
    columns: `repeat(${cols}, 1fr)`,
    rows: `repeat(${rows}, 1fr)`,
  };
}
