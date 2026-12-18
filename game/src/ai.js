// ai.js — the Tide Warden's brain. It plans its whole turn up front
// and telegraphs it face up, so the player can always read and
// counter it. The plan favours suit pairs, stacks a lane when it is
// ahead on life, and spreads out when it is behind. Higher levels
// spend energy more efficiently and hunt for combos harder.

import { comboBonus, laneTotal } from './state.js';

// Score one candidate plan: raw lane power, combo bonuses, and a
// small reward for threatening two lanes at once (harder to counter).
function scorePlan(plan) {
  const lanes = [[], [], []];
  for (const play of plan) lanes[play.lane].push(play.card);
  let score = 0;
  let threatened = 0;
  for (const cards of lanes) {
    if (cards.length === 0) continue;
    threatened += 1;
    score += laneTotal(cards) + comboBonus(cards).bonus * 0.5;
  }
  if (threatened >= 2) score += 1.5;
  return score;
}

export function planIntent(state) {
  const { foe, rng, level } = state;
  const budget = foe.maxEnergy;
  const affordable = foe.hand.filter((c) => c.cost <= budget);
  if (affordable.length === 0) return [];

  // Try a handful of greedy plans from different starting cards and
  // keep the best; level adds attempts, so the Warden gets sharper.
  const attempts = 6 + level * 4;
  let best = null;
  let bestScore = -Infinity;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const plan = greedyPlan(state, affordable, budget);
    const score = scorePlan(plan) + rng() * 0.6; // a little unpredictability
    if (score > bestScore) {
      bestScore = score;
      best = plan;
    }
  }
  return best || [];
}

function greedyPlan(state, affordable, budget) {
  const { foe, rng } = state;
  const pool = affordable.slice().sort(() => rng() - 0.5);
  // Behind on life: spread across lanes. Ahead: pile into one lane
  // and dare the player to match it.
  const stacking = foe.life >= state.you.life && rng() < 0.45;
  const focusLane = Math.floor(rng() * 3);
  const plan = [];
  let spent = 0;
  const laneCards = [[], [], []];
  for (const card of pool) {
    if (spent + card.cost > budget) continue;
    // Skip weak filler sometimes, so the intent stays readable.
    if (card.power <= 2 && plan.length >= 2 && rng() < 0.5) continue;
    let lane;
    if (stacking) {
      lane = focusLane;
    } else {
      // Prefer a lane where this card completes a suit pair.
      const pairLane = laneCards.findIndex(
        (cards) => cards.length > 0 && cards.every((c) => c.suit === card.suit),
      );
      lane = pairLane >= 0 ? pairLane : emptiestLane(laneCards, rng);
    }
    plan.push({ card, lane });
    laneCards[lane].push(card);
    spent += card.cost;
    if (plan.length >= 3) break;
  }
  return plan;
}

function emptiestLane(laneCards, rng) {
  const counts = laneCards.map((cards) => cards.length);
  const min = Math.min(...counts);
  const options = counts.map((n, i) => (n === min ? i : -1)).filter((i) => i >= 0);
  return options[Math.floor(rng() * options.length)];
}
