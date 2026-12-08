// Reactive Signs 2026 — Kombiniert & Schwarm-Sammlung ohne Pulsieren
// - X-Achse: Vergrößert und verkleinert die Ringe (gekoppelter Tiefeneffekt bei kleinen Ringen)
// - Y-Achse Richtung A: Kreis -> kürzer werdende Striche -> sammeln sich in Schwärmen und bewegen sich
// - Y-Achse Richtung B: Kreis -> immer weniger Punkte -> sammeln sich in Schwärmen und bewegen sich

const FORWARD_SIGN = 1;

const FLOWER_RADIUS = 0.24;     // Basisradius relativ zur Breite
const SIDE_SHIFT = 0.45;        // Seitliche Ebenen-Verschiebung bei aufgefächerter Tiefe
const STICKS_PER_CIRCLE = 24;   // Anzahl der Stäbchen/Liniensegmente pro Kreis (Richtung A)
const DOTS_PER_CIRCLE = 48;     // Maximale Anzahl der Punkte pro Kreis (Richtung B)
const BG_PARTICLES = 400;       // Hintergrund-Partikel

let usingPreviewCanvas = false;
let flowerCells = [];
let cachedRings = -1;
let bgStars = [];

// Tracking & Glättung
let smoothX = 0; // -1 (links = klein) bis +1 (rechts = groß)
let smoothY = 0; // -1 (Richtung B: Punkte) bis +1 (Richtung A: Linien/Stäbchen)
let lagX1 = 0, lagX2 = 0;

function setup() {
  if (typeof createPosterCanvas === "function") {
    createPosterCanvas();
  } else {
    usingPreviewCanvas = true;
    const size = getPreviewSize();
    createCanvas(size.w, size.h);
  }

  noCursor();
  background(0);

  randomSeed(219);
  for (let i = 0; i < BG_PARTICLES; i++) {
    bgStars.push({
      x: random(),
      y: random(),
      z: random(0.15, 1.0),
      size: random(1.0, 2.3)
    });
  }
}

function getPreviewSize() {
  const w = Math.min(windowWidth, windowHeight / 2.5);
  return {
    w: Math.max(1, Math.round(w)),
    h: Math.max(1, Math.round(w * 2.5))
  };
}

function windowResized() {
  if (usingPreviewCanvas) {
    const size = getPreviewSize();
    resizeCanvas(size.w, size.h);
  }
}

