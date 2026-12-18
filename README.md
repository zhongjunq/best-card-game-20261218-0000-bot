# Ember & Tide — a three-lane card duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zhongjunq/best-card-game-20261218-0000-bot/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zhongjunq/best-card-game-20261218-0000-bot/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

The Tide Warden shows its hand before it strikes. Every round it
**telegraphs its intent** — dashed cards reveal exactly what it will
play and in which of the three lanes. You spend energy countering the
lanes that matter (or concede one and crush the other two), then every
lane clashes: the higher total deals the difference as damage to the
loser's life. First lantern out loses.

## How to play

- Click a card in your hand, then click a lane to play it there.
- Energy refills each round and grows from 3 to 8; unplayed cards stay.
- **End Turn** (Space) lands the Warden's intent and clashes all lanes.
- Win to face a stronger Warden and build a streak; lose and retry.

### Combos — cards combine three ways

| Combo | Bonus |
| --- | --- |
| Suit Pair (2 of a suit in a lane) | +2 |
| Suit Triple (3 of a suit) | +5 |
| Cost Run (costs like 1-2-3) | +4 |
| Prism (3 different suits) | +3 |

Suits are told apart by colour **and** shape: ▲ Ember (red),
● Tide (blue), ◆ Thorn (green), ★ Star (gold).

Keywords: **Pierce** +2 damage when its lane wins · **Aegis** −2 damage
when its lane loses · **Drain** heal 2 on a lane win · **Spark** draw a
card when played.

### Controls

Mouse: click card → click lane. Keyboard: `1`–`7` select a card,
`Q`/`W`/`E` play it to the West/Heart/East lane, `Space` ends the turn,
`Esc` deselects, `M` mutes the synthesized sound effects, `R` rematches.

## Run it

Static files, no build step, no network. Serve `game/` with any static
server, or use the bundled one:

```sh
node serve.ts        # then open http://127.0.0.1:8080/
```

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/src/cards.js` — suits, keywords, the 28-card pool
- `game/src/state.js` — duel rules, combos, clash resolution
- `game/src/ai.js` — the Warden's telegraphed-intent planner
- `game/src/render.js` — the table, cards and overlays as HTML
- `game/src/table.css` — felt, gold trim, deal/flip/snap animation
- `game/src/audio.js` — WebAudio-synthesized effects (no audio files)
- `game/src/effects.js` — damage floaters, shake, victory confetti
- `game/src/main.js` — input, turn flow, `?shot=` screenshot states
- `game/src/rng.js` — seeded randomness for reproducible duels

MIT licensed. An original game: its own name, cards, art and rules.
