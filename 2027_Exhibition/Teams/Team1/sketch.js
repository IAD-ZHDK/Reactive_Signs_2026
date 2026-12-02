// Reactive Signs 2026 — write your poster here.
//
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height


let particles = [];
let nodes = [];

let interactionX = 0.5;
let interactionY = 0.5;

// ─────────────────────────────
// SETTINGS
// ─────────────────────────────

const CELL_COUNT = 7;
const PARTICLES_PER_CELL = 450;

const BACKGROUND = 250;
const INK = 15;

// ─────────────────────────────
// SETUP
// ─────────────────────────────

function setup() {
  createPosterCanvas();

  for (let j = 0; j < CELL_COUNT; j++) {
    for (let i = 0; i < PARTICLES_PER_CELL; i++) {
      particles.push({
        cell: j,
        angle: random(TWO_PI),
        offset: randomGaussian(0, 0.045),
        size: random(0.07, 0.22),
        threshold: random(),
        seed: random(1000)
      });
    }
  }
}

// ─────────────────────────────
// DRAW
// ─────────────────────────────

function draw() {
  background(BACKGROUND);

  // Read the exhibition tracking system
  interactionX = lerp(
    interactionX,
    constrain(poster.posNormal.x, 0, 1),
    0.045
  );

  interactionY = lerp(
    interactionY,
    constrain(poster.posNormal.y, 0, 1),
    0.045
  );

  let t = millis() * 0.0005;

  push();
  translate(width / 2, height / 2);

  calculateNodes(t);
  drawConnections(t);
  drawParticles(t);
  drawNodes();

  pop();
}

// ─────────────────────────────
// ORGANIC CELL STRUCTURE
// ─────────────────────────────

function getCell(index, t) {
  let spacing = height * 0.116;

  let cy =
    (index - (CELL_COUNT - 1) / 2) * spacing;

  let cx =
    sin(index * 2.1 + t * 0.6) *
    poster.vw * 4;

  let radius =
    poster.vw *
    (8 + 4 * sin(index * 1.7 + 1));

  radius *= map(interactionY, 0, 1, 0.7, 1.4);

  return {
    x: cx,
    y: cy,
    r: radius
  };
}

// ─────────────────────────────
// PARTICLE CONTOURS
// ─────────────────────────────

function drawParticles(t) {
  noStroke();

  let gridSize = poster.vw * 1.6;
  let pixelation = pow(interactionX, 2);

  for (let p of particles) {
    let cell = getCell(p.cell, t);
    let a = p.angle;

    // Irregular biological deformation
    let deformation =
      1 +
      0.22 * sin(a * 3 + t + p.cell) +
      0.14 * cos(a * 5 - t * 0.7) +
      0.08 * sin(a * 7 + t * 1.2);

    let radius =
      cell.r * (deformation + p.offset);

    let x = cell.x + cos(a) * radius;
    let y = cell.y + sin(a) * radius * 0.8;

    // Slow particle movement
    x += sin(t + p.seed) * poster.vw * 0.4;
    y += cos(t + p.seed) * poster.vw * 0.4;

    // Gradual transition towards a pixel grid
    let gridX = round(x / gridSize) * gridSize;
    let gridY = round(y / gridSize) * gridSize;

    x = lerp(x, gridX, pixelation);
    y = lerp(y, gridY, pixelation);

    fill(INK, 190);

    // Organic dots become geometric fragments
    if (p.threshold < interactionX * 0.65) {
      let s = poster.vw * (0.4 + p.size * 4);

      rectMode(CENTER);
      rect(x, y, s, s);
    } else {
      let s = poster.vw * p.size;
      circle(x, y, s);
    }
  }
}

// ─────────────────────────────
// NETWORK NODES
// ─────────────────────────────

function calculateNodes(t) {
  nodes = [];

  for (let j = 0; j < CELL_COUNT; j++) {
    let cell = getCell(j, t);

    for (let side of [-1, 1]) {
      let distance =
        cell.r +
        poster.vw * 7 +
        sin(t + j) * poster.vw * 3;

      let x = cell.x + side * distance;

      let y =
        cell.y +
        sin(j * 2 + side + t * 0.3) *
        poster.vh * 3;

      nodes.push({
        x: x,
        y: y,
        cell: j,
        side: side
      });
    }
  }
}

// ─────────────────────────────
// CONNECTIONS
// ─────────────────────────────

function drawConnections(t) {
  noFill();
  stroke(INK, 180);
  strokeWeight(poster.vw * 0.13);

  // Curved connections
  for (let n of nodes) {
    let cell = getCell(n.cell, t);

    bezier(
      cell.x,
      cell.y,

      lerp(cell.x, n.x, 0.35),
      cell.y - poster.vh * 3,

      lerp(cell.x, n.x, 0.8),
      n.y + poster.vh * 3,

      n.x,
      n.y
    );
  }

  // Dashed outer network
  drawingContext.setLineDash([
    poster.vw * 0.9,
    poster.vw * 1.5
  ]);

  stroke(INK, 120);

  for (let side = 0; side < 2; side++) {
    beginShape();

    for (let j = 0; j < CELL_COUNT; j++) {
      let n = nodes[j * 2 + side];
      vertex(n.x, n.y);
    }

    endShape();
  }

  drawingContext.setLineDash([]);
}

// ─────────────────────────────
// BLACK ANCHOR POINTS
// ─────────────────────────────

function drawNodes() {
  noStroke();
  fill(INK);

  for (let n of nodes) {
    circle(n.x, n.y, poster.vw * 1.4);
  }

  for (let j = 0; j < CELL_COUNT; j++) {
    let cell = getCell(j, millis() * 0.0005);

    circle(
      cell.x,
      cell.y,
      poster.vw * 1.1
    );
  }
}
