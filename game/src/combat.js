// Emberfall Tactics — movement ranges, damage forecasts and combat resolution.

import { CLASSES, COLS, ROWS, manhattan, terrainAt, tileKey } from './config.js';
import { living, pushLog, unitAt } from './state.js';

export function moveCost(unit, map, x, y) {
  const c = CLASSES[unit.cls];
  if (c.flying && map.grid[y][x] === '~') return 1;
  const t = terrainAt(map, x, y);
  if (!t.passable) return 99;
  if (c.flying) return 1;
  if (unit.cls === 'rogue' && map.grid[y][x] === 'F') return 1;
  return t.cost;
}

export function reachableTiles(game, unit) {
  const out = new Map();
  const budget = CLASSES[unit.cls].mov;
  const dist = new Map([[tileKey(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const cur = queue.shift();
    if (cur.d > dist.get(tileKey(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const occ = unitAt(game, nx, ny);
      if (occ && occ.team !== unit.team) continue;
      const nd = cur.d + moveCost(unit, game.map, nx, ny);
      if (nd > budget) continue;
      const k = tileKey(nx, ny);
      if (dist.has(k) && dist.get(k) <= nd) continue;
      dist.set(k, nd);
      prev.set(k, tileKey(cur.x, cur.y));
      queue.push({ x: nx, y: ny, d: nd });
    }
  }
  for (const [k, d] of dist) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(game, x, y);
    if (occ && occ !== unit) continue;
    out.set(k, { x, y, cost: d, path: pathTo(prev, unit, x, y) });
  }
  return out;
}

function pathTo(prev, unit, x, y) {
  const path = [];
  let k = tileKey(x, y);
  const start = tileKey(unit.x, unit.y);
  while (k !== start && prev.has(k)) {
    const [px, py] = k.split(',').map(Number);
    path.unshift({ x: px, y: py });
    k = prev.get(k);
  }
  return path;
}

export function rangeOf(unit, map) {
  const c = CLASSES[unit.cls];
  let maxR = c.maxR;
  if (unit.cls === 'archer' && map && map.grid[unit.y][unit.x] === 'H') maxR += 1;
  return { min: c.minR, max: maxR };
}

export function inRange(attacker, defender, map) {
  const r = rangeOf(attacker, map);
  const d = manhattan(attacker, defender);
  return d >= r.min && d <= r.max;
}

export function attackTilesFrom(game, unit, x, y) {
  const probe = { ...unit, x, y };
  const r = rangeOf(probe, game.map);
  const tiles = [];
  for (let dy = -r.max; dy <= r.max; dy++) {
    for (let dx = -r.max; dx <= r.max; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d < r.min || d > r.max) continue;
      const tx = x + dx;
      const ty = y + dy;
      if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) continue;
      tiles.push({ x: tx, y: ty });
    }
  }
  return tiles;
}

function shieldwallBonus(game, defender) {
  if (defender.team !== 'player') return 0;
  const near = living(game, 'player').some((u) => u.cls === 'knight' && u !== defender && manhattan(u, defender) === 1);
  return near ? 2 : 0;
}

export function strikeStats(game, attacker, defender) {
  const ac = CLASSES[attacker.cls];
  const dc = CLASSES[defender.cls];
  const dTile = terrainAt(game.map, defender.x, defender.y);
  const aTile = terrainAt(game.map, attacker.x, attacker.y);
  let atk = ac.atk;
  if (attacker.cls === 'warlord' && attacker.hp <= attacker.maxHp / 2) atk += 3;
  let def = dc.def + dTile.def + shieldwallBonus(game, defender);
  if (ac.magic) def = Math.floor(def / 2);
  const dmg = Math.max(1, atk - def);
  let avoid = dTile.avoid;
  if (defender.cls === 'rogue' && game.map.grid[defender.y][defender.x] === 'F') avoid *= 2;
  if (dc.flying) avoid += 15;
  if (ac.magic) avoid = Math.floor(avoid / 2);
  let hit = 88 - avoid + (aTile.highGround ? 10 : 0);
  hit = Math.max(35, Math.min(100, hit));
  return { dmg, hit, crit: ac.crit, ko: dmg >= defender.hp };
}

export function forecast(game, attacker, defender) {
  const first = strikeStats(game, attacker, defender);
  let counter = null;
  if (!first.ko && inRange(defender, attacker, game.map)) counter = strikeStats(game, defender, attacker);
  return { first, counter };
}

function addFloat(game, unit, text, color) {
  game.floats.push({ x: unit.x, y: unit.y, text, color, born: game.now, ttl: 1100 });
}

export function resolveStrike(game, attacker, defender, audio) {
  const s = strikeStats(game, attacker, defender);
  const roll = Math.floor(game.rng() * 100);
  if (roll >= s.hit) {
    addFloat(game, defender, 'MISS', '#cfd6e4');
    pushLog(game, attacker.name + ' attacks ' + defender.name + ' — missed (' + s.hit + '% to hit, rolled ' + roll + ').');
    if (audio) audio.miss();
    return { hit: false, dmg: 0, killed: false };
  }
  const crit = Math.floor(game.rng() * 100) < s.crit;
  const dmg = crit ? Math.floor(s.dmg * 1.5) + 2 : s.dmg;
  defender.hp -= dmg;
  addFloat(game, defender, (crit ? 'CRIT ' : '') + '-' + dmg, crit ? '#ffd24f' : '#ff7a6e');
  pushLog(game, attacker.name + ' hits ' + defender.name + ' for ' + dmg + (crit ? ' (critical!)' : '') + '. ' + defender.name + ' HP ' + Math.max(0, defender.hp) + '/' + defender.maxHp + '.');
  if (audio) audio.hit(crit);
  let killed = false;
  if (defender.hp <= 0) {
    defender.hp = 0;
    defender.alive = false;
    killed = true;
    attacker.kills += 1;
    if (attacker.team === 'player') game.stats.kills += 1;
    if (defender.team === 'player') game.stats.losses += 1;
    pushLog(game, defender.name + ' falls!');
    if (audio) audio.fall();
  }
  return { hit: true, dmg, killed };
}

export function resolveAttack(game, attacker, defender, audio) {
  const first = resolveStrike(game, attacker, defender, audio);
  if (!first.killed && defender.alive && inRange(defender, attacker, game.map)) {
    pushLog(game, defender.name + ' counterattacks!');
    resolveStrike(game, defender, attacker, audio);
  }
  return first;
}

export function resolveHeal(game, healer, ally, audio) {
  const amount = Math.min(8, ally.maxHp - ally.hp);
  ally.hp += amount;
  game.stats.heals += amount;
  addFloat(game, ally, '+' + amount, '#7fe8a8');
  pushLog(game, healer.name + ' mends ' + ally.name + ' for ' + amount + ' HP.');
  if (audio) audio.heal();
  return amount;
}

export function checkBattleEnd(game) {
  const heroes = living(game, 'player');
  const foes = living(game, 'enemy');
  if (heroes.length === 0) return 'defeat';
  if (game.map.winWhen === 'boss') {
    const bossAlive = foes.some((u) => CLASSES[u.cls].boss);
    if (!bossAlive) return 'victory';
  } else if (foes.length === 0) return 'victory';
  return null;
}

export function applyFortHealing(game, team) {
  for (const u of living(game, team)) {
    const t = terrainAt(game.map, u.x, u.y);
    if (t.heals && u.hp < u.maxHp) {
      const amount = Math.min(t.heals, u.maxHp - u.hp);
      u.hp += amount;
      pushLog(game, u.name + ' rests on the fort (+' + amount + ' HP).');
    }
  }
}
