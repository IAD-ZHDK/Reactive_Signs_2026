// ============================================================
// "Multitude" – Flower of Life Galaxy
// Reactive Signs: schwarz/weiss, abstrakt, 480 x 1200 px
//
// Bewegung (Deckenkamera):
//   links / rechts  -> Galaxie verdrillt sich zu einer Spirale, Sterne verschieben sich (Parallax)
//   vorwaerts       -> Zoom hinein, die Sterne fliegen auf dich zu
//   rueckwaerts     -> Zoom heraus, die Sterne ziehen sich zurueck
// Ruheposition (Mitte) = ruhige, langsam rotierende Flower of Life
// ============================================================

// Falls vorwaerts/rueckwaerts vertauscht ist: einfach auf -1 setzen
const FORWARD_SIGN = 1;

const RINGS = 10;             // Anzahl Kreisringe um das Zentrum
const CIRCLE_R = 24;          // Kreisradius in vw (gross = weniger dicht)
const LINE_W = 0.36;          // Linienstaerke in vw (10 % duenner als vorher)
const MIN_LINE_PX = 1.44;     // Minimum in Pixeln, damit nichts verschwindet
const SHOW_ORBIT_DOTS = true; // kleine Punkte, die auf den Kreisen kreisen
const STAR_STYLE = 'classic'; // 'classic' = einfache Sterne wie vorher, 'detailed' = Funkel-/Detailsterne mit Tiefe
const STAR_COUNT = 110;       // Anzahl Sterne bei 'detailed'
const DEAD_ZONE = 0.04;       // kleiner Ruhebereich in der Mitte
const SMOOTHING = 0.08;       // Traegheit der Bewegung (kleiner = traeger)

let sm = { x: 0, y: 0 }; // geglaettete Position, -1..1
let stars = [];        // 'detailed'
let classicStars = []; // 'classic'

function setup() {
  createPosterCanvas();
  randomSeed(7);
  for (let i = 0; i < STAR_COUNT; i++) stars.push(makeStar(random(0.3, 1)));
  for (let i = 0; i < 50; i++) {
    classicStars.push({ x: random(), y: random(), d: random(0.2, 1), s: random(0.7, 1.5), ph: random(TWO_PI) });
  }
}

function wrap01(v) {
  return ((v % 1) + 1) % 1;
}

// Einfacher Sternenhimmel (Parallax, Tiefe d)
function drawClassicStars(t, vw, dotSize) {
  noStroke();
  fill(255);
  for (const s of classicStars) {
    const x = wrap01(s.x - sm.x * 0.12 * s.d) * width;
    const y = wrap01(s.y + sm.y * 0.15 * s.d) * height;
    const tw = 0.7 + 0.3 * sin(t * 1.5 + s.ph);
    circle(x, y, dotSize * s.s * tw);
  }
}

// Stern mit Tiefe z (1 = weit weg, klein / 0.3 = nah, gross)
function makeStar(z) {
  const c = random();
  return {
    bx: random(-1, 1),
    by: random(-1, 1),
    z: z,
    kind: c < 0.55 ? 0 : c < 0.88 ? 1 : 2, // 0 Punkt, 1 Funkelstern, 2 Detailstern
    size: random(0.8, 1.6),
    ph: random(TWO_PI),
    rot: random(TWO_PI),
  };
}

function dz(v) {
  // Deadzone, danach wieder auf -1..1 skaliert
  if (abs(v) < DEAD_ZONE) return 0;
  return (v - Math.sign(v) * DEAD_ZONE) / (1 - DEAD_ZONE);
}

// Spitzer Stern mit n Zacken (innen eingezogen)
function sparkle(x, y, R, n, rot, inner) {
  beginShape();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * PI) / n;
    const rr = i % 2 === 0 ? R : R * inner;
    vertex(x + cos(a) * rr, y + sin(a) * rr);
  }
  endShape(CLOSE);
}

