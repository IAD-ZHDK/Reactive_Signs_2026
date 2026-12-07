// Reactive Signs 2026
<<<<<<< HEAD
// Nadja Kovacs Kovacs / Tamara Bader / Emma Zhang
// Verfügbar aus der Poster-Library:
//   poster.position.x / .y   getrackte Position (Maus als Fallback), in Pixeln
//   poster.posNormal.x / .y  dasselbe, normalisiert 0..1
//   poster.vw / poster.vh    1% der Viewport-Breite / -Höhe

let particles = [];
let LINK_DIST = 120; // Vergrößerte Reichweite für Verbindungen

// letzte getrackte Position, um Bewegung zu erkennen (ersetzt pmouseX/pmouseY)
let prevX = 0;
let prevY = 0;

function setup() {
  createPosterCanvas();

  prevX = poster.position.x;
  prevY = poster.position.y;

  // Initiale Partikel erzeugen
  for (let i = 0; i < 90; i++) {
    particles.push(spawn(random(width), random(height)));
  }
}

function draw() {
  background(10); // Tiefschwarzer Hintergrund

  // getrackte Position der Person (statt mouseX / mouseY)
  const tx = poster.position.x;
  const ty = poster.position.y;

  // Partikel aktualisieren und zeichnen
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];

    p.x += p.vx;
    p.y += p.vy;
    p.life--;

    // Einflussbereich der Person (250 Pixel)
    let d = dist(p.x, p.y, tx, ty);
    if (d < 250) {
      p.vx += (tx - p.x) * 0.0003;
      p.vy += (ty - p.y) * 0.0003;
    }

    // Partikel recyceln, wenn sie abgelaufen oder außerhalb sind
    if (p.life <= 0 || p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30) {
      Object.assign(p, spawn(random(width), random(height)));
    }

    // Glimmer-Effekt (Graustufen)
    let glimmer = p.baseBrightness + sin(frameCount * 0.08 + p.offset) * 40;
    glimmer = constrain(glimmer, 80, 255);

    // Partikel zeichnen
    noStroke();
    fill(glimmer, min(map(p.life, 0, 180, 0, 220), 220));
    circle(p.x, p.y, p.size * (1 + sin(frameCount * 0.05 + p.offset) * 0.25));
  }

  // Verbindungslinien
  strokeWeight(1.0);
  for (let i = 0; i < particles.length; i++) {
    let p = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      let q = particles[j];
      let dq = dist(p.x, p.y, q.x, q.y);
      if (dq < LINK_DIST) {
        stroke(255, 20);
        line(p.x, p.y, q.x, q.y);
      }
    }
  }

  // Neue Partikel bei Bewegung der Person erzeugen.
  // Kleine Schwelle, damit das Zittern des Trackings nicht ständig Partikel erzeugt.
  if (dist(tx, ty, prevX, prevY) > 3) {
    particles.push(spawn(tx + random(-15, 15), ty + random(-15, 15)));
    // Maximale Anzahl begrenzen
    if (particles.length > 160) {
      particles.shift();
    }
  }

  prevX = tx;
  prevY = ty;
}

// Hilfsfunktion zum Erstellen eines Partikels
function spawn(x, y) {
  return {
    x: x,
    y: y,
    vx: random(-0.5, 0.5),
    vy: random(-0.5, 0.5),
    size: random(5, 12),
    baseBrightness: random(100, 255),
    offset: random(100),
    life: random(120, 220)
  };
}
=======
// Nadja Kovacs / Tamara Bader / Emma Zhang

let ctx;
let particles;

let chromosomeX = 0;
let chromosomeDepth = 0;
let middleShadowX = 0;
let backShadowX = 0;

function setup() {
  createPosterCanvas();
  ctx = drawingContext;
  particles = makeParticles();

  background(0);
  noCursor();
}

function draw() {
  background(0, 50);

  const trackedX = poster.posNormal?.x;
  const trackedY = poster.posNormal?.y;

  const targetX = Number.isFinite(trackedX)
    ? constrain(trackedX * 2 - 1, -1, 1)
    : chromosomeX;

  const targetDepth = Number.isFinite(trackedY)
    ? constrain(trackedY, 0, 1)
    : chromosomeDepth;

  const dt = Math.min(deltaTime / 1000, 0.15);
  const time = millis() / 1000;
  const follow = (seconds) => 1 - Math.exp(-dt / seconds);

  chromosomeX += (targetX - chromosomeX) * follow(0.055);
  chromosomeDepth += (targetDepth - chromosomeDepth) * follow(0.2);
  middleShadowX += (chromosomeX - middleShadowX) * follow(0.43);
  backShadowX += (middleShadowX - backShadowX) * follow(0.65);

  const progress = constrain((chromosomeDepth - 0.32) / 0.65, 0, 1);
  const dive = progress * progress * (3 - 2 * progress);
  const zoom = 1 + 3.4 * dive * dive;

  // Keep the slightly enlarged composition of the original sketch.
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(1.08, 1.08);
  ctx.translate(-width / 2, -height / 2);

  // Zoom around the crossing point.
  ctx.save();
  ctx.translate(width * 0.5, height * 0.416);
  ctx.scale(zoom, zoom);
  ctx.translate(-width * 0.5, -height * 0.416);

  ctx.globalAlpha = Math.max(0, 1 - dive * 2.2);

  if (ctx.globalAlpha > 0.001) {
    const backOffset = backShadowX - chromosomeX;
    const middleOffset = middleShadowX - chromosomeX;

    if (Math.abs(backOffset) > 0.008) {
      drawStrands(backShadowX, time, "#616161", 1.5 * backOffset);
    }

    if (Math.abs(middleOffset) > 0.008) {
      drawStrands(middleShadowX, time, "#ababab", 1.042 * middleOffset);
    }

    drawStrands(chromosomeX, time, "#ffffff", 0);
  }

  ctx.restore();

  if (dive > 0) {
    drawParticles(dive, zoom, time);
  }

  ctx.restore();
}

