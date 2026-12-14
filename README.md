# makefun-best-turn-based-tactics-game-20261213-1600

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/eleanor-alt/makefun-best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/eleanor-alt/makefun-best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics** — an original turn-based tactics campaign. Command five heroes across three maps on a 12×9 grid: cross the Ember Ford, survive the Thornwood ambush, and bring down Warlord Kaiz in the Ashen Keep.

![Mid-battle in the Thornwood: attack range frames, damage forecast and turn order](screenshots/01-cover.png)
![Map 1: move range and path preview at Ember Ford](screenshots/02-start.png)
![Map 3: Warlord Kaiz enraged, forecast shows the counterattack](screenshots/03-boss.png)
![Campaign victory with run stats](screenshots/04-victory.png)

## Description

- **Complete tactics loop**: title → three escalating maps → player phase / enemy phase turns → map-clear and campaign victory/defeat screens with stats → play again.
- **Grid tactics that read at a glance**: blue move-range tiles with a dotted path preview, red attack-range frames, "IN RANGE" markers on foes you can reach, a turn-order panel with every unit's HP, and a damage **forecast** (hit %, damage, KO, counterattack) before you commit to a strike.
- **Five hero classes with distinct silhouettes and traits**: Bram the Knight (Shieldwall: adjacent allies +2 DEF), Lyra the Archer (range 2–3, +1 from a hill, no point-blank shots), Soren the Mage (arcane bolts ignore half DEF and terrain avoid), Mira the Cleric (heals allies for 8 instead of attacking), Fen the Rogue (forests cost 1, double forest avoid, 25% crit).
- **Five enemy types and a boss**: Brutes, crit-happy Stalkers, magic Hexers, river-crossing Wraiths, and Warlord Kaiz, who enrages (+3 ATK) below half HP. The AI takes its best reachable attack (preferring KOs and your Cleric), otherwise advances on the nearest hero through cover.
- **Terrain changes the plan**: forests grant +20 avoid and +1 DEF, hills grant +10 hit (and archer range), forts grant +15 avoid, +2 DEF and heal 3 HP per turn; rivers and walls block movement. Defenders who survive and can reach you counterattack, and the log explains every miss ("missed (98% to hit, rolled 99)").
- **Polish**: floating damage/heal numbers, move animation, phase banners, a combat log, synthesized WebAudio sound effects (mutable), and a seeded RNG so battles are reproducible.

## Controls

- **Mouse**: click a hero → click a blue tile to move → click a red-framed foe to attack (or an ally to heal with Mira), or Wait. Hover a foe to preview the forecast.
- **Keyboard**: arrows/WASD move the cursor, `Enter` confirms, `Tab` cycles ready heroes, `1`–`5` selects a hero, `Space` waits, `Esc` cancels/undoes a move, `E` ends the turn, `H` help, `M` mute, `R` restarts after victory/defeat.

## Run it

Serve the game folder with any static server and open it in a desktop browser — no network requests, no build step:

```sh
node serve.ts
# then open http://localhost:8080
```

To reproduce the hand-in dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?ref=mfztwn6d&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
