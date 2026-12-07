// Reactive Signs 2026 — write your poster here.
// Nadja Kovacs/ Tamara Bader/ Emma Zhang
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

// ─────────────────────────────────────────────────────────────
// "I contain multitudes" – AKASHA kombiniert (v2) [Multi-Point & Invertierte Achsen]
// p5.js · nur Graustufen · keine Farben
// ─────────────────────────────────────────────────────────────

let particles = [];
let bokeh = [], softDots = [], web = [], stars = [];
let t = 0;
let lightSources = [];
let lastMove = -10000;
let showText = false;

const LINK_DIST = 120;      // Reichweite der Verbindungen
const INFLUENCE = 280;      // Einflussbereich des Lichts
const START_COUNT = 90;
const MAX_COUNT = 160;
const HEAT_DECAY = 0.972;   // Verklingen der Aufhellung
const AUTO_LIGHT = true;    // Automatische Bewegung bei Inaktivität

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  for (let i = 0; i < START_COUNT; i++) {
    particles.push(spawn(random(width), random(height)));
  }
  buildBackground();
}

function draw() {
  t += 0.016;
  updateLights();

  drawBackground();

  // ── Partikel aktualisieren ────────────────────────────────
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    p.age++;

    // Jede erkannte Lichtquelle (Kamera-Punkte) beeinflusst die Partikel eigenständig
    let maxHeat = 0;
    for (const l of lightSources) {
      const d = dist(p.x, p.y, l.x, l.y);
      if (d < INFLUENCE) {
        p.vx += (l.x - p.x) * 0.0003;
        p.vy += (l.y - p.y) * 0.0003;
      }
      let target = constrain(1 - d / INFLUENCE, 0, 1);
      target = target * target * (3 - 2 * target);
      if (target > maxHeat) maxHeat = target;
    }

    p.heat = maxHeat > p.heat ? lerp(p.heat, maxHeat, 0.4) : p.heat * HEAT_DECAY;

    if (p.life <= 0 || p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30) {
      Object.assign(p, spawn(random(width), random(height)));
    }
  }

  // ── Verbindungen: leuchten, wenn Licht darüber fährt ────────
  noFill();
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      const q = particles[j];
      const dq = dist(p.x, p.y, q.x, q.y);
      if (dq >= LINK_DIST || dq < 0.5) continue;

      let maxNear = 0;
      const midX = (p.x + q.x) / 2;
      const midY = (p.y + q.y) / 2;
      for (const l of lightSources) {
        let near = constrain(1 - dist(midX, midY, l.x, l.y) / INFLUENCE, 0, 1);
        near = near * near * (3 - 2 * near);
        if (near > maxNear) maxNear = near;
      }
      const heat = max(maxNear, (p.heat + q.heat) / 2);

      const pulse = 0.78 + 0.22 * sin(t * 2.5 + p.offset + q.offset);
      const distFactor = map(dq, 0, LINK_DIST, 1, 0.4);
      const alpha = (8 + 215 * heat) * distFactor * pulse * fadeOf(p) * fadeOf(q);
      if (alpha < 1) continue;

      stroke(255, min(alpha, 240));
      strokeWeight(0.7 + 1.0 * heat);
      curvedLink(p, q, dq);
    }
  }

  // ── Partikel: scharf, pulsierend, heller beim Überfahren ──
  for (const p of particles) {
    const h = p.heat;
    const f = fadeOf(p);
    const glimmer = constrain(p.baseBrightness + sin(frameCount * 0.08 + p.offset) * 40, 80, 255);
    const lifeAlpha = min(map(p.life, 0, 180, 0, 220), 220) * f;
    const tw = pow(0.5 + 0.5 * sin(t * 3 + p.offset * 6), 3);
    const sz = p.size * (1 + sin(frameCount * 0.05 + p.offset) * 0.25) * (1 + 0.3 * h);

    noStroke();
    fill(lerp(glimmer, 255, h), lifeAlpha * (0.65 + 0.35 * h));
    circle(p.x, p.y, sz * (1 + tw * 0.3));

    if (h > 0.05) {
      noFill();
      stroke(255, 170 * h * f);
      strokeWeight(1);
      circle(p.x, p.y, sz + 7 + 4 * tw);
    }

    if (tw > 0.85) {
      stroke(255, 190 * tw * f * (0.6 + 0.4 * h));
      strokeWeight(0.9);
      const s = sz * 0.9 + 4;
      line(p.x - s, p.y, p.x + s, p.y);
      line(p.x, p.y - s, p.x, p.y + s);
    }
  }

  // ── Alle Lichtquellen anzeigen (Kamera / Interaktion) ─────
  for (const l of lightSources) {
    noFill();
    stroke(255, 26 + 8 * sin(t * 2));
    strokeWeight(1);
    circle(l.x, l.y, 2 * (INFLUENCE + 3 * sin(t * 1.5)));
    stroke(255, 70);
    circle(l.x, l.y, 2 * (22 + 8 * sin(t * 1.5)));
    noStroke();
    fill(255);
    circle(l.x, l.y, 4);
  }

  if (showText) drawText();
}

