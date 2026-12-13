// random.js — seeded RNG for Kartu Penjaga Rimba.
// One job: deterministic randomness (mulberry32) so a run and a screenshot
// scene can be replayed exactly from one seed.

/** mulberry32: a tiny seeded PRNG returning [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from `rand`. */
export function randInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Pick one element of `items` from `rand`. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}

/** Fisher-Yates shuffle, in place, driven by `rand`. */
export function shuffle(rand, array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
