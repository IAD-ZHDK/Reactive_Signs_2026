// Reactive Signs 2026
// Nadja Kovacs Kovacs / Tamara Bader / Emma Zhang
// Verfügbar aus der Poster-Library:
//   poster.position.x / .y   getrackte Position (Maus als Fallback), in Pixeln
//   poster.posNormal.x / .y  dasselbe, normalisiert 0..1
//   poster.vw / poster.vh    1% der Viewport-Breite / -Höhe

let particles = [];
let deepStars = [];
let nebulae = [];
let LINK_DIST = 140;

// Multi-Tracking & Autonomie-Zustand
let prevPoints = [];
let idleTimer = 0;
const IDLE_THRESHOLD = 90; // ca. 1.5 Sekunden bis zum autonomen Modus

// Imaginäre Lichtquelle oben links
let lightDir;

function setup() {
  createPosterCanvas();
  lightDir = createVector(-1, -1).normalize();

  // 1. Kosmischen Hintergrund erzeugen (Ferne Sterne & Nebel)
  for (let i = 0; i < 180; i++) {
    deepStars.push({
      x: random(width),
      y: random(height),
      size: random(0.8, 2.2),
      brightness: random(80, 200),
      twinkleSpeed: random(0.02, 0.08),
      offset: random(TWO_PI)
    });
  }

  for (let i = 0; i < 6; i++) {
    nebulae.push({
      x: random(width),
      y: random(height),
      r: random(300, 600),
      col: color(random(20, 50), random(10, 35), random(60, 110), random(12, 28))
    });
  }

  // 2. Interaktive Vordergrund-Partikel erzeugen
  for (let i = 0; i < 95; i++) {
    particles.push(spawn(random(width), random(height)));
  }
}

function draw() {
  // Tiefschwarzer Weltraum-Hintergrund
  background(6, 8, 12);

  // --- A. KOSMISCHER HINTERGRUND (Galaxien, Nebel & ferne Sterne) ---
  noStroke();
  for (let neb of nebulae) {
    fill(neb.col);
    circle(neb.x, neb.y, neb.r);
  }

  for (let s of deepStars) {
    let tw = s.brightness + sin(frameCount * s.twinkleSpeed + s.offset) * 55;
    fill(tw, constrain(tw, 40, 200));
    circle(s.x, s.y, s.size);
  }

  // --- B. KAMERA- & INTERAKTIONS-LOGIK ---
  let rawPoints = getTrackedPoints();
  let activeMovers = [];

  for (let i = 0; i < rawPoints.length; i++) {
    let pt = rawPoints[i];
    let prev = prevPoints[i] || pt;
    let speed = dist(pt.x, pt.y, prev.x, prev.y);

    if (speed > 2.0) {
      activeMovers.push({ x: pt.x, y: pt.y, speed: speed });
    }
  }
  prevPoints = rawPoints.map(p => ({ x: p.x, y: p.y }));

  let isAutonomous = false;
  if (activeMovers.length > 0) {
    idleTimer = 0;
  } else {
    idleTimer++;
    if (idleTimer > IDLE_THRESHOLD) {
      isAutonomous = true;
    }
  }

  let time = frameCount * 0.004;

  // Nach Tiefe (z) sortieren für perfekte Staffelung
  particles.sort((a, b) => a.z - b.z);

  // --- C. PARTIKEL AKTUALISIEREN ---
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    let depthFactor = map(p.z, 0.3, 1.0, 0.4, 1.0);

    p.vx *= 0.95;
    p.vy *= 0.95;

    if (isAutonomous) {
      let angle = noise(p.x * 0.002, p.y * 0.002, time + p.z) * TWO_PI * 2;
      p.vx += cos(angle) * 0.03 * depthFactor;
      p.vy += sin(angle) * 0.03 * depthFactor;
    } else {
      p.vx += p.baseVx * 0.04 * depthFactor;
      p.vy += p.baseVy * 0.04 * depthFactor;

      for (let m of activeMovers) {
        let d = dist(p.x, p.y, m.x, m.y);
        let influenceRadius = 280 * depthFactor;

        if (d < influenceRadius && d > 1) {
          let force = map(d, 0, influenceRadius, 0.022, 0) * depthFactor;
          let dx = (m.x - p.x) / d;
          let dy = (m.y - p.y) / d;

          p.vx += dx * force * 20;
          p.vy += dy * force * 20;
          p.vx += -dy * force * 6;
          p.vy += dx * force * 6;

          p.interaction = max(p.interaction, map(d, 0, influenceRadius, 1.0, 0.0));
        }
      }
    }

    p.interaction *= 0.92;
    p.x += p.vx;
    p.y += p.vy;
    p.life--;

    if (p.hasMoon) {
      p.moonAngle += p.moonSpeed;
      p.moonX = p.x + cos(p.moonAngle) * p.moonOrbit;
      p.moonY = p.y + sin(p.moonAngle) * p.moonOrbit;
    }

    if (p.xTimer > 0) p.xTimer--;

    if (p.life <= 0 || p.x < -60 || p.x > width + 60 || p.y < -60 || p.y > height + 60) {
      Object.assign(p, spawn(random(width), random(height)));
    }
  }

  // --- D. MOND-KOLLISIONEN & X-GRAVUR ---
  checkMoonOverlaps();

  // --- E. VERBINDUNGSLINIEN (Mit doppeltem Kontrast für absolute Klarheit) ---
  drawCrystalClearConnections();

  // --- F. KUGELN, LICHT/SCHATTEN & MONDE ZEICHNEN ---
  for (let p of particles) {
    drawSphereSystem(p);
  }

  // --- G. NEUE PARTIKEL BEI BEWEGUNG ERZEUGEN ---
  if (!isAutonomous) {
    for (let m of activeMovers) {
      if (random() < 0.4) {
        particles.push(spawn(m.x + random(-25, 25), m.y + random(-25, 25)));
        if (particles.length > 160) particles.shift();
      }
    }
  }
}

