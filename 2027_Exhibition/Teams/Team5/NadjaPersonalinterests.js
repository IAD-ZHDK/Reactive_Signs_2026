// ============================================================
// Reactive Signs 2026 — Glowing Particle Network + Sternenhintergrund
// Steuerung: Maus (mouseX / mouseY)
// Stillstand -> wenige Punkte, aber immer ein sichtbares Netz
// ============================================================

// --- Fallback fuer den normalen p5.js-Editor -----------------
if (typeof createPosterCanvas === 'undefined') {
  window.createPosterCanvas = function () {
    const s = min(windowWidth / 480, windowHeight / 1200);
    createCanvas(480 * s, 1200 * s);
  };
}

if (typeof poster === 'undefined') {
  window.poster = {
    get vw() { return width / 100; },
    get position() { return { x: mouseX, y: mouseY }; },
    get posNormal() {
      if (mouseX === 0 && mouseY === 0) return { x: 0.5, y: 0.5 };
      return { x: constrain(mouseX / width, 0, 1), y: constrain(mouseY / height, 0, 1) };
    }
  };
}

// --- Einstellungen -------------------------------------------
// Hintergrundsterne
const N_BG_FAR = 120;
const N_BG_MID = 45;
const N_BG_NEAR = 10;
const TWINKLE_AMT = 0.25;        // Funkel-Staerke (0 = aus)
const TWINKLE_SPEED_MIN = 0.10;  // sehr langsam (rad/s)
const TWINKLE_SPEED_MAX = 0.30;

// Netz
const MIN_PARTICLES = 80;   // Anzahl im Stillstand
const MAX_PARTICLES = 180;  // Anzahl bei schneller Bewegung
const STILL_SPEED = 0.12;   // vw pro Frame: darunter = Stillstand
const MOVE_SPEED = 0.8;     // vw pro Frame: darueber = volle Bewegung
const MIN_LINK_VW = 22;     // Mindest-Reichweite der Linien im Stillstand (vw)
const MIN_LINKS = 3;        // max. Linien pro Punkt im Stillstand
const MAX_LINKS = 7;        // max. Linien pro Punkt bei Bewegung

// Radius um den Bewegungspunkt: Punkte kommen nie naeher als das -> kein Haufen
const CORE_R_VW = 10;       // Mindestabstand zum Bewegungspunkt (vw)

// Linien: immer gleich, kein Fading
const LINE_ALPHA = 35;      // 0..255
const LINE_WEIGHT = 0.8;    // px
const TRAIL = false;        // true = Nachzieh-Spuren (verwischt die Linien leicht)

// Punkte des Netzes
const DOT_MIN = 2.5;
const DOT_MAX = 6;
const SIZE_PULSE = 0.08;
const GLIMMER_AMP = 15;

let particles = [];
let bgStars = [];
let mouseMovedOnce = false;
let prevX = null, prevY = null;
let activity = 0;           // 0 = Stillstand, 1 = Bewegung

function setup() {
  createPosterCanvas();

  for (let i = 0; i < N_BG_FAR; i++) bgStars.push(makeBgStar(0.5, 1.0, 40, 110));
  for (let i = 0; i < N_BG_MID; i++) bgStars.push(makeBgStar(1.0, 1.8, 90, 180));
  for (let i = 0; i < N_BG_NEAR; i++) bgStars.push(makeBgStar(1.8, 3.0, 170, 255));

  for (let i = 0; i < MIN_PARTICLES; i++) {
    particles.push(spawn(random(width), random(height), 1));
  }
}

function makeBgStar(s0, s1, b0, b1) {
  return {
    x: random(width),
    y: random(height),
    size: random(s0, s1),
    bright: random(b0, b1),
    ph: random(TWO_PI),
    sp: random(TWINKLE_SPEED_MIN, TWINKLE_SPEED_MAX)
  };
}

function drawBackgroundStars() {
  const t = millis() / 1000;
  noStroke();
  for (const s of bgStars) {
    const p = 0.5 + 0.5 * sin(t * s.sp + s.ph);
    const a = s.bright * (1 - TWINKLE_AMT + TWINKLE_AMT * p);
    fill(255, a);
    circle(s.x, s.y, s.size);
  }
}

function mouseMoved() {
  mouseMovedOnce = true;
}

