// Emberfall Tactics — shared constants: board geometry, terrain and unit classes.

export const COLS = 12;
export const ROWS = 9;
export const TILE = 62;
export const BOARD_X = 196;
export const BOARD_Y = 100;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const TERRAIN = {
  '.': { name: 'Plain', cost: 1, avoid: 0, def: 0, passable: true },
  F: { name: 'Forest', cost: 2, avoid: 20, def: 1, passable: true },
  H: { name: 'Hill', cost: 2, avoid: 10, def: 1, passable: true, highGround: true },
  '+': { name: 'Fort', cost: 1, avoid: 15, def: 2, passable: true, heals: 3 },
  '#': { name: 'Wall', cost: 99, avoid: 0, def: 0, passable: false },
  '~': { name: 'River', cost: 99, avoid: 0, def: 0, passable: false },
};

export const CLASSES = {
  knight: { label: 'Knight', hp: 28, atk: 9, def: 5, mov: 4, minR: 1, maxR: 1, crit: 5, magic: false, color: '#4f83cc', trait: 'Shieldwall: adjacent allies +2 DEF' },
  archer: { label: 'Archer', hp: 20, atk: 8, def: 2, mov: 5, minR: 2, maxR: 3, crit: 10, magic: false, color: '#58b368', trait: 'Longbow: +1 range on a hill' },
  mage: { label: 'Mage', hp: 18, atk: 11, def: 1, mov: 4, minR: 1, maxR: 2, crit: 5, magic: true, color: '#9b6dd6', trait: 'Arcane: ignores half DEF and terrain avoid' },
  cleric: { label: 'Cleric', hp: 19, atk: 5, def: 2, mov: 5, minR: 1, maxR: 2, crit: 0, magic: true, color: '#e8c85a', trait: 'Mend: heal an ally for 8 HP instead of attacking', healer: true },
  rogue: { label: 'Rogue', hp: 21, atk: 8, def: 2, mov: 6, minR: 1, maxR: 1, crit: 25, magic: false, color: '#d67f4f', trait: 'Thornstep: forests cost 1, double forest avoid' },
  brute: { label: 'Brute', hp: 24, atk: 8, def: 3, mov: 3, minR: 1, maxR: 1, crit: 5, magic: false, color: '#b84a4a', trait: 'Heavy club, slow feet' },
  stalker: { label: 'Stalker', hp: 16, atk: 8, def: 1, mov: 6, minR: 1, maxR: 1, crit: 20, magic: false, color: '#8a4a6e', trait: 'Fast, strikes for crits' },
  hexer: { label: 'Hexer', hp: 15, atk: 9, def: 0, mov: 4, minR: 1, maxR: 2, crit: 5, magic: true, color: '#6e4ab8', trait: 'Hex bolts ignore half DEF' },
  wraith: { label: 'Wraith', hp: 14, atk: 9, def: 0, mov: 5, minR: 1, maxR: 1, crit: 10, magic: true, color: '#5ab8b0', trait: 'Drifts over river and forest, +15 avoid', flying: true },
  warlord: { label: 'Warlord', hp: 36, atk: 11, def: 5, mov: 4, minR: 1, maxR: 2, crit: 10, magic: false, color: '#d63c3c', trait: 'Enrage: +3 ATK below half HP', boss: true },
};

export const HEROES = [
  { id: 'bram', name: 'Bram', cls: 'knight' },
  { id: 'lyra', name: 'Lyra', cls: 'archer' },
  { id: 'soren', name: 'Soren', cls: 'mage' },
  { id: 'mira', name: 'Mira', cls: 'cleric' },
  { id: 'fen', name: 'Fen', cls: 'rogue' },
];

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return TERRAIN['#'];
  return TERRAIN[map.grid[y][x]] || TERRAIN['.'];
}

export function tileKey(x, y) {
  return x + ',' + y;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}
