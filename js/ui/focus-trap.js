// Keeps keyboard and screen reader focus inside an open modal: everything else on the page is
// made inert while it is open. Uses only parentElement, children, inert and focus, so it is unit
// tested with fake elements in test/focus-trap.test.js.
//
// inert does not change the layout, so it causes no scroll and no resize (no viewport_changed).
// Every focus() uses preventScroll for the same reason.

/** @typedef {{ parentElement: any, children: Iterable<any>, inert: boolean, ownerDocument: any }} Node */

/**
 * Makes every element outside `dialog` inert: at each level from the dialog up to `root`, the
 * siblings of the path. Elements that were inert already are left alone.
 * @param {Node} dialog
 * @param {Node} [root] defaults to the document body
 * @returns {() => void} release: removes the inert it added, and gives focus back to the element
 *   that had it before, if that element is still on the page and visible
 */
export function trapFocus(dialog, root = dialog.ownerDocument.body) {
  const previous = dialog.ownerDocument.activeElement;
  const madeInert = [];
  for (let node = dialog; node && node !== root && node.parentElement; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling !== node && !sibling.inert) {
        sibling.inert = true;
        madeInert.push(sibling);
      }
    }
  }
  return () => {
    madeInert.forEach((el) => { el.inert = false; });
    if (previous && previous !== root && previous.isConnected && previous.getClientRects?.().length) {
      previous.focus({ preventScroll: true });
    }
  };
}

const openDialogs = new Map(); // dialog -> release

/**
 * Shows a modal, traps focus in it and focuses `focusEl` (one of its btns).
 * @param {Node & { classList: DOMTokenList }} dialog
 * @param {{ focus: (options?: FocusOptions) => void }} [focusEl]
 */
export function openDialog(dialog, focusEl) {
  dialog.classList.remove("hidden");
  if (!openDialogs.has(dialog)) openDialogs.set(dialog, trapFocus(dialog));
  focusEl?.focus({ preventScroll: true });
}

/**
 * Hides a modal and ends its trap. Does nothing more if it was not open.
 * @param {Node & { classList: DOMTokenList }} dialog
 */
export function closeDialog(dialog) {
  dialog.classList.add("hidden");
  const release = openDialogs.get(dialog);
  openDialogs.delete(dialog);
  release?.();
}