// Geschwungene Verbindung (Bézierkurve)
function curvedLink(p, q, dq) {
  const nx = -(q.y - p.y) / dq;
  const ny = (q.x - p.x) / dq;
  const ph = t * 0.9 + (p.offset + q.offset);
  const amp = dq * 0.28;
  const a1 = sin(ph) * amp;
  const a2 = sin(ph * 0.7 + 1.3) * amp;
  bezier(
    p.x, p.y,
    p.x + (q.x - p.x) * 0.33 + nx * a1, p.y + (q.y - p.y) * 0.33 + ny * a1,
    p.x + (q.x - p.x) * 0.66 + nx * a2, p.y + (q.y - p.y) * 0.66 + ny * a2,
    q.x, q.y
  );
}

function fadeOf(p) {
  return min(p.age / 40, 1) * min(p.life / 40, 1);
}

function spawn(x, y) {
  return {
    x: x, y: y,
    vx: random(-0.5, 0.5),
    vy: random(-0.5, 0.5),
    size: random(5, 12),
    baseBrightness: random(100, 255),
    offset: random(100),
    life: random(120, 220),
    age: 0,
    heat: 0
  };
}

// ═════════════════════════════════════════════════════════════
// HINTERGRUND – Tiefe über den ganzen Screen
// ═════════════════════════════════════════════════════════════
function buildBackground() {
  bokeh = []; softDots = []; web = []; stars = [];

  const bc = 5;
  const br = max(3, round(bc * height / width));
  for (let r = 0; r < br; r++) {
    for (let c = 0; c < bc; c++) {
      bokeh.push({
        bx: (c + random(0.1, 0.9)) * width / bc,
        by: (r + random(0.1, 0.9)) * height / br,
        r: random(90, 230) * max(width, height) / 1200 + 40,
        a: random(0.02, 0.045),
        z: random(0.1, 0.35), s: random(1000)
      });
    }
  }

  for (let i = 0; i < 70; i++) {
    softDots.push({
      bx: random(-40, width + 40), by: random(-40, height + 40),
      r: random(6, 26), a: random(0.05, 0.12),
      z: random(0.35, 0.75), s: random(1000)
    });
  }

  const wc = 8;
  const wr = max(5, round(wc * height / width));
  for (let r = 0; r < wr; r++) {
    for (let c = 0; c < wc; c++) {
      web.push({
        bx: (c + random(0.1, 0.9)) * width / wc,
        by: (r + random(0.1, 0.9)) * height / wr,
        z: random(0.4, 0.9), s: random(1000), x: 0, y: 0
      });
    }
  }

  for (let i = 0; i < 300; i++) {
    stars.push({
      bx: random(-40, width + 40), by: random(-40, height + 40),
      z: random(0.1, 1), s: random(1000)
    });
  }
}

function layerPos(bx, by, z, drift) {
  const cx = width / 2, cy = height / 2;
  const sc = 1 + 0.025 * sin(t * 0.25) * z;
  const refX = lightSources.length > 0 ? lightSources[0].x : cx;
  const refY = lightSources.length > 0 ? lightSources[0].y : cy;
  return {
    x: cx + (bx - cx) * sc + (cx - refX) * 0.07 * z + drift * (noise(bx * 0.01, t * 0.05) - 0.5) * z,
    y: cy + (by - cy) * sc + (cy - refY) * 0.05 * z + drift * (noise(by * 0.01 + 50, t * 0.05) - 0.5) * z
  };
}

