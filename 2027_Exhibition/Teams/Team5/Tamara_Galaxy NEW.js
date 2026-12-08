// ---------- OpenProcessing-Ersatz fuer das Poster-Framework ----------
// (nur fuer die Skizze hier; in der echten Version entfaellt dieser Block)
// Maus ueber dem Poster = getrackte Person. Maus ausserhalb = Mitte.
const poster = {
  position: { x: 0, y: 0 },
  posNormal: { x: 0.5, y: 0.5 },
  vw: 1,
  vh: 1,
};

function createPosterCanvas() {
  const h = windowHeight;
  const w = h * 0.4; // 480 : 1200
  createCanvas(w, h);
  poster.vw = width / 100;
  poster.vh = height / 100;
  poster.position.x = width / 2;
  poster.position.y = height / 2;
}

function windowResized() {
  const h = windowHeight;
  resizeCanvas(h * 0.4, h);
  poster.vw = width / 100;
  poster.vh = height / 100;
}

function updatePosterFromMouse() {
  const inside = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  const tx = inside ? mouseX : width / 2;
  const ty = inside ? mouseY : height / 2;
  poster.position.x = lerp(poster.position.x, tx, 0.2);
  poster.position.y = lerp(poster.position.y, ty, 0.2);
  poster.posNormal.x = poster.position.x / width;
  poster.posNormal.y = poster.position.y / height;
}
// ----------------------------------------------------------------------

// ============================================================
// "Multitude" – Flower of Life Galaxy
// Reactive Signs: schwarz/weiss, abstrakt, 480 x 1200 px
//
// Bewegung (Deckenkamera):
//   Mitte      -> ruhige, langsam rotierende Flower of Life
//   vorwaerts  -> gleiches Muster, stark vergroessert (Flug ins Zentrum)
//   rueckwaerts-> Muster bleibt, nur ganz leicht kleiner
//   links / rechts -> Kreise dehnen sich aus und loesen sich in Punkte auf
//                     (Spirale + Punkte treiben nach aussen, Richtung je nach Seite)
// ============================================================

// Falls vorwaerts/rueckwaerts vertauscht ist: einfach auf -1 setzen
const FORWARD_SIGN = 1;

const RINGS = 8;              // Anzahl Kreisringe um das Zentrum
const CIRCLE_R = 28;          // Kreisradius in vw (Startgroesse, gross = weniger dicht)
const LINE_W = 0.36;          // Linienstaerke in vw
const MIN_LINE_PX = 1.44;     // Minimum in Pixeln, damit nichts verschwindet
const SHOW_ORBIT_DOTS = true; // kleine Punkte, die auf den Kreisen kreisen
const FRONT_ZOOM = 1.3;       // wie stark vorwaerts vergroessert (hoeher = extremer)
const BACK_ZOOM = 0.35;       // wie stark rueckwaerts verkleinert (klein = Muster bleibt)
const SIDE_EXPAND = 0.6;      // wie stark sich die Kreise links/rechts ausdehnen
const DISSOLVE_POINTS = 16;   // Anzahl Sterne pro Kreis beim Aufloesen
const STAR_STYLE = 'detailed'; // 'detailed' = Punkte mit Tiefe (Groessen, Ringe), 'classic' = einfache Punkte
const STAR_COUNT = 110;       // Anzahl Hintergrundpunkte bei 'detailed'
const STAR_SPEED = 0.5;       // Tempo aller Sternpunkte (1 = vorher, kleiner = langsamer)
const DEAD_ZONE = 0.04;       // kleiner Ruhebereich in der Mitte
const SMOOTHING = 0.08;       // Traegheit der Bewegung (kleiner = traeger)

let sm = { x: 0, y: 0 }; // geglaettete Position, -1..1
let spin = 0;            // fortlaufende Drehung der Sterne auf den Kreisen
let stars = [];          // 'detailed'
let classicStars = [];   // 'classic'

function setup() {
  createPosterCanvas();
  randomSeed(7);
  for (let i = 0; i < STAR_COUNT; i++) stars.push(makeStar(random(0.3, 1)));
  for (let i = 0; i < 50; i++) {
    classicStars.push({ x: random(), y: random(), d: random(0.2, 1), s: random(0.7, 1.5), ph: random(TWO_PI) });
  }
}

// ---------- Helfer ----------
function dz(v) {
  // Deadzone, danach wieder auf -1..1 skaliert
  if (abs(v) < DEAD_ZONE) return 0;
  return (v - Math.sign(v) * DEAD_ZONE) / (1 - DEAD_ZONE);
}

