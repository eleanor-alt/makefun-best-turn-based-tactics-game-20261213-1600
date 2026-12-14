// Emberfall Tactics — entry point: phase machine, action handling and the render loop.

import { makeAudio } from './audio.js';
import { executeEnemyStep } from './ai.js';
import { applyFortHealing, checkBattleEnd, inRange, reachableTiles, resolveAttack, resolveHeal } from './combat.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { createGame, living, loadMap, pushLog, readyHeroes, showBanner, unitAt } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261214;
const game = createGame(seed);
const audio = makeAudio();
let preMove = null;

function selectUnit(u) {
  game.selected = u;
  game.pendingMove = false;
  preMove = null;
  game.reachable = reachableTiles(game, u);
  game.cursor = { x: u.x, y: u.y };
  game.hoverTarget = null;
  audio.select();
}

function clearSelection() {
  game.selected = null;
  game.pendingMove = false;
  game.hoverTarget = null;
  game.reachable = new Map();
  preMove = null;
}

function finishAction() {
  if (game.selected) game.selected.acted = true;
  clearSelection();
  if (afterAction()) return;
  if (readyHeroes(game).length === 0) endPlayerTurn();
}

function afterAction() {
  const end = checkBattleEnd(game);
  if (!end) return false;
  if (end === 'defeat') {
    game.screen = 'defeat';
    audio.defeat();
    pushLog(game, 'All heroes have fallen.');
  } else if (game.mapIndex >= 2) {
    game.screen = 'victory';
    audio.victory();
    pushLog(game, 'Warlord Kaiz falls — campaign victory!');
  } else {
    game.screen = 'mapclear';
    audio.victory();
    pushLog(game, game.map.name + ' cleared!');
  }
  return true;
}

function endPlayerTurn() {
  if (game.phase !== 'player' || game.screen !== 'battle') return;
  clearSelection();
  game.phase = 'enemy';
  game.stats.turns += 1;
  applyFortHealing(game, 'enemy');
  game.enemyQueue = living(game, 'enemy');
  game.enemyTimer = game.now + 650;
  showBanner(game, 'ENEMY PHASE', 900);
  audio.turn();
  pushLog(game, 'Enemy phase — turn ' + game.turn + '.');
}

function beginPlayerTurn() {
  game.turn += 1;
  game.phase = 'player';
  for (const u of game.units) {
    u.acted = false;
    u.moved = false;
  }
  applyFortHealing(game, 'player');
  showBanner(game, 'TURN ' + game.turn + ' — PLAYER PHASE', 1100);
  audio.turn();
  pushLog(game, 'Turn ' + game.turn + ': your move.');
  const ready = readyHeroes(game);
  if (ready.length) game.cursor = { x: ready[0].x, y: ready[0].y };
}

function doMove(u, x, y) {
  preMove = { x: u.x, y: u.y };
  const from = { x: u.x, y: u.y };
  u.x = x;
  u.y = y;
  u.moved = true;
  game.pendingMove = true;
  game.cursor = { x, y };
  game.anim = { uid: u.uid, fromX: from.x, fromY: from.y, toX: x, toY: y, start: game.now, dur: 240 };
  audio.step();
}

function tileAction(x, y) {
  game.cursor = { x, y };
  if (game.screen !== 'battle' || game.phase !== 'player') return;
  const occ = unitAt(game, x, y);
  const sel = game.selected;
  if (sel && game.pendingMove) {
    if (occ && occ.team === 'enemy' && inRange(sel, occ, game.map)) {
      resolveAttack(game, sel, occ, audio);
      finishAction();
      return;
    }
    if (occ && occ.team === 'player' && sel.cls === 'cleric' && occ !== sel && Math.abs(sel.x - occ.x) + Math.abs(sel.y - occ.y) <= 2 && occ.hp < occ.maxHp) {
      resolveHeal(game, sel, occ, audio);
      finishAction();
      return;
    }
    if (occ === sel) {
      pushLog(game, sel.name + ' waits.');
      finishAction();
      return;
    }
    updateHover(x, y);
    return;
  }
  if (sel && game.reachable.has(x + ',' + y)) {
    if (x === sel.x && y === sel.y) {
      preMove = { x: sel.x, y: sel.y };
      sel.moved = true;
      game.pendingMove = true;
      audio.select();
    } else {
      doMove(sel, x, y);
    }
    updateHover(x, y);
    return;
  }
  if (occ && occ.team === 'player' && !occ.acted) {
    selectUnit(occ);
    return;
  }
  if (occ && occ.team === 'enemy') updateHover(x, y);
}