function drawStars(t, dt, vw) {
  const cx = width / 2, cy = height / 2;
  const fieldRot = t * 0.012 + sm.x * 0.25; // Sternenhimmel dreht langsam mit
  const ca = cos(fieldRot), sa = sin(fieldRot);

  for (let i = 0; i < stars.length; i++) {
    const s = stars[i];

    // Tiefe: bei Ruhe langsamer Drift, vorwaerts naeher, rueckwaerts weiter weg
    s.z -= (0.008 + sm.y * 0.45) * dt;
    if (s.z < 0.3) { stars[i] = makeStar(1); continue; }
    if (s.z > 1.0) { stars[i] = makeStar(0.3); continue; }

    const persp = 1 / s.z; // 1 (fern) .. 3.3 (nah)
    let ux = s.bx * (width / 2) * persp;
    let uy = s.by * (height / 2) * persp;
    ux += -sm.x * vw * 14 * persp;              // Parallax links/rechts
    const x = cx + ux * ca - uy * sa;
    const y = cy + ux * sa + uy * ca;

    const R = vw * 1.3 * s.size * persp * (0.8 + 0.2 * sin(t * 1.6 + s.ph));
    if (x < -R || x > width + R || y < -R || y > height + R) continue;

    noStroke();
    fill(255);
    if (s.kind === 0) {
      circle(x, y, max(3, R * 0.9));
    } else if (s.kind === 1) {
      sparkle(x, y, max(7, R * 2.2), 4, s.rot + fieldRot, 0.16);
    } else {
      // Detailstern: grosser 4er + kleiner 4er (45 Grad) + Ring + Kern
      const big = max(10, R * 3.2);
      sparkle(x, y, big, 4, s.rot + fieldRot, 0.14);
      sparkle(x, y, big * 0.6, 4, s.rot + fieldRot + PI / 4, 0.2);
      noFill();
      stroke(255);
      strokeWeight(max(MIN_LINE_PX, vw * LINE_W));
      circle(x, y, big * 0.7);
      noStroke();
      fill(255);
      circle(x, y, max(3, big * 0.12));
    }
  }
}

function draw() {
  background(0);
  const vw = poster.vw;
  const t = millis() / 1000;
  const dt = min(deltaTime / 1000, 0.05);

  // --- Eingabe: Position -> -1..1, geglaettet ---
  const tx = dz((poster.posNormal.x - 0.5) * 2);
  const ty = dz((poster.posNormal.y - 0.5) * 2) * FORWARD_SIGN;
  sm.x = lerp(sm.x, constrain(tx, -1, 1), SMOOTHING);
  sm.y = lerp(sm.y, constrain(ty, -1, 1), SMOOTHING);

  const dotSize = max(4, vw * 1.1);
  const sw = max(MIN_LINE_PX, vw * LINE_W);

  // --- Sternenhimmel mit Tiefe ---
  if (STAR_STYLE === 'detailed') drawStars(t, dt, vw);
  else drawClassicStars(t, vw, dotSize);

  // --- Flower of Life Galaxie ---
  const zoom = pow(2, sm.y * 0.7);                  // ca. 0.62 .. 1.62
  const r = vw * CIRCLE_R * zoom;                   // Kreisradius = Gitterabstand
  const twist = sm.x * 0.1 + sin(t * 0.25) * 0.02;  // Verdrillung pro Ring (Spirale)
  const rot = t * 0.04 + sm.x * 0.4;
  const cx = width / 2 + sm.x * vw * 10;
  const cy = height / 2;
  const orbitSpeed = 0.4 + sm.x * 1.2;

  for (let k = 0; k <= RINGS; k++) {
    const ringAng = rot + twist * k;
    const ca = cos(ringAng), sa = sin(ringAng);
    const rr = r * (1 + 0.10 * sin(t * 0.9 - k * 0.5)); // Welle nach aussen
    strokeWeight(sw);

    const n = k === 0 ? 1 : 6 * k;
    for (let idx = 0; idx < n; idx++) {
      let px = 0, py = 0;
      if (k > 0) {
        const i = floor(idx / k), j = idx % k;
        const a0 = (i * PI) / 3, a1 = ((i + 1) * PI) / 3;
        px = ((k - j) * cos(a0) + j * cos(a1)) * r;
        py = ((k - j) * sin(a0) + j * sin(a1)) * r;
      }
      // Drehung um das Zentrum
      const x = cx + px * ca - py * sa;
      const y = cy + px * sa + py * ca;

      // ausserhalb des Screens ueberspringen
      if (x + rr < 0 || x - rr > width || y + rr < 0 || y - rr > height) continue;

      noFill();
      stroke(255);
      circle(x, y, rr * 2);

      // kleiner Punkt, der auf dem Kreis kreist (nicht beim Zentrumskreis)
      if (SHOW_ORBIT_DOTS && k > 0) {
        const a = t * orbitSpeed + k * 0.7 + idx * 1.3;
        noStroke();
        fill(255);
        circle(x + cos(a) * rr, y + sin(a) * rr, dotSize);
      }
    }
  }
}