function wrap01(v) {
  return ((v % 1) + 1) % 1;
}

function sstep(a, b, v) {
  const t = constrain((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// stabiler Pseudo-Zufall 0..1 aus einer Zahl
function hsh(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

// Ein Sternpunkt: Groesse = Tiefe (klein = weit weg, gross = nah).
// kind 2 = nahe Punkte bekommen zusaetzlich einen duennen Ring (mehr Tiefe)
function drawStarShape(x, y, R, kind, rot, vw) {
  const d = constrain(R * 0.9, 3, vw * 8);
  noStroke();
  fill(255);
  circle(x, y, d);
  if (kind === 2 && d > 8) {
    noFill();
    stroke(255);
    strokeWeight(max(MIN_LINE_PX, vw * LINE_W * 0.8));
    circle(x, y, d * 2);
    noStroke();
  }
}

// ---------- Hintergrund ----------
// Stern mit Tiefe z (1 = weit weg, klein / 0.3 = nah, gross)
function makeStar(z) {
  const c = random();
  return {
    bx: random(-1, 1),
    by: random(-1, 1),
    z: z,
    kind: c < 0.55 ? 0 : c < 0.88 ? 1 : 2,
    size: random(0.8, 1.6),
    ph: random(TWO_PI),
    rot: random(TWO_PI),
  };
}

function drawStars(t, dt, vw) {
  const cx = width / 2, cy = height / 2;
  const fieldRot = t * 0.012 * STAR_SPEED + sm.x * 0.25;
  const ca = cos(fieldRot), sa = sin(fieldRot);

  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];

    // Tiefe: bei Ruhe langsamer Drift, vorwaerts naeher, rueckwaerts weiter weg
    s.z -= (0.008 + sm.y * 0.45) * dt * STAR_SPEED;
    if (s.z < 0.3) { stars[i] = makeStar(1); continue; }
    if (s.z > 1.0) { stars[i] = makeStar(0.3); continue; }

    const persp = 1 / s.z;
    let ux = s.bx * (width / 2) * persp;
    let uy = s.by * (height / 2) * persp;
    ux += -sm.x * vw * 14 * persp;
    const x = cx + ux * ca - uy * sa;
    const y = cy + ux * sa + uy * ca;

    const R = vw * 1.3 * s.size * persp * (0.8 + 0.2 * sin(t * 1.6 * STAR_SPEED + s.ph));
    if (x < -R * 3 || x > width + R * 3 || y < -R * 3 || y > height + R * 3) continue;
    drawStarShape(x, y, R, s.kind, s.rot + fieldRot, vw);
  }
}

// Einfacher Sternenhimmel (Parallax)
function drawClassicStars(t, dotSize) {
  noStroke();
  fill(255);
  for (const s of classicStars) {
    const x = wrap01(s.x - sm.x * 0.12 * s.d) * width;
    const y = wrap01(s.y + sm.y * 0.15 * s.d) * height;
    const tw = 0.7 + 0.3 * sin(t * 1.5 * STAR_SPEED + s.ph);
    circle(x, y, dotSize * s.s * tw);
  }
}

// ---------- Hauptschleife ----------
function draw() {
  updatePosterFromMouse();
  background(0);
  const vw = poster.vw;
  const t = millis() / 1000;
  const dt = min(deltaTime / 1000, 0.05);

  // --- Eingabe: Position -> -1..1, geglaettet ---
  const tx = dz((poster.posNormal.x - 0.5) * 2);
  const ty = dz((poster.posNormal.y - 0.5) * 2) * FORWARD_SIGN;
  sm.x = lerp(sm.x, constrain(tx, -1, 1), SMOOTHING);
  sm.y = lerp(sm.y, constrain(ty, -1, 1), SMOOTHING);
  spin += dt * (0.1 + sm.x * 0.8) * STAR_SPEED * 0.6;

  const dotSize = max(4, vw * 1.1);
  const sw = max(MIN_LINE_PX, vw * LINE_W);

  // --- Hintergrund ---
  if (STAR_STYLE === 'detailed') drawStars(t, dt, vw);
  else drawClassicStars(t, dotSize);

  // --- Flower of Life ---
  const D = sstep(0.12, 0.85, abs(sm.x)); // 0 = Kreise, 1 = ganz in Sterne aufgeloest
  const zoom = sm.y > 0 ? pow(2, sm.y * FRONT_ZOOM) : pow(2, sm.y * BACK_ZOOM);
  const r = vw * CIRCLE_R * zoom * (1 + SIDE_EXPAND * D); // Kreisradius = Gitterabstand
  const twist = sm.x * 0.1 + sin(t * 0.25) * 0.02;
  const rot = t * 0.04 + sm.x * 0.4;
  const cx = width / 2 + sm.x * vw * 10;
  const cy = height / 2;
  const orbitSpeed = (0.4 + sm.x * 1.2) * STAR_SPEED;
  const starFade = sstep(0.03, 0.7, D);
  const ctx = drawingContext;

  for (let k = 0; k <= RINGS; k++) {
    const ringAng = rot + twist * k;
    const ca = cos(ringAng), sa = sin(ringAng);
    const rr = r * (1 + 0.10 * sin(t * 0.9 - k * 0.5)); // Welle nach aussen

    const n = k === 0 ? 1 : 6 * k;
    for (let idx = 0; idx < n; idx++) {
      let px = 0, py = 0;
      if (k > 0) {
        const i = floor(idx / k), j = idx % k;
        const a0 = (i * PI) / 3, a1 = ((i + 1) * PI) / 3;
        px = ((k - j) * cos(a0) + j * cos(a1)) * r;
        py = ((k - j) * sin(a0) + j * sin(a1)) * r;
      }
      const x = cx + px * ca - py * sa;
      const y = cy + px * sa + py * ca;

      // ausserhalb des Screens ueberspringen (Aufloesung streut etwas weiter)
      const m = rr * (1 + D * 0.4);
      if (x + m < 0 || x - m > width || y + m < 0 || y - m > height) continue;

      const phi = idx * 0.61 + k * 0.9 + spin; // Startwinkel der Sterne auf diesem Kreis

      // --- Kreislinie: ganz oder in Striche zerlegt ---
      if (D < 0.02) {
        noFill();
        stroke(255);
        strokeWeight(sw);
        circle(x, y, rr * 2);
      } else if (D < 0.985) {
        const P = (TWO_PI * rr) / DISSOLVE_POINTS; // Periode (Strich + Luecke)
        const dash = P * (1 - D * 0.96);
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = sw;
        ctx.setLineDash([dash, P - dash]);
        ctx.lineDashOffset = -(P - dash) / 2; // Luecken liegen genau auf den Sternen
        ctx.beginPath();
        ctx.arc(x, y, rr, phi, phi + TWO_PI);
        ctx.stroke();
        ctx.restore();
      }

      // --- Sterne an den Luecken (loesen sich vom Kreis und treiben nach aussen) ---
      if (starFade > 0.01) {
        for (let q = 0; q < DISSOLVE_POINTS; q++) {
          const h1 = hsh(k * 977 + idx * 31 + q * 7);
          const h2 = hsh(k * 313 + idx * 53 + q * 11 + 5);
          const ang = phi + (q * TWO_PI) / DISSOLVE_POINTS;
          let sx = x + cos(ang) * rr;
          let sy = y + sin(ang) * rr;
          const dx = sx - cx, dy = sy - cy;
          const L = max(1, Math.hypot(dx, dy));
          const out = D * vw * (6 + 18 * h1);       // nach aussen
          const tang = sm.x * D * vw * 10 * h2;      // seitlich verwirbelt
          sx += (dx / L) * out - (dy / L) * tang;
          sy += (dy / L) * out + (dx / L) * tang;

          const R = vw * 1.0 * (0.5 + h2) * (0.3 + 2.2 * starFade) *
                    (0.8 + 0.2 * sin(t * 1.6 * STAR_SPEED + h1 * TWO_PI));
          if (sx < -R * 3 || sx > width + R * 3 || sy < -R * 3 || sy > height + R * 3) continue;
          const kind = h1 < 0.5 ? 0 : h1 < 0.85 ? 1 : 2;
          drawStarShape(sx, sy, R, kind, h2 * TWO_PI + spin, vw);
        }
      }

      // --- kleiner Punkt, der auf dem Kreis kreist (nicht beim Zentrumskreis) ---
      if (SHOW_ORBIT_DOTS && k > 0 && D < 0.3) {
        const a = t * orbitSpeed + k * 0.7 + idx * 1.3;
        noStroke();
        fill(255);
        circle(x + cos(a) * rr, y + sin(a) * rr, dotSize * (1 - D / 0.3));
      }
    }
  }
}