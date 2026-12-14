// Emberfall Tactics — enemy AI: pick the best reachable attack, else advance on the nearest hero.

import { manhattan, terrainAt } from './config.js';
import { attackTilesFrom, reachableTiles, resolveAttack, strikeStats } from './combat.js';
import { living, pushLog, unitAt } from './state.js';

function scoreAttack(game, foe, hero, fromX, fromY) {
  const probe = { ...foe, x: fromX, y: fromY };
  const s = strikeStats(game, probe, hero);
  let score = s.dmg * (s.hit / 100) + (s.ko ? 40 : 0);
  if (hero.cls === 'cleric') score += 6;
  if (hero.cls === 'mage' || hero.cls === 'archer') score += 3;
  score += terrainAt(game.map, fromX, fromY).avoid / 10;
  return score;
}

export function planEnemyMove(game, foe) {
  const heroes = living(game, 'player');
  if (!heroes.length) return null;
  const reach = reachableTiles(game, foe);
  let best = null;
  for (const tile of reach.values()) {
    const targets = attackTilesFrom(game, foe, tile.x, tile.y);
    for (const t of targets) {
      const hero = unitAt(game, t.x, t.y);
      if (!hero || hero.team !== 'player') continue;
      const score = scoreAttack(game, foe, hero, tile.x, tile.y) - tile.cost * 0.05;
      if (!best || score > best.score) best = { moveTo: tile, target: hero, score };
    }
  }
  if (best) return best;
  let nearest = heroes[0];
  for (const h of heroes) if (manhattan(foe, h) < manhattan(foe, nearest)) nearest = h;
  let bestTile = { x: foe.x, y: foe.y, cost: 0, path: [] };
  let bestDist = manhattan(foe, nearest);
  for (const tile of reach.values()) {
    const d = manhattan(tile, nearest) - terrainAt(game.map, tile.x, tile.y).avoid / 40;
    if (d < bestDist) {
      bestDist = d;
      bestTile = tile;
    }
  }
  return { moveTo: bestTile, target: null, score: 0 };
}

export function executeEnemyStep(game, foe, audio) {
  if (!foe.alive) return;
  const plan = planEnemyMove(game, foe);
  if (!plan) return;
  const from = { x: foe.x, y: foe.y };
  foe.x = plan.moveTo.x;
  foe.y = plan.moveTo.y;
  foe.moved = true;
  if (from.x !== foe.x || from.y !== foe.y) {
    game.anim = { uid: foe.uid, fromX: from.x, fromY: from.y, toX: foe.x, toY: foe.y, start: game.now, dur: 260 };
    if (audio) audio.step();
  }
  if (plan.target && plan.target.alive) {
    pushLog(game, foe.name + ' (' + foe.cls + ') strikes at ' + plan.target.name + '.');
    resolveAttack(game, foe, plan.target, audio);
  } else {
    pushLog(game, foe.name + ' advances.');
  }
  foe.acted = true;
}
