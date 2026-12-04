// Reactive Signs 2026
// Robin's poster variant
// Water — Liquid Glass

// ==========================================
// GLOBAL VARIABLES
// ==========================================

let startX = [];
let startY = [];
let targetX = [];
let targetY = [];
let radius = [];
let deformation = [];
let direction = [];

// Droplet settings
let num = 40;

let minSize = 12;
let maxSize = 32;

let merge = 0;
let scaleAmount = 1;
let movement = 0;

// Adaptive point sampling
let spacing = 6;

let minSpacing = 4;
let maxSpacing = 14;

let targetFPS = 30;
let currentFPS = 30;
let sampleInterval = 30;

// Light settings
let lightHeight = 120;
let lightRange = 350;
let lightStrength = 1;

// Fluid settings
let fluidSpeed = 0.025;
let fluidStrength = 100;

// Animation time
let time = 0;

// Debugger
let debug = false;

// ==========================================
// SETUP
// ==========================================

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  frameRate(targetFPS);
  noStroke();

  for (let i = 0; i < num; i++) {

    startX[i] = random(30, width - 30);
    startY[i] = random(30, height - 30);

    targetX[i] = round(startX[i] / 100) * 100;
    targetY[i] = round(startY[i] / 150) * 150;

    radius[i] = random(minSize, maxSize);

    // Individual droplet deformation
    deformation[i] = random(1.2, 2.5);
    direction[i] = random(TWO_PI);
  }
}

// ==========================================
// DRAW
// ==========================================

