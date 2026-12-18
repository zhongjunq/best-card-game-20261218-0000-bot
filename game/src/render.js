// render.js — turns game state into the table you see: the Warden's
// bar with its hidden hand, three lanes with telegraphed intent, the
// clash totals, your life and energy, and your fanned hand of cards.
// Overlays for title, victory, defeat and help live here too.

import { ABILITIES, SUITS } from './cards.js';
import { LANE_NAMES, comboBonus, intentCardsIn, laneTotal } from './state.js';

function suitStyle(suit) {
  const s = SUITS[suit];
  return `--suit:${s.hue};--suit-deep:${s.deep};--suit-glow:${s.glow}`;
}

export function cardFace(card, size, extra = '') {
  const suit = SUITS[card.suit];
  const ability = card.ability
    ? `<div class="ability">${ABILITIES[card.ability].label}</div>`
    : '<div class="ability plain">—</div>';
  return `
  <div class="card ${size} ${extra}" style="${suitStyle(card.suit)}" data-card-id="${card.id}">
    <div class="cost" title="Energy cost">${card.cost}</div>
    <div class="art"><span class="glyph">${suit.shape}</span><span class="ring"></span></div>
    <div class="card-name">${card.name}</div>
    ${ability}
    <div class="power" title="Lane power">${card.power}</div>
    <div class="suit-tag">${suit.shape} ${suit.name}</div>
  </div>`;
}

function cardBack(index) {
  return `<div class="card back mini" style="--i:${index}"><span class="back-glyph">✦</span></div>`;
}

function lifeBar(side) {
  const pct = Math.max(0, Math.min(100, (side.life / side.maxLife) * 100));
  const low = side.life <= 6 ? ' low' : '';
  return `
  <div class="life${low}">
    <span class="flame">♥</span><span class="life-num">${side.life}</span>
    <span class="life-max">/ ${side.maxLife}</span>
    <span class="life-track"><span class="life-fill" style="width:${pct}%"></span></span>
  </div>`;
}

function energyPips(side) {
  let pips = '';
  for (let i = 0; i < side.maxEnergy; i++) {
    pips += `<span class="pip${i < side.energy ? ' full' : ''}">◆</span>`;
  }
  return `<div class="energy"><span class="energy-label">ENERGY ${side.energy}/${side.maxEnergy}</span>${pips}</div>`;
}

function laneSide(cards, intentCards, justPlayedId) {
  const played = cards
    .map((c) => cardFace(c, 'mini', c.id === justPlayedId ? 'just-played' : ''))
    .join('');
  const ghosts = intentCards
    .map((c) => cardFace(c, 'mini', 'intent'))
    .join('');
  const slots = played || ghosts ? '' : '<div class="slot"></div><div class="slot"></div>';
  const intentTag = intentCards.length
    ? '<div class="intent-tag">▼ INTENT ▼</div>'
    : '';
  return `<div class="lane-side">${slots}${played}${ghosts}${intentTag}</div>`;
}

function laneHtml(state, lane, ui) {
  const mine = state.lanes[lane];
  const incoming = [...state.foeLanes[lane], ...intentCardsIn(state, lane)];
  const myTotal = laneTotal(mine);
  const foeTotal = laneTotal(incoming);
  const myCombo = comboBonus(mine);
  const foeCombo = comboBonus(incoming);
  const verdict = myTotal > foeTotal ? 'winning' : myTotal < foeTotal ? 'losing' : 'tied';
  const clash = state.lastClash?.[lane];
  const clashBadge = clash && clash.damage > 0
    ? `<div class="clash-badge ${clash.winner}">${clash.winner === 'you' ? '−' : '−'}${clash.damage} ♥</div>`
    : '';
  return `
  <section class="lane ${verdict}${ui.selectedId ? ' targetable' : ''}" data-action="lane" data-lane="${lane}">
    <h3>${LANE_NAMES[lane]}</h3>
    ${laneSide(state.foeLanes[lane], intentCardsIn(state, lane), null)}
    <div class="versus">
      <span class="total foe-total">${foeTotal}</span>
      <span class="vs">⚔</span>
      <span class="total my-total">${myTotal}</span>
      ${clashBadge}
    </div>
    <div class="combo-line">
      <span>${foeCombo.label}</span><span class="mine">${myCombo.label}</span>
    </div>
    ${laneSide(mine, [], ui.justPlayedId)}
    <div class="play-hint">${ui.selectedId ? '▶ PLAY HERE ◀' : ''}</div>
  </section>`;
}

function handHtml(state, ui) {
  const cards = state.you.hand.map((card, i) => {
    const affordable = card.cost <= state.you.energy;
    const classes = [
      affordable ? 'affordable' : 'unaffordable',
      card.id === ui.selectedId ? 'selected' : '',
    ].join(' ');
    return `<button class="hand-slot" data-action="card" data-card-id="${card.id}"
      style="--i:${i}" aria-label="${card.name}, cost ${card.cost}, power ${card.power}">
      ${cardFace(card, 'big', classes)}
      <span class="key-hint">${i + 1}</span>
    </button>`;
  }).join('');
  return `<section class="hand">${cards || '<div class="empty-hand">No cards — end the turn to draw.</div>'}</section>`;
}

function suitLegend() {
  return Object.values(SUITS)
    .map((s) => `<span class="legend-chip" style="--suit:${s.hue}"><b>${s.shape}</b> ${s.name}</span>`)
    .join('');
}

