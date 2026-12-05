// Reactive Signs — Water in the Mirror Room

// Global variables for the poster and the water surface.
let gridBuffer;
let drops = [];
let ripples = [];

let trackedX = 0.5;
let trackedDepth = 0;
let trackingReady = false;
let rainTimer = 0;

// Horizontal tracking for the viewer's ripple trail.
let trailAnchorX = 0.5;
let trailActive = false;
let quietTime = 0;

// Change this if the camera reports smaller Y values near the front.
const nearAtHighY = true;

// Depth at which the quiet single drops begin turning into rain.
const rainStart = 0.75;

// Horizontal distances are fractions of the tracking area's width.
const firstStepDistance = 0.028;
const nextStepDistance = 0.095;

const puddles = [
  { x: 0.14, y: 0.48 },
  { x: 0.39, y: 0.58 },
  { x: 0.68, y: 0.45 },
  { x: 0.87, y: 0.64 },
  { x: 0.18, y: 0.78 },
  { x: 0.53, y: 0.83 },
  { x: 0.79, y: 0.89 }
];

const bayer = [
   0,  8,  2, 10,
  12,  4, 14,  6,
   3, 11,  1,  9,
  15,  7, 13,  5
];

function setup() {
  createPosterCanvas();

  const gridWidth = 144;
  const gridHeight = max(1, round(gridWidth * height / width));

  gridBuffer = createGraphics(gridWidth, gridHeight);
  gridBuffer.pixelDensity(1);
  noSmooth();
}

function draw() {
  const dt = constrain(deltaTime / 1000, 0.001, 0.08);

  updateTracking(dt);
  updateRain(dt);
  updateWater(dt);
  drawWaterGrid();

  image(gridBuffer, 0, 0, width, height);

  for (const drop of drops) {
    drawDrop(drop);
  }
}

function updateTracking(dt) {
  const targetX = constrain(poster.posNormal.x, 0, 1);
  const rawY = constrain(poster.posNormal.y, 0, 1);
  const targetDepth = nearAtHighY ? rawY : 1 - rawY;

  // Start at the viewer's position without creating an entrance trail.
  if (!trackingReady) {
    trackedX = targetX;
    trackedDepth = targetDepth;
    trailAnchorX = trackedX;
    trackingReady = true;
    return;
  }

  const previousX = trackedX;
  const smoothing = 1 - Math.exp(-10 * dt);

  trackedX = lerp(trackedX, targetX, smoothing);
  trackedDepth = lerp(trackedDepth, targetDepth, smoothing);

  const horizontalSpeed = abs(trackedX - previousX) / dt;

  // After a pause, a small new step can trigger a ripple again.
  if (horizontalSpeed < 0.018) {
    quietTime += dt;
  } else {
    quietTime = 0;
  }

  if (trailActive && quietTime > 0.35) {
    trailActive = false;
    trailAnchorX = trackedX;
  }

  const distanceFromAnchor = abs(trackedX - trailAnchorX);
  const requiredDistance = trailActive ? nextStepDistance : firstStepDistance;

  if (distanceFromAnchor >= requiredDistance) {
    const x = constrain(trackedX, 0.025, 0.975);
    const y = lerp(0.46, 0.84, trackedDepth);

    // A step starts with a visible ring and stays at its original position.
    // Two broad crests distinguish a footstep from a falling drop.
    addRipple(x, y, 0.19, 1.8, 2, 0.10);

    trailAnchorX = trackedX;
    trailActive = true;
    quietTime = 0;
  }
}

function updateRain(dt) {
  const depthInRainZone = constrain(
    (trackedDepth - rainStart) / (1 - rainStart),
    0, 1
  );

  // Increase the rain gently at first, then fill the puddles near the front.
  const rain = depthInRainZone * depthInRainZone * (3 - 2 * depthInRainZone);
  const interval = lerp(2.0, 0.40, rain);

  rainTimer = min(rainTimer, interval) - dt;
  if (rainTimer > 0) return;

  rainTimer = interval;
  const focusY = lerp(0.46, 0.84, trackedDepth);

  // In the quiet area a single drop falls above the viewer's position.
  if (rain === 0) {
    addDrop(trackedX, focusY, 0, rain);
    return;
  }

  const nearby = puddles.slice();

  nearby.sort((a, b) => {
    const distanceA = Math.hypot(a.x - trackedX, a.y - focusY);
    const distanceB = Math.hypot(b.x - trackedX, b.y - focusY);
    return distanceA - distanceB;
  });

  const count = 1 + round(rain * (puddles.length - 1));
  const spread = 0.065 * rain;

  for (let i = 0; i < count; i++) {
    const puddle = nearby[i];

    const x = lerp(trackedX, puddle.x, rain) + random(-spread, spread);
    const y = lerp(focusY, puddle.y, rain) + random(-spread, spread) * 0.45;

    addDrop(x, y, random(0, 0.12) * rain, rain);
  }
}

