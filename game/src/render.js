// Emberfall Tactics — canvas rendering: board, terrain, units, overlays, panels and screens.

import { BOARD_X, BOARD_Y, CLASSES, COLS, ROWS, TILE, VIEW_H, VIEW_W } from './config.js';
import { attackTilesFrom, forecast } from './combat.js';
import { living, unitAt } from './state.js';

export const BUTTONS = [];

function tileXY(x, y) {
  return { px: BOARD_X + x * TILE, py: BOARD_Y + y * TILE };
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = '#171d2b';
  ctx.strokeStyle = '#3a4666';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd24f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 24);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function button(ctx, id, x, y, w, h, label, enabled, primary) {
  BUTTONS.push({ id, x, y, w, h, enabled });
  ctx.fillStyle = !enabled ? '#232a3d' : primary ? '#b85c2e' : '#2c3a5e';
  ctx.strokeStyle = enabled ? '#ffd24f' : '#46506e';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = enabled ? '#ffffff' : '#8a94ad';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 6);
}

function drawTerrainTile(ctx, code, px, py, x, y) {
  const alt = (x + y) % 2 === 0;
  if (code === '~') {
    ctx.fillStyle = alt ? '#2a5f8a' : '#26567e';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(180,220,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + 18, py + 24, 8, 0.2, Math.PI - 0.2);
    ctx.arc(px + 42, py + 40, 8, 0.2, Math.PI - 0.2);
    ctx.stroke();
    return;
  }
  if (code === '#') {
    ctx.fillStyle = '#4a4f5e';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#5d6376';
    ctx.fillRect(px + 4, py + 4, TILE - 8, 16);
    ctx.fillRect(px + 4, py + 26, 24, 14);
    ctx.fillRect(px + 34, py + 26, 24, 14);
    ctx.fillRect(px + 4, py + 46, TILE - 8, 12);
    return;
  }
  ctx.fillStyle = code === 'F' ? (alt ? '#2e5d3a' : '#2a5534') : code === 'H' ? (alt ? '#8a7a52' : '#7f6f4a') : code === '+' ? '#6e6250' : alt ? '#7d9b5e' : '#759257';
  ctx.fillRect(px, py, TILE, TILE);
  if (code === 'F') {
    ctx.fillStyle = '#1e4028';
    for (const [tx, ty, s] of [[16, 14, 13], [36, 10, 16], [24, 30, 15], [44, 32, 12]]) {
      ctx.beginPath();
      ctx.moveTo(px + tx, py + ty - s);
      ctx.lineTo(px + tx - s * 0.7, py + ty + s * 0.6);
      ctx.lineTo(px + tx + s * 0.7, py + ty + s * 0.6);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (code === 'H') {
    ctx.strokeStyle = '#5e5136';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px + 31, py + 44, 20, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px + 31, py + 44, 10, Math.PI, 0);
    ctx.stroke();
  }
  if (code === '+') {
    ctx.fillStyle = '#8d7f68';
    ctx.fillRect(px + 10, py + 18, TILE - 20, TILE - 26);
    ctx.fillStyle = '#a08e72';
    ctx.fillRect(px + 10, py + 10, 10, 12);
    ctx.fillRect(px + 26, py + 10, 10, 12);
    ctx.fillRect(px + 42, py + 10, 10, 12);
    ctx.fillStyle = '#ffd24f';
    ctx.fillRect(px + 27, py + 28, 8, 18);
    ctx.fillRect(px + 22, py + 33, 18, 8);
  }
}

function drawClassMark(ctx, unit, cx, cy) {
  const c = CLASSES[unit.cls];
  ctx.fillStyle = c.color;
  ctx.strokeStyle = '#10141f';
  ctx.lineWidth = 2;
  const r = unit.cls === 'brute' || unit.cls === 'warlord' ? 19 : 16;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 3;
  if (unit.cls === 'knight') {
    ctx.strokeRect(cx - 7, cy - 9, 14, 18);
    ctx.beginPath(); ctx.moveTo(cx, cy - 9); ctx.lineTo(cx, cy + 9); ctx.stroke();
  } else if (unit.cls === 'archer') {
    ctx.beginPath(); ctx.arc(cx - 2, cy, 11, -1.2, 1.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 6, cy - 10); ctx.lineTo(cx + 6, cy + 10); ctx.stroke();
  } else if (unit.cls === 'mage' || unit.cls === 'hexer') {
    ctx.beginPath(); ctx.moveTo(cx, cy - 15); ctx.lineTo(cx - 10, cy + 4); ctx.lineTo(cx + 10, cy + 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 9, cy + 8, 4, 0, Math.PI * 2); ctx.fill();
  } else if (unit.cls === 'cleric') {
    ctx.fillRect(cx - 3, cy - 11, 6, 22);
    ctx.fillRect(cx - 9, cy - 5, 18, 6);
  } else if (unit.cls === 'rogue' || unit.cls === 'stalker') {
    ctx.beginPath(); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx - 11, cy + 6); ctx.lineTo(cx + 11, cy + 6); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 4, cy + 2); ctx.lineTo(cx + 11, cy + 11); ctx.stroke();
  } else if (unit.cls === 'wraith') {
    ctx.beginPath(); ctx.arc(cx, cy - 2, 11, Math.PI, 0); ctx.lineTo(cx + 11, cy + 10); ctx.lineTo(cx + 4, cy + 5); ctx.lineTo(cx - 3, cy + 10); ctx.lineTo(cx - 11, cy + 5); ctx.closePath(); ctx.fill();
  } else if (unit.cls === 'warlord') {
    ctx.beginPath(); ctx.moveTo(cx - 12, cy - 6); ctx.lineTo(cx - 8, cy - 15); ctx.lineTo(cx - 3, cy - 7); ctx.lineTo(cx + 2, cy - 16); ctx.lineTo(cx + 7, cy - 7); ctx.lineTo(cx + 12, cy - 14); ctx.lineTo(cx + 12, cy - 5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 8, cy + 4); ctx.lineTo(cx + 9, cy + 10); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - 8, cy - 8); ctx.lineTo(cx + 9, cy + 8); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 10, cy + 10, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawUnit(ctx, game, unit) {
  let ux = unit.x;
  let uy = unit.y;
  if (game.anim && game.anim.uid === unit.uid) {
    const t = Math.min(1, (game.now - game.anim.start) / game.anim.dur);
    ux = game.anim.fromX + (game.anim.toX - game.anim.fromX) * t;
    uy = game.anim.fromY + (game.anim.toY - game.anim.fromY) * t;
  }
  const px = BOARD_X + ux * TILE;
  const py = BOARD_Y + uy * TILE;
  const cx = px + TILE / 2;
  const cy = py + TILE / 2 - 4;
  ctx.save();
  if (unit.acted && unit.team === 'player') ctx.globalAlpha = 0.55;
  ctx.strokeStyle = unit.team === 'player' ? '#ffd24f' : '#ff5a4e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 23, 0, Math.PI * 2);
  ctx.stroke();
  drawClassMark(ctx, unit, cx, cy);
  ctx.restore();
  const bw = 46;
  ctx.fillStyle = '#10141f';
  ctx.fillRect(cx - bw / 2, py + TILE - 13, bw, 7);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#58d368' : frac > 0.25 ? '#e8c85a' : '#ff5a4e';
  ctx.fillRect(cx - bw / 2 + 1, py + TILE - 12, (bw - 2) * frac, 5);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(unit.hp + '', cx, py + TILE - 16);
  if (game.selected === unit) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
  }
}

