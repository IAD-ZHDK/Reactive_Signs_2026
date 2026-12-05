// Reactive Signs 2026 — write your poster here.
//
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height



// Reactive Signs 2026
// Generative circle grid — no external images needed


// Reactive Signs 2026
// Generative circle grid

let gridSize = 60;

function setup() {
  createPosterCanvas();
  noStroke();
}

function draw() {
  background(0);

  // Tracked position
  let x = poster.position.x;
  let y = poster.position.y;

  // Circle size reacts to tracked vertical position
  let d = map(poster.posNormal.y, 0, 1, 5, gridSize * 1.8);

  // Grid only inside the poster canvas
  for (let gx = 0; gx < width; gx += gridSize) {
    for (let gy = 0; gy < height; gy += gridSize) {

      let centerX = gx + gridSize / 2;
      let centerY = gy + gridSize / 2;

      // Distance from tracked position
      let distanceToTracker = dist(centerX, centerY, x, y);

      // Influence of tracking position
      let influence = map(
        distanceToTracker,
        0,
        width / 2,
        d,
        3
      );

      influence = constrain(influence, 3, gridSize);

      fill(255);
      circle(centerX, centerY, influence);
    }
  }

  // Main tracking circle
  fill(255);
  circle(x, y, d);
}