function draw() {
  background(10, TRAIL ? 50 : 255);

  // Sternenhintergrund (unabhaengig von der Bewegung)
  drawBackgroundStars();

  // Position und Normalisierung (0..1) von der Maus
  const trackX = mouseMovedOnce ? mouseX : width / 2;
  const trackY = mouseMovedOnce ? mouseY : height / 2;
  const normX = constrain(trackX / width, 0, 1);
  const normY = constrain(trackY / height, 0, 1);

  // --- Bewegungs-Erkennung ---
  if (prevX === null) { prevX = trackX; prevY = trackY; }
  const speed = dist(trackX, trackY, prevX, prevY) / poster.vw;
  prevX = trackX; prevY = trackY;
  const targetAct = constrain(map(speed, STILL_SPEED, MOVE_SPEED, 0, 1), 0, 1);
  activity = lerp(activity, targetAct, targetAct > activity ? 0.2 : 0.02);

  // 1. TIEFEN-EFFEKT (Y-Achse)
  let depthFactor = map(normY, 0, 1, 1.8, 0.6);
  depthFactor = constrain(depthFactor, 0.4, 2.5);

  // 2. DYNAMISCHER EINFLUSSBEREICH (X-Achse)
  let distanceFromCenter = abs(normX - 0.5);
  let dynamicLinkDist = map(distanceFromCenter, 0, 0.5, poster.vw * 8, poster.vw * 35);
  let dynamicMouseRadius = map(distanceFromCenter, 0, 0.5, poster.vw * 20, poster.vw * 90);

  // Im Stillstand: Linien-Reichweite mindestens MIN_LINK_VW -> immer ein Netz
  const effLinkDist = lerp(max(dynamicLinkDist, poster.vw * MIN_LINK_VW), dynamicLinkDist, activity);
  const maxLinks = round(lerp(MIN_LINKS, MAX_LINKS, activity));
  const coreR = poster.vw * CORE_R_VW;

  // Partikel aktualisieren und zeichnen
  let alive = 0;
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];

    // Ein- und Ausblenden ueber die Groesse (Linien bleiben unveraendert)
    if (p.dying) {
      p.k -= 0.04;
      if (p.k <= 0) { particles.splice(i, 1); continue; }
    } else {
      p.k = min(1, p.k + 0.04);
      alive++;
    }

    let dx = p.x - trackX, dy = p.y - trackY;
    let d = sqrt(dx * dx + dy * dy);
    if (d < 0.001) { dx = 1; dy = 0; d = 1; }

    p.x += p.vx * depthFactor;
    p.y += p.vy * depthFactor;

    // Anziehung nur ausserhalb des Kernradius
    if (d > coreR * 1.6 && d < dynamicMouseRadius) {
      let force = map(d, 0, dynamicMouseRadius, 0.0009, 0.0001) * lerp(0.25, 1, activity);
      p.vx -= dx * force;
      p.vy -= dy * force;
    }

    // Kernradius: Punkte werden sanft nach aussen gedrueckt -> kein Haufen
    if (d < coreR) {
      const push = (coreR - d) * 0.12;
      p.x += (dx / d) * push;
      p.y += (dy / d) * push;
      const vin = (p.vx * dx + p.vy * dy) / d;   // nach innen gerichtete Geschwindigkeit entfernen
      if (vin < 0) { p.vx -= vin * dx / d; p.vy -= vin * dy / d; }
    }

    const sp = mag(p.vx, p.vy);
    if (sp > 1.5) { p.vx *= 1.5 / sp; p.vy *= 1.5 / sp; }

    // Ausserhalb des Bildes: neu im Bild entstehen lassen
    if (p.x < -60 || p.x > width + 60 || p.y < -60 || p.y > height + 60) {
      if (p.dying) { particles.splice(i, 1); continue; }
      Object.assign(p, spawn(random(width), random(height), 0));
    }

    let glimmer = p.baseBrightness + sin(frameCount * 0.04 + p.offset) * GLIMMER_AMP;
    glimmer = constrain(glimmer, 170, 255);

    noStroke();
    fill(glimmer, 230);
    let currentSize = p.size * depthFactor * p.k * (1 + sin(frameCount * 0.025 + p.offset) * SIZE_PULSE);
    circle(p.x, p.y, currentSize);
  }

  // Verbindungslinien: konstante Staerke, kein Fading
  const linkCount = new Array(particles.length).fill(0);
  strokeWeight(LINE_WEIGHT);
  stroke(255, LINE_ALPHA);
  for (let i = 0; i < particles.length; i++) {
    let p = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      if (linkCount[i] >= maxLinks) break;
      if (linkCount[j] >= maxLinks) continue;
      let q = particles[j];
      if (dist(p.x, p.y, q.x, q.y) < effLinkDist) {
        line(p.x, p.y, q.x, q.y);
        linkCount[i]++;
        linkCount[j]++;
      }
    }
  }

  // Partikelzahl an die Bewegung anpassen
  const targetCount = round(lerp(MIN_PARTICLES, MAX_PARTICLES, activity));
  if (frameCount % 3 === 0) {
    if (alive < targetCount) {
      if (activity > 0.3) {
        // bei Bewegung: im Ring um den Bewegungspunkt, nie direkt darauf
        const ang = random(TWO_PI);
        const rad = random(coreR * 1.05, coreR * 2.5);
        particles.push(spawn(trackX + cos(ang) * rad, trackY + sin(ang) * rad, 0));
      } else {
        particles.push(spawn(random(width), random(height), 0));
      }
    } else if (alive > targetCount + 2) {
      // zufaelligen Punkt ausblenden
      const idx = floor(random(particles.length));
      if (!particles[idx].dying) particles[idx].dying = true;
    }
  }
  if (particles.length > MAX_PARTICLES + 30) particles.shift();
}

function spawn(x, y, k0) {
  return {
    x: x,
    y: y,
    vx: random(-0.4, 0.4),
    vy: random(-0.4, 0.4),
    size: random(DOT_MIN, DOT_MAX),
    baseBrightness: random(190, 255),
    offset: random(100),
    k: k0,          // 0..1: Ein-/Ausblend-Faktor der Punktgroesse
    dying: false
  };
}