function addDrop(x, y, delay, rain) {
  drops.push({
    x: constrain(x, 0.04, 0.96),
    impactY: constrain(y, 0.35, 0.93),
    age: -delay,
    fallTime: lerp(0.95, random(0.68, 0.90), rain),
    size: lerp(0.060, 0.042, trackedDepth)
      * lerp(1, random(0.82, 1.18), rain)
  });
}

function addRipple(x, y, reach, duration, rings, startAge) {
  ripples.push({
    x: x,
    y: y,
    reach: reach,
    duration: duration,
    rings: rings,
    age: startAge
  });
}

function updateWater(dt) {
  for (const ripple of ripples) {
    ripple.age += dt;
  }

  ripples = ripples.filter(ripple => ripple.age < ripple.duration);

  // Each drop releases its own wave at the moment of impact.
  for (const drop of drops) {
    drop.age += dt;

    if (drop.age >= drop.fallTime) {
      addRipple(
        drop.x,
        drop.impactY,
        drop.size * 3.5,
        random(1.65, 2.15),
        3,
        drop.age - drop.fallTime
      );
    }
  }

  drops = drops.filter(drop => drop.age < drop.fallTime);
}

function drawDrop(drop) {
  if (drop.age < 0) return;

  const progress = constrain(drop.age / drop.fallTime, 0, 1);
  const baseSize = min(width, height) * drop.size;
  const dropWidth = baseSize * 0.75;
  const dropHeight = baseSize * 1.65;

  const x = drop.x * width;
  const impactY = drop.impactY * height;

  // The rounded base enters through the top edge and accelerates downwards.
  const fall = 0.38 * progress + 0.62 * progress * progress;
  const y = lerp(-2, impactY, fall);

  push();
  translate(x, y);
  noStroke();
  fill(255);

  beginShape();
  vertex(0, -dropHeight);

  bezierVertex(
    dropWidth * 0.10, -dropHeight * 0.66,
    dropWidth * 0.50, -dropHeight * 0.45,
    dropWidth * 0.50, -dropHeight * 0.27
  );

  bezierVertex(
    dropWidth * 0.50, dropHeight * 0.09,
    -dropWidth * 0.50, dropHeight * 0.09,
    -dropWidth * 0.50, -dropHeight * 0.27
  );

  bezierVertex(
    -dropWidth * 0.50, -dropHeight * 0.45,
    -dropWidth * 0.10, -dropHeight * 0.66,
    0, -dropHeight
  );

  endShape(CLOSE);
  pop();
}

function drawWaterGrid() {
  const expectedHeight = max(1, round(gridBuffer.width * height / width));

  if (gridBuffer.height !== expectedHeight) {
    gridBuffer.resizeCanvas(gridBuffer.width, expectedHeight);
  }

  const w = gridBuffer.width;
  const h = gridBuffer.height;

  gridBuffer.background(0);
  gridBuffer.noFill();

  for (const ripple of ripples) {
    const progress = ripple.age / ripple.duration;
    const x = ripple.x * w;
    const y = ripple.y * h;
    const reach = ripple.reach * min(w, h);
    const flattening = map(ripple.y, 0.35, 0.93, 0.27, 0.48);

    for (let ring = 0; ring < ripple.rings; ring++) {
      const localProgress = progress - ring * 0.115;
      if (localProgress <= 0) continue;

      const radius = reach * (1 - (1 - localProgress) ** 2);
      const brightness = 255 * (1 - progress) * (1 - ring * 0.18);

      gridBuffer.stroke(brightness);
      gridBuffer.strokeWeight(lerp(2.3, 0.8, progress));
      gridBuffer.ellipse(x, y, radius * 2, radius * 2 * flattening);
    }
  }

  // Break fading wave edges into a fixed black and white pixel pattern.
  gridBuffer.loadPixels();

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const index = (y * w + x) * 4;
      const threshold = (bayer[(y % 4) * 4 + (x % 4)] + 0.5) * 16;
      const ink = gridBuffer.pixels[index] > threshold ? 255 : 0;

      gridBuffer.pixels[index] = ink;
      gridBuffer.pixels[index + 1] = ink;
      gridBuffer.pixels[index + 2] = ink;
    }
  }

  gridBuffer.updatePixels();
}