function sstep(a, b, v) {
  const t = constrain((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Berechnet für ein Element mit Index `idx` und `seed` einen zufälligen Schwarm-Sammelpunkt
// und eine gemeinsame Schwarm-Bewegung (ohne Pulsieren).
function computeSwarmOffset(x, y, radius, swarmWeight, cellSeed, idx, t) {
  if (swarmWeight <= 0.002) {
    return { dx: 0, dy: 0, dirX: 1, dirY: 0 };
  }

  // Zufällige Schwarm-Zuordnung (z. B. 5 verschiedene Schwarmgruppen pro Zelle/Bereich)
  const swarmCount = 5;
  const hGroup = hash(cellSeed + idx * 17.3);
  const hDist = hash(cellSeed + idx * 43.1);
  const hAng = hash(cellSeed + idx * 79.7);
  const hPhase = hash(cellSeed + idx * 101.9);

  const swarmId = Math.floor(hGroup * swarmCount);
  const swarmSeed = cellSeed * 13 + swarmId * 97.7;

  // Fester Sammelpunkt des jeweiligen Schwarms um das Kreiszentrum herum
  const anchorAng = hash(swarmSeed + 3.1) * TWO_PI + swarmId * 1.25;
  const anchorRadius = radius * (0.25 + 0.65 * hash(swarmSeed + 7.9));
  const targetX = x + Math.cos(anchorAng) * anchorRadius;
  const targetY = y + Math.sin(anchorAng) * anchorRadius;

  // Gemeinsame Schwarm-Bewegung (alle Mitglieder eines Schwarms ziehen zusammen)
  const swarmSpeed = 0.22 + 0.05 * swarmId;
  const travelAngle =
    hash(swarmSeed + 15.3) * TWO_PI +
    Math.sin(t * swarmSpeed + swarmId * 1.7) * 0.85;
  const travelDist = radius * (0.35 + 0.35 * hash(swarmSeed + 21.7)) * (0.5 + 0.5 * Math.cos(t * swarmSpeed * 0.7 + hPhase));

  const swarmCenterX = targetX + Math.cos(travelAngle) * travelDist;
  const swarmCenterY = targetY + Math.sin(travelAngle) * travelDist;

  // Kleine individuelle Streuung innerhalb des Schwarms (damit sie als Gruppe zusammenhalten)
  const localSpread = radius * 0.14 * hDist;
  const localAng = hAng * TWO_PI + t * 0.15 * (swarmId % 2 === 0 ? 1 : -1);
  const finalX = swarmCenterX + Math.cos(localAng) * localSpread;
  const finalY = swarmCenterY + Math.sin(localAng) * localSpread;

  // Startpunkt auf dem Kreis
  const startAng = (idx / STICKS_PER_CIRCLE) * TWO_PI + t * 0.04 + cellSeed * 0.01;
  const startX = x + Math.cos(startAng) * radius;
  const startY = y + Math.sin(startAng) * radius;

  // Sanftes Sammeln zum Schwarmpunkt
  const gatherT = sstep(0.0, 1.0, swarmWeight);
  const dx = (finalX - startX) * gatherT;
  const dy = (finalY - startY) * gatherT;

  // Bewegungsrichtung des Schwarms für Ausrichtung von Linien/Stäbchen
  const dirX = Math.cos(travelAngle);
  const dirY = Math.sin(travelAngle);

  return { dx, dy, dirX, dirY };
}

function draw() {
  if (width <= 0 || height <= 0) return;

  blendMode(BLEND);
  background(0);

  const t = millis() / 1000;
  updateTracking();

  // 1. Hintergrund-Partikel (konstant, ohne Pulsieren)
  drawBackgroundParticles(t);

  // 2. X-Achse steuert die Ringgröße + Atmung
  const xNorm = (smoothX + 1) * 0.5;
  const breath = 0.08 * Math.sin(t * 0.65);
  const ringScale = constrain(lerp(0.45, 1.45, xNorm) + breath, 0.35, 1.6);

  // Tiefeneffekt gekoppelt an kleine Ringe
  const depthFactor = 1 - sstep(0.1, 0.9, xNorm);
  const spread = depthFactor * depthFactor * (3 - 2 * depthFactor);

  const unit = width * FLOWER_RADIUS * ringScale;
  const rotation = t * 0.035;

  const visibleRadius = Math.hypot(width / 2, height / 2) / Math.max(unit, 8);
  const rings = Math.min(14, Math.ceil((visibleRadius + SIDE_SHIFT + 2) / 0.866));

  if (rings !== cachedRings) {
    buildFlower(rings);
    cachedRings = rings;
  }

  blendMode(ADD);

  const dirA = constrain(smoothY, 0, 1);
  const dirB = constrain(-smoothY, 0, 1);

  if (spread > 0.002) {
    drawFlowerLayer({
      unit,
      rotation: rotation - spread * 0.06,
      zoom: 1 - spread * 0.22,
      shift: (lagX2 - smoothX) * spread * SIDE_SHIFT * 0.8,
      alphaScale: 0.30,
      layerIndex: 2,
      t, dirA, dirB
    });

    drawFlowerLayer({
      unit,
      rotation: rotation - spread * 0.03,
      zoom: 1 - spread * 0.11,
      shift: (lagX1 - smoothX) * spread * SIDE_SHIFT * 0.5,
      alphaScale: 0.55,
      layerIndex: 1,
      t, dirA, dirB
    });
  }

  drawFlowerLayer({
    unit,
    rotation,
    zoom: 1,
    shift: 0,
    alphaScale: 1.0,
    layerIndex: 0,
    t, dirA, dirB
  });

  blendMode(BLEND);
}

function updateTracking() {
  const tracked = typeof poster !== "undefined" ? poster?.posNormal : null;
  const hasTracking = Number.isFinite(tracked?.x) && Number.isFinite(tracked?.y);

  const rawX = hasTracking ? tracked.x : mouseX / width;
  const rawY = hasTracking ? tracked.y : mouseY / height;

  const targetX = constrain(rawX * 2 - 1, -1, 1);
  let targetY = constrain(rawY * 2 - 1, -1, 1) * FORWARD_SIGN;

  if (Math.abs(targetY) < 0.06) targetY = 0;
  else targetY = (targetY - Math.sign(targetY) * 0.06) / 0.94;

  const dt = Math.min(deltaTime / 1000, 0.1);

  smoothX = follow(smoothX, targetX, dt, 0.14);
  lagX1 = follow(lagX1, smoothX, dt, 0.28);
  lagX2 = follow(lagX2, lagX1, dt, 0.45);
  smoothY = follow(smoothY, targetY, dt, 0.18);
}

function follow(current, target, dt, seconds) {
  const amount = 1 - Math.exp(-dt / seconds);
  return current + (target - current) * amount;
}

function buildFlower(rings) {
  flowerCells = [];
  for (let q = -rings; q <= rings; q++) {
    for (let r = -rings; r <= rings; r++) {
      if (Math.abs(q + r) > rings) continue;

      const x = q + r * 0.5;
      const y = r * Math.sqrt(3) / 2;
      const distance = Math.hypot(x, y);

      const amount = Math.min(distance / 3.5, 1);
      const outerWeight = amount * amount * (3 - 2 * amount);

      flowerCells.push({ x, y, q, r, distance, outerWeight });
    }
  }
}

function drawBackgroundParticles(t) {
  noStroke();
  for (const s of bgStars) {
    // Gleichmäßiger Drift ohne Pulsieren
    const bx = ((s.x + t * 0.004 * s.z) % 1 + 1) % 1;
    const by = ((s.y + s.z * 0.002) % 1 + 1) % 1;
    const alpha = 25 + 85 * s.z;
    fill(235, 245, 255, alpha);
    circle(bx * width, by * height, s.size * (0.5 + s.z));
  }
}

function drawFlowerLayer(layer) {
  const { unit, rotation, zoom, shift, alphaScale, layerIndex, t, dirA, dirB } = layer;

  const radius = unit * zoom;
  const cosA = Math.cos(rotation);
  const sinA = Math.sin(rotation);
  const centerX = width / 2;
  const centerY = height / 2;
  const baseStroke = Math.max(1.1, width * 0.003);

  // Richtung A: erst Striche kürzen, dann als Schwarm versammeln und bewegen
  const shrinkPhase = sstep(0.0, 0.52, dirA);
  const swarmPhaseA = sstep(0.48, 1.0, dirA);

  // Richtung B: erst Punkte reduzieren, dann als Schwarm versammeln und bewegen
  const thinOutPhase = sstep(0.0, 0.52, dirB);
  const swarmPhaseB = sstep(0.48, 1.0, dirB);

  const maxSwarm = Math.max(swarmPhaseA, swarmPhaseB);

  for (let cIdx = 0; cIdx < flowerCells.length; cIdx++) {
    const cell = flowerCells[cIdx];
    const rotatedX = cell.x * cosA - cell.y * sinA;
    const rotatedY = cell.x * sinA + cell.y * cosA;

    const x = centerX + rotatedX * radius + shift * unit * cell.outerWeight;
    const y = centerY + rotatedY * radius;

    const margin = radius * (1.3 + maxSwarm * 1.3);
    if (x + margin < 0 || x - margin > width || y + margin < 0 || y - margin > height) {
      continue;
    }

    const cellSeed = cell.q * 97 + cell.r * 31 + layerIndex * 13;
    const spinOffset = t * 0.04 + cell.distance * 0.35;

    // =====================================================================
    // ZUSTAND 0: MITTE (Geschlossener Kreis)
    // =====================================================================
    if (dirA < 0.01 && dirB < 0.01) {
      noFill();
      stroke(245, 248, 255, 245 * alphaScale);
      strokeWeight(baseStroke);
      circle(x, y, radius * 2);
      continue;
    }

    // =====================================================================
    // RICHTUNG A: Kürzer werdende Linien -> Schwarm-Sammlung & Bewegung
    // =====================================================================
    if (dirA >= 0.01) {
      noFill();
      stroke(245, 248, 255, 245 * alphaScale);
      strokeWeight(baseStroke);
      strokeCap(ROUND);

      const segmentArc = TWO_PI / STICKS_PER_CIRCLE;
      // Feste Länge im Zielzustand (kein Pulsieren)
      const currentArcLen = segmentArc * lerp(1.02, 0.18, shrinkPhase);
      const linePixelLen = Math.max(4.5, currentArcLen * radius);

      for (let i = 0; i < STICKS_PER_CIRCLE; i++) {
        const baseAng = i * segmentArc + spinOffset;
        const startX = x + Math.cos(baseAng) * radius;
        const startY = y + Math.sin(baseAng) * radius;
        const tangentAng = baseAng + HALF_PI;

        if (swarmPhaseA < 0.005) {
          arc(x, y, radius * 2, radius * 2, baseAng - currentArcLen * 0.5, baseAng + currentArcLen * 0.5);
        } else {
          const swarm = computeSwarmOffset(x, y, radius, swarmPhaseA, cellSeed, i, t);
          const cxLine = startX + swarm.dx;
          const cyLine = startY + swarm.dy;

          const flightAng = Math.atan2(swarm.dirY, swarm.dirX);
          const diffAng = Math.atan2(Math.sin(flightAng - tangentAng), Math.cos(flightAng - tangentAng));
          const ang = tangentAng + diffAng * sstep(0.0, 0.6, swarmPhaseA);

          const halfLen = linePixelLen * 0.5;
          const lx = Math.cos(ang) * halfLen;
          const ly = Math.sin(ang) * halfLen;

          line(cxLine - lx, cyLine - ly, cxLine + lx, cyLine + ly);
        }
      }
    }

    // =====================================================================
    // RICHTUNG B: Weniger werdende Punkte -> Schwarm-Sammlung & Bewegung
    // =====================================================================
    if (dirB >= 0.01) {
      const lineAlpha = (1 - sstep(0.0, 0.22, dirB)) * 245 * alphaScale;
      if (lineAlpha > 1) {
        noFill();
        stroke(245, 248, 255, lineAlpha);
        strokeWeight(baseStroke);
        circle(x, y, radius * 2);
      }

      noStroke();
      const visibleThreshold = lerp(1.0, 0.20, thinOutPhase);

      for (let i = 0; i < DOTS_PER_CIRCLE; i++) {
        const hKeep = hash(cellSeed + i * 13.7 + 99);
        if (hKeep > visibleThreshold) continue;

        const fadeEdge = constrain((visibleThreshold - hKeep) * 12, 0, 1);
        const hSize = hash(cellSeed + i * 23.1);

        const baseAng = (i / DOTS_PER_CIRCLE) * TWO_PI + spinOffset;
        let px = x + Math.cos(baseAng) * radius;
        let py = y + Math.sin(baseAng) * radius;

        if (swarmPhaseB > 0.005) {
          const swarm = computeSwarmOffset(x, y, radius, swarmPhaseB, cellSeed + 500, i, t);
          px += swarm.dx;
          py += swarm.dy;
        }

        // Konstante Größe ohne Pulsieren
        const dotSize = Math.max(2.0, width * 0.0042 * (0.8 + 0.35 * hSize));
        const dotAlpha = 245 * alphaScale * fadeEdge * sstep(0.0, 0.18, dirB);

        fill(245, 248, 255, dotAlpha);
        circle(px, py, dotSize);
      }
    }
  }
}