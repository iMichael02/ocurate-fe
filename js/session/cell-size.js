// The smallest Braille Cell a Session accepts. Checked on the start screen, before a Session
// is created, so a screen that is too small never starts one. No DOM, so it is unit tested in
// test/cell-size.test.js.

/**
 * Smallest Cell width and height, in CSS px. Provisional value.
 * This is a floor for a measurable Cell Layout: each Cell is big enough to be measured and told
 * apart on screen. It is NOT a guarantee of gaze accuracy: the gaze error can still be bigger
 * than a Cell of this size.
 */
export const MIN_CELL_PX = 32;

// These copy the Session screen CSS (css/styles.css: #screen-session, .passage, .cell and the
// 600px breakpoint). If you change one, change the other.
const SMALL_SCREEN_PX = 600;
const PAD_PX = { normal: 24, small: 16 };   // --pad
const BAR_PX = { normal: 56, small: 64 };   // --bar-h
const ROW_RATIO = 1.4;                       // --cell-w divides the height per row by this
const CELL_HEIGHT_RATIO = 1.36;              // .cell height = --cell-w * 1.36

/**
 * The Cell size the Session screen CSS gives for a viewport and a Passage grid.
 * @param {{ width: number, height: number }} viewport CSS px (height: the small viewport, svh)
 * @param {{ numColumns: number, numRows: number }} passage
 * @returns {{ width: number, height: number }}
 */
export function expectedCellSize(viewport, passage) {
  const size = viewport.width <= SMALL_SCREEN_PX ? "small" : "normal";
  const pad = PAD_PX[size], bar = BAR_PX[size];
  const width = Math.min(
    (viewport.width - 2 * pad) / passage.numColumns,
    (viewport.height - 2 * bar - 2 * pad) / passage.numRows / ROW_RATIO,
  );
  return { width, height: width * CELL_HEIGHT_RATIO };
}

/**
 * True when the Cells would be at least MIN_CELL_PX wide and tall.
 * @param {{ width: number, height: number }} viewport
 * @param {{ numColumns: number, numRows: number }} passage
 */
export function cellsBigEnough(viewport, passage) {
  if (!(passage.numColumns >= 1 && passage.numRows >= 1)) return false;
  const cell = expectedCellSize(viewport, passage);
  return Number.isFinite(cell.width) && cell.width >= MIN_CELL_PX && cell.height >= MIN_CELL_PX;
}
