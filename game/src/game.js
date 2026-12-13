// game.js — the run itself for Kartu Penjaga Rimba.
// One job: state and rules. Screens: title, map, combat, reward, rest,
// victory, defeat. Combat: play cards for energy, end turn, enemies act
// on their shown intents. A run ends at the boss on floor 9.

import { CARDS, REWARD_POOL, STARTER_DECK } from './cards.js';
import { ENEMIES, jitterHp, makeEncounter, rollIntent } from './enemies.js';
import { BOSS_FLOOR, TOTAL_FLOORS, findRoom, generateMap, openNextRooms } from './map.js';
import { mulberry32, pick, shuffle } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_COMBAT = 'combat';
export const SCREEN_REWARD = 'reward';
export const SCREEN_REST = 'rest';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_DEFEAT = 'defeat';

export const MAX_HP = 70;
export const MAX_ENERGY = 3;
export const HAND_SIZE = 5;
export const REST_HEAL = 14;

/** A floating combat number the renderer shows and fades. */
function floater(text, kind, side) {
  return { text, kind, side, id: Math.random().toString(36).slice(2, 8) };
}

export class RimbaGame {
  constructor(sound) {
    this.sound = sound;
    this.screen = SCREEN_TITLE;
    this.seed = 1;
    this.rand = mulberry32(1);
    this.resetRun();
  }

  resetRun() {
    this.hp = MAX_HP;
    this.maxHp = MAX_HP;
    this.gold = 0;
    this.deck = [...STARTER_DECK];
    this.strength = 0;
    this.thorns = 0;
    this.map = null;
    this.floor = 1;
    this.enemies = [];
    this.hand = [];
    this.drawPile = [];
    this.discardPile = [];
    this.exhaustPile = [];
    this.energy = MAX_ENERGY;
    this.energyMax = MAX_ENERGY;
    this.turn = 0;
    this.block = 0;
    this.poison = 0;
    this.cardsPlayed = 0;
    this.battlesWon = 0;
    this.selectedCard = -1;
    this.selectedEnemy = 0;
    this.rewardChoices = [];
    this.rewardGold = 0;
    this.rewardKind = 'battle';
    this.currentRoom = null;
    this.floaters = [];
    this.log = [];
    this.runSeed = 1;
  }

  /** Start a fresh run with `seed` (default: a random one). */
  startRun(seed) {
    this.resetRun();
    this.runSeed = seed ?? Math.floor(Math.random() * 1000000) + 1;
    this.seed = this.runSeed;
    this.rand = mulberry32(this.runSeed);
    this.map = generateMap(this.rand);
    this.screen = SCREEN_MAP;
    this.say('Rimba memanggil. Pilih ruangan pertamamu.');
    this.sound.start();
  }

  say(text) {
    this.log.unshift(text);
    if (this.log.length > 4) this.log.length = 4;
  }

  // ---- map ----

  /** Enter an available room; battles start combat, the rest resolve at once. */
  enterRoom(roomId) {
    const room = findRoom(this.map, roomId);
    if (!room || !room.available || this.screen !== SCREEN_MAP) return false;
    room.cleared = true;
    room.available = false;
    room.current = true;
    this.currentRoom = room;
    this.floor = room.floor;
    if (room.kind === 'battle' || room.kind === 'elite' || room.kind === 'boss') {
      this.startCombat(room.kind);
      return true;
    }
    if (room.kind === 'rest') {
      this.screen = SCREEN_REST;
      this.say('Api unggun menyala. Istirahatlah sejenak.');
      this.sound.rest();
      return true;
    }
    // reward room: gold and a card, then back to the map.
    this.rewardKind = 'reward';
    this.rewardGold = 25 + Math.floor(this.rand() * 15);
    this.gold += this.rewardGold;
    this.rewardChoices = this.drawRewardChoices(3);
    this.screen = SCREEN_REWARD;
    this.say(`Peti tua terbuka: +${this.rewardGold} emas!`);
    this.sound.reward();
    return true;
  }

  /** Rest choices: heal, or gain max HP. Either ends the rest stop. */
  restHeal() {
    const healed = Math.min(REST_HEAL, this.maxHp - this.hp);
    this.hp += healed;
    this.say(`Kau beristirahat dan pulih ${healed} HP.`);
    this.sound.heal();
    this.leaveRoom();
  }

  restToughen() {
    this.maxHp += 6;
    this.hp = Math.min(this.maxHp, this.hp + 6);
    this.say('Kau berlatih di bawah pohon tua. Max HP +6.');
    this.sound.heal();
    this.leaveRoom();
  }

