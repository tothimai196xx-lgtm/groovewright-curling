# GROOVEWRIGHT — curling where the ice remembers

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125?ref=wxz47nrz)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/tothimai196xx-lgtm/groovewright-curling/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125?ref=wxz47nrz)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/tothimai196xx-lgtm/groovewright-curling/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125?ref=wxz47nrz)

Every stone carves a **groove** into the frozen canal lock. Later stones
crossing a written line are captured and steered along it, running keener
and straighter. **Sweeping erases the groove** ahead of your stone and kills
the curl — so the brush decides whether a line is ridden or scrubbed out.

## Play

Serve `game/` with any static server and open `index.html` in a desktop
browser (no network, no build step):

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
```

- Drag on the sheet to aim, mouse wheel for weight, `Q`/`E` for turn,
  `1`–`6` to call a shot type, `SPACE` to throw.
- While your stone slides, hold `SPACE` or the mouse to sweep: the brush
  trail shows the groove being erased in front of the stone.
- `M` menu · `T` tournament · `C` career · `H` 48 named shots · `N` next lock.

## What's inside

- **12 canal locks** — each with its own width, cross-fall, pebble and
  groove-carving depth, from Ashby Top Lock to the Larkspur Flight final.
- **24 named skips** with personalities (groove trust, aggression, guard
  bias, brushes, nerve). The AI actually simulates candidate throws through
  the groove field and explains its call in the audit strip.
- **48 named shots/challenges** chalked on the lock-house wall.
- **8 ice states** (keen dawn ice to black lock ice) × **6 shot types**
  (draw, guard, take-out, freeze, raise, groove-ride) = **13,824 setups**
  (12 × 24 × 8 × 6).
- Full curling rules: ends, hammer, free-guard zone, hog line, house
  scoring, elastic collisions with spin transfer, late curl.
- Tournament flight (8 skips), lock-keeper career ledger, end-by-end
  scoreboard, and an audit strip explaining why every stone stopped where
  it did — groove metres captured, sweep metres, depth erased.

## Hand-in + self-test

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/, writes dossier.json
node test/selftest.mjs                                # deterministic physics, scoring, AI match
```

`main.ts` (Node 22, standard library only) also audits the content counts
against the title on every run. `vendor/makefun-game.ts` is the kit library,
unchanged. MIT licensed (see `LICENSE`).

<sub>Entered on [make.fun](https://make.fun/?ref=wxz47nrz&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