function updateHover(x, y) {
  game.cursor = { x, y };
  const sel = game.selected;
  const occ = unitAt(game, x, y);
  if (sel && occ && occ.team === 'enemy' && occ.alive) {
    if (game.pendingMove && inRange(sel, occ, game.map)) {
      game.hoverTarget = occ;
      return;
    }
    if (!sel.moved && inRange(sel, occ, game.map)) {
      game.hoverTarget = occ;
      return;
    }
  }
  game.hoverTarget = null;
}

function cancelAction() {
  const sel = game.selected;
  if (sel && game.pendingMove && preMove) {
    sel.x = preMove.x;
    sel.y = preMove.y;
    sel.moved = false;
    game.pendingMove = false;
    game.reachable = reachableTiles(game, sel);
    game.cursor = { x: sel.x, y: sel.y };
    preMove = null;
    audio.select();
    return;
  }
  clearSelection();
}

function waitAction() {
  const sel = game.selected;
  if (!sel || game.phase !== 'player') return;
  if (!game.pendingMove) {
    preMove = { x: sel.x, y: sel.y };
    sel.moved = true;
    game.pendingMove = true;
    audio.select();
    return;
  }
  pushLog(game, sel.name + ' waits.');
  finishAction();
}

function cycleHero() {
  const ready = readyHeroes(game);
  if (!ready.length) return;
  const idx = game.selected ? ready.indexOf(game.selected) : -1;
  selectUnit(ready[(idx + 1) % ready.length]);
}

function startCampaign() {
  game.stats = { kills: 0, losses: 0, turns: 0, heals: 0 };
  game.log = [];
  loadMap(game, 0, false);
  audio.turn();
}

function buttonAction(id) {
  if (id === 'start') startCampaign();
  else if (id === 'restart') startCampaign();
  else if (id === 'nextmap') loadMap(game, game.mapIndex + 1, true);
  else if (id === 'endturn') endPlayerTurn();
  else if (id === 'wait') waitAction();
  else if (id === 'cancel') cancelAction();
  else if (id === 'help') game.help = !game.help;
  else if (id === 'mute') game.muted = audio.toggleMute();
}

function keyAction(k) {
  if (k === 'h' || k === 'H') {
    game.help = !game.help;
    return;
  }
  if (k === 'm' || k === 'M') {
    game.muted = audio.toggleMute();
    return;
  }
  if (game.screen === 'title') {
    if (k === 'Enter' || k === ' ') startCampaign();
    return;
  }
  if (game.screen === 'mapclear') {
    if (k === 'Enter' || k === ' ') loadMap(game, game.mapIndex + 1, true);
    return;
  }
  if (game.screen === 'victory' || game.screen === 'defeat') {
    if (k === 'r' || k === 'R' || k === 'Enter') startCampaign();
    return;
  }
  if (game.screen !== 'battle') return;
  const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };
  if (dirs[k]) {
    const [dx, dy] = dirs[k];
    const nx = Math.max(0, Math.min(11, game.cursor.x + dx));
    const ny = Math.max(0, Math.min(8, game.cursor.y + dy));
    updateHover(nx, ny);
    return;
  }
  if (k === 'Enter') tileAction(game.cursor.x, game.cursor.y);
  else if (k === ' ') waitAction();
  else if (k === 'Escape') cancelAction();
  else if (k === 'Tab') cycleHero();
  else if (k === 'e' || k === 'E') endPlayerTurn();
  else if (['1', '2', '3', '4', '5'].includes(k)) {
    const heroes = living(game, 'player');
    const u = heroes[Number(k) - 1];
    if (u && !u.acted && game.phase === 'player') selectUnit(u);
  }
}

attachInput(canvas, {
  hover: (x, y) => {
    if (game.screen === 'battle') updateHover(x, y);
  },
  tile: tileAction,
  button: buttonAction,
  key: keyAction,
});

const shot = params.get('shot');
if (shot) applyShot(game, shot);

function frame(now) {
  game.now = now;
  game.floats = game.floats.filter((f) => now - f.born <= f.ttl);
  if (game.screen === 'battle' && game.phase === 'enemy' && now >= game.enemyTimer) {
    const foe = game.enemyQueue.shift();
    if (foe) {
      executeEnemyStep(game, foe, audio);
      game.enemyTimer = now + 700;
      if (afterAction()) {
        render(ctx, game);
        requestAnimationFrame(frame);
        return;
      }
    } else {
      beginPlayerTurn();
    }
  }
  render(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