  /** After a rest or a reward room, open the next rooms and show the map. */
  leaveRoom() {
    if (this.currentRoom) {
      openNextRooms(this.map, this.currentRoom.id);
      this.currentRoom.current = false;
    }
    this.currentRoom = null;
    this.screen = SCREEN_MAP;
  }

  // ---- combat ----

  startCombat(kind) {
    this.enemies = makeEncounter(this.rand, this.floor, kind).map((e) => jitterHp(this.rand, e));
    for (const enemy of this.enemies) rollIntent(this.rand, enemy);
    this.drawPile = shuffle(this.rand, [...this.deck]);
    this.discardPile = [];
    this.exhaustPile = [];
    this.hand = [];
    this.turn = 1;
    this.block = 0;
    this.poison = 0;
    this.strength = this.deckStrength();
    this.thorns = 0;
    this.energy = this.energyMax;
    this.selectedCard = -1;
    this.selectedEnemy = 0;
    this.drawCards(HAND_SIZE);
    this.screen = SCREEN_COMBAT;
    const names = this.enemies.map((e) => e.name).join(' dan ');
    this.say(`${names} menghadang!`);
    this.sound.battle();
  }

  /** Strength/thorns live in the deck as powers already played this combat. */
  deckStrength() {
    return 0;
  }

  drawCards(n) {
    for (let i = 0; i < n; i += 1) {
      if (this.hand.length >= 10) break;
      if (this.drawPile.length === 0) {
        if (this.discardPile.length === 0) break;
        this.drawPile = shuffle(this.rand, [...this.discardPile]);
        this.discardPile = [];
      }
      this.hand.push(this.drawPile.pop());
    }
  }

  aliveEnemies() {
    return this.enemies.filter((e) => !e.dead);
  }

  /** Play the card at hand index `i` against the selected (or first) enemy. */
  playCard(i) {
    if (this.screen !== SCREEN_COMBAT || i < 0 || i >= this.hand.length) return false;
    const id = this.hand[i];
    const card = CARDS[id];
    if (this.energy < card.cost) {
      this.say('Energi tidak cukup!');
      this.sound.deny();
      return false;
    }
    const targets = this.aliveEnemies();
    if (targets.length === 0) return false;
    let target = targets[this.selectedEnemy] ?? targets[0];
    if (card.id === 'hujan') target = pick(this.rand, targets);
    this.energy -= card.cost;
    this.hand.splice(i, 1);
    this.discardPile.push(id);
    this.cardsPlayed += 1;
    this.selectedCard = -1;
    this.applyCard(card, target);
    this.sound.play();
    if (this.aliveEnemies().length === 0) this.winBattle();
    return true;
  }

  applyCard(card, target) {
    const hits = card.hits ?? 1;
    if (card.attack) {
      let total = 0;
      for (let h = 0; h < hits; h += 1) {
        total += this.damageEnemy(target, card.attack + this.strength);
        if (target.dead) break;
      }
      this.floaters.push(floater(`-${total}`, 'damage', 'enemy'));
    }
    if (card.poison && !target.dead) {
      target.poison += card.poison;
      this.floaters.push(floater(`☠ ${card.poison}`, 'poison', 'enemy'));
    }
    if (card.block) {
      this.block += card.block;
      this.floaters.push(floater(`+${card.block} Block`, 'block', 'player'));
    }
    if (card.heal) {
      const healed = Math.min(card.heal, this.maxHp - this.hp);
      this.hp += healed;
      this.floaters.push(floater(`+${healed} HP`, 'heal', 'player'));
      this.sound.heal();
    }
    if (card.draw) this.drawCards(card.draw);
    if (card.energy) this.energy = Math.min(9, this.energy + card.energy);
    if (card.strength) {
      this.strength += card.strength;
      this.say(`Kekuatanmu naik menjadi +${this.strength}.`);
    }
    if (card.thorns) {
      this.thorns += card.thorns;
      this.say(`Duri tumbuh di sekelilingmu (+${this.thorns}).`);
    }
  }

