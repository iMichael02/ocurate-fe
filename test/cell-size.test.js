import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_CELL_PX, cellsBigEnough, expectedCellSize } from '../js/session/cell-size.js';

// The default Passage: 3 rows of 14 Cells.
const PASSAGE = { numColumns: 14, numRows: 3 };
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('the floor is 32 px', () => {
  assert.equal(MIN_CELL_PX, 32);
});

test('a laptop screen gives Cells limited by the width', () => {
  const cell = expectedCellSize({ width: 1280, height: 720 }, PASSAGE);
  near(cell.width, (1280 - 48) / 14);
  near(cell.height, cell.width * 1.36);
  assert.equal(cellsBigEnough({ width: 1280, height: 720 }, PASSAGE), true);
});

test('a phone held upright is too narrow', () => {
  near(expectedCellSize({ width: 360, height: 640 }, PASSAGE).width, (360 - 32) / 14);
  assert.equal(cellsBigEnough({ width: 360, height: 640 }, PASSAGE), false);
});

test('a phone held sideways is big enough, limited by the height', () => {
  near(expectedCellSize({ width: 740, height: 360 }, PASSAGE).width, (360 - 160) / 3 / 1.4);
  assert.equal(cellsBigEnough({ width: 740, height: 360 }, PASSAGE), true);
});

test('a Cell exactly at the floor is accepted, one px less is not', () => {
  // 14 Cells of 32 px plus 16 px on each side (the width is under 600 px).
  assert.equal(cellsBigEnough({ width: 14 * 32 + 32, height: 720 }, PASSAGE), true);
  assert.equal(cellsBigEnough({ width: 14 * 32 + 31, height: 720 }, PASSAGE), false);
});

test('a short window is refused even when it is wide', () => {
  // Height per row: (h - 160) / 3 / 1.4 must reach 32, so h must be at least 294.4.
  assert.equal(cellsBigEnough({ width: 1280, height: 295 }, PASSAGE), true);
  assert.equal(cellsBigEnough({ width: 1280, height: 294 }, PASSAGE), false);
});

test('the 600 px breakpoint changes the side space and the bar height', () => {
  near(expectedCellSize({ width: 600, height: 2000 }, PASSAGE).width, (600 - 32) / 14);
  near(expectedCellSize({ width: 601, height: 2000 }, PASSAGE).width, (601 - 48) / 14);
  near(expectedCellSize({ width: 500, height: 280 }, PASSAGE).width, (280 - 128 - 32) / 3 / 1.4);
});

test('a window too small for any Cell is refused', () => {
  assert.equal(cellsBigEnough({ width: 20, height: 20 }, PASSAGE), false);
  assert.equal(cellsBigEnough({ width: 1280, height: 720 }, { numColumns: 0, numRows: 3 }), false);
});