function statsGrid(state) {
  const s = state.stats;
  return `<div class="stats">
    <div><b>${state.round}</b><span>Rounds</span></div>
    <div><b>${s.lanesWon}–${s.lanesLost}</b><span>Lanes won</span></div>
    <div><b>${s.damageDealt}</b><span>Damage dealt</span></div>
    <div><b>${Math.max(0, state.you.life)}</b><span>Life left</span></div>
  </div>`;
}

function overlayHtml(state, ui) {
  if (ui.helpOpen) {
    return `<div class="overlay"><div class="panel help-panel">
      <h2>How to duel</h2>
      <p>The Warden <b>telegraphs its intent</b> — dashed cards show exactly
      what it will play, and where. Spend energy to counter the lanes that
      matter, or concede one lane and crush the other two.</p>
      <p>When you end the turn, every lane clashes. The higher total deals
      the <b>difference</b> as damage to the loser's life. First lantern out loses.</p>
      <ul class="combo-list">
        <li><b>Suit Pair +2</b> · <b>Suit Triple +5</b> — same shape, same lane</li>
        <li><b>Cost Run +4</b> — costs like 1-2-3 in one lane</li>
        <li><b>Prism +3</b> — three different suits in one lane</li>
        <li><b>Pierce</b> +2 damage · <b>Aegis</b> −2 taken · <b>Drain</b> heal 2 · <b>Spark</b> draw</li>
      </ul>
      <div class="legend">${suitLegend()}</div>
      <button class="big-btn" data-action="close-help">Back to the table</button>
    </div></div>`;
  }
  if (state.screen === 'title') {
    return `<div class="overlay title-overlay"><div class="panel title-panel">
      <div class="title-suits">${suitLegend()}</div>
      <h1 class="game-title">EMBER <span>&amp;</span> TIDE</h1>
      <p class="subtitle">A THREE-LANE CARD DUEL</p>
      <p class="title-blurb">The Tide Warden shows its hand before it strikes.
      Read the intent, counter the lanes, and snuff its lantern first.</p>
      <button class="big-btn gold" data-action="start">⚔ &nbsp;START DUEL</button>
      <p class="keys-line">Click a card, then a lane &nbsp;·&nbsp; keys 1–7 + Q/W/E &nbsp;·&nbsp; Space ends turn &nbsp;·&nbsp; M mute</p>
    </div></div>`;
  }
  if (state.screen === 'win' || state.screen === 'loss') {
    const win = state.screen === 'win';
    return `<div class="overlay ${win ? 'win-overlay' : 'loss-overlay'}"><div class="panel end-panel">
      <div class="end-glyph">${win ? '★' : '●'}</div>
      <h1 class="end-title ${win ? 'gold-text' : ''}">${win ? 'VICTORY!' : 'DEFEAT'}</h1>
      <p class="subtitle">${win
        ? `The Warden's lantern is dark. Streak: ${state.streak} · Next Warden is stronger.`
        : 'Your lantern gutters out on the tide. Shuffle up and read it better.'}</p>
      ${statsGrid(state)}
      <button class="big-btn gold" data-action="rematch">${win ? '⚔ &nbsp;FACE WARDEN ' + (state.level + 1) : '↻ &nbsp;TRY AGAIN'}</button>
      <p class="keys-line">Press R for a rematch</p>
    </div></div>`;
  }
  return '';
}

export function renderTable(state, ui) {
  const foeBacks = state.foe.hand.map((_, i) => cardBack(i)).join('');
  const lanes = [0, 1, 2].map((lane) => laneHtml(state, lane, ui)).join('');
  return `
  <header class="bar foe-bar">
    <div class="who"><span class="avatar foe-avatar">●</span>
      <div><div class="who-name">${state.foe.name}</div>
      <div class="who-sub">Warden level ${state.level} · deck ${state.foe.deck.length}</div></div>
    </div>
    ${lifeBar(state.foe)}
    <div class="round-badge">ROUND <b>${Math.max(1, state.round)}</b>
      <span class="score-line">lanes ${state.stats.lanesWon}–${state.stats.lanesLost}</span></div>
    <div class="foe-hand" title="The Warden's hand">${foeBacks}<span class="hand-count">×${state.foe.hand.length}</span></div>
    <div class="bar-btns">
      <button data-action="help" title="How to play">?</button>
      <button data-action="mute" title="Mute (M)">${ui.muted ? '✕' : '♪'}</button>
    </div>
  </header>
  <main class="lanes">${lanes}</main>
  <div class="log-line">${state.log}</div>
  <section class="bar player-bar">
    <div class="who"><span class="avatar you-avatar">▲</span>
      <div><div class="who-name">You</div>
      <div class="who-sub">deck ${state.you.deck.length} · discard ${state.you.discard.length}</div></div>
    </div>
    ${lifeBar(state.you)}
    ${energyPips(state.you)}
    <button class="end-turn" data-action="end-turn" ${state.screen === 'play' ? '' : 'disabled'}>
      END TURN ▶<span>Space</span>
    </button>
  </section>
  ${handHtml(state, ui)}
  <footer class="hints">Click card → click lane &nbsp;·&nbsp; 1–7 select &nbsp;·&nbsp; Q/W/E play to lane &nbsp;·&nbsp; Space end turn &nbsp;·&nbsp; Esc deselect &nbsp;·&nbsp; M mute</footer>
  ${overlayHtml(state, ui)}`;
}
