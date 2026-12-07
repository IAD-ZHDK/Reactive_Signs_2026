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
//   links / rechts  -> Galaxie verdrillt sich zu einer Spirale + Sternenhimmel verschiebt sich
//   vorwaerts       -> Zoom hinein (Flug ins Zentrum)
//   rueckwaerts     -> Zoom heraus (mehr Kreise sichtbar)
// Ruheposition (Mitte) = ruhige, langsam rotierende Flower of Life
// ============================================================

// Falls vorwaerts/rueckwaerts vertauscht ist: einfach auf -1 setzen
const FORWARD_SIGN = 1;

const RINGS = 10;        // Anzahl Kreisringe um das Zentrum (fuellt den ganzen Screen)
const CIRCLE_R = 24;     // Kreisradius in vw (gross = weniger dicht)
const LINE_W = 0.5;      // Linienstaerke in vw (min. 2 px)
const DEAD_ZONE = 0.04;  // kleiner Ruhebereich in der Mitte
const SMOOTHING = 0.08;  // Traegheit der Bewegung (kleiner = traeger)

let sm = { x: 0, y: 0 }; // geglaettete Position, -1..1
let stars = [];

function setup() {
  createPosterCanvas();
  randomSeed(7);
  for (let i = 0; i < 50; i++) {
    stars.push({ x: random(), y: random(), d: random(0.2, 1), s: random(0.7, 1.5), ph: random(TWO_PI) });
  }
}

function dz(v) {
  // Deadzone, danach wieder auf -1..1 skaliert
  if (abs(v) < DEAD_ZONE) return 0;
  return (v - Math.sign(v) * DEAD_ZONE) / (1 - DEAD_ZONE);
}

function wrap01(v) {
  return ((v % 1) + 1) % 1;
}

function draw() {
  updatePosterFromMouse();
  background(0);
  const vw = poster.vw;
  const t = millis() / 1000;

  // --- Eingabe: Position -> -1..1, geglaettet ---
  const tx = dz((poster.posNormal.x - 0.5) * 2);
  const ty = dz((poster.posNormal.y - 0.5) * 2) * FORWARD_SIGN;
  sm.x = lerp(sm.x, constrain(tx, -1, 1), SMOOTHING);
  sm.y = lerp(sm.y, constrain(ty, -1, 1), SMOOTHING);

  const dotSize = max(4, vw * 1.1);
  const sw = max(2, vw * LINE_W);

  // --- Sternenhimmel (Parallax, Tiefe d) ---
  noStroke();
  fill(255);
  for (const s of stars) {
    const x = wrap01(s.x - sm.x * 0.12 * s.d) * width;
    const y = wrap01(s.y + sm.y * 0.15 * s.d) * height;
    const tw = 0.7 + 0.3 * sin(t * 1.5 + s.ph);
    circle(x, y, dotSize * s.s * tw);
  }

  // --- Flower of Life Galaxie ---
  const zoom = pow(2, sm.y * 0.7);              // ca. 0.62 .. 1.62
  const r = vw * CIRCLE_R * zoom;                      // Kreisradius = Gitterabstand
  const twist = sm.x * 0.1 + sin(t * 0.25) * 0.02; // Verdrillung pro Ring (Spirale)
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
        const a0 = i * PI / 3, a1 = (i + 1) * PI / 3;
        const ux = (k - j) * cos(a0) + j * cos(a1);
        const uy = (k - j) * sin(a0) + j * sin(a1);
        px = ux * r; py = uy * r;
      }
      // Drehung um das Zentrum
      const x = cx + px * ca - py * sa;
      const y = cy + px * sa + py * ca;

      // ausserhalb des Screens ueberspringen
      if (x + rr < 0 || x - rr > width || y + rr < 0 || y - rr > height) continue;

      noFill();
      stroke(255);
      circle(x, y, rr * 2);

      // kleiner "Stern" / Atom, der auf dem Kreis kreist
      const a = t * orbitSpeed + k * 0.7 + idx * 1.3;
      noStroke();
      fill(255);
      circle(x + cos(a) * rr, y + sin(a) * rr, dotSize);
    }
  }

  // Kern im Zentrum
  noStroke();
  fill(255);
  circle(cx, cy, vw * 4);
}