// cards.js — the four suits and the card pool for Ember & Tide.
// Every suit is told apart by colour AND shape, never by text alone:
// ember is a red triangle, tide a blue circle, thorn a green diamond,
// star a gold star. A card carries a cost (energy), a power (lane
// strength) and sometimes a keyword ability.

import { shuffle } from './rng.js';

export const SUITS = {
  ember: { name: 'Ember', shape: '▲', hue: '#ff5a3c', deep: '#7a1e10', glow: '#ffb199' },
  tide: { name: 'Tide', shape: '●', hue: '#2ea8ff', deep: '#0d3a63', glow: '#a5dcff' },
  thorn: { name: 'Thorn', shape: '◆', hue: '#3fd97a', deep: '#0f4d2a', glow: '#a9f2c4' },
  star: { name: 'Star', shape: '★', hue: '#ffc93c', deep: '#6b4a05', glow: '#ffe9a8' },
};

export const ABILITIES = {
  pierce: { label: 'Pierce', text: 'Win lane: +2 damage' },
  aegis: { label: 'Aegis', text: 'Lose lane: −2 damage' },
  drain: { label: 'Drain', text: 'Win lane: heal 2' },
  spark: { label: 'Spark', text: 'On play: draw a card' },
};

// name, suit, cost, power, ability — 28 original cards, cheap to huge.
const POOL = [
  ['Cinder Pup', 'ember', 1, 2, null],
  ['Ash Archer', 'ember', 2, 3, 'pierce'],
  ['Ember Duelist', 'ember', 2, 4, null],
  ['Coal Golem', 'ember', 3, 5, 'aegis'],
  ['Pyre Knight', 'ember', 4, 7, 'pierce'],
  ['Magma Wyrm', 'ember', 5, 9, null],
  ['Sunforge Titan', 'ember', 7, 13, 'pierce'],
  ['Tide Sprite', 'tide', 1, 2, 'spark'],
  ['Reef Guard', 'tide', 2, 3, 'aegis'],
  ['Wavecaller', 'tide', 3, 4, 'spark'],
  ['Pearl Oracle', 'tide', 3, 5, 'drain'],
  ['Storm Leviathan', 'tide', 5, 8, 'aegis'],
  ['Abyssal Queen', 'tide', 6, 11, 'drain'],
  ['Thorn Cub', 'thorn', 1, 3, null],
  ['Bramble Witch', 'thorn', 2, 3, 'drain'],
  ['Vine Stalker', 'thorn', 3, 5, 'pierce'],
  ['Root Warden', 'thorn', 4, 6, 'aegis'],
  ['Grove Ancient', 'thorn', 6, 10, 'drain'],
  ['Star Moth', 'star', 1, 2, 'spark'],
  ['Comet Fox', 'star', 2, 4, null],
  ['Moon Herald', 'star', 3, 5, 'spark'],
  ['Eclipse Dancer', 'star', 4, 6, 'drain'],
  ['Nova Serpent', 'star', 5, 9, 'pierce'],
  ['Astral Phoenix', 'star', 7, 12, 'drain'],
  ['Lantern Keeper', 'star', 2, 3, 'aegis'],
  ['Kindling Imp', 'ember', 1, 3, null],
  ['Mist Ferryman', 'tide', 2, 4, null],
  ['Mossback Bear', 'thorn', 3, 6, null],
];

let nextId = 1;

export function makeCard(template) {
  const [name, suit, cost, power, ability] = template;
  return { id: nextId++, name, suit, cost, power, ability };
}

export function findTemplate(name) {
  return POOL.find((t) => t[0] === name);
}

// A 30-card deck: the whole pool plus a second copy of two cheap cards,
// shuffled with the duel's seeded rng.
export function buildDeck(rng) {
  const extra = [POOL[0], POOL[7]];
  return shuffle(rng, [...POOL, ...extra].map(makeCard));
}
