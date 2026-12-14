// Emberfall Tactics — game state: campaign progress, units, phases and the seeded RNG.

import { CLASSES, HEROES } from './config.js';
import { MAPS } from './maps.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function next() {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let unitSeq = 0;

export function makeUnit(spec, team, x, y) {
  const c = CLASSES[spec.cls];
  unitSeq += 1;
  return {
    uid: unitSeq,
    id: spec.id || spec.name.toLowerCase(),
    name: spec.name,
    cls: spec.cls,
    team,
    x,
    y,
    hp: c.hp,
    maxHp: c.hp,
    acted: false,
    moved: false,
    alive: true,
    kills: 0,
  };
}

export function createGame(seed) {
  return {
    seed,
    rng: makeRng(seed),
    screen: 'title',
    mapIndex: 0,
    map: null,
    units: [],
    turn: 1,
    phase: 'player',
    selected: null,
    cursor: { x: 1, y: 4 },
    reachable: new Map(),
    pendingMove: null,
    hoverTarget: null,
    banner: null,
    bannerUntil: 0,
    log: [],
    floats: [],
    enemyQueue: [],
    enemyTimer: 0,
    help: false,
    muted: false,
    stats: { kills: 0, losses: 0, turns: 0, heals: 0 },
    now: 0,
    anim: null,
  };
}

export function loadMap(game, index, keepHp) {
  const map = MAPS[index];
  game.mapIndex = index;
  game.map = map;
  game.turn = 1;
  game.phase = 'player';
  game.selected = null;
  game.pendingMove = null;
  game.hoverTarget = null;
  game.reachable = new Map();
  game.enemyQueue = [];
  game.anim = null;
  const prior = new Map(game.units.filter((u) => u.team === 'player').map((u) => [u.id, u]));
  game.units = [];
  HEROES.forEach((h, i) => {
    const [x, y] = map.heroes[i];
    const u = makeUnit(h, 'player', x, y);
    if (keepHp && prior.has(h.id)) {
      const old = prior.get(h.id);
      u.hp = Math.min(u.maxHp, Math.max(1, old.hp) + 6);
      u.kills = old.kills;
    }
    game.units.push(u);
  });
  for (const f of map.foes) game.units.push(makeUnit(f, 'enemy', f.x, f.y));
  game.cursor = { x: map.heroes[0][0], y: map.heroes[0][1] };
  game.screen = 'battle';
  pushLog(game, map.name + ' — ' + map.objective + '.');
  showBanner(game, map.name, 1600);
}

export function pushLog(game, text) {
  game.log.push(text);
  if (game.log.length > 40) game.log.shift();
}

export function showBanner(game, text, ms) {
  game.banner = text;
  game.bannerUntil = game.now + ms;
}

export function unitAt(game, x, y) {
  return game.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function living(game, team) {
  return game.units.filter((u) => u.alive && u.team === team);
}

export function readyHeroes(game) {
  return living(game, 'player').filter((u) => !u.acted);
}