function drawBoard(ctx, game) {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const { px, py } = tileXY(x, y);
      drawTerrainTile(ctx, game.map.grid[y][x], px, py, x, y);
    }
  }
  const sel = game.selected;
  if (sel && game.phase === 'player' && !sel.moved) {
    for (const t of game.reachable.values()) {
      const { px, py } = tileXY(t.x, t.y);
      ctx.fillStyle = 'rgba(90,160,255,0.52)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(190,220,255,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    }
    const cur = game.reachable.get(game.cursor.x + ',' + game.cursor.y);
    if (cur && cur.path.length) {
      ctx.fillStyle = '#ffffff';
      for (const p of cur.path) {
        const { px, py } = tileXY(p.x, p.y);
        ctx.beginPath();
        ctx.arc(px + TILE / 2, py + TILE / 2, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (sel && game.pendingMove) {
    for (const t of attackTilesFrom(game, sel, sel.x, sel.y)) {
      const { px, py } = tileXY(t.x, t.y);
      ctx.strokeStyle = 'rgba(255,90,78,0.9)';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
    }
  }
  if (sel && !sel.moved && game.phase === 'player') {
    const threatened = new Set();
    for (const tile of game.reachable.values()) {
      for (const t of attackTilesFrom(game, sel, tile.x, tile.y)) {
        const occ = unitAt(game, t.x, t.y);
        if (occ && occ.team === 'enemy') threatened.add(occ.uid);
      }
    }
    for (const u of game.units) {
      if (!u.alive || !threatened.has(u.uid)) continue;
      const { px, py } = tileXY(u.x, u.y);
      ctx.strokeStyle = '#ff5a4e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE / 2 - 4, 27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff5a4e';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('IN RANGE', px + TILE / 2, py + 12);
    }
  }
  ctx.strokeStyle = 'rgba(16,20,31,0.55)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X + x * TILE, BOARD_Y);
    ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X, BOARD_Y + y * TILE);
    ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE);
    ctx.stroke();
  }
  for (const u of game.units) if (u.alive) drawUnit(ctx, game, u);
  const { px, py } = tileXY(game.cursor.x, game.cursor.y);
  ctx.strokeStyle = '#ffd24f';
  ctx.lineWidth = 3;
  ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
  for (const f of game.floats) {
    const age = game.now - f.born;
    if (age > f.ttl) continue;
    const { px: fx, py: fy } = tileXY(f.x, f.y);
    ctx.globalAlpha = 1 - age / f.ttl;
    ctx.fillStyle = f.color;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, fx + TILE / 2, fy + 8 - age / 30);
    ctx.globalAlpha = 1;
  }
}