  /** Damage one enemy through its block; returns damage dealt to HP. */
  damageEnemy(enemy, amount) {
    let left = amount;
    if (enemy.block > 0) {
      const absorbed = Math.min(enemy.block, left);
      enemy.block -= absorbed;
      left -= absorbed;
    }
    enemy.hp -= left;
    if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.dead = true;
      this.say(`${enemy.name} tumbang!`);
      this.sound.kill();
    }
    return left;
  }

  /** Damage the player through block; thorns strike back. */
  damagePlayer(amount, attacker) {
    let left = amount;
    if (this.block > 0) {
      const absorbed = Math.min(this.block, left);
      this.block -= absorbed;
      left -= absorbed;
    }
    this.hp -= left;
    this.floaters.push(floater(`-${left}`, 'damage', 'player'));
    if (left > 0 && this.thorns > 0 && attacker && !attacker.dead) {
      this.damageEnemy(attacker, this.thorns);
      this.floaters.push(floater(`Duri -${this.thorns}`, 'thorns', 'enemy'));
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.screen = SCREEN_DEFEAT;
      this.sound.defeat();
    }
    return left;
  }

  /** End the turn: discard the hand, enemies act on intents, new turn. */
  endTurn() {
    if (this.screen !== SCREEN_COMBAT) return false;
    this.discardPile.push(...this.hand);
    this.hand = [];
    this.selectedCard = -1;
    this.sound.endTurn();
    // Poison ticks on the player, then each enemy acts.
    if (this.poison > 0) {
      this.hp -= this.poison;
      this.floaters.push(floater(`Racun -${this.poison}`, 'poison', 'player'));
      this.poison -= 1;
      if (this.hp <= 0) {
        this.hp = 0;
        this.screen = SCREEN_DEFEAT;
        this.sound.defeat();
        return true;
      }
    }
    for (const enemy of this.aliveEnemies()) {
      this.enemyAct(enemy);
      if (this.screen === SCREEN_DEFEAT) return true;
    }
    // Enemy poison ticks, block fades, fresh intents, new hand.
    for (const enemy of this.aliveEnemies()) {
      if (enemy.poison > 0) {
        enemy.hp -= enemy.poison;
        this.floaters.push(floater(`Racun -${enemy.poison}`, 'poison', 'enemy'));
        enemy.poison -= 1;
        if (enemy.hp <= 0) {
          enemy.hp = 0;
          enemy.dead = true;
          this.say(`${enemy.name} layu oleh racun!`);
        }
      }
      enemy.block = 0;
    }
    if (this.aliveEnemies().length === 0) {
      this.winBattle();
      return true;
    }
    this.block = 0;
    this.turn += 1;
    this.energy = this.energyMax;
    for (const enemy of this.aliveEnemies()) rollIntent(this.rand, enemy);
    this.drawCards(HAND_SIZE);
    return true;
  }

  enemyAct(enemy) {
    const intent = enemy.intent ?? { kind: 'attack', value: 5 };
    if (intent.kind === 'attack' || intent.kind === 'poison') {
      const hits = intent.hits ?? 1;
      const perHit = intent.value + enemy.strength;
      for (let h = 0; h < hits; h += 1) {
        this.damagePlayer(perHit, enemy);
        if (this.screen === SCREEN_DEFEAT) return;
      }
      if (intent.poison) {
        this.poison += intent.poison;
        this.say(`${enemy.name} meracunimu (${intent.poison})!`);
      }
    } else if (intent.kind === 'block') {
      enemy.block += intent.value;
      this.floaters.push(floater(`+${intent.value} Block`, 'block', 'enemy'));
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.value;
      this.say(`${enemy.name} menguat (+${intent.value}).`);
    }
    this.sound.enemy();
  }

  winBattle() {
    this.battlesWon += 1;
    const isBoss = this.currentRoom?.kind === 'boss';
    const gold = isBoss ? 0 : (this.currentRoom?.kind === 'elite' ? 40 : 18) + Math.floor(this.rand() * 10);
    this.gold += gold;
    this.rewardGold = gold;
    this.rewardKind = isBoss ? 'boss' : (this.currentRoom?.kind ?? 'battle');
    if (isBoss) {
      this.screen = SCREEN_VICTORY;
      this.say('Raja Kegelapan tumbang! Rimba bebas!');
      this.sound.victory();
      return;
    }
    this.rewardChoices = this.drawRewardChoices(3);
    this.screen = SCREEN_REWARD;
    this.say(`Menang! +${gold} emas. Pilih 1 kartu.`);
    this.sound.reward();
  }

  drawRewardChoices(n) {
    const pool = shuffle(this.rand, [...REWARD_POOL]);
    return pool.slice(0, n);
  }

  /** Take a reward card (or null to skip), then return to the map. */
  chooseReward(cardId) {
    if (cardId) {
      this.deck.push(cardId);
      this.say(`${CARDS[cardId].name} masuk ke deck.`);
    }
    this.leaveRoom();
  }

  skipReward() {
    this.chooseReward(null);
  }

  /** Restart the run from the title screen. */
  restart() {
    this.resetRun();
    this.screen = SCREEN_TITLE;
  }

  /** One-line run summary for the victory / defeat screens. */
  runSummary() {
    return {
      floors: this.floor,
      battles: this.battlesWon,
      cardsPlayed: this.cardsPlayed,
      gold: this.gold,
      deckSize: this.deck.length,
      hp: this.hp,
      maxHp: this.maxHp,
    };
  }
}
