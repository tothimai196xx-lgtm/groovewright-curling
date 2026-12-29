# GROOVEWRIGHT v2 — deep grooves, junction switches, groove-cuts & refreeze

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125?ref=wxz47nrz)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/tothimai196xx-lgtm/groovewright-curling/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125?ref=wxz47nrz)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/tothimai196xx-lgtm/groovewright-curling/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125?ref=wxz47nrz)

Every stone carves a **groove** into the frozen canal lock — under named
law. Grooves have **depth tiers**: shallow writing barely steers and
**refreezes shut** between ends, written lines capture, **deep tramlines**
grip hard and survive. A groove carved across another forms a **junction
switch**: the next stone takes the branch it aligns with. **Hit weight
cuts** an opponent's groove and steals the line. The brush still erases —
or, in **reshape** mode, bends a written line sideways around a guard.

## Play

Serve `game/` with any static server and open `index.html` in a desktop
browser (no network, no build step):

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
```

- Drag on the sheet to aim, mouse wheel for weight, `Q`/`E` for turn,
  `1`–`8` to call a shot type (incl. junction switch + groove-cut),
  `SPACE` to throw.
- While your stone slides, hold `SPACE` or the mouse to sweep: erase mode
  scrubs the groove out, `R` toggles **reshape** mode to bend it.
- `V` ghost replay · `P` puzzle problems · `2` 2P hotseat · `M` menu ·
  `T` tournament · `C` career · `H` 96 named shots · `N` next lock.

## What's inside

- **18 canal locks** — each with its own width, cross-fall, pebble and
  groove-carving depth, from Ashby Top Lock to Ostrov Lock.
- **36 named skips** with personalities (groove trust, switch trust, cut
  bias, aggression, guard bias, brushes, nerve). The AI simulates candidate
  throws through the groove field — including junction switches and
  groove-cuts — and explains its call in the audit strip.
- **96 named shots/challenges** chalked on the lock-house wall.
- **12 ice states** (keen dawn ice to hard refreeze) × **8 shot types**
  (draw, guard, take-out, freeze, raise, groove-ride, junction switch,
  groove-cut) = **62,208 setups** (18 × 36 × 12 × 8).
- Groove law: depth tiers, junction switches, groove-cuts with ownership,
  refreeze between ends, reshape brushing.
- Ledger layer: **24 called-shot contracts**, ghost/what-if replay, house
  zoom + caliper, **24 puzzle problems**, 2P hotseat.
- Full curling rules: ends, hammer, free-guard zone, hog line, house
  scoring, elastic collisions with spin transfer, late curl.
- Tournament flight (8 skips), lock-keeper career ledger, end-by-end
  scoreboard, and an audit strip explaining why every stone stopped where
  it did — deep metres, junctions, cuts, refreeze, caliper, ghost verdict.

## Hand-in + self-test

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/, writes dossier.json
node test/selftest.mjs                                # deterministic physics, scoring, AI match
```

`main.ts` (Node 22, standard library only) also audits the content counts
against the title on every run. `vendor/makefun-game.ts` is the kit library,
unchanged. MIT licensed (see `LICENSE`).

<sub>Entered on [make.fun](https://make.fun/?ref=wxz47nrz&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
