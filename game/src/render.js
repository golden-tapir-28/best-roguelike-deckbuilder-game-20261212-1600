// render.js — draw Kartu Penjaga Rimba into the DOM.
// One job: turn game state into HTML. Every screen is a div in index.html;
// this file shows the active one and fills it. Cards, enemies and map
// nodes are plain DOM, so they stay legible at a glance in screenshots.

import { CARDS, CARD_TYPES } from './cards.js';
import { INTENT_LABELS } from './enemies.js';
import { ROOM_KINDS } from './map.js';
import {
  SCREEN_COMBAT, SCREEN_DEFEAT, SCREEN_MAP, SCREEN_REST,
  SCREEN_REWARD, SCREEN_TITLE, SCREEN_VICTORY,
} from './game.js';

const $ = (id) => document.getElementById(id);

function esc(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function intentBadge(intent) {
  if (!intent) return '<span class="intent none">…</span>';
  const label = INTENT_LABELS[intent.kind] ?? intent.kind;
  const glyph = intent.kind === 'attack' ? '⚔' : intent.kind === 'block' ? '🛡' : intent.kind === 'poison' ? '☠' : '✦';
  const value = intent.hits ? `${intent.value}×${intent.hits}` : intent.value;
  const extra = intent.poison ? ` +☠${intent.poison}` : intent.block ? ` +🛡${intent.block}` : '';
  return `<span class="intent ${intent.kind}"><b>${glyph} ${value}${extra}</b><i>${label}</i></span>`;
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
  const cls = pct > 50 ? 'ok' : pct > 25 ? 'warn' : 'low';
  return `<div class="hpbar"><div class="hpfill ${cls}" style="width:${pct}%"></div><span>${hp} / ${maxHp}</span></div>`;
}

function cardHtml(id, opts = {}) {
  const card = CARDS[id];
  const type = CARD_TYPES[card.type];
  const playable = opts.playable !== false;
  const costCls = opts.energy !== undefined && card.cost > opts.energy ? 'cant' : '';
  return `<button class="card ${card.type} ${costCls} ${opts.selected ? 'selected' : ''}" data-card="${opts.index ?? ''}" ${playable ? '' : 'disabled'}>
    <span class="cost">${card.cost}</span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-glyph">${esc(card.glyph)}</span>
    <span class="card-text">${esc(card.text)}</span>
    <span class="card-type">${type.label}</span>
  </button>`;
}

function enemyHtml(enemy, index, selected) {
  const chips = [];
  if (enemy.block > 0) chips.push(`<span class="chip block">🛡 ${enemy.block}</span>`);
  if (enemy.poison > 0) chips.push(`<span class="chip poison">☠ ${enemy.poison}</span>`);
  if (enemy.strength > 0) chips.push(`<span class="chip str">✦ +${enemy.strength}</span>`);
  return `<div class="enemy ${enemy.dead ? 'dead' : ''} ${selected ? 'targeted' : ''}" data-enemy="${index}" title="Klik untuk memilih target">
    ${intentBadge(enemy.dead ? null : enemy.intent)}
    <div class="creature ${enemy.body}" style="--ecolor:${enemy.color}">
      <span class="eye left"></span><span class="eye right"></span>
      ${enemy.body === 'king' ? '<span class="crown">♛</span>' : ''}
      ${enemy.body === 'shroom' ? '<span class="cap"></span>' : ''}
    </div>
    <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? ' ★ELITE' : ''}${enemy.boss ? ' ♛BOSS' : ''}</div>
    ${hpBar(enemy.hp, enemy.maxHp)}
    <div class="chips">${chips.join('')}</div>
  </div>`;
}

function renderHud(game) {
  const hpPct = Math.max(0, Math.round((game.hp / game.maxHp) * 100));
  $('hud-hp').textContent = `${game.hp} / ${game.maxHp}`;
  $('hud-hpfill').style.width = `${hpPct}%`;
  $('hud-hpfill').className = `hpfill ${hpPct > 50 ? 'ok' : hpPct > 25 ? 'warn' : 'low'}`;
  $('hud-gold').textContent = `◆ ${game.gold}`;
  $('hud-floor').textContent = game.screen === SCREEN_TITLE ? 'Rimba' : `Lantai ${game.floor} / 9`;
  $('hud-deck').textContent = `Deck ${game.deck.length}`;
  $('hud-energy').innerHTML = Array.from({ length: game.energyMax }, (_, i) =>
    `<span class="orb ${i < game.energy ? 'full' : ''}">●</span>`).join('') +
    `<span class="energy-num">${game.energy}/${game.energyMax}</span>`;
  $('hud-turn').textContent = game.screen === SCREEN_COMBAT ? `Giliran ${game.turn}` : '';
}

function renderCombat(game) {
  const enemiesEl = $('enemies');
  enemiesEl.innerHTML = game.enemies.map((e, i) => enemyHtml(e, i, i === game.selectedEnemy && !e.dead)).join('');
  enemiesEl.querySelectorAll('.enemy').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.dataset.enemy);
      if (!game.enemies[idx].dead) {
        game.selectedEnemy = idx;
        game.sound.ensure();
        renderGame(game);
      }
    });
  });
  const handEl = $('hand');
  handEl.innerHTML = game.hand.map((id, i) =>
    cardHtml(id, { index: i, energy: game.energy })).join('');
  handEl.querySelectorAll('.card').forEach((el) => {
    el.addEventListener('click', () => {
      game.playCard(Number(el.dataset.card));
      renderGame(game);
    });
  });
  $('piles').innerHTML = `
    <button class="pile" id="pile-draw">▤ Draw<br><b>${game.drawPile.length}</b></button>
    <button class="pile" id="pile-discard">▦ Buang<br><b>${game.discardPile.length}</b></button>`;
  $('pile-draw').addEventListener('click', () => showDeckOverlay(game, 'Deck — semua kartu', game.deck));
  $('pile-discard').addEventListener('click', () => showDeckOverlay(game, 'Buang — kartu terpakai', game.discardPile));
  $('combat-log').textContent = game.log[0] ?? '';
  $('end-turn').disabled = game.screen !== SCREEN_COMBAT;
  const alive = game.aliveEnemies();
  $('combat-info').textContent = alive.length === 0
    ? 'Semua musuh tumbang!'
    : 'Klik musuh = target · klik kartu = main (1–5).';
}