// Prüft Mond-Überlappungen
function checkMoonOverlaps() {
  for (let i = 0; i < particles.length; i++) {
    let p1 = particles[i];
    if (!p1.hasMoon) continue;
    for (let j = i + 1; j < particles.length; j++) {
      let p2 = particles[j];
      if (!p2.hasMoon) continue;

      let dMoons = dist(p1.moonX, p1.moonY, p2.moonX, p2.moonY);
      if (dMoons < (p1.moonSize + p2.moonSize) * 0.6) {
        p1.xTimer = 180;
        p2.xTimer = 180;
      }
    }
  }
}

// Verbindungslinien mit hohem Kontrast und Kontur für garantierte Sichtbarkeit
function drawCrystalClearConnections() {
  for (let i = 0; i < particles.length; i++) {
    let p = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      let q = particles[j];

      if (abs(p.z - q.z) > 0.4) continue;

      let dq = dist(p.x, p.y, q.x, q.y);
      let avgZ = (p.z + q.z) * 0.5;
      let maxDist = LINK_DIST * map(avgZ, 0.3, 1.0, 0.7, 1.1);

      if (dq < maxDist) {
        let distFade = map(dq, 0, maxDist, 1, 0);
        let interStrength = max(p.interaction, q.interaction);

        let baseAlpha = map(avgZ, 0.3, 1.0, 15, 45) * distFade;
        let activeAlpha = interStrength * 170 * distFade;
        let finalAlpha = constrain(baseAlpha + activeAlpha, 0, 220);

        let weight = map(avgZ, 0.3, 1.0, 0.8, 1.5) + interStrength * 1.2;

        // 1. Dunkler Untergrund-Strich (Schattenkontur für absolute Trennung)
        strokeWeight(weight + 1.2);
        stroke(0, finalAlpha * 0.7);
        line(p.x, p.y, q.x, q.y);

        // 2. Heller Hauptstrich
        strokeWeight(weight);
        stroke(240, 245, 255, finalAlpha);
        line(p.x, p.y, q.x, q.y);
      }
    }
  }
}

