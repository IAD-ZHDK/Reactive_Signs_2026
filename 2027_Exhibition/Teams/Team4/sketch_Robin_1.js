// Reactive Signs 2026 — write your poster here.
//
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

// Reactive Signs 2026 — Wassertropfen

// Global variables
let gridBuffer;
let drops = [];
let ripples = [];

let trackedX = 0.5;
let proximity = 0.5;
let timeSinceDrop = 0;

// cam
const nearAtHighY = true;

function setup() {
  createPosterCanvas();
  gridBuffer = createGraphics(width, height);
  gridBuffer.pixelDensity(1);

  // show one drop at the beginning
  createDrop();
}

function draw() {
  if (gridBuffer.width !== width || gridBuffer.height !== height) {
    gridBuffer.resizeCanvas(width, height);
  }

  // time in sceonds
  const dt = min(deltaTime / 1000, 0.1);

  // 1. read tracking and smooth out slight camera jitters
  const targetX = constrain(poster.posNormal.x, 0, 1);
  const rawY = constrain(poster.posNormal.y, 0, 1);
  const targetProximity = nearAtHighY ? rawY : 1 - rawY;

  const smoothing = 1 - Math.exp(-8 * dt);
  trackedX = lerp(trackedX, targetX, smoothing);
  proximity = lerp(proximity, targetProximity, smoothing);

  // slower drops in the distance
  const dropInterval = lerp(2.4, 0.85, proximity);
  timeSinceDrop += dt;

  if (timeSinceDrop >= dropInterval) {
    createDrop();
    timeSinceDrop = 0;
  }

  // 3. Vorhandene Wellen altern lassen
  for (const ripple of ripples) {
    ripple.age += dt;
  }

  ripples = ripples.filter(ripple => ripple.age < ripple.duration);

  // Fallende Tropfen bewegen und beim Aufprall eine Welle auslösen
  for (const drop of drops) {
    drop.age += dt;

    if (drop.age >= drop.fallTime) {
      ripples.push({
        x: drop.x,
        y: drop.y,
        proximity: drop.proximity,
        age: 0,
        duration: lerp(2.2, 3.0, drop.proximity)
      });
    }
  }

  drops = drops.filter(drop => drop.age < drop.fallTime);

  drawWaterGrid();
  image(gridBuffer, 0, 0);

  for (const drop of drops) {
    drawDrop(drop);
  }
}

function createDrop() {
// local variables for drop position and timing
//local coordinates for drop position and timing
  const impactX = lerp(0.06, 0.94, trackedX);
  const impactY = lerp(0.38, 0.82, proximity);

  drops.push({
    x: impactX,
    y: impactY,
    proximity: proximity,
    age: 0,
    fallTime: lerp(0.95, 0.7, proximity)
  });
}

function drawDrop(drop) {
  const progress = constrain(drop.age / drop.fallTime, 0, 1);
  const unit = min(width, height);
  const dropWidth = unit * lerp(0.014, 0.032, drop.proximity);
  const dropHeight = dropWidth * 1.8;

  const x = drop.x * width;
  const impactY = drop.y * height;
  const startY = impactY - height * 0.28;

  const y = lerp(startY, impactY, progress * progress);

  push();
  translate(x, y);
  noStroke();
  fill(255);

  // Shaping the drops with bezier curves to make them look more natural
  beginShape();
  vertex(0, -dropHeight);
  bezierVertex(
    dropWidth * 0.12, -dropHeight * 0.65,
    dropWidth * 0.5, -dropHeight * 0.48,
    dropWidth * 0.5, -dropHeight * 0.28
  );
  bezierVertex(
    dropWidth * 0.5, dropHeight * 0.09,
    -dropWidth * 0.5, dropHeight * 0.09,
    -dropWidth * 0.5, -dropHeight * 0.28
  );
  bezierVertex(
    -dropWidth * 0.5, -dropHeight * 0.48,
    -dropWidth * 0.12, -dropHeight * 0.65,
    0, -dropHeight
  );
  endShape(CLOSE);
  pop();
}

function drawWaterGrid() {
  const columns = 100;
  const rows = 100;
  const cellWidth = width / columns;
  const cellHeight = height / rows;
  const cellSize = min(cellWidth, cellHeight);
  const unit = min(width, height);

  gridBuffer.background(0);
  gridBuffer.noStroke();

  for (let xPos = 0; xPos < columns; xPos++) {
    const x = (xPos + 0.5) * cellWidth;

    for (let yPos = 0; yPos < rows; yPos++) {
      const y = (yPos + 0.5) * cellHeight;
      let wave = 0;

      for (const ripple of ripples) {
        const dx = x - ripple.x * width;
        const dy = y - ripple.y * height;

        // Flat water ellipses
        const distance = Math.hypot(dx, dy / 0.48);
        const speed = unit * lerp(0.17, 0.28, ripple.proximity);
        const outerRadius = ripple.age * speed;
        const ringSpacing = cellSize * 2.2;
        const ringWidth = cellSize * 1.1;
        const fade = 1 - ripple.age / ripple.duration;

        // Ein Aufprall erzeugt drei zeitlich versetzte Wellenringe.
        for (let ring = 0; ring < 3; ring++) {
          const radius = outerRadius - ring * ringSpacing;
          if (radius < 0) continue;

          const edgeDistance = abs(distance - radius);
          const crest = max(0, 1 - edgeDistance / ringWidth);

          wave += crest * fade * (1 - ring * 0.2);
        }
      }

      wave = constrain(wave, 0, 1);

      const diameter = lerp(cellSize * 0.15, cellSize * 0.95, wave);
      const brightness = lerp(65, 255, wave);

      gridBuffer.fill(brightness);
      gridBuffer.circle(x, y, diameter);
    }
  }
}