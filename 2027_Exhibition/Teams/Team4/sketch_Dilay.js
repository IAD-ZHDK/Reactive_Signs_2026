// Reactive Signs 2026
// Liquid Chrome Poster

let blobs = [];

// ==========================================
// SETTINGS
// ==========================================

let blobCount = 12;
let spacing = 6;

let minSize = 0.35;
let maxSize = 2.5;

let chromeContrast = 1.5;
let reflectionBands = 5;

let attraction = 0.000035;
let mouseInfluence = 0.001;

let movementSpeed = 0.018;
let damping = 0.985;

let positionStrength = 0.0008;

// Tracking
let previousX = 0.5;
let previousY = 0.5;

// Debugger
let debug = false;

// ==========================================
// SETUP
// ==========================================

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  noStroke();

  for (let i = 0; i < blobCount; i++) {
    blobs.push(createBlob(random(width), random(height)));
  }
}

// ==========================================
// CREATE BLOBS
// ==========================================

function createBlob(x, y) {
  return {
    x: x,
    y: y,

    homeX: x,
    homeY: y,

    vx: random(-1.5, 1.5),
    vy: random(-1.5, 1.5),

    radius: random(45, 85),
    seed: random(TWO_PI)
  };
}

// ==========================================
// DRAW
// ==========================================

function draw() {

  background(0);

  // ========================================
  // CAMERA TRACKING
  // ========================================

  let currentX = poster.posNormal.x;
  let currentY = poster.posNormal.y;

  // X-position: Chrome lighting
  let lightAngle = map(currentX, 0, 1, -PI, PI);

  // Y-position: Blob size
  let sizeFactor = map(currentY, 0, 1, minSize, maxSize);

  // Tracking movement
  let mx = currentX - previousX;
  let my = currentY - previousY;

  // ========================================
  // LIQUID MOVEMENT
  // ========================================

  for (let b of blobs) {

    let dx = currentX * width - b.x;
    let dy = currentY * height - b.y;

    b.vx += dx * attraction;
    b.vy += dy * attraction;

    b.vx += my * height * mouseInfluence;
    b.vy -= mx * width * mouseInfluence;

    b.vx += (b.homeX - b.x) * positionStrength;
    b.vy += (b.homeY - b.y) * positionStrength;

    b.vx += sin(frameCount * movementSpeed + b.seed) * 0.025;
    b.vy += cos(frameCount * movementSpeed + b.seed) * 0.025;

    b.vx *= damping;
    b.vy *= damping;

    b.x += b.vx;
    b.y += b.vy;

    // Edge collisions

    if (b.x < 0 || b.x > width) {
      b.vx *= -1;
      b.x = constrain(b.x, 0, width);
    }

    if (b.y < 0 || b.y > height) {
      b.vy *= -1;
      b.y = constrain(b.y, 0, height);
    }
  }

  // ========================================
  // CHROME BITMAP RENDERING
  // ========================================

  for (let y = 0; y < height; y += spacing) {

    for (let x = 0; x < width; x += spacing) {

      let field = 0;
      let gradX = 0;
      let gradY = 0;

      for (let b of blobs) {

        let r = b.radius * sizeFactor;

        let dx = x - b.x;
        let dy = y - b.y;

        let d2 = dx * dx + dy * dy + 1;
        let d4 = d2 * d2;

        field += (r * r) / d2;

        gradX += (-2 * r * r * dx) / d4;
        gradY += (-2 * r * r * dy) / d4;
      }

      if (field > 1) {

        let nx = -gradX;
        let ny = -gradY;

        let normalLength = sqrt(nx * nx + ny * ny);

        if (normalLength > 0) {
          nx /= normalLength;
          ny /= normalLength;
        }

        // Light direction

        let lx = cos(lightAngle);
        let ly = sin(lightAngle);

        let diffuse = max(0, nx * lx + ny * ly);

        let angle = atan2(ny, nx);

        // Reflections

        let reflection = sin(angle * 3 + y * 0.018 + frameCount * 0.008);

        let bands = sin(angle * reflectionBands + x * 0.009 + lightAngle * 2);

        // Chrome shading

        let chrome = 35 + pow(diffuse, 2) * 120 * chromeContrast + pow(max(0, reflection), 8) * 100 + bands * 35 * chromeContrast;

        chrome = constrain(chrome, 0, 255);

        // Soft edges

        let edge = constrain((field - 1) * 3, 0, 1);

        // Dot rendering

        let dotSize = map(chrome, 0, 255, 1, spacing * 1.05);

        dotSize *= edge;

        fill(chrome);
        circle(x, y, dotSize);
      }
    }
  }

  // Save tracking position

  previousX = currentX;
  previousY = currentY;

  // ========================================
  // DEBUGGER
  // ========================================

  if (debug) {
    fill(255, 0, 0);
    circle(currentX * width, currentY * height, 20);

    fill(255);
    textSize(16);
    text("X: " + currentX.toFixed(2), 20, 30);
    text("Y: " + currentY.toFixed(2), 20, 50);
    text("FPS: " + frameRate().toFixed(0), 20, 70);
  }
}