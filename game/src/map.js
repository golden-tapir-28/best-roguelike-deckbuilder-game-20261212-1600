// map.js — the branching room map of Kartu Penjaga Rimba.
// One job: build the road ahead. Floors 1-8 hold a choice of 2-3 rooms;
// floor 9 is the boss. A run ends at the boss: win it and the run is won.
// Room kinds: battle (⚔), elite (☠, tougher, better reward),
// rest (✚, heal), reward (◆, a card and gold).

import { pick, randInt } from './random.js';

export const TOTAL_FLOORS = 9;
export const BOSS_FLOOR = 9;

export const ROOM_KINDS = {
  battle: { label: 'Pertarungan', glyph: '⚔', blurb: 'Musuh menghadang jalan rimba.' },
  elite: { label: 'Elite', glyph: '☠', blurb: 'Makhluk kuat menjaga harta.' },
  rest: { label: 'Tempat Istirahat', glyph: '✚', blurb: 'Api unggun: pulih atau perkuat kartu.' },
  reward: { label: 'Harta Karun', glyph: '◆', blurb: 'Peti tua: kartu baru dan emas.' },
  boss: { label: 'Raja Kegelapan', glyph: '♛', blurb: 'Takhta kegelapan. Kalahkan dia, rimba bebas.' },
};

function kindForFloor(rand, floor) {
  if (floor === BOSS_FLOOR) return 'boss';
  if (floor === 1) return 'battle';
  const roll = rand();
  if (floor >= 5 && roll < 0.18) return 'elite';
  if (roll < 0.58) return 'battle';
  if (roll < 0.78) return 'rest';
  return 'reward';
}

/**
 * Build the map: an array of floors, each an array of room nodes.
 * A node: {id, floor, col, kind, x, y (0-100 map coords), next: [ids],
 * cleared, current, available}. Edges connect each room to 1-2 rooms
 * on the next floor so the road always branches forward.
 */
export function generateMap(rand) {
  const floors = [];
  for (let floor = 1; floor <= TOTAL_FLOORS; floor += 1) {
    const count = floor === BOSS_FLOOR ? 1 : floor === 1 ? 2 : randInt(rand, 2, 3);
    const rooms = [];
    for (let col = 0; col < count; col += 1) {
      // Horizontal road: floor 1 at the left, the boss at the right; rooms of
      // one floor spread vertically so nodes never overlap at 1280x480.
      const y = count === 1 ? 50 : count === 2 ? (col === 0 ? 30 : 70) : (col === 0 ? 22 : col === 1 ? 50 : 78);
      rooms.push({
        id: `f${floor}c${col}`,
        floor,
        col,
        kind: kindForFloor(rand, floor),
        x: 7 + ((floor - 1) * 86) / (TOTAL_FLOORS - 1),
        y,
        next: [],
        cleared: false,
        current: false,
        available: false,
      });
    }
    floors.push(rooms);
  }
  // Edges: every room reaches 1-2 rooms on the floor above; every room
  // above is reachable from at least one room below.
  for (let f = 0; f < TOTAL_FLOORS - 1; f += 1) {
    const here = floors[f];
    const above = floors[f + 1];
    for (const room of here) {
      const nearest = [...above].sort((a, b) => Math.abs(a.y - room.y) - Math.abs(b.y - room.y));
      room.next.push(nearest[0].id);
      if (above.length > 1 && rand() < 0.45) {
        const extra = nearest[1];
        if (!room.next.includes(extra.id)) room.next.push(extra.id);
      }
    }
    for (const room of above) {
      const reached = here.some((r) => r.next.includes(room.id));
      if (!reached) {
        const nearest = [...here].sort((a, b) => Math.abs(a.y - room.y) - Math.abs(b.y - room.y))[0];
        nearest.next.push(room.id);
      }
    }
  }
  floors[0].forEach((room) => { room.available = true; });
  return { floors, currentFloor: 1 };
}

/** Find a room by id across all floors. */
export function findRoom(map, id) {
  for (const floor of map.floors) {
    const room = floor.find((r) => r.id === id);
    if (room) return room;
  }
  return null;
}

/** Mark the rooms the player may enter next (the cleared room's `next`). */
export function openNextRooms(map, clearedId) {
  const cleared = findRoom(map, clearedId);
  if (!cleared) return;
  for (const floor of map.floors) {
    for (const room of floor) room.available = false;
  }
  for (const id of cleared.next) {
    const room = findRoom(map, id);
    if (room) room.available = true;
  }
  map.currentFloor = cleared.floor + 1;
}

/** Rooms already cleared, for the map's trail. */
export function clearedRooms(map) {
  return map.floors.flat().filter((r) => r.cleared);
}
