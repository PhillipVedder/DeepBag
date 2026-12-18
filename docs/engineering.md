# DeepBag engineering notes

[Project overview](../README.md) / [Live demo](https://phillipvedder.github.io/DeepBag/) / [Desktop layout](court-wide.png)

## Run

Use Node.js 20 or 22 and npm. Run one target at a time from the repository root.

```sh
npm ci
npm run web       # browser, usually http://localhost:8081
npm run ios       # macOS, Xcode and an installed iOS Simulator runtime
npm run android   # Android SDK with an emulator running
```

This branch keeps **Expo SDK 51 / React Native 0.74**. Use a matching Expo Go
client on the simulator or emulator; a newer Expo Go client may reject the SDK.
[Expo Go downloads by SDK](https://expo.dev/go). For a local build without Expo Go,
use the platform tools and `npx expo run:ios` or `npx expo run:android`. These
generate native project files if needed and may prompt for an app identifier.

The project sets `legacy-peer-deps=true` in `.npmrc` for the pinned dependency tree.
If the global npm cache isn't writable, try `npm ci --cache /tmp/deepbag-npm-cache`.
No backend, API keys, sign-in or remote images are needed.

## Check and build

```sh
npm run typecheck
npm test
npx expo export --platform all --output-dir dist
```

For a standalone web build, use `npm run build:web`. For the project site,
`DEEPBAG_BASE_URL=/DeepBag npm run build:web` supplies the project path through
[app.config.js](../app.config.js). That prefix applies to the script, fonts and
image URLs. The default Metro and native configurations remain unchanged.

The [GitHub Actions workflow](../.github/workflows/deepbag.yml) runs the type
checker, tests and production web export on pull requests to main. On main, it
also publishes the generated site. Only the deployment job has Pages write
access. No generated bundles are checked into the source branch.

The tests compile the domain code to `.expo/checks` and use Node's test runner.
Export produces JavaScript bundles and assets for all three targets, not signed
store binaries. To make a distribution build, configure your own Expo project,
identifiers and signing credentials, then run `npx eas-cli build:configure` and
`npx eas-cli build --platform ios` or `npx eas-cli build --platform android`.
Review SDK and store requirements before publishing.

## Design review

The earlier build put a lot of visual weight on repeated rings, gradients and
framed panels. It took too much scrolling to compare moves. The new layout uses
a sports-print cover, condensed Barlow headings, Inter for controls and numbers,
and illustrated player cards. Orange identifies primary actions and selection;
green and red distinguish makes and misses on a dark court. Phones use bottom
navigation. Wide screens put navigation above the content and the scoring table
beside the court.

The larger problems were behavioral. Removing a move could erase past workouts;
a marker could change identity when the bag order changed; and a session could
carry a different category from its shots. Removal now archives moves, markers
stay attached to their IDs, and the save sheet explicitly handles mixed drafts.

Design references used as review guides, not runtime dependencies:

- [Anthropic Frontend Design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md):
  pick one visual direction and carry it through imagery, typography and layout.
- [Impeccable](https://github.com/pbakaus/impeccable): critique the initial hierarchy,
  simplify repeated elements, then check and refine the actual app at several sizes.
- [Vercel Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines/blob/main/command.md):
  label controls, give feedback, align live figures and offer undo or confirmation.

The 47 player illustrations, cover and hoop artwork are generated sports
illustrations, not official NBA photos or endorsements. The art is bundled in
`assets/`; [art.ts](../src/data/art.ts) maps stable move IDs to images.

## Workflows and defaults

- **My Bag:** starts empty. Add one starter, use **Add all 5** (accessible name
  "Add Sample Moves"), browse the library or create a move with a range and
  practice cue. Cards show Training and Game makes/attempts, FG% and total makes.
  Open a card for its description, shooting splits, recent sessions and logging.
  Removed moves can be restored, including custom moves. Their attempts remain
  in history and all-time totals.
- **Progress:** tap the weekly goal to change the default of 100 training attempts,
  see six weeks of activity and compare all-time training and game splits.
  Weeks start Monday at local midnight. Saved shots use the session date;
  live attempts use their own timestamps.
- **Library:** search by player or move, with or without accents. Filter by
  position and designated range. Open a card for the practice description.
  Add a single move or select multiple across filters. First-time additions
  start at zero. Restoring a previous move brings its history back.
- **Shot Map:** pick a move, context and outcome, then tap the court or use
  **Log by spot** for ten named locations. Undo removes only the latest live
  attempt. Redo is available for six seconds and restores that exact attempt.
  Filters affect the plot and breakdown, not what is logged, saved or cleared.
  The header shows the complete live score.
- **Sessions:** save a draft with a date, optional label and type. A mixed draft
  defaults to separate Training and Game maps, or choose one category to
  reclassify every attempt. Saved maps are grouped by date and filterable by
  type. Clearing a draft never clears saved maps. Deleting a saved map removes
  its attempts and recomputes totals. Both actions require confirmation.
- **Warm-up:** four default stretches, custom additions, checkboxes and reset.
  The optional 15/30/45/60-second timer runs across tabs. Completion is manual;
  resetting the routine keeps the custom stretches. Timer state is transient.

## Shot map math

[Court.tsx](../src/components/Court.tsx) draws a 500 by 470 SVG half-court, baseline
at the bottom. A tap is stored as `x = locationX / width`, `y = locationY / height`,
clamped to [0, 1]. Gestures moving more than nine layout units are ignored.
The renderer and [scoring functions](../src/lib/court.ts) share the rim (250, 417.5),
arc radius (237.5) and straight corners (x = 30 and 470). On or inside the line
counts as 2PT; beyond it counts as 3PT. A range-specific move blocks makes
outside its range. Misses can be recorded anywhere and use the actual location.

[MapTools](../src/components/MapTools.tsx) combines move (none selected means all),
outcome and range filters. The same set drives points, makes, misses, attempts
and percentage for each range. No attempts is shown as a dash, not 0%.

- **Dots:** green filled marks for makes, red marks with dark centers for misses.
  Nine distinct shapes are followed by numbered markers. The picker and legend
  share the same key, even after archiving and restoring a move.
- **Clusters:** group by a 20 by 20 grid. A cell's count appears at its center.
  Radius is `min(55, 14 + 7 * sqrt(count))`. At least 50% accuracy is green,
  otherwise red.
- **Heatmap:** the same cells and accuracy threshold drive overlapping radial
  gradients. Radius is `min(120, 32 + 16 * sqrt(count))`.

## Architecture and data

Expo and TypeScript keep native and web on one codebase. React Context and a
[pure reducer](../src/store/reducer.ts) handle the four screens without an extra
state library. `react-native-svg` handles the court and markers. The shared
[UI kit](../src/components/ui.tsx) supplies buttons, sheets and segmented controls.
[App.tsx](../App.tsx) keeps the shot map and timer mounted across tab changes.

[StoreContext](../src/store/StoreContext.tsx) reads AsyncStorage key
`deepbag-state-v1` (browser localStorage on web). The JSON snapshot holds
`moves`, `archived`, `shots`, `sessions`, `stretches` and `goal`. Existing saves
keep their IDs and attempts. Missing marker, range, archive and goal fields
receive defaults. Writes are serialized after hydration; a failed read does
not write an empty bag over the original. Failed writes expose a retry action.

A shot without `sessionId` is a live draft and survives restart. Statistics are
derived from shots rather than independently incremented counters. This is
single-device storage with no cloud backup: clearing the app's storage or
browser site data removes the history. Native and web stores are independent.

[Move Studio and footage tagging](../src/components/AiPlaceholder.tsx) are
placeholders only. There is no upload, analysis or model integration.