function drawTopBar(ctx, game) {
  ctx.fillStyle = '#10141f';
  ctx.fillRect(0, 0, VIEW_W, 88);
  ctx.fillStyle = '#ffd24f';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL TACTICS', 16, 40);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(game.map ? game.map.name + '  ·  Objective: ' + game.map.objective : '', 16, 68);
  ctx.textAlign = 'right';
  ctx.fillStyle = game.phase === 'player' ? '#7fe8a8' : '#ff7a6e';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('TURN ' + game.turn + ' — ' + (game.phase === 'player' ? 'PLAYER PHASE' : 'ENEMY PHASE'), VIEW_W - 16, 40);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Heroes ' + living(game, 'player').length + '  ·  Foes ' + living(game, 'enemy').length + '  ·  Map ' + (game.mapIndex + 1) + '/3', VIEW_W - 16, 68);
}

function drawTurnOrder(ctx, game) {
  panel(ctx, 8, 100, 176, 360, 'TURN ORDER');
  let y = 140;
  const order = [...living(game, 'player'), ...living(game, 'enemy')];
  for (const u of order) {
    const c = CLASSES[u.cls];
    ctx.fillStyle = u.team === 'player' ? '#2c3a5e' : '#4a2630';
    if (game.selected === u) ctx.fillStyle = '#b85c2e';
    roundRect(ctx, 16, y - 16, 160, 26, 6);
    ctx.fill();
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(30, y - 3, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = u.acted ? '#8a94ad' : '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(u.name, 44, y + 1);
    const nameW = ctx.measureText(u.name).width;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#aeb8cf';
    ctx.fillText(c.label, 44 + nameW + 7, y + 1);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = u.acted ? '#8a94ad' : '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(u.hp + '/' + u.maxHp, 168, y + 1);
    y += 30;
    if (y > 440) break;
  }
  panel(ctx, 8, 472, 176, 186, 'TERRAIN');
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = ['Forest  +20 avoid, +1 DEF', 'Hill  +10 hit, +1 DEF,', '        archer +1 range', 'Fort  +15 avoid, +2 DEF,', '        heals 3 / turn', 'River / Wall  impassable', 'Blue = move range', 'Red frame = attack range'];
  lines.forEach((l, i) => ctx.fillText(l, 20, 506 + i * 18));
}

function drawUnitCard(ctx, game) {
  panel(ctx, 952, 100, 320, 300, 'UNIT');
  const focus = unitAt(game, game.cursor.x, game.cursor.y) || game.selected;
  if (!focus) {
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Select a hero (click, Tab, or 1-5).', 968, 150);
    ctx.fillText('Blue tiles = where they can move.', 968, 176);
    ctx.fillText('Then attack a red-framed foe,', 968, 202);
    ctx.fillText('heal with Mira, or Wait.', 968, 228);
    return;
  }
  const c = CLASSES[focus.cls];
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.arc(992, 150, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(focus.name + ' — ' + c.label, 1024, 146);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = focus.team === 'player' ? '#7fe8a8' : '#ff7a6e';
  ctx.fillText(focus.team === 'player' ? (focus.acted ? 'Has acted this turn' : 'Ready to act') : 'Enemy', 1024, 168);
  ctx.fillStyle = '#10141f';
  ctx.fillRect(968, 184, 288, 16);
  ctx.fillStyle = '#58d368';
  ctx.fillRect(969, 185, 286 * Math.max(0, focus.hp / focus.maxHp), 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('HP ' + focus.hp + ' / ' + focus.maxHp, 974, 197);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cfd6e4';
  ctx.fillText('ATK ' + c.atk + '   DEF ' + c.def + '   MOV ' + c.mov, 968, 230);
  ctx.fillText('RANGE ' + c.minR + '-' + c.maxR + '   CRIT ' + c.crit + '%', 968, 254);
  wrapText(ctx, c.trait, 968, 282, 288, 19, 2);
  const sel = game.selected;
  if (sel && game.hoverTarget && game.hoverTarget.alive && game.hoverTarget.team === 'enemy') {
    const f = forecast(game, sel, game.hoverTarget);
    ctx.fillStyle = '#2c3a5e';
    roundRect(ctx, 968, 308, 288, 78, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd24f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('FORECAST — ' + sel.name + ' → ' + game.hoverTarget.name, 978, 332);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Hit ' + f.first.hit + '%  ·  Damage ' + f.first.dmg + (f.first.ko ? '  ·  KO!' : ''), 978, 354);
    ctx.fillText(f.counter ? 'Counter: ' + f.counter.hit + '% for ' + f.counter.dmg : 'No counterattack', 978, 374);
  } else if (sel && game.pendingMove) {
    ctx.fillStyle = '#ffd24f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(sel.cls === 'cleric' ? 'Click a foe to attack, an ally to heal, or Wait.' : 'Click a red-framed foe to attack, or Wait.', 968, 330);
  }
}

function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
  const words = text.split(' ');
  let line = '';
  let n = 0;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + n * lh);
      n += 1;
      line = '';
      if (n >= maxLines) return;
    }
    line += w + ' ';
  }
  if (line.trim()) ctx.fillText(line.trim(), x, y + n * lh);
}

