// main.js — boots Ember & Tide, wires mouse and keyboard input, and
// runs the turn flow: select a card, play it to a lane, end the turn,
// watch the telegraphed intent land and the lanes clash.
// Deterministic screenshot states: ?shot=title|table|win|loss&seed=N

import { createMatch, playCard, resolveRound, stageTableau, startRound } from './state.js';
import { renderTable } from './render.js';
import { isMuted, sfx, toggleMute } from './audio.js';
import { confettiBurst, floatText, shakeTable } from './effects.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;

let streak = 0;
let state = createMatch(seed, 1);
const ui = { selectedId: null, justPlayedId: null, helpOpen: false, muted: false, busy: false };

function draw() {
  ui.muted = isMuted();
  stage.innerHTML = renderTable(state, ui);
}

function beginDuel(level) {
  state = createMatch(seed + level * 131 + streak * 17, level);
  state.streak = streak;
  state.screen = 'play';
  ui.selectedId = null;
  ui.justPlayedId = null;
  startRound(state);
  draw();
  sfx.deal();
}

function selectCard(cardId) {
  if (state.screen !== 'play' || ui.busy) return;
  const card = state.you.hand.find((c) => c.id === cardId);
  if (!card) return;
  if (card.cost > state.you.energy) {
    sfx.denied();
    state.log = `${card.name} costs ${card.cost} — you only have ${state.you.energy} energy.`;
    draw();
    return;
  }
  ui.selectedId = ui.selectedId === cardId ? null : cardId;
  sfx.select();
  draw();
}

function playToLane(lane) {
  if (state.screen !== 'play' || ui.busy || ui.selectedId == null) return;
  const card = playCard(state, ui.selectedId, lane);
  if (!card) {
    sfx.denied();
    return;
  }
  ui.selectedId = null;
  ui.justPlayedId = card.id;
  sfx.play();
  draw();
  setTimeout(() => { ui.justPlayedId = null; }, 450);
}

function endTurn() {
  if (state.screen !== 'play' || ui.busy) return;
  ui.busy = true;
  ui.selectedId = null;
  const results = resolveRound(state);
  if (state.screen === 'win') streak += 1;
  if (state.screen === 'loss') streak = 0;
  state.streak = streak;
  draw();
  sfx.clash();
  const dealt = results.filter((r) => r.winner === 'you').reduce((s, r) => s + r.damage, 0);
  const taken = results.filter((r) => r.winner === 'foe').reduce((s, r) => s + r.damage, 0);
  if (dealt > 0) floatText(stage, `-${dealt} ♥`, 'dealt');
  if (taken > 0) {
    floatText(stage, `-${taken} ♥`, 'hurt');
    sfx.hurt();
  }
  shakeTable(stage, Math.max(dealt, taken) >= 8 ? 1.6 : 0.8);
  setTimeout(() => {
    ui.busy = false;
    if (state.screen === 'win') {
      draw();
      confettiBurst(stage);
      sfx.win();
    } else if (state.screen === 'loss') {
      draw();
      sfx.loss();
    } else {
      startRound(state);
      draw();
      sfx.deal();
    }
  }, 1500);
}

stage.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  if (action === 'card') selectCard(Number(target.dataset.cardId));
  else if (action === 'lane') playToLane(Number(target.dataset.lane));
  else if (action === 'end-turn') endTurn();
  else if (action === 'start') beginDuel(1);
  else if (action === 'rematch') beginDuel(state.screen === 'win' ? state.level + 1 : state.level);
  else if (action === 'help') { ui.helpOpen = true; draw(); }
  else if (action === 'close-help') { ui.helpOpen = false; draw(); }
  else if (action === 'mute') { toggleMute(); draw(); }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { toggleMute(); draw(); return; }
  if (key === 'escape') { ui.selectedId = null; ui.helpOpen = false; draw(); return; }
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) { beginDuel(1); return; }
  if ((state.screen === 'win' || state.screen === 'loss') && key === 'r') {
    beginDuel(state.screen === 'win' ? state.level + 1 : state.level);
    return;
  }
  if (state.screen !== 'play') return;
  if (key >= '1' && key <= '7') {
    const card = state.you.hand[Number(key) - 1];
    if (card) selectCard(card.id);
  } else if (key === 'q') playToLane(0);
  else if (key === 'w') playToLane(1);
  else if (key === 'e') playToLane(2);
  else if (key === ' ' || key === 'enter') {
    event.preventDefault();
    endTurn();
  }
});

// Screenshot staging: the same real table, frozen at a chosen moment.
const shot = params.get('shot');
if (shot === 'table' || shot === 'win' || shot === 'loss') {
  stageTableau(state);
  if (shot === 'win') {
    state.screen = 'win';
    state.foe.life = 0;
    state.you.life = 9;
    state.streak = 2;
    state.log = 'The Warden\'s lantern goes dark. Victory!';
  }
  if (shot === 'loss') {
    state.screen = 'loss';
    state.you.life = 0;
    state.foe.life = 7;
    state.log = 'Your lantern gutters out…';
  }
  draw();
  if (shot === 'win') setTimeout(() => confettiBurst(stage, 70), 60);
} else {
  // Title screen over a live, already-dealt table.
  state.screen = 'title';
  stageTableau(state);
  state.screen = 'title';
  draw();
}