function draw() {

  background(0);

  // ========================================
  // ADAPTIVE POINT SAMPLING
  // ========================================

  // Smooth the measured frame rate
  currentFPS = lerp(currentFPS, frameRate(), 0.05);

  // Adjust point density automatically
  if (frameCount % sampleInterval === 0) {

    if (currentFPS < targetFPS - 2) {

      spacing += 1;

    } else if (currentFPS > targetFPS - 0.5) {

      spacing -= 1;
    }

    spacing = constrain(spacing, minSpacing, maxSpacing);
  }

  // Frame rate independent animation
  time += fluidSpeed * min(deltaTime, 100) / (1000 / 60);

  // ========================================
  // CAMERA TRACKING
  // ========================================

  let trackedX = constrain(poster.posNormal.x, 0, 1) * width;
  let trackedY = constrain(poster.posNormal.y, 0, 1);

  // Distance from the screen
  let proximity = pow(1 - trackedY, 0.7);

  // Merge when close, separate when far away
  merge = lerp(merge, proximity, 0.12);

  // Horizontal movement
  let targetMovement = map(trackedX, 0, width, -140, 140);

  movement = lerp(movement, targetMovement, 0.05);

  // Moderate growth
  let targetScale = map(proximity, 0, 1, 1.0, 1.4);

  scaleAmount = lerp(scaleAmount, targetScale, 0.05);

  // Stronger reflections towards the sides
  let targetLight = map(abs(trackedX - width / 2), 0, width / 2, 1.2, 5);

  lightStrength = lerp(lightStrength, targetLight, 0.08);

  // Local arrays
  let currentX = [];
  let currentY = [];

  // Precalculated droplet properties
  let rotationCos = [];
  let rotationSin = [];
  let currentRadius = [];
  let radiusSquared = [];
  let influenceRange = [];

  // ========================================
  // ORGANIC WATER MOVEMENT
  // ========================================

  for (let i = 0; i < num; i++) {

    let driftX = map(noise(i * 0.2, time), 0, 1, -85, 85);

    let driftY = map(noise(i * 0.2 + 500, time), 0, 1, -120, 120);

    currentX[i] = lerp(startX[i], targetX[i], merge) + movement + driftX;

    currentY[i] = lerp(startY[i], targetY[i], merge) + driftY;

    // Calculate rotation only once per frame
    let angle = direction[i] + sin(time + i) * 0.4;

    rotationCos[i] = cos(angle);
    rotationSin[i] = sin(angle);

    // Calculate radius only once per frame
    currentRadius[i] = radius[i] * scaleAmount;

    radiusSquared[i] = currentRadius[i] * currentRadius[i];

    influenceRange[i] = radiusSquared[i] * 64;
  }

  // ========================================
  // ROUND POINT RENDERING
  // ========================================

  for (let x = 0; x < width; x += spacing) {
    for (let y = 0; y < height; y += spacing) {

      let field = 0;
      let gradientX = 0;
      let gradientY = 0;

      // Organic liquid deformation
      let waveX = x + map(noise(x * 0.012, y * 0.018, time), 0, 1, -fluidStrength, fluidStrength);

      let waveY = y + map(noise(x * 0.018 + 500, y * 0.012, time), 0, 1, -fluidStrength, fluidStrength);

      // Secondary fluid movement
      waveX += sin(y * 0.025 + time) * 8;
      waveY += cos(x * 0.025 + time) * 8;

      // ====================================
      // LIQUID FIELD
      // ====================================

      for (let i = 0; i < num; i++) {

        let dy = waveY - currentY[i];

        // Skip distant droplets vertically
        if (dy * dy > influenceRange[i]) {
          continue;
        }

        let dx = waveX - currentX[i];

        // Horizontal wrapping
        dx -= width * round(dx / width);

        // Skip distant droplets
        if (dx * dx + dy * dy > influenceRange[i]) {
          continue;
        }

        let r = currentRadius[i];

        // Use precalculated rotation
        let rotatedX = dx * rotationCos[i] - dy * rotationSin[i];

        let rotatedY = dx * rotationSin[i] + dy * rotationCos[i];

        // Stretch the water droplet
        let stretch = deformation[i];

        // Narrow one side of the droplet
        let taper = map(rotatedY, -r * stretch, r * stretch, 0.35, 1.3);

        taper = constrain(taper, 0.35, 1.3);

        // Bend the droplet
        let bend = sin(rotatedY / r) * r * 0.25;

        let shapeX = (rotatedX + bend) / taper;
        let shapeY = rotatedY / stretch;

        // Deformed distance field
        let distanceSquared = shapeX * shapeX + shapeY * shapeY + 1;

        let influence = radiusSquared[i] / distanceSquared;

        let strength = influence * influence;

        field += strength;

        gradientX -= 4 * strength * dx / distanceSquared;
        gradientY -= 4 * strength * dy / distanceSquared;
      }

      // Skip empty areas
      if (field <= 0.65) {
        continue;
      }

      // ====================================
      // LIQUID GLASS SHADING
      // ====================================

      // Simulated curved water surface
      let normalX = -gradientX * 25 / (1 + field);
      let normalY = -gradientY * 25 / (1 + field);
      let normalZ = 1;

      let length = sqrt(normalX ** 2 + normalY ** 2 + normalZ ** 2);

      normalX /= length;
      normalY /= length;
      normalZ /= length;

      // Light follows the tracked person
      let lightX = trackedX - x;
      let lightY = height / 2 - y;
      let lightZ = lightHeight;

      // Calculate distance before normalization
      let lightDistanceSquared = lightX * lightX + lightY * lightY;

      let lightLength = sqrt(lightDistanceSquared + lightZ * lightZ);

      lightX /= lightLength;
      lightY /= lightLength;
      lightZ /= lightLength;

      // Diffuse light
      let diffuse = max(0, normalX * lightX + normalY * lightY + normalZ * lightZ);

      // Specular reflections
      let halfX = lightX;
      let halfY = lightY;
      let halfZ = lightZ + 1;

      let halfLength = sqrt(halfX ** 2 + halfY ** 2 + halfZ ** 2);

      halfX /= halfLength;
      halfY /= halfLength;
      halfZ /= halfLength;

      let reflection = max(0, normalX * halfX + normalY * halfY + normalZ * halfZ);

      let highlight = pow(reflection, 24);

      // Distance from the light source
      let falloff = 1 / (1 + lightDistanceSquared / (lightRange * lightRange));

      // Internal water reflections
      let caustic = noise(waveX * 0.035, waveY * 0.035, time);

      caustic = pow(caustic, 4);

      // Soft boundary without outlines
      let edge = constrain((field - 0.65) * 2, 0, 1);

      // Bright liquid glass reflections
      let light = 0.25 + diffuse * 0.65 + highlight * lightStrength * falloff * 2.5 + caustic * 1.2;

      light = constrain(light, 0, 1);

      // Point brightness
      let brightness = map(light, 0, 1, 40, 255);

      // Adaptive point diameter
      let size = map(light, 0, 1, 1.2, spacing * 0.98);

      size *= edge;

      // Slightly organic point placement
      let px = x + noise(x * 0.1, y) * 0.6;
      let py = y + noise(x, y * 0.1) * 0.6;

      // Draw round points only
      fill(brightness);
      circle(px, py, size);
    }
  }

  // ========================================
  // DEBUGGER
  // ========================================

  if (debug) {

    fill(255, 0, 0);
    circle(trackedX, trackedY * height, 15);

    fill(255);
    textSize(14);

    text("X: " + (trackedX / width).toFixed(2), 15, 25);
    text("Y: " + trackedY.toFixed(2), 15, 45);
    text("Merge: " + merge.toFixed(2), 15, 65);
    text("Light: " + lightStrength.toFixed(2), 15, 85);
    text("FPS: " + frameRate().toFixed(1), 15, 105);
    text("Average FPS: " + currentFPS.toFixed(1), 15, 125);
    text("Spacing: " + spacing, 15, 145);
    text("Target FPS: " + targetFPS, 15, 165);
  }
}