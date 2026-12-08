// ============================================================
// "Multitude" – Flower of Life Galaxy (Mouse Version)
// Schwarz/Weiss, abstrakt, dünne Linien, fließende Ring-Verformung
// ============================================================

const RINGS = 10;              // Anzahl Kreisringe
const CIRCLE_R = 24;           // Kreisradius in vw
const LINE_W = 0.16;           // Sehr feine Linienstaerke in vw
const DEAD_ZONE = 0.04;        // Kleiner Ruhebereich in der Mitte
const SMOOTHING = 0.08;        // Traegheit der Bewegung
const SAFE_RADIUS = 0.22;      // Umkreis in der Mitte (0..1), der ein Kreis bleibt
const TRANSITION_WIDTH = 0.35; // Breite der Übergangszone vom Kreis zur Form
const STAR_COUNT = 260;        // Anzahl kosmische Objekte (Sterne, Planeten, Galaxien)

let sm = { x: 0, y: 0 }; 
let stars = [];

function setup() {
  createCanvas(480, 1200);
  colorMode(RGB, 255);
  randomSeed(7);

  for (let i = 0; i < STAR_COUNT; i++) {
    const depth = pow(random(), 1.8); 
    const typeRoll = random();
    
    let type = 'star';
    if (typeRoll > 0.94) type = 'galaxy';      
    else if (typeRoll > 0.82) type = 'planet'; 

    stars.push({
      x: random(),
      y: random(),
      d: map(depth, 0, 1, 0.05, 1.0), 
      type: type,
      ph: random(TWO_PI),             
      spd: random(0.8, 2.4)           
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
  if (morph <= 0.005) {
    circle(x, y, radius * 2);
    return;
  }

  const resolution = 72; // Hohe Auflösung für glatte, geschlossene Ringe
  beginShape();
  for (let i = 0; i < resolution; i++) {
    let theta = map(i, 0, resolution, 0, TWO_PI);

    let f3 = getPolygonFactor(theta, 3);
    let f4 = getPolygonFactor(theta, 4);
    let f5 = getPolygonFactor(theta, 5);

    let blendedPolyFactor = f3 * w3 + f4 * w4 + f5 * w5;
    let r = radius * lerp(1.0, blendedPolyFactor, morph);

    let sx = x + cos(theta + angle) * r;
    let sy = y + sin(theta + angle) * r;
    vertex(sx, sy);
  }
  endShape(CLOSE);
}

function draw() {
  background(0);
  
  const vw = width / 100;
  const t = millis() / 1000;

  // --- Eingabe: MAUS-Position -> -1..1, geglaettet ---
  const mx = (mouseX === 0 && mouseY === 0) ? width / 2 : mouseX;
  const my = (mouseY === 0 && mouseX === 0) ? height / 2 : mouseY;

  const tx = dz((mx / width - 0.5) * 2);
  const ty = dz((my / height - 0.5) * 2);
  
  sm.x = lerp(sm.x, constrain(tx, -1, 1), SMOOTHING);
  sm.y = lerp(sm.y, constrain(ty, -1, 1), SMOOTHING);

  // Spotlight-Position folgt der Maus
  const viewerX = (sm.x * 0.5 + 0.5) * width;
  const viewerY = (sm.y * 0.5 + 0.5) * height;
  const lightRadius = max(width, height) * 0.45;

  const sw = max(0.8, vw * LINE_W);

  // --- Universum im Hintergrund (Parallax, Tiefe & Pulsierender Glow) ---
  noStroke();
  drawingContext.shadowColor = 'rgba(255, 255, 255, 0.95)';

  for (const s of stars) {
    const x = wrap01(s.x - sm.x * 0.22 * s.d) * width;
    const y = wrap01(s.y + sm.y * 0.22 * s.d) * height;

    const pulse = 0.5 + 0.5 * sin(t * s.spd + s.ph);
    let baseSize = lerp(1.0, 3.2, s.d) * (vw * 0.22);
    let starAlpha = lerp(45, 210, s.d) * (0.65 + 0.35 * pulse);

    if (s.type === 'planet') {
      baseSize *= 1.9;
      drawingContext.shadowBlur = lerp(4, 14, s.d) * (0.6 + 0.6 * pulse);
      fill(255, starAlpha);
      circle(x, y, baseSize);
    } else if (s.type === 'galaxy') {
      baseSize *= 2.6;
      drawingContext.shadowBlur = lerp(8, 22, s.d) * (0.7 + 0.5 * pulse);
      fill(255, starAlpha);
      circle(x, y, baseSize * 0.55);
      fill(255, starAlpha * 0.25);
      circle(x, y, baseSize * (1.2 + 0.25 * pulse));
    } else {
      drawingContext.shadowBlur = lerp(2, 10, s.d) * (0.4 + 0.8 * pulse);
      fill(255, starAlpha);
      circle(x, y, baseSize * (0.85 + 0.25 * pulse));
    }
  }

  drawingContext.shadowBlur = 0;

  // --- Abstand & Richtung für die Form-Verformung berechnen ---
  let mag = sqrt(sm.x * sm.x + sm.y * sm.y);

  // Sanfter Übergang außerhalb des mittleren Kreis-Umkreises
  let tMorph = constrain((mag - SAFE_RADIUS) / TRANSITION_WIDTH, 0, 1);
  let morphAmount = tMorph * tMorph * (3 - 2 * tMorph);

  // Fließende Gewichtung nach Bewegungsrichtung (Winkel)
  let movAngle = atan2(sm.y, sm.x);
  let a3 = -PI * 0.5;           // Oben -> Dreieck
  let a4 = PI / 6;              // Unten Rechts -> Viereck
  let a5 = PI - PI / 6;         // Unten Links -> Fünfeck

  let w3 = pow(max(0, cos(movAngle - a3)), 2);
  let w4 = pow(max(0, cos(movAngle - a4)), 2);
  let w5 = pow(max(0, cos(movAngle - a5)), 2);

  let wSum = w3 + w4 + w5;
  if (wSum > 0) {
    w3 /= wSum;
    w4 /= wSum;
    w5 /= wSum;
  } else {
    w3 = 1;
  }

  // --- Flower of Life Galaxie ---
  const zoom = pow(2, sm.y * 0.7);                  
  const r = vw * CIRCLE_R * zoom;                   
  const twist = sm.x * 0.1 + sin(t * 0.25) * 0.02;  
  const rot = t * 0.04 + sm.x * 0.4;
  const cx = width / 2 + sm.x * vw * 10;
  const cy = height / 2;

  for (let k = 0; k <= RINGS; k++) {
    const ringAng = rot + twist * k;
    const ca = cos(ringAng), sa = sin(ringAng);
    const rr = r * (1 + 0.10 * sin(t * 0.9 - k * 0.5)); 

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

      const dViewer = dist(x, y, viewerX, viewerY);
      const focus = pow(constrain(1 - dViewer / lightRadius, 0, 1), 1.6);

      const circleAlpha = lerp(55, 255, focus);
      const currentSw = sw * lerp(0.85, 1.35, focus);

      noFill();
      stroke(255, circleAlpha);
      strokeWeight(currentSw);
      
      // Zeichne den fließend verformbaren Ring mit Berücksichtigung des Spotlight-Fokus
      drawFluidRing(x, y, rr, morphAmount, w3, w4, w5, ringAng);
    }
  }
}