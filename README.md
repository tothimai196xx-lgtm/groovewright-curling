# GROOVEWRIGHT v3 — open the sluice gate: deep grooves run as channels, ballast stones carve or curl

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

v3 adds two working layers on that law:

- **Sluice gates** — every lock has a gate with its own flow strength.
  Open it between throws (`G`) and meltwater runs down the deep
  tramlines, turning them into a **channel** that accelerates and steers
  a stone along the written line, while shallow writing is **washed
  away**. Close the gate to drain their channel before they ride it.
- **Stone ballast classes** — pick **light / standard / heavy** before
  the throw (`B`, badge L/S/H on every stone). Heavy carves a deep
  trench, curls little, shrugs off groove capture and drives through
  guards; light curls hard, captures eagerly and is carried furthest by
  the sluice channel.

## Play

Serve `game/` with any static server and open `index.html` in a desktop
browser (no network, no build step):

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
```

- Drag on the sheet to aim, mouse wheel for weight, `Q`/`E` for turn,
  `1`–`0` to call a shot type (incl. junction switch, groove-cut,
  sluice-channel and ballast shot), `SPACE` to throw.
- Between throws: `G` opens/closes the **sluice gate**, `B` cycles
  **ballast class** (light/standard/heavy).
- While your stone slides, hold `SPACE` or the mouse to sweep: erase mode
  scrubs the groove out, `R` toggles **reshape** mode to bend it.
- `V` ghost replay · `P` puzzle problems · `X` 2P hotseat · `M` menu ·
  `T` tournament · `C` career · `H` 128 named shots · `N` next lock.

## What's inside

- **24 canal locks** — each with its own width, cross-fall, pebble,
  groove-carving depth and sluice-gate flow, from Ashby Top Lock to
  Tidepool Lock.
- **48 named skips** with personalities (groove trust, switch trust, cut
  bias, sluice trust, ballast bias, aggression, guard bias, brushes,
  nerve). The AI simulates candidate throws through the groove field —
  including junction switches, groove-cuts, opening/closing the sluice
  gate and picking a ballast class — and explains its call in the audit
  strip.
- **128 named shots/challenges** chalked on the lock-house wall.
- **16 ice states** (keen dawn ice to spring thaw) × **10 shot types**
  (draw, guard, take-out, freeze, raise, groove-ride, junction switch,
  groove-cut, sluice-channel, ballast shot) = **184,320 setups**
  (24 × 48 × 16 × 10).
- Groove law: depth tiers, junction switches, groove-cuts with ownership,
  refreeze between ends, reshape brushing.
- Sluice law: gate flow per lock, deep tramlines flood into a carrying
  channel, shallow writing washes away, closing drains the channel,
  refreeze drains it too — gates opened and channel metres audited.
- Ballast law: 3 classes with real mass — carve depth, curl, groove
  capture, channel carry and collision momentum all change with class.
- Ledger layer: **36 called-shot contracts**, ghost/what-if replay, house
  zoom + caliper, **36 puzzle problems**, 2P hotseat.
- Full curling rules: ends, hammer, free-guard zone, hog line, house
  scoring, elastic collisions with spin transfer, late curl.
- Tournament flight (8 skips), lock-keeper career ledger, end-by-end
  scoreboard, and an audit strip explaining why every stone stopped where
  it did — channel metres, gates opened, ballast class, deep metres,
  junctions, cuts, refreeze, caliper, ghost verdict.

## Hand-in + self-test

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # copies game/ + screenshots/, writes dossier.json
node test/selftest.mjs                                # deterministic physics, sluice, ballast, AI match
```

`main.ts` (Node 22, standard library only) also audits the content counts
against the title on every run. `vendor/makefun-game.ts` is the kit library,
unchanged. MIT licensed (see `LICENSE`).

<sub>Entered on [make.fun](https://make.fun/?ref=wxz47nrz&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