// Zeichnet 3D-Kugel, X und Mond
function drawSphereSystem(p) {
  let pulse = 1 + sin(frameCount * 0.04 + p.offset) * 0.07;
  let radius = p.size * p.z * pulse;
  let alpha = min(map(p.life, 0, 120, 0, 255), 255) * map(p.z, 0.3, 1.0, 0.5, 1.0);

  // Hauptkugel mit Licht von oben links
  draw3DSphere(p.x, p.y, radius, p.baseBrightness, p.z, alpha);

  // Eingraviertes X (3 Sekunden Ausblendzeit = 180 Frames)
  if (p.xTimer > 0) {
    let xAlpha = map(p.xTimer, 0, 180, 0, 230) * (alpha / 255);
    let xSize = radius * 0.4;

    push();
    translate(p.x, p.y);
    strokeCap(ROUND);
    strokeWeight(max(1.2, radius * 0.1));

    // Lichtkante unten rechts
    stroke(255, xAlpha * 0.7);
    line(-xSize + 0.8, -xSize + 0.8, xSize + 0.8, xSize + 0.8);
    line(xSize + 0.8, -xSize + 0.8, -xSize + 0.8, xSize + 0.8);

    // Dunkle Kerbe
    stroke(10, xAlpha);
    line(-xSize, -xSize, xSize, xSize);
    line(xSize, -xSize, -xSize, xSize);
    pop();
  }

  // Mond
  if (p.hasMoon) {
    if (p.interaction > 0.15) {
      noFill();
      stroke(255, p.interaction * 30 * p.z);
      strokeWeight(0.7);
      circle(p.x, p.y, p.moonOrbit * 2);
    }

    let dToCenter = dist(p.moonX, p.moonY, p.x, p.y);
    if (dToCenter < radius) {
      noStroke();
      fill(0, 80 * (alpha / 255));
      circle(p.moonX - lightDir.x * 2, p.moonY - lightDir.y * 2, p.moonSize * p.z);
    }

    draw3DSphere(p.moonX, p.moonY, p.moonSize * p.z, p.baseBrightness * 0.9, p.z, alpha);
  }
}

// Realistisches Shading mit Lichtquelle oben links
function draw3DSphere(x, y, r, brightness, z, alpha) {
  push();
  noStroke();

  // Schlagschatten unten rechts
  fill(0, alpha * 0.4);
  circle(x - lightDir.x * r * 0.2, y - lightDir.y * r * 0.2, r * 1.05);

  // Schattenseite
  fill(brightness * 0.25, alpha);
  circle(x, y, r);

  // Mittlere Lichtzone
  fill(brightness * 0.65, alpha * 0.9);
  circle(x + lightDir.x * r * 0.12, y + lightDir.y * r * 0.12, r * 0.8);

  // Helle Diffus-Zone oben links
  fill(min(255, brightness * 1.1), alpha * 0.85);
  circle(x + lightDir.x * r * 0.22, y + lightDir.y * r * 0.22, r * 0.5);

  // Glanzpunkt
  fill(255, alpha * 0.8 * z);
  circle(x + lightDir.x * r * 0.3, y + lightDir.y * r * 0.3, r * 0.2);

  pop();
}

// Tracking-Punkte auslesen
function getTrackedPoints() {
  if (typeof poster !== 'undefined') {
    if (Array.isArray(poster.positions) && poster.positions.length > 0) return poster.positions;
    if (Array.isArray(poster.points) && poster.points.length > 0) return poster.points;
    if (poster.position) return [{ x: poster.position.x, y: poster.position.y }];
  }
  return [{ x: mouseX, y: mouseY }];
}

// Partikel-Generator
function spawn(x, y) {
  let size = random(7, 24);
  let z = random(0.3, 1.0);
  let isLarge = size > 17.5;

  return {
    x: x,
    y: y,
    z: z,
    baseVx: random(-0.35, 0.35),
    baseVy: random(-0.35, 0.35),
    vx: random(-0.35, 0.35),
    vy: random(-0.35, 0.35),
    size: size,
    baseBrightness: random(130, 250),
    offset: random(TWO_PI),
    life: random(350, 700),
    interaction: 0,
    hasMoon: isLarge,
    moonOrbit: size * random(1.0, 1.4) * z,
    moonAngle: random(TWO_PI),
    moonSpeed: random(0.015, 0.03) * (random() < 0.5 ? 1 : -1),
    moonSize: size * random(0.22, 0.32),
    moonX: x,
    moonY: y,
    xTimer: 0
  };
}