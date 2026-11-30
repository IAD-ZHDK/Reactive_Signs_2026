# Reactive Signs 2026

Interactive posters built with [p5.js](https://p5js.org/) that react to visitors
moving through the room. An overhead camera tracks people and broadcasts their
position; each poster reads that position and responds. When the camera is not
running, the **mouse** stands in for a person, so you can build and test
everything in the browser.

![Example poster: a checkerboard tunnel that reacts to the tracked position](docs/tunnel-poster.gif)

## Repository structure

- **`2027_Exhibition/`** — the exhibition app (this is what runs on location).
  One poster fills the screen and reacts to the tracked position.
  - `Teams/Example/` — untouched reference poster.
  - `Teams/Team1/` … `Teams/Team6/` — **where each team writes their poster**
    (edit `sketch.js`).
  - `Teams/libraries/` — `p5.min.js` and `p5.posterControl.js`.
  - `InfinityRoom/` — 3D preview of the mirrored exhibition room (no tracking).
  - `Tracking/` — top-down view that visualises the tracked position.
- **`realSenseTrackerOSC/`** — camera pose detection that broadcasts the position.
- **`library/`** — source of the poster-support library (`postercontrol`). The
  built file already ships in `2027_Exhibition/Teams/libraries/`, so you only
  need this to **modify the library itself**. See [`library/README.md`](library/README.md).
- **`scripts/`** — helpers to launch the exhibition and to sync each team's
  poster from their fork. See [`scripts/README.md`](scripts/README.md).

## Running the exhibition

In VS Code, use the **Live Server** extension: right-click
`2027_Exhibition/index.html` → **Open with Live Server**. It serves on
`http://localhost:5500/`, so the three views are:

- `http://localhost:5500/2027_Exhibition/` — the poster
- `http://localhost:5500/2027_Exhibition/InfinityRoom/` — the room preview
- `http://localhost:5500/2027_Exhibition/Tracking/` — the tracking view

## Setting up your fork (using GitHub Desktop)

Your poster is pulled into the exhibition automatically from **your fork** of
this repository. You only need [GitHub Desktop](https://desktop.github.com/). Set it up once:

1. **Fork the repository.** Open this repo on github.com and click the **Fork**
   button (top right). GitHub makes your own copy, e.g.
   `github.com/<you>/Reactive_Signs_2026`.
2. **Open your fork in GitHub Desktop.** On your fork's page click the green
   **Code** button → **Open with GitHub Desktop**, then choose a folder on your
   computer to save it. (If it asks _"How are you planning to use this fork?"_,
   pick **"To contribute to the parent project."**)
3. **Edit your poster.** Open the project folder and work **only inside your
   team folder**, e.g. `2027_Exhibition/Teams/Team3/` — edit `sketch.js` (and
   `index.html` if you add assets). Do **not** touch any other team's folder or
   the shared files (`teams.js`, `Teams/libraries/`, the top-level
   `index.html`). Touching shared files can cause conflicts.
4. **Save your work back to GitHub** whenever you have a new version. In GitHub
   Desktop:
   - Your changed files appear on the left. Make sure the bar at the top says
     **Current Branch: main**.
   - At the bottom left, type a short summary (e.g. _"Update poster"_) and click
     **Commit to main**.
   - Click **Push origin** (top right) to upload it to your fork.

   > It must be the **main** branch — the exhibition pulls each team's `main`.
   > Work left on another branch will not show up.

That's it. Once your latest poster is pushed to your fork's `main`, the
exhibition is updated from it during the regular sync (see
[`scripts/README.md`](scripts/README.md)).

## Writing a poster

Each team works inside their own folder, **`2027_Exhibition/Teams/Team1/`** …
**`Teams/Team6/`** — edit `sketch.js` (and `index.html` if you add assets).
`Teams/Example/` is the untouched reference. **Only edit files inside your own
team folder** — this keeps the sync workflow clean (see
[`scripts/README.md`](scripts/README.md)).

A sketch only needs `setup()` and `draw()`. Call `createPosterCanvas()` in
`setup()` — it creates the correctly-sized canvas, connects tracking, and
handles window resizing for you:

```javascript
function setup() {
  createPosterCanvas();
}

function draw() {
  background(0);
  circle(poster.position.x, poster.position.y, poster.vw * 20);
}
```

Read the tracked position through these variables (do **not** use `mouseX` /
`mouseY` directly, or the poster will not work with tracking):

```javascript
poster.position.x / .y   // tracked position, in pixels
poster.posNormal.x / .y  // same, normalised 0..1
poster.vw / poster.vh    // 1% of viewport width / height (safer than pixels)
```

Because the camera looks **down** on the room:

- `x` = movement **left ↔ right** across the room.
- `y` = movement **toward ↔ away from the screen** (depth).

The poster and both previews share the dimensions in
`2027_Exhibition/poster-dimensions.js` (currently 480 × 1200 pixels). Edit that
file to change the screen size.

## Presentation mode

Open the exhibition `index.html` and switch between team posters by keyboard:
**← / →** to step through them, **number keys 1–9** to jump to a team. The team
list lives in [`2027_Exhibition/teams.js`](2027_Exhibition/teams.js). The same
list feeds the Infinity Room, where each screen can show any team's poster live.

## Recording

The library can capture the canvas: press **Shift-R** to start recording and
**Shift-S** to stop and save to your downloads folder.
