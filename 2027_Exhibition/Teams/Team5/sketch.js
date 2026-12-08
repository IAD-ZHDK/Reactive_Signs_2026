// ============================================================
// "Multitude" – Flower of Life Galaxy (Poster Version)
// Schwarz/Weiss, abstrakt, dünne Linien, fließende Ring-Verformung
// ============================================================

const RINGS = 10;              // Anzahl Kreisringe
const CIRCLE_R = 24;           // Kreisradius in vw
const LINE_W = 0.15;           // Sehr dünne Linienstaerke
const DEAD_ZONE = 0.04;        // Kleiner Ruhebereich in der Mitte
const SMOOTHING = 0.06;        // Traegheit für Tracking-Position
const SAFE_RADIUS = 0.22;      // Umkreis in der Mitte (0..1), der ein Kreis bleibt
const TRANSITION_WIDTH = 0.35; // Breite der Übergangszone vom Kreis zur Form
const STAR_COUNT = 95;         // Anzahl der Hintergrund-Sterne

let sm = { x: 0, y: 0 };
let stars = [];

function setup() {
  createPosterCanvas();
  colorMode(RGB, 255);
  randomSeed(7);
  
  // Hintergrund-Sterne mit unterschiedlichen Tiefenebenen initialisieren
  for (let i = 0; i < STAR_COUNT; i++) {
    stars.push({
      x: random(),
      y: random(),
      d: random(0.15, 1.0),    // Tiefe (0.15 = sehr weit weg, 1.0 = näher)
      s: random(0.5, 1.25),    // Basisgröße
      ph: random(TWO_PI)       // Startphase für sanftes Funkeln
    });
  }
}

function dz(v) {
  if (abs(v) < DEAD_ZONE) return 0;
  return (v - Math.sign(v) * DEAD_ZONE) / (1 - DEAD_ZONE);
}

function wrap01(v) {
  return ((v % 1) + 1) % 1;
}

// Berechnet den Radius-Faktor für ein N-Eck an einem bestimmten Winkel
function getPolygonFactor(theta, sides) {
  let sector = TWO_PI / sides;
  let halfSector = sector / 2;
  let a = ((theta % sector) + sector) % sector - halfSector;
  return cos(halfSector) / cos(a);
}

// Zeichnet einen geschlossenen Ring, der sich sanft verformt
function drawFluidRing(x, y, radius, morph, w3, w4, w5, angle) {
  // Innerhalb der Mitte einfach einen perfekten Kreis zeichnen
  if (morph <= 0.005) {
    circle(x, y, radius * 2);
    return;
  }

  const resolution = 72; // Hohe Auflösung für glatte, geschlossene Ringe
  beginShape();
  for (let i = 0; i < resolution; i++) {
    let theta = map(i, 0, resolution, 0, TWO_PI);

    // Radien der drei Zielformen an diesem Winkelpunkt berechnen
    let f3 = getPolygonFactor(theta, 3);
    let f4 = getPolygonFactor(theta, 4);
    let f5 = getPolygonFactor(theta, 5);

    // Zielform durch weiche Mischung der drei Formen bestimmen
    let blendedPolyFactor = f3 * w3 + f4 * w4 + f5 * w5;

    // Sanfter Übergang vom Kreis (1.0) zur gemischten Form
    let r = radius * lerp(1.0, blendedPolyFactor, morph);

    let sx = x + cos(theta + angle) * r;
    let sy = y + sin(theta + angle) * r;
    vertex(sx, sy);
  }
  endShape(CLOSE);
}