function drawBackground() {
  const cx = width / 2, cy = height / 2;
  const ctx = drawingContext;

  background(6);
  const refX = lightSources.length > 0 ? lightSources[0].x : cx;
  const refY = lightSources.length > 0 ? lightSources[0].y : cy;
  const gx = cx + (refX - cx) * 0.12;
  const gy = cy + (refY - cy) * 0.12;
  const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, max(width, height) * 0.75);
  g.addColorStop(0, 'rgb(26,26,26)');
  g.addColorStop(0.55, 'rgb(13,13,13)');
  g.addColorStop(1, 'rgb(5,5,5)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  noStroke();
  for (const b of bokeh) {
    const p = layerPos(b.bx, b.by, b.z, 160);
    softGlow(p.x, p.y, b.r, b.a * (0.75 + 0.25 * sin(t * 0.4 + b.s)));
  }

  for (const w of web) {
    const p = layerPos(w.bx, w.by, w.z, 90);
    w.x = p.x; w.y = p.y;
  }
  noFill();
  for (let i = 0; i < web.length; i++) {
    const a = web[i];
    let n1 = null, n2 = null, d1 = 200, d2 = 200;
    for (let j = 0; j < web.length; j++) {
      if (j === i) continue;
      const d = dist(a.x, a.y, web[j].x, web[j].y);
      if (d < d1) { d2 = d1; n2 = n1; d1 = d; n1 = web[j]; }
      else if (d < d2) { d2 = d; n2 = web[j]; }
    }
    for (const [nb, d] of [[n1, d1], [n2, d2]]) {
      if (!nb) continue;
      const al = 16 * (1 - d / 200) * (0.4 + a.z);
      const mx = (a.x + nb.x) / 2, my = (a.y + nb.y) / 2;
      const nx = -(nb.y - a.y) / d, ny = (nb.x - a.x) / d;
      const off = d * 0.2 * sin(t * 0.4 + a.s);
      for (const [wgt, k] of [[3.4, 0.3], [1, 1]]) {
        stroke(255, al * k);
        strokeWeight(wgt);
        beginShape();
        vertex(a.x, a.y);
        quadraticVertex(mx + nx * off, my + ny * off, nb.x, nb.y);
        endShape();
      }
    }
    noStroke();
    softGlow(a.x, a.y, 7 + a.z * 9, 0.14);
  }

  for (const s of softDots) {
    const p = layerPos(s.bx, s.by, s.z, 70);
    softGlow(p.x, p.y, s.r, s.a * (0.7 + 0.3 * sin(t * 0.8 + s.s)));
  }

  noStroke();
  for (const s of stars) {
    const p = layerPos(s.bx, s.by, s.z, 30);
    const tw = noise(s.s, t * 1.3);
    fill(255, (25 + 165 * pow(tw, 3)) * (0.3 + 0.7 * s.z));
    circle(p.x, p.y, 0.7 + s.z * 1.5);
  }
}

function softGlow(x, y, r, a) {
  const g = drawingContext.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${a})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  drawingContext.fillStyle = g;
  drawingContext.beginPath();
  drawingContext.arc(x, y, r, 0, TWO_PI);
  drawingContext.fill();
}

// ── Mehrere Kamera-Punkte & Invertierte Achsen ───────────────
function updateLights() {
  lightSources = [];
  
  let rawPoints = [];
  if (typeof poster !== 'undefined' && poster.positions && Array.isArray(poster.positions)) {
    rawPoints = poster.positions;
  } else if (typeof poster !== 'undefined' && poster.points && Array.isArray(poster.points)) {
    rawPoints = poster.points;
  } else if (typeof poster !== 'undefined' && poster.position) {
    rawPoints = [poster.position];
  } else {
    rawPoints = [{ x: mouseX, y: mouseY }];
  }

  if (rawPoints.length === 0 || (rawPoints.length === 1 && rawPoints[0].x === 0 && rawPoints[0].y === 0 && millis() - lastMove > 4000)) {
    if (AUTO_LIGHT && millis() - lastMove > 4000) {
      let autoX = width * (0.1 + 0.8 * noise(t * 0.08, 10));
      let autoY = height * (0.1 + 0.8 * noise(t * 0.08, 50));
      lightSources.push({ x: autoX, y: autoY });
    }
  } else {
    for (let pt of rawPoints) {
      // X- und Y-Achse umkehren (Spiegelung)
      let invX = width - pt.x;
      let invY = height - pt.y;
      lightSources.push({ x: invX, y: invY });
    }
  }

  if (lightSources.length === 0) {
    lightSources.push({ x: width / 2, y: height / 2 });
  }
}

function drawText() {
  noStroke();
  textAlign(CENTER, CENTER);
  textFont('Georgia');
  textSize(min(width, height) * 0.05);
  fill(255, 40 + 40 * sin(t * 1.2));
  text('I contain multitudes', width / 2, height - height * 0.08);
}

function mouseMoved() { lastMove = millis(); }
function mouseDragged() { lastMove = millis(); }
function touchMoved() { lastMove = millis(); return false; }

function keyPressed() {
  if (key === 't' || key === 'T') showText = !showText;
  if (key === 's' || key === 'S') saveCanvas('akasha_kombiniert_v2', 'png');
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildBackground();
}