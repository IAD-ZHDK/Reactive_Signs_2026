// Surface Tension — Reactive Signs

// Global tracking and animation state.
let surface;
let waveLayer;
let drops = [];
let waves = [];

let handX = 0.5;
let depth = 0;
let clock = 0;
let rainTimer = 0;
let trackingReady = false;
let wasConnected = true;

const nearAtHighY = true;
const rainStart = 0.75;
const rasterWidth = 168;

const bayer = [
   0,  8,  2, 10,
  12,  4, 14,  6,
   3, 11,  1,  9,
  15,  7, 13,  5
];

function setup() {
  createPosterCanvas();

  const rasterHeight = max(1, round(rasterWidth * height / width));

  surface = createGraphics(rasterWidth, rasterHeight);
  waveLayer = createGraphics(rasterWidth, rasterHeight);

  surface.pixelDensity(1);
  waveLayer.pixelDensity(1);
  noSmooth();
}

function draw() {
  const dt = constrain(deltaTime / 1000, 0.001, 0.08);
  clock += dt;

  updateBufferSize();
  updateTracking(dt);

  const pool = getPoolGeometry();
  updateConnection(pool);
  updateRain(pool, dt);
  updateWater(dt);

  drawWaveLayer();
  drawSurface(pool);
  image(surface, 0, 0, width, height);

  for (const drop of drops) {
    if (drop.age >= 0) drawDrop(drop);
  }
}

function updateBufferSize() {
  const h = max(1, round(rasterWidth * height / width));

  if (surface.height !== h) {
    surface.resizeCanvas(rasterWidth, h);
    waveLayer.resizeCanvas(rasterWidth, h);
  }
}

function updateTracking(dt) {
  const targetX = constrain(poster.posNormal.x, 0, 1);
  const rawY = constrain(poster.posNormal.y, 0, 1);
  const targetDepth = nearAtHighY ? rawY : 1 - rawY;

  if (!trackingReady) {
    handX = targetX;
    depth = targetDepth;
    trackingReady = true;
    return;
  }

  const ease = 1 - Math.exp(-8 * dt);
  handX = lerp(handX, targetX, ease);
  depth = lerp(depth, targetDepth, ease);
}

function getPoolGeometry() {
  const w = surface.width;
  const h = surface.height;

  // Work in raster pixels so the water keeps its proportions.
  const centreX = w * lerp(0.40, 0.57, handX);
  const centreY = h * lerp(0.61, 0.71, depth);
  const gap = w * lerp(0.10, 0.57, handX);

  const leftRadius = w * lerp(0.19, 0.235, depth);
  const rightRadius = w * lerp(0.145, 0.185, depth);

  return {
    leftX: centreX - gap * 0.47,
    rightX: centreX + gap * 0.53,
    y: centreY,
    leftRadius: leftRadius,
    rightRadius: rightRadius,
    softness: w * 0.085,
    flattening: lerp(0.48, 0.64, depth)
  };
}

function updateConnection(pool) {
  // At this point the two curved edges are equally far away.
  const neckX = (
    pool.leftX + pool.rightX + pool.leftRadius - pool.rightRadius
  ) * 0.5;

  const neckGap = pool.rightX - pool.leftX
    - pool.leftRadius - pool.rightRadius;

  // A small margin prevents repeated triggers near the breaking point.
  const margin = 1.4;
  const breakGap = pool.softness * 0.5;

  let connected = wasConnected;

  if (neckGap > breakGap + margin) connected = false;
  if (neckGap < breakGap - margin) connected = true;

  if (connected !== wasConnected && frameCount > 1) {
    addWave(
      neckX / surface.width,
      pool.y / surface.height,
      connected ? 0.18 : 0.28,
      connected ? 1.4 : 1.9
    );
  }

  wasConnected = connected;
}

function updateRain(pool, dt) {
  const zone = constrain((depth - rainStart) / (1 - rainStart), 0, 1);
  const rain = zone * zone * (3 - 2 * zone);
  const interval = lerp(2.15, 0.40, rain);

  rainTimer = min(rainTimer, interval) - dt;
  if (rainTimer > 0) return;

  rainTimer = interval;

  const count = 1 + round(rain * 6);
  const w = surface.width;
  const h = surface.height;

  for (let i = 0; i < count; i++) {
    // The solitary drop lands on the moving lobe.
    // A shower alternates between both pools.
    const onRight = i % 2 === 0;
    const cx = onRight ? pool.rightX : pool.leftX;
    const radius = onRight ? pool.rightRadius : pool.leftRadius;

    const angle = random(TWO_PI);
    const distance = sqrt(random()) * radius * 0.78 * rain;

    drops.push({
      x: (cx + cos(angle) * distance) / w,
      y: (pool.y + sin(angle) * distance * pool.flattening) / h,
      age: -random(0, 0.14) * rain,
      fallTime: lerp(1.0, random(0.62, 0.88), rain),
      size: lerp(0.044, random(0.021, 0.037), rain)
    });
  }
}