function drawActions(ctx, game) {
  panel(ctx, 952, 412, 320, 246, 'ACTIONS');
  const inPlayer = game.phase === 'player' && game.screen === 'battle';
  button(ctx, 'wait', 968, 452, 136, 44, 'Wait (Space)', inPlayer && !!game.pendingMove, false);
  button(ctx, 'cancel', 1120, 452, 136, 44, 'Cancel (Esc)', inPlayer && !!game.selected, false);
  button(ctx, 'endturn', 968, 508, 288, 52, 'END TURN  (E)', inPlayer, true);
  button(ctx, 'help', 968, 572, 136, 40, 'Help (H)', true, false);
  button(ctx, 'mute', 1120, 572, 136, 40, game.muted ? 'Unmute (M)' : 'Mute (M)', true, false);
  ctx.fillStyle = '#8a94ad';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Arrows/WASD cursor · Enter confirm', 968, 640);
}

function drawLog(ctx, game) {
  ctx.fillStyle = '#10141f';
  ctx.fillRect(0, 664, VIEW_W, 56);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const last = game.log.slice(-2);
  last.forEach((l, i) => ctx.fillText(l, 16, 686 + i * 20));
}

function drawBanner(ctx, game) {
  if (!game.banner || game.now > game.bannerUntil) return;
  ctx.fillStyle = 'rgba(16,20,31,0.82)';
  ctx.fillRect(300, 320, 680, 84);
  ctx.strokeStyle = '#ffd24f';
  ctx.lineWidth = 2;
  ctx.strokeRect(300, 320, 680, 84);
  ctx.fillStyle = '#ffd24f';
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.banner, 640, 374);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,13,20,0.92)';
  ctx.fillRect(240, 90, 800, 540);
  ctx.strokeStyle = '#ffd24f';
  ctx.strokeRect(240, 90, 800, 540);
  ctx.fillStyle = '#ffd24f';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOW TO PLAY', 280, 140);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui, sans-serif';
  const lines = [
    'Goal: clear all 3 maps. Map 3 ends when Warlord Kaiz falls.',
    'Each hero acts once per turn: move (blue tiles), then attack,',
    'heal (Mira), or Wait. Foes then take their phase.',
    '',
    'Mouse: click hero → click blue tile → click red-framed foe.',
    'Hover a foe to see the damage forecast before you commit.',
    'Keyboard: arrows/WASD move the cursor, Enter confirms,',
    'Tab cycles ready heroes, 1-5 selects a hero, Space waits,',
    'Esc cancels, E ends the turn, H help, M mute.',
    '',
    'Terrain matters: forests hide you, hills steady aim,',
    'forts mend wounds. Magic ignores half of DEF. Archers',
    'cannot shoot point-blank (range 2-3) — guard them with Bram.',
    'A defender who survives and can reach you counterattacks.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 280, 182 + i * 26));
}

