// ============================================================
// Reactive Signs 2026 — Glowing Particle Network + Sternenhintergrund
// Steuerung: Video-Tracking, MEHRERE Bewegungspunkte
// Jeder Bewegungspunkt interagiert unabhaengig mit dem Screen
// ============================================================

// --- Einstellungen -------------------------------------------
// Hintergrundsterne
const N_BG_FAR = 120;
const N_BG_MID = 45;
const N_BG_NEAR = 10;
const TWINKLE_AMT = 0.25;
const TWINKLE_SPEED_MIN = 0.10;
const TWINKLE_SPEED_MAX = 0.30;

// Netz
const MIN_PARTICLES = 80;     // Anzahl im Stillstand / ohne Bewegung
const PER_POINT_EXTRA = 100;  // zusaetzliche Punkte pro voll bewegtem Tracker
const MAX_PARTICLES = 320;    // absolute Obergrenze (Performance)
const STILL_SPEED = 0.12;     // vw pro Frame: darunter = Stillstand (hoeher, falls das Tracking zittert)
const MOVE_SPEED = 0.8;       // vw pro Frame: darueber = volle Bewegung
const MIN_LINK_VW = 22;       // Mindest-Reichweite der Linien im Stillstand (vw)
const MIN_LINKS = 3;          // max. Linien pro Punkt im Stillstand
const MAX_LINKS = 7;          // max. Linien pro Punkt bei Bewegung

// Radius um jeden Bewegungspunkt: Punkte kommen nie naeher -> kein Haufen
const CORE_R_VW = 10;

// Mehrere Tracker
const MATCH_DIST_VW = 20;     // max. Sprung eines Punktes zwischen zwei Frames, um ihn als denselben zu erkennen
const BLEND_VW = 15;          // wie weich die Wirkung zweier Tracker ineinander uebergeht (gross = weicher)

// Linien: immer gleich, kein Fading
const LINE_ALPHA = 35;
const LINE_WEIGHT = 0.8;
const TRAIL = false;

// Punkte des Netzes
const DOT_MIN = 2.5;
const DOT_MAX = 6;
const SIZE_PULSE = 0.08;
const GLIMMER_AMP = 15;

let particles = [];
let bgStars = [];
let trackers = [];            // alle aktuell verfolgten Bewegungspunkte

// ------------------------------------------------------------
// HIER anpassen, falls das Template mehrere Punkte anders liefert.
// Rueckgabe: Liste von { x, y, id? } in Canvas-Pixeln
// ------------------------------------------------------------
function getTrackPoints() {
  const src = poster.positions || poster.points || poster.trackers || poster.blobs;
  if (Array.isArray(src) && src.length > 0) {
    return src.map(s => {
      const pos = s.position || s;
      return { x: pos.x, y: pos.y, id: s.id };
    });
  }
  if (poster.position) return [{ x: poster.position.x, y: poster.position.y }];
  return [];
}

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

// ------------------------------------------------------------
// Tracker verwalten: zuordnen, Aktivitaet und Parameter je Punkt berechnen
// ------------------------------------------------------------
function updateTrackers(pts) {
  const vw = poster.vw;
  for (const tr of trackers) tr.seen = false;

  for (const pt of pts) {
    let best = null, bd = Infinity;
    for (const tr of trackers) {
      if (tr.seen) continue;
      if (pt.id !== undefined && tr.id !== undefined) {   // Zuordnung ueber ID
        if (pt.id === tr.id) { best = tr; break; }
        continue;
      }
      const d = dist(pt.x, pt.y, tr.x, tr.y);              // sonst: naechster Nachbar
      if (d < bd && d < vw * MATCH_DIST_VW) { bd = d; best = tr; }
    }
    if (!best) {
      best = { id: pt.id, x: pt.x, y: pt.y, px: pt.x, py: pt.y, act: 0, w: 0, seen: false };
      trackers.push(best);
    }
    best.px = best.x; best.py = best.y;
    best.x = pt.x;    best.y = pt.y;
    best.seen = true;
    best.w = min(1, best.w + 0.1);                         // einblenden

    const speed = dist(best.x, best.y, best.px, best.py) / vw;
    const targetAct = constrain(map(speed, STILL_SPEED, MOVE_SPEED, 0, 1), 0, 1);
    best.act = lerp(best.act, targetAct, targetAct > best.act ? 0.2 : 0.02);
  }

  // verlorene Tracker ausblenden und entfernen
  for (let i = trackers.length - 1; i >= 0; i--) {
    const tr = trackers[i];
    if (!tr.seen) {
      tr.w -= 0.05;
      tr.act *= 0.95;
      if (tr.w <= 0) { trackers.splice(i, 1); continue; }
    }
    // eigene Parameter je Tracker (wie bisher, nur pro Punkt)
    const nx = constrain(tr.x / width, 0, 1);
    const ny = constrain(tr.y / height, 0, 1);
    tr.depth = constrain(map(ny, 0, 1, 1.8, 0.6), 0.4, 2.5);
    const dc = abs(nx - 0.5);
    const linkD = map(dc, 0, 0.5, vw * 8, vw * 35);
    tr.radius = map(dc, 0, 0.5, vw * 20, vw * 90);
    tr.link = lerp(max(linkD, vw * MIN_LINK_VW), linkD, tr.act);   // im Stillstand: immer Netz
    tr.maxL = lerp(MIN_LINKS, MAX_LINKS, tr.act);
  }
}

