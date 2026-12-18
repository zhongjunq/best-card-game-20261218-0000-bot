// state.js — the rules of Ember & Tide, with no DOM in sight.
//
// A duel is fought over three lanes. Each round the opponent first
// telegraphs its intent (cards and lanes, face up), then you spend
// energy playing cards into lanes to counter it. When you end the
// turn the intent lands and every lane clashes: the higher lane total
// deals the difference as damage to the loser's life. Cards combine
// three ways — a matching-suit pair or triple, a run of consecutive
// costs, or one card of three different suits (a Prism).

import { buildDeck, findTemplate, makeCard } from './cards.js';
import { makeRng } from './rng.js';
import { planIntent } from './ai.js';

export const LANE_NAMES = ['West Gate', 'Heart Lane', 'East Gate'];
export const HAND_CAP = 7;

export function createMatch(seed, level = 1) {
  const rng = makeRng(seed);
  const state = {
    seed,
    level,
    rng,
    round: 0,
    screen: 'title', // title | play | win | loss
    log: 'The Warden is watching your hand…',
    stats: { lanesWon: 0, lanesLost: 0, damageDealt: 0, damageTaken: 0 },
    streak: 0,
    lastClash: null,
    you: freshSide('You', 20, buildDeck(rng)),
    foe: freshSide('The Tide Warden', 18 + level * 2, buildDeck(rng)),
    lanes: [[], [], []], // your played cards per lane
    foeLanes: [[], [], []],
    intent: [], // [{ card, lane }] telegraphed by the foe
  };
  drawCards(state, state.you, 5);
  drawCards(state, state.foe, 5);
  return state;
}

function freshSide(name, life, deck) {
  return { name, life, maxLife: life, deck, hand: [], discard: [], energy: 0, maxEnergy: 0 };
}

export function drawCards(state, side, count) {
  for (let i = 0; i < count && side.hand.length < HAND_CAP; i++) {
    if (side.deck.length === 0) {
      side.deck = side.discard.splice(0).reverse();
      if (side.deck.length === 0) break;
    }
    side.hand.push(side.deck.pop());
  }
}

// Energy grows by one each round, from 3 up to 8, so early rounds are
// skirmishes and late rounds are full-lane brawls.
export function roundEnergy(round) {
  return Math.min(2 + round, 8);
}

export function startRound(state) {
  state.round += 1;
  state.lanes = [[], [], []];
  state.foeLanes = [[], [], []];
  state.lastClash = null;
  const energy = roundEnergy(state.round);
  state.you.energy = state.you.maxEnergy = energy;
  state.foe.energy = state.foe.maxEnergy = energy;
  if (state.round > 1) {
    drawCards(state, state.you, 2);
    drawCards(state, state.foe, 2);
  }
  state.intent = planIntent(state);
  const spent = state.intent.reduce((sum, p) => sum + p.card.cost, 0);
  state.foe.energy = state.foe.maxEnergy - spent;
  state.log = `Round ${state.round} — the Warden telegraphs ${state.intent.length} card${state.intent.length === 1 ? '' : 's'}. Counter the lanes that matter.`;
}

// Combo bonus for one lane's cards: the best single combination counts.
export function comboBonus(cards) {
  if (cards.length < 2) return { bonus: 0, label: '' };
  const bySuit = {};
  for (const c of cards) bySuit[c.suit] = (bySuit[c.suit] || 0) + 1;
  const biggestSuit = Math.max(...Object.values(bySuit));
  const distinctSuits = Object.keys(bySuit).length;
  const costs = [...new Set(cards.map((c) => c.cost))].sort((a, b) => a - b);
  let run = 1;
  let bestRun = 1;
  for (let i = 1; i < costs.length; i++) {
    run = costs[i] === costs[i - 1] + 1 ? run + 1 : 1;
    bestRun = Math.max(bestRun, run);
  }
  const options = [
    biggestSuit >= 3 ? { bonus: 5, label: 'Suit Triple +5' } : null,
    biggestSuit === 2 ? { bonus: 2, label: 'Suit Pair +2' } : null,
    bestRun >= 3 ? { bonus: 4, label: 'Cost Run +4' } : null,
    distinctSuits >= 3 ? { bonus: 3, label: 'Prism +3' } : null,
  ].filter(Boolean);
  options.sort((a, b) => b.bonus - a.bonus);
  return options[0] || { bonus: 0, label: '' };
}

export function laneTotal(cards) {
  return cards.reduce((sum, c) => sum + c.power, 0) + comboBonus(cards).bonus;
}

// What a lane will total once the telegraphed intent lands in it.
export function intentCardsIn(state, lane) {
  return state.intent.filter((p) => p.lane === lane).map((p) => p.card);
}

export function canPlay(state, card) {
  return state.screen === 'play' && card.cost <= state.you.energy;
}

