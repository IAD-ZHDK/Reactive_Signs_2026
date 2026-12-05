// Reactive Signs — Rain Field

// Global variables for the water surface, drops and ripples.
let gridBuffer;
let drops = [];
let ripples = [];

let trackedX = 0.5;
let proximity = 0;
let trackingReady = false;

let wind = 0;
let lastMovementX = 0.5;
let lastMovementY = 0;
let rainTimer = 0;

// Change this if the camera reports smaller Y values up close.
const nearAtHighY = true;

// Rain begins in the bottom quarter of the tracking area.
const rainStart = 0.75;
const movementStep = 0.085;

// Maximum sideways speed in poster widths per second.
const windStrength = 0.32;

// Fixed pattern for the black and white water texture.
const bayer = [
   0,  8,  2, 10,
  12,  4, 14,  6,
   3, 11,  1,  9,
  15,  7, 13,  5
];

// Puddle centres in normalised poster coordinates.
const puddles = [
  { x: 0.14, y: 0.48 },
  { x: 0.39, y: 0.58 },
  { x: 0.68, y: 0.45 },
  { x: 0.87, y: 0.64 },
  { x: 0.18, y: 0.78 },
  { x: 0.53, y: 0.83 },
  { x: 0.79, y: 0.89 }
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
  const targetY = nearAtHighY ? rawY : 1 - rawY;

  if (!trackingReady) {
    trackedX = targetX;
    proximity = targetY;
    lastMovementX = targetX;
    lastMovementY = targetY;
    trackingReady = true;
    return;
  }

  const previousX = trackedX;
  const smoothing = 1 - Math.exp(-9 * dt);

  trackedX = lerp(trackedX, targetX, smoothing);
  proximity = lerp(proximity, targetY, smoothing);

  // Sideways movement creates wind in the same direction.
  const speedX = (trackedX - previousX) / dt;
  const speedAboveNoise = max(0, abs(speedX) - 0.025);
  const targetWind = Math.sign(speedX) * min(speedAboveNoise * 2.8, 1);

  // Gusts build quickly and settle gradually when the viewer stops.
  const windResponse = abs(targetWind) > abs(wind) ? 8 : 4;
  wind = lerp(wind, targetWind, 1 - Math.exp(-windResponse * dt));

  // Extra groups appear only during deliberate movement in the rain zone.
  const movementStart = 0.78;

  if (proximity < movementStart) {
    lastMovementX = trackedX;
    lastMovementY = proximity;
    return;
  }

  const travel = Math.hypot(
    trackedX - lastMovementX,
    proximity - lastMovementY
  );

  if (travel < movementStep) return;

  const rain = constrain(
    (proximity - movementStart) / (1 - movementStart),
    0, 1
  );

  const count = 1 + round(3 * rain);

  for (let i = 0; i < count; i++) {
    const progress = (i + 1) / count;
    const x = lerp(lastMovementX, trackedX, progress);
    const depth = lerp(lastMovementY, proximity, progress);
    const y = lerp(0.44, 0.86, depth);

    addDrop(x + random(-0.025, 0.025) * rain, y, i * 0.055);
  }

  lastMovementX = trackedX;
  lastMovementY = proximity;
}

function updateRain(dt) {
  const depth = constrain(
    (proximity - rainStart) / (1 - rainStart),
    0, 1
  );

  const rain = depth * depth * (3 - 2 * depth);
  const interval = lerp(2.0, 0.40, rain);

  rainTimer = min(rainTimer, interval) - dt;
  if (rainTimer > 0) return;

  rainTimer = interval;
  const focusY = lerp(0.46, 0.84, proximity);

  // A solitary drop enters above the viewer's horizontal position.
  if (rain === 0) {
    addDrop(trackedX, focusY, 0);
    return;
  }

  const count = 1 + round(rain * (puddles.length - 1));
  const nearby = puddles.slice();

  nearby.sort((a, b) => {
    const distanceA = Math.hypot(a.x - trackedX, a.y - focusY);
    const distanceB = Math.hypot(b.x - trackedX, b.y - focusY);
    return distanceA - distanceB;
  });

  for (let i = 0; i < count; i++) {
    const puddle = nearby[i];
    const spread = 0.065 * rain;
    const x = lerp(trackedX, puddle.x, rain) + random(-spread, spread);
    const y = lerp(focusY, puddle.y, rain) + random(-spread, spread) * 0.45;

    addDrop(x, y, random(0, 0.12) * rain);
  }
}

function addDrop(x, y, delay) {
  const rain = constrain(
    (proximity - rainStart) / (1 - rainStart),
    0, 1
  );

  drops.push({
    x: constrain(x, 0.04, 0.96),
    impactY: constrain(y, 0.35, 0.93),
    speedX: 0,
    age: -delay,
    fallTime: lerp(0.95, random(0.68, 0.90), rain),
    size: lerp(0.060, 0.042, proximity)
      * lerp(1, random(0.82, 1.18), rain)
  });
}

function updateWater(dt) {
  for (const ripple of ripples) {
    ripple.age += dt;
  }

  ripples = ripples.filter(ripple => ripple.age < ripple.duration);

  for (const drop of drops) {
    const previousAge = drop.age;
    drop.age += dt;

    if (drop.age <= 0) continue;

    // Apply wind only while the drop is in the air.
    const airTime = min(drop.age, drop.fallTime) - max(previousAge, 0);
    const targetSpeed = wind * windStrength;

    drop.speedX = lerp(
      drop.speedX,
      targetSpeed,
      1 - Math.exp(-7 * airTime)
    );

    // Ease the sideways drift near the poster edges.
    const edgeRoom = drop.speedX > 0 ? 1 - drop.x : drop.x;
    const edgeFactor = constrain(edgeRoom / 0.12, 0, 1);
    drop.x += drop.speedX * edgeFactor * airTime;

    if (drop.age >= drop.fallTime) {
      // The ripple stays where the wind carried the drop.
      ripples.push({
        x: drop.x,
        y: drop.impactY,
        age: 0,
        duration: random(1.65, 2.15),
        reach: drop.size * 3.5
      });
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

  const impactY = drop.impactY * height;
  const fall = 0.38 * progress + 0.62 * progress * progress;
  const y = lerp(-2, impactY, fall);

  // The tip trails behind the rounded base as the drop moves sideways.
  const verticalSpeed = (impactY + 2) * (0.38 + 1.24 * progress)
    / drop.fallTime;

  const edgeRoom = drop.speedX > 0 ? 1 - drop.x : drop.x;
  const edgeFactor = constrain(edgeRoom / 0.12, 0, 1);
  const horizontalSpeed = drop.speedX * edgeFactor * width;
  const tilt = -Math.atan2(horizontalSpeed, verticalSpeed);

  push();
  translate(drop.x * width, y);
  rotate(tilt);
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

    for (let ring = 0; ring < 3; ring++) {
      const localProgress = progress - ring * 0.115;
      if (localProgress <= 0) continue;

      const radius = reach * (1 - (1 - localProgress) ** 2);
      const brightness = 255 * (1 - progress) * (1 - ring * 0.18);

      gridBuffer.stroke(brightness);
      gridBuffer.strokeWeight(lerp(2.3, 0.8, progress));
      gridBuffer.ellipse(x, y, radius * 2, radius * 2 * flattening);
    }
  }

  // Turn fading wave edges into a fixed black and white pixel pattern.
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