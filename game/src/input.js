// Emberfall Tactics — mouse and keyboard input, translated into game actions.

import { BOARD_X, BOARD_Y, COLS, ROWS, TILE } from './config.js';
import { BUTTONS } from './render.js';

export function tileFromEvent(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const mx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
  const my = ((ev.clientY - rect.top) / rect.height) * canvas.height;
  const x = Math.floor((mx - BOARD_X) / TILE);
  const y = Math.floor((my - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y, mx, my };
}

export function buttonFromEvent(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const mx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
  const my = ((ev.clientY - rect.top) / rect.height) * canvas.height;
  for (const b of BUTTONS) {
    if (b.enabled && mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) return b.id;
  }
  return null;
}

export function attachInput(canvas, actions) {
  canvas.addEventListener('mousemove', (ev) => {
    const t = tileFromEvent(canvas, ev);
    if (t) actions.hover(t.x, t.y);
  });
  canvas.addEventListener('click', (ev) => {
    const b = buttonFromEvent(canvas, ev);
    if (b) {
      actions.button(b);
      return;
    }
    const t = tileFromEvent(canvas, ev);
    if (t) actions.tile(t.x, t.y);
  });
  window.addEventListener('keydown', (ev) => {
    const k = ev.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(k)) ev.preventDefault();
    actions.key(k);
  });
}