function renderMap(game) {
  const area = $('map-area');
  const rooms = game.map.floors.flat();
  let svg = '<svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">';
  for (const room of rooms) {
    for (const nextId of room.next) {
      const next = rooms.find((r) => r.id === nextId);
      if (!next) continue;
      const lit = room.cleared;
      svg += `<line x1="${room.x}" y1="${room.y}" x2="${next.x}" y2="${next.y}" class="${lit ? 'lit' : ''}"/>`;
    }
  }
  svg += '</svg>';
  let nodes = '';
  for (const room of rooms) {
    const kind = ROOM_KINDS[room.kind];
    const cls = room.cleared ? 'cleared' : room.available ? 'available' : 'locked';
    nodes += `<button class="map-node ${cls} ${room.kind}" data-room="${room.id}"
      style="left:${room.x}%; top:${room.y}%"
      ${room.available ? '' : 'disabled'} title="${kind.label} — ${kind.blurb}">
      <span class="node-glyph">${kind.glyph}</span>
      <span class="node-label">${kind.label}</span>
    </button>`;
  }
  area.innerHTML = svg + nodes;
  area.querySelectorAll('.map-node.available').forEach((el) => {
    el.addEventListener('click', () => {
      game.enterRoom(el.dataset.room);
      renderGame(game);
    });
  });
  $('map-info').textContent = 'Pilih ruangan bercahaya untuk melangkah. Boss menunggu di puncak — lantai 9.';
  $('map-log').textContent = game.log[0] ?? '';
}

function renderReward(game) {
  $('reward-gold').textContent = game.rewardGold > 0 ? `+${game.rewardGold} emas` : '';
  $('reward-title').textContent = game.rewardKind === 'reward'
    ? 'Harta Karun — pilih 1 kartu'
    : 'Kemenangan! Pilih 1 kartu untuk deck-mu';
  const box = $('reward-cards');
  box.innerHTML = game.rewardChoices.map((id) => cardHtml(id)).join('');
  box.querySelectorAll('.card').forEach((el, i) => {
    el.addEventListener('click', () => {
      game.chooseReward(game.rewardChoices[i]);
      renderGame(game);
    });
  });
  $('reward-skip').onclick = () => { game.skipReward(); renderGame(game); };
}

