// enemies.js — every creature of the dark in Kartu Penjaga Rimba.
// One job: enemy definitions and their intents. An intent is what the enemy
// will do on its turn, shown above it before it acts, so the player plans.
// Intent kinds: attack (damage, maybe repeated), block, poison, buff, rest.

import { pick, randInt } from './random.js';

export const INTENT_LABELS = {
  attack: 'Menyerang',
  block: 'Bertahan',
  poison: 'Meracuni',
  buff: 'Menguat',
  sleep: 'Tertidur',
};

/**
 * Enemy fields: id, name, hp, glyph (CSS body class), color, moves — a list
 * of intents the enemy cycles through, each {kind, value, hits, block}.
 * `poison` on a move adds poison to the player as well as damage.
 */
export const ENEMIES = {
  slime: {
    id: 'slime', name: 'Slime Bayangan', hp: 24, body: 'blob', color: '#7d3c98',
    moves: [
      { kind: 'attack', value: 6 },
      { kind: 'attack', value: 4, block: 6 },
      { kind: 'buff', value: 2 },
    ],
  },
  kelelawar: {
    id: 'kelelawar', name: 'Kelelawar Kelam', hp: 18, body: 'bat', color: '#2c3e50',
    moves: [
      { kind: 'attack', value: 3, hits: 2 },
      { kind: 'attack', value: 5 },
      { kind: 'block', value: 8 },
    ],
  },
  serigala: {
    id: 'serigala', name: 'Serigala Kabut', hp: 30, body: 'wolf', color: '#5d6d7e',
    moves: [
      { kind: 'attack', value: 9 },
      { kind: 'attack', value: 6, block: 5 },
      { kind: 'attack', value: 4, hits: 2 },
    ],
  },
  jamur: {
    id: 'jamur', name: 'Jamur Beracun', hp: 26, body: 'shroom', color: '#6c3483',
    moves: [
      { kind: 'poison', value: 5, poison: 3 },
      { kind: 'block', value: 9 },
      { kind: 'attack', value: 7 },
    ],
  },
  golem: {
    id: 'golem', name: 'Golem Lumut', hp: 48, body: 'golem', color: '#1e8449', elite: true,
    moves: [
      { kind: 'attack', value: 11 },
      { kind: 'block', value: 12 },
      { kind: 'attack', value: 7, hits: 2 },
      { kind: 'buff', value: 3 },
    ],
  },
  raja: {
    id: 'raja', name: 'Raja Kegelapan', hp: 72, body: 'king', color: '#922b21', boss: true,
    moves: [
      { kind: 'attack', value: 12 },
      { kind: 'poison', value: 8, poison: 4 },
      { kind: 'attack', value: 6, block: 12 },
      { kind: 'attack', value: 14 },
    ],
  },
};

/** Which enemies can appear in a normal battle on each floor band. */
export const FLOOR_TABLE = [
  { maxFloor: 2, pool: ['slime', 'kelelawar'] },
  { maxFloor: 5, pool: ['slime', 'kelelawar', 'serigala', 'jamur'] },
  { maxFloor: 8, pool: ['serigala', 'jamur', 'slime', 'kelelawar'] },
];

function poolForFloor(floor) {
  for (const band of FLOOR_TABLE) {
    if (floor <= band.maxFloor) return band.pool;
  }
  return FLOOR_TABLE[FLOOR_TABLE.length - 1].pool;
}

/** A fresh enemy instance with full HP, no intent yet, no poison. */
export function makeEnemy(id) {
  const def = ENEMIES[id];
  return {
    id, name: def.name, body: def.body, color: def.color,
    hp: def.hp, maxHp: def.hp, block: 0, poison: 0, strength: 0,
    intent: null, moveIndex: 0, elite: !!def.elite, boss: !!def.boss, dead: false,
  };
}

/** Roll the enemy's next intent from its move list (cycles, never repeats). */
export function rollIntent(rand, enemy) {
  const def = ENEMIES[enemy.id];
  let index = Math.floor(rand() * def.moves.length);
  if (def.moves.length > 1 && index === enemy.moveIndex) {
    index = (index + 1) % def.moves.length;
  }
  enemy.moveIndex = index;
  const move = def.moves[index];
  enemy.intent = { ...move };
  return enemy.intent;
}

/** Build the enemy group for a battle node: 1 foe early, 2 later. */
export function makeEncounter(rand, floor, kind) {
  if (kind === 'boss') return [makeEnemy('raja')];
  if (kind === 'elite') return [makeEnemy('golem')];
  const pool = poolForFloor(floor);
  const first = makeEnemy(pick(rand, pool));
  if (floor >= 4 && rand() < 0.6) {
    let second = makeEnemy(pick(rand, pool));
    if (second.id === first.id) second = makeEnemy(pick(rand, pool.filter((id) => id !== first.id)));
    return [first, second];
  }
  return [first];
}

/** Small random HP jitter so two runs never feel identical. */
export function jitterHp(rand, enemy) {
  const extra = randInt(rand, 0, 4);
  enemy.hp += extra;
  enemy.maxHp += extra;
  return enemy;
}
