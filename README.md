[![DeepBag | Basketball training and shot tracking](docs/cover.jpg)](https://phillipvedder.github.io/DeepBag/)

<p align="center">
  <a href="https://phillipvedder.github.io/DeepBag/"><strong>Live demo</strong></a>
  &middot; <a href="#run-locally">Setup</a>
  &middot; <a href="docs/engineering.md">Engineering</a>
  &middot; <a href="https://github.com/PhillipVedder/DeepBag/actions/workflows/deepbag.yml">Tests</a>
</p>

## Which moves hold up on game day?

A stepback can feel automatic in practice. Does it still fall against a defender?
I built **DeepBag** to track the move behind each shot, where it came from, and
whether it went in. Training and game attempts stay separate, so you can compare
the two before deciding what to work on next.

<p align="center">
  <a href="docs/my-bag.png"><img width="24%" src="docs/my-bag.png" alt="My Bag: starter moves and weekly goal"></a>
  <a href="docs/shot-map.png"><img width="24%" src="docs/shot-map.png" alt="Shot Map: live court showing three moves"></a>
  <a href="docs/library.png"><img width="24%" src="docs/library.png" alt="Library: signature moves filtered by position"></a>
  <a href="docs/warm-up.png"><img width="24%" src="docs/warm-up.png" alt="Warm-up: timed pre-game routine"></a>
</p>

**Try a possession.** In the [demo](https://phillipvedder.github.io/DeepBag/), choose
**Add all 5**, then **Log shots**. Pick **Stepback 3** and tap inside the arc.
DeepBag rejects the make. Tap beyond the line and the scoreboard adds three points.
Switch to **Game** for the next shot, then save to see the two sessions filed separately.

## One workout, three views

These are the same 28 attempts. The player went **3 for 3 from the left wing**
but only **1 for 3 from the right**. The dots show which move they used. The
clusters show how many tries went into that result.

<p align="center">
  <img width="32%" src="docs/Dots.png" alt="Dots: move shapes and shot outcomes">
  <img width="32%" src="docs/Clusters.png" alt="Clusters: court grouped by attempt count">
  <img width="32%" src="docs/Heatmap.png" alt="Heatmap: accuracy and volume by area">
</p>

**Dots** use a different shape for each move. **Clusters** count attempts in each
area. In the **heatmap**, larger glows mean more shots, and green starts at 50% accuracy.

[View the full desktop shot chart and scoring breakdown](docs/court-wide.png)

### Between sessions

- **Build a repertoire.** Search 47 illustrated signatures by move or player, add several at once, or create a move with a personal practice cue.
- **Measure progress.** Set a weekly shot goal, review six weeks of training volume and compare 2PT and 3PT accuracy by session or move.
- **Keep your history.** Undo a stray tap, redo a correction, or archive a move without losing its recorded shots.
- **Get ready to play.** Customize a stretch routine and run timed intervals alongside the checklist.

## Under the hood

One **React Native** and **TypeScript** codebase runs on iOS, Android and the web
through **Expo**. The demo opens without an account. Your sessions stay in the
current browser or app installation. There is no cloud sync or account recovery.

| Design decision | Where to look |
| --- | --- |
| The line you see is the line that scores. The SVG court and scoring logic share arc and corner geometry, with taps stored as normalized coordinates. | [Court geometry](src/lib/court.ts) · [Renderer](src/components/Court.tsx) |
| Every percentage comes from the underlying attempts. Undo, filtering and session changes do not need separate counters. | [Statistics](src/lib/stats.ts) · [State transitions](src/store/reducer.ts) |
| Local storage loads before the first write. Rapid changes are serialized, and a failed write can be retried. | [Persistence](src/store/StoreContext.tsx) · [Tests](tests/deepbag.test.cjs) |

## Run locally

Use Node.js 22 and npm.

```sh
git clone https://github.com/PhillipVedder/DeepBag.git
cd DeepBag
npm ci
npm run web
```

For a simulator, use `npm run ios` or `npm run android` with a compatible Expo SDK 51
client. Run `npm run typecheck` and `npm test` to check the code, or `npm run build:web`
to export the web app.

[Native setup, build instructions and scoring rules](docs/engineering.md) · [Apache 2.0 license](LICENSE)

---

Built by [Phillip Vedder](https://github.com/PhillipVedder) · [Melt](https://github.com/PhillipVedder/melt-portfolio) · [Gym Paradise](https://github.com/PhillipVedder/gym-paradise)
