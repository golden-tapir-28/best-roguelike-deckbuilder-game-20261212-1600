// shots.js — deterministic screenshot scenes for Kartu Penjaga Rimba.
// One job: stage the game for ?shot=cover|play|map|win so a headless
// browser captures the same frame every time. Each scene builds a real
// game state through the same rules a player would meet: a seeded run,
// a real map, real combat with intents showing, a real hand and energy.
// Seed 7 everywhere, so the four frames are reproducible.

import { mulberry32 } from './random.js';
import { SCREEN_COMBAT, SCREEN_MAP, SCREEN_VICTORY } from './game.js';
import { makeEnemy, rollIntent } from './enemies.js';
import { findRoom } from './map.js';

const SHOT_SEED = 7;

function newSeededRun(game) {
  game.startRun(SHOT_SEED);
  game.rand = mulberry32(SHOT_SEED);
}

/** Combat in mid-fight: 2 enemies with intents, a full hand, energy 3. */
function stageCover(game) {
  newSeededRun(game);
  game.floor = 3;
  game.hp = 52;
  game.gold = 45;
  game.deck = ['tebas', 'tebas', 'tebas', 'perisai', 'perisai', 'jamur', 'panah', 'ganda', 'akar', 'duri', 'kulit', 'angin', 'tebas', 'perisai'];
  const wolf = makeEnemy('serigala');
  wolf.hp = 18;
  const bat = makeEnemy('kelelawar');
  bat.hp = 12;
  bat.block = 4;
  game.enemies = [wolf, bat];
  wolf.intent = { kind: 'attack', value: 9 };
  bat.intent = { kind: 'attack', value: 3, hits: 2 };
  game.drawPile = ['tebas', 'perisai', 'jamur', 'ganda', 'akar', 'duri', 'kulit', 'angin', 'panah'];
  game.discardPile = ['tebas', 'perisai', 'jamur'];
  game.hand = ['tebas', 'ganda', 'perisai', 'akar', 'panah'];
  game.energy = 3;
  game.energyMax = 3;
  game.turn = 3;
  game.block = 6;
  game.selectedEnemy = 0;
  game.screen = SCREEN_COMBAT;
  game.say('Serigala Kabut mengaum! Niatnya: serang 9.');
  game.floaters = [{ text: '-6', kind: 'damage', side: 'enemy', id: 's1' }];
}

/** Elite fight, deeper in: poison ticking, block up, energy spent. */
function stagePlay(game) {
  newSeededRun(game);
  game.floor = 6;
  game.hp = 38;
  game.gold = 112;
  game.deck = ['tebas', 'tebas', 'ganda', 'duri', 'badai', 'perisai', 'kulit', 'akar', 'jamur', 'fajar', 'angin', 'kuat', 'jebakan', 'hujan', 'panah', 'api'];
  const golem = makeEnemy('golem');
  golem.hp = 30;
  golem.poison = 3;
  golem.strength = 0;
  game.enemies = [golem];
  golem.intent = { kind: 'attack', value: 11 };
  game.drawPile = ['tebas', 'badai', 'kulit', 'fajar', 'hujan', 'api', 'duri'];
  game.discardPile = ['tebas', 'perisai', 'ganda', 'angin'];
  game.hand = ['badai', 'duri', 'kulit', 'fajar', 'hujan'];
  game.energy = 2;
  game.energyMax = 3;
  game.turn = 5;
  game.block = 9;
  game.strength = 2;
  game.thorns = 4;
  game.selectedEnemy = 0;
  game.screen = SCREEN_COMBAT;
  game.say('Racun 3 menggerogoti Golem Lumut.');
  game.floaters = [
    { text: 'Racun -3', kind: 'poison', side: 'enemy', id: 's2' },
    { text: '+9 Block', kind: 'block', side: 'player', id: 's3' },
  ];
}

/** The map mid-run: floors 1-4 cleared, the road ahead branching, boss at top. */
function stageMap(game) {
  newSeededRun(game);
  game.floor = 5;
  game.hp = 44;
  game.gold = 87;
  game.deck = ['tebas', 'tebas', 'tebas', 'perisai', 'perisai', 'jamur', 'panah', 'ganda', 'akar', 'duri', 'kulit', 'angin'];
  // Clear floors 1-4 along the leftmost road and open floor 5.
  let current = game.map.floors[0][0];
  for (let f = 0; f < 4; f += 1) {
    const floor = game.map.floors[f];
    const room = floor.includes(current) ? current : floor[0];
    room.cleared = true;
    room.available = false;
    const nextId = room.next[0];
    current = findRoom(game.map, nextId);
    if (current) current.available = true;
  }
  game.map.currentFloor = 5;
  game.screen = SCREEN_MAP;
  game.say('Empat lantai sudah kau lewati. Pilih jalanmu ke puncak.');
}

/** The victory screen after the boss, with a full run's totals. */
function stageWin(game) {
  newSeededRun(game);
  game.floor = 9;
  game.hp = 23;
  game.gold = 214;
  game.battlesWon = 11;
  game.cardsPlayed = 87;
  game.deck = ['tebas', 'tebas', 'ganda', 'duri', 'badai', 'perisai', 'kulit', 'akar', 'jamur', 'fajar', 'angin', 'kuat', 'jebakan', 'hujan', 'panah', 'api'];
  game.screen = SCREEN_VICTORY;
  game.say('Raja Kegelapan tumbang! Rimba bebas!');
}

/**
 * Stage the named scene and return the screen to show.
 * cover: floor-3 fight, two enemies, intents up, full hand, energy 3.
 * play:  floor-6 elite fight, poison, block, strength and thorns live.
 * map:   the branching map at floor 5, cleared trail behind.
 * win:   the victory screen with the run's totals.
 */
export function stageShot(name, game) {
  document.body.classList.add('shot');
  if (name === 'play') stagePlay(game);
  else if (name === 'map') stageMap(game);
  else if (name === 'win') stageWin(game);
  else stageCover(game);
  return { screen: game.screen };
}