function draw() {
  background(0);
  const vw = poster.vw;
  const t = millis() / 1000;

  // --- Eingabe: X und Y vertauscht ---
  let normX = poster.posNormal.y - 0.5;
  let normY = poster.posNormal.x - 0.5;

  const tx = dz(normX * 2);
  const ty = dz(normY * 2);
  sm.x = lerp(sm.x, constrain(tx, -1, 1), SMOOTHING);
  sm.y = lerp(sm.y, constrain(ty, -1, 1), SMOOTHING);

  const sw = max(0.5, vw * LINE_W);
  const baseDotSize = max(1.6, vw * 0.68);

  // --- Universums-Hintergrund (Parallax & Tiefenabstufung) ---
  noStroke();
  for (const s of stars) {
    // Parallax-Bewegung abhängig von der Tiefe (s.d)
    const x = wrap01(s.x - sm.x * 0.14 * s.d) * width;
    const y = wrap01(s.y - sm.y * 0.14 * s.d) * height;

    // Sanftes, langsames Pulsieren
    const pulse = 0.5 + 0.5 * sin(t * 1.4 + s.ph);
    
    // Helligkeit nach Tiefe abgestuft
    const maxAlpha = map(s.d, 0.15, 1.0, 55, 165);
    const alphaVal = maxAlpha * (0.7 + 0.3 * pulse);
    const sz = baseDotSize * s.s * map(s.d, 0.15, 1.0, 0.55, 1.35);

    // Weicher Halo für mittlere und nähere Sterne
    if (s.d > 0.45) {
      fill(255, alphaVal * 0.28);
      circle(x, y, sz * 2.8);
    }

    // Sternenkern
    fill(255, alphaVal);
    circle(x, y, sz);
  }

  // --- Abstand & Richtung aus der Mitte berechnen ---
  let mag = sqrt(sm.x * sm.x + sm.y * sm.y);

  // Sanfter Übergang (Smoothstep) außerhalb des mittleren Kreis-Umkreises
  let tMorph = constrain((mag - SAFE_RADIUS) / TRANSITION_WIDTH, 0, 1);
  let morphAmount = tMorph * tMorph * (3 - 2 * tMorph);

  // Fließende Gewichtung der Formen nach Bewegungsrichtung (Winkel)
  let movAngle = atan2(sm.y, sm.x);
  
  // Drei gleichmäßig verteilte Richtungs-Zentren auf dem 360°-Kreis
  let a3 = -PI * 0.5;           // Oben -> Dreieck
  let a4 = PI / 6;              // Unten Rechts -> Viereck
  let a5 = PI - PI / 6;         // Unten Links -> Fünfeck

  // Weiche Überblendung via Cosinus-Kurven
  let w3 = pow(max(0, cos(movAngle - a3)), 2);
  let w4 = pow(max(0, cos(movAngle - a4)), 2);
  let w5 = pow(max(0, cos(movAngle - a5)), 2);

  // Gewichte normalisieren, damit die Summe immer exakt 1.0 ergibt
  let wSum = w3 + w4 + w5;
  if (wSum > 0) {
    w3 /= wSum;
    w4 /= wSum;
    w5 /= wSum;
  } else {
    w3 = 1;
  }

  // --- Flower of Life Galaxie ---
  const zoom = pow(2, sm.y * 0.5);
  const r = vw * CIRCLE_R * zoom;
  const twist = sm.x * 0.1 + sin(t * 0.25) * 0.02;
  const rot = t * 0.04 + sm.x * 0.4;
  const cx = width / 2 + sm.x * vw * 10;
  const cy = height / 2;

  for (let k = 0; k <= RINGS; k++) {
    const ringAng = rot + twist * k;
    const ca = cos(ringAng), sa = sin(ringAng);
    const rr = r * (1 + 0.10 * sin(t * 0.9 - k * 0.5));
    strokeWeight(sw);

    const n = k === 0 ? 1 : 6 * k;
    for (let idx = 0; idx < n; idx++) {
      let px = 0, py = 0;
      if (k > 0) {
        const i = floor(idx / k), j = idx % k;
        const a0 = i * PI / 3, a1 = (i + 1) * PI / 3;
        const ux = (k - j) * cos(a0) + j * cos(a1);
        const uy = (k - j) * sin(a0) + j * sin(a1);
        px = ux * r; py = uy * r;
      }
      const x = cx + px * ca - py * sa;
      const y = cy + px * sa + py * ca;

      if (x + rr < 0 || x - rr > width || y + rr < 0 || y - rr > height) continue;

      noFill();
      stroke(255, 180);
      drawFluidRing(x, y, rr, morphAmount, w3, w4, w5, ringAng);
    }
  }
}