function addWave(x, y, reach, duration) {
  waves.push({ x, y, reach, duration, age: 0 });
}

function updateWater(dt) {
  for (const wave of waves) {
    wave.age += dt;
  }

  waves = waves.filter(wave => wave.age < wave.duration);

  for (const drop of drops) {
    drop.age += dt;

    if (drop.age >= drop.fallTime) {
      addWave(drop.x, drop.y, drop.size * 4.6, 1.65);
    }
  }

  drops = drops.filter(drop => drop.age < drop.fallTime);
}

function drawWaveLayer() {
  const w = waveLayer.width;
  const h = waveLayer.height;

  waveLayer.background(0);
  waveLayer.noFill();

  for (const wave of waves) {
    const progress = wave.age / wave.duration;

    for (let ring = 0; ring < 3; ring++) {
      const t = progress - ring * 0.115;
      if (t <= 0) continue;

      const radius = wave.reach * w * (1 - (1 - t) ** 2);
      const brightness = 255 * (1 - progress) * (1 - ring * 0.22);

      waveLayer.stroke(brightness);
      waveLayer.strokeWeight(lerp(1.9, 0.7, progress));
      waveLayer.ellipse(
        wave.x * w,
        wave.y * h,
        radius * 2,
        radius * 0.88
      );
    }
  }

  waveLayer.loadPixels();
}

function drawSurface(pool) {
  const w = surface.width;
  const h = surface.height;
  const drift = clock * 0.42;

  surface.loadPixels();

  for (let y = 0; y < h; y++) {
    // Slow horizontal shifts make the waterline breathe.
    const bendX = 1.8 * Math.sin(y * 0.085 + drift);
    const dy = (y - pool.y) / pool.flattening;

    for (let x = 0; x < w; x++) {
      const index = (y * w + x) * 4;
      let light = 0;

      // Only evaluate the liquid near the puddles.
      if (Math.abs(dy) < pool.leftRadius + pool.softness) {
        const px = x + bendX;
        const bendY = dy + 1.5 * Math.sin(x * 0.095 - drift);

        const leftEdge = Math.hypot(px - pool.leftX, bendY)
          - pool.leftRadius;
        const rightEdge = Math.hypot(px - pool.rightX, bendY)
          - pool.rightRadius;

        // A smooth union creates the thin neck between the pools.
        const blend = Math.max(
          pool.softness - Math.abs(leftEdge - rightEdge), 0
        ) / pool.softness;

        const edge = Math.min(leftEdge, rightEdge)
          - blend * blend * pool.softness * 0.25;

        if (edge < 1.6) {
          const inside = Math.max(0, -edge);
          const rim = Math.max(0, 1 - Math.abs(edge) / 1.8);

          // A second broken line sits just inside the waterline.
          const innerLine = Math.max(0, 1 - Math.abs(inside - 4.2) / 1.4);
          const glint = 0.5 + 0.5 * Math.sin(px * 0.075 + bendY * 0.12);

          // Keep the centre dark enough to reveal the impact waves.
          const body = edge < 0 ? 0.07 + 0.12 * glint : 0;
          light = body + rim * 0.95 + innerLine * glint * 0.65;
        }
      }

      const waveLight = waveLayer.pixels[index] / 255;
      light = Math.min(1, light + waveLight);

      // The grid stays fixed while the liquid moves through it.
      const threshold = (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      const ink = light > threshold ? 255 : 0;

      surface.pixels[index] = ink;
      surface.pixels[index + 1] = ink;
      surface.pixels[index + 2] = ink;
      surface.pixels[index + 3] = 255;
    }
  }

  surface.updatePixels();
}

function drawDrop(drop) {
  const progress = constrain(drop.age / drop.fallTime, 0, 1);
  const fall = 0.32 * progress + 0.68 * progress * progress;

  const unit = min(width, height);
  const breadth = unit * drop.size;
  const length = breadth * 2.35;
  const x = drop.x * width;
  const y = lerp(-2, drop.y * height, fall);

  push();
  translate(x, y);
  noStroke();
  fill(255);

  // A narrow tip enters behind the heavier rounded base.
  beginShape();
  vertex(0, -length);

  bezierVertex(
    breadth * 0.06, -length * 0.63,
    breadth * 0.45, -length * 0.39,
    breadth * 0.45, -length * 0.22
  );

  bezierVertex(
    breadth * 0.45, length * 0.07,
    -breadth * 0.45, length * 0.07,
    -breadth * 0.45, -length * 0.22
  );

  bezierVertex(
    -breadth * 0.45, -length * 0.39,
    -breadth * 0.06, -length * 0.63,
    0, -length
  );

  endShape(CLOSE);
  pop();
}