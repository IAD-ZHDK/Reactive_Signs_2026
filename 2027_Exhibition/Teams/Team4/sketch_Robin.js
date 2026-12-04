// Reactive Signs 2026 — write your poster here.
// Robin's poster variant
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

// Reactive Signs 2026
// Robin's poster variant

// Global variables
let cellsX = [];
let cellsY = [];
let cellsSize = [];
let cellsDivision = [];
let animationFrame = 0;

let cellCount = 300;

function setup() {
  createPosterCanvas();
  fill(255, 15);
  stroke(255, 120);
  strokeWeight(1.5);

  // Create cells
  for (let i = 0; i < cellCount; i++) {
    cellsX.push(random(width));
    cellsY.push(random(height));
    cellsSize.push(random(15, 40));
    cellsDivision.push(0);
  }
}

function draw() {
  background(0);

  // Camera tracking
  let trackedX = poster.position.x;
  let trackedY = poster.position.y;

  // Proximity and interaction radius
  let proximity = map(poster.posNormal.y, 0, 1, 1, 0);
  let radius = map(proximity, 0, 1, 60, 350);

  // Automatic animation
  if (!poster.tracking) {
    animationFrame++;
  }

  // Draw cells
  for (let i = 0; i < cellCount; i++) {

    let x = cellsX[i] + sin(animationFrame * 0.01 + i) * 30;
    let y = cellsY[i] + cos(animationFrame * 0.01 + i) * 30;

    // Distance from tracked person
    let distance = dist(x, y, trackedX, trackedY);

    let pulse = 0;
    let growth = 0;

    // Interaction
    if (distance < radius) {

      // Cell attraction
      let attraction = map(distance, 0, radius, 0.6, 0);
      x = lerp(x, trackedX, attraction);

      // Cell division
      let separation = map(distance, 0, radius, cellsSize[i] * 3, 0);
      cellsDivision[i] = lerp(cellsDivision[i], separation, 0.08);

      // Pulsation
      pulse = sin(frameCount * 0.1 + i) * map(distance, 0, radius, 12, 0) * proximity;

      // Cell growth
      growth = map(distance, 0, radius, 50, 0) * proximity;

    } else {

      cellsDivision[i] = lerp(cellsDivision[i], 0, 0.05);
    }

    // First cell
    circle(x - cellsDivision[i] / 2, y, cellsSize[i] + pulse + growth);

    // Second cell
    circle(x + cellsDivision[i] / 2, y, cellsSize[i] + pulse + growth);
  }
}
//