function renderRest(game) {
  $('rest-hp').textContent = `${game.hp} / ${game.maxHp} HP`;
  $('rest-heal').onclick = () => { game.restHeal(); renderGame(game); };
  $('rest-toughen').onclick = () => { game.restToughen(); renderGame(game); };
}

function renderEnd(game, victory) {
  const s = game.runSummary();
  $(victory ? 'victory-stats' : 'defeat-stats').innerHTML = `
    <div class="stat"><b>${s.floors}</b><span>Lantai dicapai</span></div>
    <div class="stat"><b>${s.battles}</b><span>Pertarungan menang</span></div>
    <div class="stat"><b>${s.cardsPlayed}</b><span>Kartu dimainkan</span></div>
    <div class="stat"><b>${s.deckSize}</b><span>Kartu di deck</span></div>
    <div class="stat"><b>◆ ${s.gold}</b><span>Emas dikumpul</span></div>`;
}

function renderFloaters(game) {
  const layer = $('floaters');
  if (game.floaters.length === 0) return;
  for (const f of game.floaters) {
    const span = document.createElement('span');
    span.className = `floater ${f.kind} ${f.side}`;
    span.textContent = f.text;
    layer.appendChild(span);
    setTimeout(() => span.remove(), 1400);
  }
  game.floaters = [];
}

export function showDeckOverlay(game, title, cards) {
  const overlay = $('deck-overlay');
  const counts = {};
  for (const id of cards) counts[id] = (counts[id] ?? 0) + 1;
  const list = Object.entries(counts)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([id, n]) => `<div class="deck-row"><span class="deck-glyph">${CARDS[id].glyph}</span><span class="deck-name">${esc(CARDS[id].name)}</span><span class="deck-count">×${n}</span><span class="deck-text">${esc(CARDS[id].text)}</span></div>`)
    .join('') || '<p class="muted">Kosong.</p>';
  overlay.innerHTML = `<div class="overlay-box"><h2>${esc(title)}</h2><div class="deck-list">${list}</div><button id="overlay-close">Tutup (Esc)</button></div>`;
  overlay.classList.add('open');
  $('overlay-close').addEventListener('click', () => overlay.classList.remove('open'));
}

export function hideDeckOverlay() {
  $('deck-overlay').classList.remove('open');
}

/** Rebuild the whole visible screen from `game`. Call after every action. */
export function renderGame(game) {
  renderHud(game);
  const screens = {
    [SCREEN_TITLE]: 'screen-title',
    [SCREEN_MAP]: 'screen-map',
    [SCREEN_COMBAT]: 'screen-combat',
    [SCREEN_REWARD]: 'screen-reward',
    [SCREEN_REST]: 'screen-rest',
    [SCREEN_VICTORY]: 'screen-victory',
    [SCREEN_DEFEAT]: 'screen-defeat',
  };
  for (const [screen, id] of Object.entries(screens)) {
    $(id).classList.toggle('active', game.screen === screen);
  }
  if (game.screen === SCREEN_COMBAT) renderCombat(game);
  else if (game.screen === SCREEN_MAP) renderMap(game);
  else if (game.screen === SCREEN_REWARD) renderReward(game);
  else if (game.screen === SCREEN_REST) renderRest(game);
  else if (game.screen === SCREEN_VICTORY) renderEnd(game, true);
  else if (game.screen === SCREEN_DEFEAT) renderEnd(game, false);
  renderFloaters(game);
  $('status').textContent = `Kartu Penjaga Rimba: ${game.screen === SCREEN_COMBAT
    ? `giliran ${game.turn}, energi ${game.energy}, HP ${game.hp} dari ${game.maxHp}`
    : game.screen}.`;
}

/** Fill the title screen's starter-deck preview once at boot. */
export function renderTitleDeck(game) {
  const counts = {};
  for (const id of game.deck) counts[id] = (counts[id] ?? 0) + 1;
  $('title-deck').innerHTML = Object.entries(counts).map(([id, n]) =>
    `<span class="title-card">${CARDS[id].glyph} ${esc(CARDS[id].name)} ×${n}</span>`).join('');
}
