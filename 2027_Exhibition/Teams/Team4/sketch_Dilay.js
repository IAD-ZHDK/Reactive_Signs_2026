
let blobs = [];

// ==========================================
// EINSTELLUNGEN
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
let posterX = 0.5;
let posterY = 0.5;
let previousX = 0.5;

let scrollPosition = 0;

// ==========================================
// SETUP
// ==========================================

function setup() {
  createCanvas(480, 1200);
  pixelDensity(1);
  noStroke();

  for (let i = 0; i < blobCount; i++) {
    blobs.push(
      createBlob(
        random(width),
        random(height)
      )
    );
  }
}

// ==========================================
// FLÜSSIGKEITSFORM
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
// INPUT TRACKING
// ==========================================

function mouseMoved() {
  posterX = constrain(mouseX / width, 0, 1);
  posterY = constrain(mouseY / height, 0, 1);
}

function mouseDragged() {
  posterX = constrain(mouseX / width, 0, 1);
  posterY = constrain(mouseY / height, 0, 1);
}

function mouseWheel(event) {
  scrollPosition += event.delta;
  scrollPosition = constrain(scrollPosition, 0, height);

  posterY = scrollPosition / height;

  return false;
}

// ==========================================
// DRAW
// ==========================================

function draw() {

  background(0);

  // ========================================
  // POSITION TRACKING
  // ========================================

  let currentX = posterX;
  let currentY = posterY;

  // X-POSITION: CHROME-LICHT
  let lightAngle = map(
    currentX,
    0,
    1,
    -PI,
    PI
  );

  // Y-POSITION: GRÖSSE
  let sizeFactor = map(
    currentY,
    0,
    1,
    minSize,
    maxSize
  );

  // BEWEGUNG
  let mx = currentX - previousX;
  let my = 0;

  // ========================================
  // FLÜSSIGKEITSBEWEGUNG
  // ========================================

  for (let b of blobs) {

    let dx = currentX * width - b.x;
    let dy = currentY * height - b.y;

    b.vx += dx * attraction;
    b.vy += dy * attraction;

    b.vx += my * mouseInfluence;
    b.vy -= mx * width * mouseInfluence;

    b.vx += (b.homeX - b.x) * positionStrength;
    b.vy += (b.homeY - b.y) * positionStrength;

    b.vx += sin(
      frameCount * movementSpeed + b.seed
    ) * 0.025;

    b.vy += cos(
      frameCount * movementSpeed + b.seed
    ) * 0.025;

    b.vx *= damping;
    b.vy *= damping;

    b.x += b.vx;
    b.y += b.vy;

    // RANDKOLLISIONEN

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

        let normalLength = sqrt(
          nx * nx + ny * ny
        );

        if (normalLength > 0) {
          nx /= normalLength;
          ny /= normalLength;
        }

        // LICHTRICHTUNG

        let lx = cos(lightAngle);
        let ly = sin(lightAngle);

        let diffuse = max(
          0,
          nx * lx + ny * ly
        );

        let angle = atan2(ny, nx);

        // REFLEXIONEN

        let reflection = sin(
          angle * 3 +
          y * 0.018 +
          frameCount * 0.008
        );

        let bands = sin(
          angle * reflectionBands +
          x * 0.009 +
          lightAngle * 2
        );

        // CHROME SHADING

        let chrome =
          35 +
          pow(diffuse, 2) * 120 * chromeContrast +
          pow(max(0, reflection), 8) * 100 +
          bands * 35 * chromeContrast;

        chrome = constrain(chrome, 0, 255);

        // KANTENWEICHHEIT

        let edge = constrain(
          (field - 1) * 3,
          0,
          1
        );

        // DOT RENDERING

        let dotSize = map(
          chrome,
          0,
          255,
          1,
          spacing * 1.05
        );

        dotSize *= edge;

        fill(chrome);
        circle(x, y, dotSize);
      }
    }
  }

  previousX = currentX;
}

// ==========================================
// RESIZE
// ==========================================

function windowResized() {
  // Posterformat beibehalten
  resizeCanvas(480, 1200);
}

//Test