export function playCard(state, cardId, lane) {
  const idx = state.you.hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return null;
  const card = state.you.hand[idx];
  if (!canPlay(state, card)) return null;
  state.you.hand.splice(idx, 1);
  state.you.energy -= card.cost;
  state.lanes[lane].push(card);
  if (card.ability === 'spark') drawCards(state, state.you, 1);
  state.log = `${card.name} takes the ${LANE_NAMES[lane]}${card.ability === 'spark' ? ' — Spark draws a card!' : '.'}`;
  return card;
}

// End the turn: the intent lands, all three lanes clash, damage flies.
export function resolveRound(state) {
  for (const play of state.intent) {
    const idx = state.foe.hand.findIndex((c) => c.id === play.card.id);
    if (idx >= 0) state.foe.hand.splice(idx, 1);
    state.foeLanes[play.lane].push(play.card);
  }
  state.intent = [];
  const results = [];
  for (let lane = 0; lane < 3; lane++) {
    const mine = laneTotal(state.lanes[lane]);
    const theirs = laneTotal(state.foeLanes[lane]);
    let damage = 0;
    let winner = 'tie';
    if (mine > theirs) {
      winner = 'you';
      damage = mine - theirs + countAbility(state.lanes[lane], 'pierce') * 2;
      damage = Math.max(0, damage - countAbility(state.foeLanes[lane], 'aegis') * 2);
      state.foe.life -= damage;
      heal(state.you, countAbility(state.lanes[lane], 'drain') * 2);
      state.stats.lanesWon += 1;
      state.stats.damageDealt += damage;
    } else if (theirs > mine) {
      winner = 'foe';
      damage = theirs - mine + countAbility(state.foeLanes[lane], 'pierce') * 2;
      damage = Math.max(0, damage - countAbility(state.lanes[lane], 'aegis') * 2);
      state.you.life -= damage;
      heal(state.foe, countAbility(state.foeLanes[lane], 'drain') * 2);
      state.stats.lanesLost += 1;
      state.stats.damageTaken += damage;
    }
    results.push({ lane, mine, theirs, winner, damage });
  }
  state.lastClash = results;
  for (let lane = 0; lane < 3; lane++) {
    state.you.discard.push(...state.lanes[lane]);
    state.foe.discard.push(...state.foeLanes[lane]);
  }
  if (state.foe.life <= 0 && state.you.life > 0) state.screen = 'win';
  else if (state.you.life <= 0) state.screen = 'loss';
  const won = results.filter((r) => r.winner === 'you').length;
  state.log = state.screen === 'win'
    ? 'The Warden\'s lantern goes dark. Victory!'
    : state.screen === 'loss'
      ? 'Your lantern gutters out…'
      : `Clash! You took ${won} of 3 lanes. The Warden is already plotting.`;
  return results;
}

function countAbility(cards, ability) {
  return cards.filter((c) => c.ability === ability).length;
}

function heal(side, amount) {
  side.life = Math.min(side.maxLife, side.life + amount);
}

// A hand-picked mid-duel tableau for the cover screenshot: real cards,
// real totals, both hands on the table, intent face up.
export function stageTableau(state) {
  const take = (side, names) => names.map((n) => {
    const card = makeCard(findTemplate(n));
    side.hand = side.hand.filter((c) => c.name !== n);
    return card;
  });
  state.round = 4;
  state.screen = 'play';
  state.you.life = 16;
  state.foe.life = 13;
  state.you.energy = 4;
  state.you.maxEnergy = 6;
  state.foe.maxEnergy = 6;
  state.lanes = [
    take(state.you, ['Ember Duelist', 'Cinder Pup']),
    take(state.you, ['Wavecaller']),
    [],
  ];
  state.foeLanes = [
    take(state.foe, ['Reef Guard']),
    take(state.foe, ['Bramble Witch', 'Thorn Cub']),
    take(state.foe, ['Star Moth']),
  ];
  state.you.hand = ['Pyre Knight', 'Pearl Oracle', 'Comet Fox', 'Root Warden', 'Tide Sprite']
    .map((n) => makeCard(findTemplate(n)));
  state.foe.hand = ['Magma Wyrm', 'Moon Herald', 'Vine Stalker', 'Lantern Keeper']
    .map((n) => makeCard(findTemplate(n)));
  // East threatens 7 — exactly what the Pyre Knight in hand answers.
  state.intent = [
    { card: state.foe.hand[2], lane: 2 },
    { card: state.foe.hand[1], lane: 0 },
  ];
  state.foe.energy = 0;
  state.stats = { lanesWon: 5, lanesLost: 4, damageDealt: 11, damageTaken: 7 };
  state.log = 'Round 4 — the Warden telegraphs 2 cards. Counter the lanes that matter.';
  return state;
}