// Wirkung der Tracker auf einen Ort: nach Entfernung gewichtet gemischt
function localParams(x, y) {
  if (trackers.length === 0) {
    return { depth: 1.2, act: 0, link: poster.vw * MIN_LINK_VW, maxL: MIN_LINKS };
  }
  const eps = sq(poster.vw * BLEND_VW);
  let sw = 0, depth = 0, act = 0, link = 0, maxL = 0;
  for (const tr of trackers) {
    const w = tr.w / (sq(x - tr.x) + sq(y - tr.y) + eps);
    sw += w;
    depth += tr.depth * w;
    act += tr.act * w;
    link += tr.link * w;
    maxL += tr.maxL * w;
  }
  return { depth: depth / sw, act: act / sw, link: link / sw, maxL: maxL / sw };
}

function draw() {
  background(10, TRAIL ? 50 : 255);

  // Sternenhintergrund (unabhaengig vom Tracking)
  drawBackgroundStars();

  updateTrackers(getTrackPoints());
  const coreR = poster.vw * CORE_R_VW;

  // --- Partikel aktualisieren und zeichnen ---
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

    // lokale Werte aus den umliegenden Trackern
    const lp = localParams(p.x, p.y);
    p.depth = lp.depth;
    p.act = lp.act;
    p.link = lp.link;
    p.maxL = round(lp.maxL);

    p.x += p.vx * p.depth;
    p.y += p.vy * p.depth;

    // jeder Tracker wirkt unabhaengig auf den Punkt
    for (const tr of trackers) {
      let dx = p.x - tr.x, dy = p.y - tr.y;
      let d = sqrt(dx * dx + dy * dy);
      if (d < 0.001) { dx = 1; dy = 0; d = 1; }

      // Anziehung nur ausserhalb des Kernradius
      if (d > coreR * 1.6 && d < tr.radius) {
        const force = map(d, 0, tr.radius, 0.0009, 0.0001) * lerp(0.25, 1, tr.act) * tr.w;
        p.vx -= dx * force;
        p.vy -= dy * force;
      }

      // Kernradius: sanft nach aussen druecken -> kein Haufen
      if (d < coreR) {
        const push = (coreR - d) * 0.12 * tr.w;
        p.x += (dx / d) * push;
        p.y += (dy / d) * push;
        const vin = (p.vx * dx + p.vy * dy) / d;
        if (vin < 0) { p.vx -= vin * dx / d; p.vy -= vin * dy / d; }
      }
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
    const currentSize = p.size * p.depth * p.k * (1 + sin(frameCount * 0.025 + p.offset) * SIZE_PULSE);
    circle(p.x, p.y, currentSize);
  }

  // --- Verbindungslinien: konstante Staerke, kein Fading ---
  const linkCount = new Array(particles.length).fill(0);
  strokeWeight(LINE_WEIGHT);
  stroke(255, LINE_ALPHA);
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      if (linkCount[i] >= p.maxL) break;
      const q = particles[j];
      if (linkCount[j] >= q.maxL) continue;
      const reach = (p.link + q.link) / 2;                 // Reichweite aus beiden Regionen
      if (dist(p.x, p.y, q.x, q.y) < reach) {
        line(p.x, p.y, q.x, q.y);
        linkCount[i]++;
        linkCount[j]++;
      }
    }
  }

  // --- Partikelzahl: waechst mit der Bewegung aller Tracker ---
  let totalAct = 0;
  for (const tr of trackers) totalAct += tr.act * tr.w;
  const targetCount = round(min(MAX_PARTICLES, MIN_PARTICLES + PER_POINT_EXTRA * totalAct));

  if (frameCount % 3 === 0) {
    if (alive < targetCount) {
      // bewegten Tracker (nach Aktivitaet gewichtet) waehlen -> Punkte im Ring um ihn
      let pick = null, sum = 0;
      for (const tr of trackers) if (tr.act > 0.3) sum += tr.act * tr.w;
      if (sum > 0) {
        let r = random(sum);
        for (const tr of trackers) {
          if (tr.act <= 0.3) continue;
          r -= tr.act * tr.w;
          if (r <= 0) { pick = tr; break; }
        }
      }
      if (pick) {
        const ang = random(TWO_PI);
        const rad = random(coreR * 1.05, coreR * 2.5);
        particles.push(spawn(pick.x + cos(ang) * rad, pick.y + sin(ang) * rad, 0));
      } else {
        particles.push(spawn(random(width), random(height), 0));   // Stillstand: ueber das Bild verteilt
      }
    } else if (alive > targetCount + 2) {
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
    k: k0,
    dying: false,
    depth: 1.2,
    act: 0,
    link: poster.vw * MIN_LINK_VW,
    maxL: MIN_LINKS
  };
}