// Returns a position as fractions of the current canvas width and height.
// Both the lines and particles use this shape so they line up during the zoom.
function strandPoint(arm, u, p, x, time) {
  const z = chromosomeDepth;
  const v = u - 0.4;
  const envelope = Math.pow(Math.sin(Math.PI * u), 0.28);
  const pinch = 0.24 + 0.76 * Math.min(1, Math.abs(v) * 8);
  const wave = p * Math.PI * 2 + u * (12 + 3 * z) + x * 1.6 + time * 0.18;

  const lowerArm = Math.max(0, v / 0.6);
  const legAmount = arm * x > 0 ? 0.152 : 0.07333;
  const legShift = -arm * x * legAmount * lowerArm * lowerArm;

  return {
    x: 0.5
      + arm * (0.02333 + Math.abs(v) * 0.59167)
      + x * 0.08 * Math.sin(u * 5) * arm
      + envelope * pinch * (
        (p - 0.5) * (0.09667 + 0.14167 * z)
        + Math.cos(wave) * (0.03333 + 0.08833 * z)
      ),

    y: 0.08 + u * 0.84
      + envelope * Math.sin(wave) * (0.004 + 0.01467 * z)
      + legShift
  };
}

function drawStrands(x, time, color, offset) {
  ctx.strokeStyle = color;

  const shadowShift = 0.08 * Math.tanh(offset);

  for (const arm of [-1, 1]) {
    for (let strand = 0; strand < 44; strand++) {
      const p = strand / 43;
      ctx.beginPath();

      for (let i = 0; i <= 165; i++) {
        const u = i / 165;
        const point = strandPoint(arm, u, p, x, time);

        const shadowWeight =
          0.2 + 0.8 * Math.pow(Math.abs(u - 0.4) / 0.6, 0.8);

        const px = width * (point.x + shadowShift * shadowWeight);
        const py = height * point.y;

        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }

      ctx.lineWidth = width * (strand % 9 < 3 ? 0.00317 : 0.00225);
      ctx.stroke();
    }
  }
}

function makeParticles() {
  const result = [];
  let seed = 31907;

  function randomUnit() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (const arm of [-1, 1]) {
    for (let strand = 0; strand < 44; strand++) {
      for (let i = 0; i < 75; i++) {
        const u = (i + randomUnit()) / 75;
        const depth = randomUnit();
        const dx = (randomUnit() - 0.5) * 1.18333;
        const dy = (randomUnit() - 0.5) * 0.65333;
        const sizeSeed = randomUnit();

        result.push({
          arm,
          u,
          p: strand / 43,
          depth,
          dx,
          dy,
          phase: sizeSeed * Math.PI * 2,
          size: 0.001 + 0.00383 * Math.pow(sizeSeed, 5)
        });
      }
    }
  }

  result.sort((a, b) => a.depth - b.depth);
  return result;
}

function drawParticles(dive, zoom, time) {
  const spread = Math.pow(dive, 1.35);
  ctx.fillStyle = "#ffffff";

  for (const particle of particles) {
    const { arm, u, p, depth, dx, dy, phase, size } = particle;
    const point = strandPoint(arm, u, p, chromosomeX, time);
    const perspective = 1 / (1 - 0.76 * dive * depth);

    const driftX =
      dx + 0.04333 * Math.sin(time * 0.28 + phase)
      - chromosomeX * 0.10833 * depth;

    const driftY = dy + 0.02133 * Math.cos(time * 0.24 + phase);

    const px = width * (
      0.5 + perspective * ((point.x - 0.5) * zoom + spread * driftX)
    );

    const py = height * (
      0.416 + perspective * ((point.y - 0.416) * zoom + spread * driftY)
    );

    const radius = width * size * (
      0.9 + (0.65 + depth * 1.55) * dive * perspective
    );

    if (
      px < -radius || px > width + radius ||
      py < -radius || py > height + radius
    ) {
      continue;
    }

    ctx.globalAlpha = Math.min(1, dive * 3.5) * (0.22 + 0.78 * depth);
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
>>>>>>> b998c6d4f8e9d9f440492d6c3fe362997448fb82
