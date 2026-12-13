// cards.js — every card in Kartu Penjaga Rimba.
// One job: the card catalogue. A card is data only; game.js applies it.
// Types: attack (red), skill (green), power (violet). `glyph` is the art
// symbol drawn on the card face; everything is CSS/SVG, no images.

export const CARD_TYPES = {
  attack: { label: 'Serangan', color: '#c0392b' },
  skill: { label: 'Jurus', color: '#1e8449' },
  power: { label: 'Kekuatan', color: '#6c3483' },
};

/**
 * Card fields:
 *  id, name, cost, type, text,
 *  attack (damage), hits (times it strikes), block, heal, draw, energy,
 *  strength (permanent +attack), thorns (damage back), poison (applied).
 */
export const CARDS = {
  tebas: {
    id: 'tebas', name: 'Tebas Daun', cost: 1, type: 'attack', glyph: '✦',
    attack: 6, text: 'Beri 6 damage.',
  },
  panah: {
    id: 'panah', name: 'Panah Cahaya', cost: 2, type: 'attack', glyph: '➶',
    attack: 9, text: 'Beri 9 damage.',
  },
  ganda: {
    id: 'ganda', name: 'Tebasan Ganda', cost: 1, type: 'attack', glyph: '✧✧',
    attack: 4, hits: 2, text: 'Beri 4 damage, 2 kali.',
  },
  duri: {
    id: 'duri', name: 'Duri Beracun', cost: 1, type: 'attack', glyph: '☠',
    attack: 5, poison: 3, text: 'Beri 5 damage. Racuni 3.',
  },
  badai: {
    id: 'badai', name: 'Pukulan Badai', cost: 2, type: 'attack', glyph: '❖',
    attack: 14, text: 'Beri 14 damage.',
  },
  api: {
    id: 'api', name: 'Tebas Api', cost: 1, type: 'attack', glyph: '▲',
    attack: 8, text: 'Beri 8 damage. Kartu ini membakar tanganmu.',
  },
  perisai: {
    id: 'perisai', name: 'Perisai Akar', cost: 1, type: 'skill', glyph: '⬢',
    block: 6, text: 'Dapat 6 Block.',
  },
  kulit: {
    id: 'kulit', name: 'Kulit Kayu', cost: 2, type: 'skill', glyph: '▣',
    block: 11, text: 'Dapat 11 Block.',
  },
  akar: {
    id: 'akar', name: 'Akar Menjalar', cost: 1, type: 'skill', glyph: '❋',
    block: 4, draw: 1, text: 'Dapat 4 Block. Ambil 1 kartu.',
  },
  jamur: {
    id: 'jamur', name: 'Jamur Pulih', cost: 1, type: 'skill', glyph: '✚',
    heal: 5, text: 'Pulih 5 HP.',
  },
  fajar: {
    id: 'fajar', name: 'Sinar Fajar', cost: 2, type: 'skill', glyph: '☀',
    heal: 8, block: 4, text: 'Pulih 8 HP. Dapat 4 Block.',
  },
  angin: {
    id: 'angin', name: 'Angin Segar', cost: 0, type: 'skill', glyph: '≋',
    draw: 2, energy: 1, text: 'Ambil 2 kartu. Dapat 1 Energi.',
  },
  kuat: {
    id: 'kuat', name: 'Tumbuh Kuat', cost: 1, type: 'power', glyph: '⬆',
    strength: 2, text: 'Kekuatan +2 selamanya. Seranganmu +2 damage.',
  },
  jebakan: {
    id: 'jebakan', name: 'Jebakan Duri', cost: 1, type: 'power', glyph: '✜',
    thorns: 4, text: 'Duri +4: musuh yang menyerangmu kena 4 damage.',
  },
  hujan: {
    id: 'hujan', name: 'Hujan Daun', cost: 1, type: 'attack', glyph: '❋❋',
    attack: 3, hits: 3, text: 'Beri 3 damage, 3 kali, ke musuh acak.',
  },
};

/** The starter deck: 10 cards the guardian begins every run with. */
export const STARTER_DECK = [
  'tebas', 'tebas', 'tebas', 'tebas',
  'perisai', 'perisai', 'perisai',
  'jamur', 'jamur', 'panah',
];

/** Cards a battle reward may offer (everything but the starter-only basics). */
export const REWARD_POOL = [
  'ganda', 'duri', 'badai', 'api', 'kulit', 'akar',
  'fajar', 'angin', 'kuat', 'jebakan', 'hujan', 'tebas', 'perisai', 'panah',
];

/** A fresh card instance (cards in a deck are ids; instances carry no state). */
export function cardDef(id) {
  return CARDS[id];
}
