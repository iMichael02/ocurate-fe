/**
 * The Cells the recorder's cue visits: every non-blank Cell of the Passage in reading order,
 * `passes` times over.
 * @param {string[]} lines the Passage's lines
 * @param {number} passes
 * @returns {{row: number, col: number}[]}
 */
export function readingOrder(lines, passes) {
  const once = lines.flatMap((line, row) =>
    [...line].flatMap((ch, col) => (ch === " " ? [] : [{ row, col }])));
  return Array.from({ length: passes }, () => once).flat();
}