function drawTitle(ctx, game) {
  ctx.fillStyle = '#10141f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd24f';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL TACTICS', 640, 150);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('A turn-based tactics campaign in three maps', 640, 192);
  const demo = [
    { cls: 'knight', name: 'Bram', role: 'Knight · shield wall' },
    { cls: 'archer', name: 'Lyra', role: 'Archer · range 2-3' },
    { cls: 'mage', name: 'Soren', role: 'Mage · arcane bolts' },
    { cls: 'cleric', name: 'Mira', role: 'Cleric · mends allies' },
    { cls: 'rogue', name: 'Fen', role: 'Rogue · thornstep crits' },
  ];
  demo.forEach((d, i) => {
    const x = 250 + i * 170;
    drawClassMark(ctx, d, x, 290);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(d.name, x, 345);
    ctx.fillStyle = '#8a94ad';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(d.role, x, 368);
  });
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Move on blue tiles · strike red-framed foes · read the forecast · use forest, hill and fort', 640, 430);
  ctx.fillText('Defeat every raider at Ember Ford, survive the Thornwood, and bring down Warlord Kaiz.', 640, 458);
  button(ctx, 'start', 490, 500, 300, 64, 'START CAMPAIGN', true, true);
  button(ctx, 'help', 540, 580, 200, 48, 'HOW TO PLAY', true, false);
  if (game.help) drawHelp(ctx);
}

function drawEndScreen(ctx, game) {
  ctx.fillStyle = 'rgba(10,13,20,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const won = game.screen === 'victory';
  ctx.fillStyle = won ? '#ffd24f' : '#ff7a6e';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'CAMPAIGN VICTORY!' : 'THE EMBER FALLS…', 640, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(won ? 'Warlord Kaiz is defeated. The ford, the wood and the keep are free.' : 'Your heroes have fallen. Reposition, use terrain, and try again.', 640, 236);
  const s = game.stats;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Turns taken: ' + s.turns + '   ·   Foes defeated: ' + s.kills + '   ·   Heroes lost: ' + s.losses + '   ·   Healing done: ' + s.heals, 640, 290);
  let y = 340;
  for (const u of game.units.filter((x) => x.team === 'player')) {
    ctx.fillStyle = u.alive ? '#7fe8a8' : '#8a94ad';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(u.name + ' (' + CLASSES[u.cls].label + ') — ' + (u.alive ? 'HP ' + u.hp + '/' + u.maxHp : 'fallen') + ' · ' + u.kills + ' defeats', 640, y);
    y += 28;
  }
  button(ctx, 'restart', 490, 520, 300, 60, won ? 'PLAY AGAIN (R)' : 'RETRY CAMPAIGN (R)', true, true);
}

function drawMapClear(ctx, game) {
  ctx.fillStyle = 'rgba(10,13,20,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd24f';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MAP CLEAR!', 640, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(game.map.name + ' is won in ' + game.turn + ' turns.', 640, 258);
  ctx.fillText('Survivors recover 6 HP before the next map.', 640, 290);
  const next = game.mapIndex + 1;
  button(ctx, 'nextmap', 470, 340, 340, 60, 'TO MAP ' + (next + 1) + '  (Enter)', true, true);
}

export function render(ctx, game) {
  BUTTONS.length = 0;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.screen === 'title') {
    drawTitle(ctx, game);
    return;
  }
  ctx.fillStyle = '#10141f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBar(ctx, game);
  drawTurnOrder(ctx, game);
  drawBoard(ctx, game);
  drawUnitCard(ctx, game);
  drawActions(ctx, game);
  drawLog(ctx, game);
  drawBanner(ctx, game);
  if (game.help) drawHelp(ctx);
  if (game.screen === 'mapclear') drawMapClear(ctx, game);
  if (game.screen === 'victory' || game.screen === 'defeat') drawEndScreen(ctx, game);
}
