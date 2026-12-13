// main.js — bootstrap for Kartu Penjaga Rimba.
// One job: wire the DOM, keyboard and mouse to the game and draw every
// frame. With ?shot=cover|play|map|win it stages one fixed scene and draws
// it once, so screenshots are reproducible.

import { RimbaGame, SCREEN_COMBAT, SCREEN_MAP } from './game.js';
import { SoundEngine } from './audio.js';
import { renderGame, renderTitleDeck, hideDeckOverlay, showDeckOverlay } from './render.js';
import { stageShot } from './shots.js';

const sound = new SoundEngine();
const game = new RimbaGame(sound);
window.__rimbaGame = game;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

renderTitleDeck(game);

document.getElementById('start-btn').addEventListener('click', () => {
  sound.ensure();
  game.startRun();
  renderGame(game);
});
document.getElementById('end-turn').addEventListener('click', () => {
  if (game.endTurn()) renderGame(game);
});
document.getElementById('again-win').addEventListener('click', () => {
  game.restart();
  renderTitleDeck(game);
  renderGame(game);
});
document.getElementById('again-lose').addEventListener('click', () => {
  game.restart();
  renderTitleDeck(game);
  renderGame(game);
});
document.getElementById('hud-deck').addEventListener('click', () => {
  sound.ensure();
  showDeckOverlay(game, 'Deck — semua kartu', game.deck);
});
document.getElementById('hud-mute').addEventListener('click', (event) => {
  sound.ensure();
  const muted = sound.toggleMute();
  event.currentTarget.textContent = muted ? '✕' : '♪';
  event.currentTarget.title = muted ? 'Suara mati (M)' : 'Suara nyala (M)';
});

/** Turn a pressed key into a card play, a turn end, or a command. */
function handleKey(event) {
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    hideDeckOverlay();
    return;
  }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  sound.ensure();
  if (key === 'm') {
    const muted = sound.toggleMute();
    const btn = document.getElementById('hud-mute');
    btn.textContent = muted ? '✕' : '♪';
    return;
  }
  if (key === 'r') {
    game.restart();
    renderTitleDeck(game);
    renderGame(game);
    return;
  }
  if (key === 'd') {
    document.getElementById('hud-deck').click();
    return;
  }
  if (key === 'enter' || key === ' ') {
    if (game.screen === 'title') {
      game.startRun();
      renderGame(game);
    }
    return;
  }
  if (key === 'tab') {
    event.preventDefault();
    if (game.screen === SCREEN_COMBAT) {
      const alive = game.aliveEnemies();
      if (alive.length > 1) {
        const idx = game.enemies.indexOf(alive[(alive.findIndex((e) => e === game.enemies[game.selectedEnemy]) + 1) % alive.length]);
        game.selectedEnemy = idx;
        renderGame(game);
      }
    }
    return;
  }
  if (key === 'e') {
    if (game.endTurn()) renderGame(game);
    return;
  }
  const num = Number.parseInt(key, 10);
  if (num >= 1 && num <= 9 && game.screen === SCREEN_COMBAT) {
    if (game.playCard(num - 1)) renderGame(game);
  }
}

window.addEventListener('keydown', handleKey);

if (shotName) {
  // Screenshot mode: stage the scene, draw exactly one frame, stop.
  stageShot(shotName, game);
  renderGame(game);
  document.title = `Kartu Penjaga Rimba — shot ${shotName}`;
} else {
  renderGame(game);
}
