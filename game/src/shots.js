// Emberfall Tactics — deterministic screenshot presets (?shot=start|cover|boss|victory).

import { reachableTiles } from './combat.js';
import { loadMap, pushLog } from './state.js';

function place(game, name, x, y, hp) {
  const u = game.units.find((v) => v.name === name);
  if (!u) return null;
  u.x = x;
  u.y = y;
  if (hp !== undefined) u.hp = hp;
  return u;
}

function selectPending(game, name, targetName) {
  const u = game.units.find((v) => v.name === name);
  game.selected = u;
  u.moved = true;
  game.pendingMove = true;
  game.reachable = reachableTiles(game, u);
  game.cursor = { x: u.x, y: u.y };
  if (targetName) {
    const t = game.units.find((v) => v.name === targetName);
    game.hoverTarget = t;
    game.cursor = { x: t.x, y: t.y };
  }
  return u;
}

export function applyShot(game, shot) {
  game.now = 1000;
  if (shot === 'start') {
    loadMap(game, 0, false);
    const bram = game.units.find((v) => v.name === 'Bram');
    game.selected = bram;
    game.reachable = reachableTiles(game, bram);
    game.cursor = { x: 4, y: 4 };
    pushLog(game, 'Bram selected — blue tiles show his move range. The bridge at the ford is the way across.');
  } else if (shot === 'cover') {
    loadMap(game, 1, false);
    game.turn = 4;
    game.stats.turns = 3;
    place(game, 'Bram', 4, 4, 19);
    place(game, 'Lyra', 2, 5, 18);
    place(game, 'Soren', 3, 6, 12);
    place(game, 'Mira', 3, 4, 17);
    place(game, 'Fen', 5, 3, 15);
    place(game, 'Bramm', 6, 4, 13);
    place(game, 'Ilsa', 5, 5, 15);
    place(game, 'Nyx', 7, 2, 9);
    place(game, 'Pale', 7, 6, 14);
    game.units.find((v) => v.name === 'Bram').acted = true;
    game.units.find((v) => v.name === 'Fen').acted = true;
    selectPending(game, 'Lyra', 'Ilsa');
    game.floats.push({ x: 6, y: 4, text: '-7', color: '#ff7a6e', born: 1000, ttl: 60000 });
    pushLog(game, 'Fen crits Nyx for 9! Nyx HP 9/16.');
    pushLog(game, 'Lyra on the hill: longbow range 2-4. Forecast shows her shot at Ilsa — click to loose.');
  } else if (shot === 'boss') {
    loadMap(game, 2, false);
    game.turn = 6;
    game.stats.turns = 5;
    place(game, 'Bram', 7, 4, 14);
    place(game, 'Lyra', 6, 2, 11);
    place(game, 'Soren', 9, 3, 16);
    place(game, 'Mira', 2, 4, 17);
    place(game, 'Fen', 7, 6, 8);
    place(game, 'Kaiz', 10, 4, 15);
    place(game, 'Harg', 8, 5, 10);
    place(game, 'Selka', 9, 1, 15);
    game.units.find((v) => v.name === 'Mira').acted = true;
    selectPending(game, 'Soren', 'Kaiz');
    game.floats.push({ x: 10, y: 4, text: 'ENRAGED', color: '#ffd24f', born: 1000, ttl: 60000 });
    pushLog(game, 'Kaiz is below half HP — Enrage: +3 ATK. Finish him before his phase!');
    pushLog(game, 'Soren readies an arcane bolt. Magic ignores half of Kaiz\u2019s DEF.');
  } else if (shot === 'victory') {
    loadMap(game, 2, false);
    game.turn = 8;
    game.stats = { kills: 17, losses: 0, turns: 21, heals: 14 };
    place(game, 'Bram', 9, 4, 12);
    place(game, 'Lyra', 7, 3, 9);
    place(game, 'Soren', 8, 3, 16);
    place(game, 'Mira', 6, 4, 17);
    place(game, 'Fen', 9, 5, 6);
    const kaiz = place(game, 'Kaiz', 10, 4, 0);
    kaiz.alive = false;
    for (const n of ['Harg', 'Selka', 'Mourn', 'Jex', 'Udo']) {
      const u = game.units.find((v) => v.name === n);
      u.hp = 0;
      u.alive = false;
    }
    game.units.find((v) => v.name === 'Bram').kills = 5;
    game.units.find((v) => v.name === 'Lyra').kills = 4;
    game.units.find((v) => v.name === 'Soren').kills = 4;
    game.units.find((v) => v.name === 'Fen').kills = 3;
    game.units.find((v) => v.name === 'Mira').kills = 1;
    game.screen = 'victory';
  }
  game.banner = null;
  game.bannerUntil = 0;
}
