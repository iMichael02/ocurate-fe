import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trapFocus, openDialog, closeDialog } from '../js/ui/focus-trap.js';

// A tiny fake of the page, with only what focus-trap.js uses:
//   body > [topbar, start > [startBtn], session > [passage, guide > [guideBtn]], modal > [modalBtn]]
function page() {
  const doc = { activeElement: null, body: null };
  const make = (name, children = []) => {
    const el = {
      name, children, inert: false, parentElement: null, ownerDocument: doc, isConnected: true, visible: true,
      focusCalls: [],
      focus(options) { el.focusCalls.push(options); doc.activeElement = el; },
      getClientRects() { return el.visible ? [{}] : []; },
      classList: {
        hidden: new Set(['hidden']),
        add(c) { this.hidden.add(c); },
        remove(c) { this.hidden.delete(c); },
        contains(c) { return this.hidden.has(c); },
      },
    };
    children.forEach((c) => { c.parentElement = el; });
    return el;
  };
  const startBtn = make('startBtn'), guideBtn = make('guideBtn'), modalBtn = make('modalBtn');
  const topbar = make('topbar'), start = make('start', [startBtn]), passage = make('passage');
  const guide = make('guide', [guideBtn]), session = make('session', [passage, guide]);
  const modal = make('modal', [modalBtn]);
  const body = make('body', [topbar, start, session, modal]);
  doc.body = body;
  const all = { doc, body, topbar, start, startBtn, session, passage, guide, guideBtn, modal, modalBtn };
  const inertNames = () => Object.values(all).filter((e) => e && e.inert).map((e) => e.name).sort();
  return { ...all, inertNames };
}

test('everything outside a nested dialog is inert, the dialog and its parents are not', () => {
  const p = page();
  const release = trapFocus(p.guide);
  assert.deepEqual(p.inertNames(), ['modal', 'passage', 'start', 'topbar']);
  release();
  assert.deepEqual(p.inertNames(), []);
});

test('a dialog at body level makes the other body children inert', () => {
  const p = page();
  trapFocus(p.modal);
  assert.deepEqual(p.inertNames(), ['session', 'start', 'topbar']);
});

test('release leaves alone what was inert already', () => {
  const p = page();
  p.topbar.inert = true;
  trapFocus(p.modal)();
  assert.deepEqual(p.inertNames(), ['topbar']);
});

test('release gives focus back to the element that had it, without scrolling', () => {
  const p = page();
  p.startBtn.focus();
  const release = trapFocus(p.modal);
  p.modalBtn.focus();
  release();
  assert.equal(p.doc.activeElement, p.startBtn);
  assert.deepEqual(p.startBtn.focusCalls.at(-1), { preventScroll: true });
});

test('focus is not given back to an element that is hidden or gone', () => {
  const p = page();
  p.startBtn.focus();
  const release = trapFocus(p.modal);
  p.modalBtn.focus();
  p.startBtn.visible = false; // its screen was hidden meanwhile
  release();
  assert.equal(p.doc.activeElement, p.modalBtn);
  assert.equal(p.startBtn.focusCalls.length, 1);
});

test('openDialog shows the dialog, traps focus and focuses its btn without scrolling', () => {
  const p = page();
  openDialog(p.modal, p.modalBtn);
  assert.equal(p.modal.classList.contains('hidden'), false);
  assert.deepEqual(p.inertNames(), ['session', 'start', 'topbar']);
  assert.equal(p.doc.activeElement, p.modalBtn);
  assert.deepEqual(p.modalBtn.focusCalls, [{ preventScroll: true }]);
  closeDialog(p.modal);
});

test('closeDialog hides the dialog and removes the inert, opening twice traps once', () => {
  const p = page();
  p.startBtn.focus();
  openDialog(p.modal, p.modalBtn);
  openDialog(p.modal, p.modalBtn);
  closeDialog(p.modal);
  assert.equal(p.modal.classList.contains('hidden'), true);
  assert.deepEqual(p.inertNames(), []);
  assert.equal(p.doc.activeElement, p.startBtn);
});

test('closing a dialog that is not open only hides it', () => {
  const p = page();
  p.topbar.inert = true;
  closeDialog(p.guide);
  assert.equal(p.guide.classList.contains('hidden'), true);
  assert.deepEqual(p.inertNames(), ['topbar']);
});

test('closing one dialog before opening the next keeps the next one usable', () => {
  // As in endSession: the calibration dialog closes, then "Session ended" opens.
  const p = page();
  openDialog(p.guide, p.guideBtn);
  closeDialog(p.guide);
  openDialog(p.modal, p.modalBtn);
  assert.equal(p.modal.inert, false);
  assert.deepEqual(p.inertNames(), ['session', 'start', 'topbar']);
  closeDialog(p.modal);
});
