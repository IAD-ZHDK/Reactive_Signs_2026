// Reactive Signs 2026
// Nadja Kovacs Kovacs / Tamara Bader / Emma Zhang
// Verfügbar aus der Poster-Library:
//   poster.position.x / .y   getrackte Position (Maus als Fallback), in Pixeln
//   poster.posNormal.x / .y  dasselbe, normalisiert 0..1
//   poster.vw / poster.vh    1% der Viewport-Breite / -Höhe
//
// Schwarz-weißer Warp-Tunnel, sanft und langsam (kein Flackern, kein Pulsieren).
//
//  Tracking Y -> Zoom: oben = vorwärts (rein), unten = rückwärts (raus), Mitte = fast Stillstand
//  Tracking X -> Kamera schiebt nach links/rechts UND die Punkte formen Buchstaben:
//                links = "X"     rechts = "Y"     Mitte = freier Fluss
//
// Font: CaveatBrush-Regular.ttf muss im Projekt liegen.

let W, H;                      // Canvas-Größe (wird in setup gesetzt)
let SX = 1, SY = 1;            // Skalierung relativ zum Original (540 x 960)
const N = 6500;                // Partikel
const FAR = 2200;
const NEAR = 12;
const VMAX = 8;                // maximale Geschwindigkeit (rein und raus, noch moderat)
const LETTERS = ['X', 'Y'];    // links, rechts

let parts = [];
let targets = [];              // targets[letter] = { x, y }
let focal;
let speedNow = 0, mxS = 0, myS = 0, camX = 0;
let ready = false;
let calmFactor = 1;            // 0.4 bei "reduzierte Bewegung" im Betriebssystem

// kleine Helfer
const smoothstep = (t) => t * t * (3 - 2 * t);
const dz = (v, zone) => {      // Totzone um die Mitte
  const a = Math.abs(v);
  return a < zone ? 0 : Math.sign(v) * (a - zone) / (1 - zone);
};

function setup() {
  createPosterCanvas();
  pixelDensity(1);

  W = width;
  H = height;
  SX = W / 540;
  SY = H / 960;
  focal = H * 0.55;

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    calmFactor = 0.4;
  }

  // Schrift mit der nativen Browser-API laden
  const face = new FontFace('CaveatBrush', 'url(CaveatBrush-Regular.ttf)');
  face.load()
    .then((f) => { document.fonts.add(f); init(); })
    .catch(() => init());        // Fallback: Standardschrift
}

function init() {
  for (const ch of LETTERS) targets.push(buildLetter(ch));
  for (let i = 0; i < N; i++) parts.push(spawn(true, false));
  ready = true;
}

// ---------- Buchstaben in Zielpunkte umwandeln ----------
function buildLetter(ch) {
  const cw = Math.floor(W), chh = Math.floor(H);
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = chh;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#000';
  c.fillRect(0, 0, cw, chh);
  c.fillStyle = '#fff';
  c.font = `${H * 0.73}px CaveatBrush, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(ch, cw / 2, chh / 2);
  const data = c.getImageData(0, 0, cw, chh).data;

  const pts = [];
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (let y = 0; y < chh; y += 2) {
    for (let x = 0; x < cw; x += 2) {
      if (data[(y * cw + x) * 4] > 128) {
        pts.push([x, y]);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // zentrieren und auf Bildschirmgröße skalieren
  const bw = max(1, maxX - minX), bh = max(1, maxY - minY);
  const s = min(W * 0.8 / bw, H * 0.42 / bh);
  const mx = (minX + maxX) / 2, my = (minY + maxY) / 2;

  const tx = new Float32Array(N), ty = new Float32Array(N);
  for (let k = 0; k < N; k++) {
    const q = pts.length ? pts[floor(random(pts.length))] : [mx, my];
    tx[k] = (q[0] - mx) * s;
    ty[k] = (q[1] - my) * s;
  }
  return { x: tx, y: ty };
}

// ---------- Partikel ----------
function spawn(initial, backward) {
  const side = random() < 0.5 ? -1 : 1;
  const gap = 6 * SY;
  return {
    x: randomGaussian() * 700 * SX,
    y: side * (gap + pow(random(), 2.2) * 900 * SY),
    z: initial ? random(NEAR, FAR)
      : backward ? random(NEAR * 1.5, NEAR * 5)
      : FAR * random(0.85, 1),
    big: random() < 0.07,
    w: random(0.5, 1.4),
    v: random(0.7, 1.4),
    ph: random(TWO_PI),
    d: random(0.5),              // Verzögerung beim Morphen
    fade: initial ? 1 : 0        // weiches Einblenden, kein Aufpoppen
  };
}

function draw() {
  background(0);
  if (!ready) return;

  const t = frameCount * 0.01;
  const ctx = drawingContext;

  // --- Getrackte Position -1..1 (ersetzt mouseX / mouseY) ---
  const nx = constrain(poster.posNormal.x * 2 - 1, -1, 1);
  const ny = constrain(poster.posNormal.y * 2 - 1, -1, 1);
  mxS = lerp(mxS, nx, 0.04);
  myS = lerp(myS, ny, 0.04);

  // Zoom: oben = vorwärts, unten = rückwärts; stark geglättet
  const vTarget = -dz(myS, 0.12) * VMAX * calmFactor;
  speedNow = lerp(speedNow, vTarget, 0.03);

  // Kamera links/rechts
  camX = lerp(camX, mxS * 220 * SX, 0.05);

  // Buchstaben-Morph: Stärke aus Abstand zur Mitte, Buchstabe aus der Seite
  const letter = mxS < 0 ? 0 : 1;
  const m = smoothstep(constrain(map(abs(mxS), 0.25, 0.75, 0, 1), 0, 1));

  const cx = W / 2, cy = H / 2;

  // --- Leuchten um den Horizont ---
  push();
  translate(cx, cy);
  scale(1, 0.22);
  const ga = 1 - 0.6 * m;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.9);
  g.addColorStop(0, `rgba(255,255,255,${0.30 * ga})`);
  g.addColorStop(0.25, `rgba(255,255,255,${0.11 * ga})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-W, -W, W * 2, W * 2);
  pop();

  // --- dunkles Band ---
  const bandH = 38 * SY;
  const band = ctx.createLinearGradient(0, cy - bandH, 0, cy + bandH);
  band.addColorStop(0, 'rgba(0,0,0,0)');
  band.addColorStop(0.5, `rgba(0,0,0,${0.92 * (1 - m)})`);
  band.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, cy - bandH, W, bandH * 2);

  // --- Partikel ---
  blendMode(ADD);
  noFill();
  const L = targets[letter];

  for (let i = 0; i < N; i++) {
    const q = parts[i];
    const sp = speedNow * q.v;
    const zPrev = q.z + sp * 2.4;   // Streifenlänge folgt der Geschwindigkeit
    q.z -= sp;

    const sway = sin(t * 2 + q.ph) * 5 * SX;
    const wx = q.x - camX * 1.5 + sway;

    let sx = cx + wx / q.z * focal;
    let sy = cy + q.y / q.z * focal;
    let px = cx + wx / zPrev * focal;
    let py = cy + q.y / zPrev * focal;

    // Respawn: vorwärts weit hinten, rückwärts nah vorne
    if (q.z < NEAR) { parts[i] = spawn(false, false); continue; }
    if (q.z > FAR) { parts[i] = spawn(false, true); continue; }
    if (speedNow > 0.05 && (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80)) {
      parts[i] = spawn(false, false); continue;
    }
    q.fade = min(1, q.fade + 0.02);

    // --- Morph in Buchstabe ---
    const mk = smoothstep(constrain(m * 1.5 - q.d, 0, 1));
    if (mk > 0.001) {
      const tx = cx + L.x[i] + sin(t * 1.3 + q.ph) * 1.5;
      const ty = cy + L.y[i] + cos(t * 1.1 + q.ph * 1.7) * 1.5;
      sx = lerp(sx, tx, mk); sy = lerp(sy, ty, mk);
      px = lerp(px, tx, mk); py = lerp(py, ty, mk);
    }

    const depth = 1 - q.z / FAR;
    let a = constrain(pow(depth, 2.2) * 330 * q.w + 6, 0, 255);   // ferne Punkte sehr dunkel, nahe hell
    a = lerp(a, 190, mk) * lerp(q.fade, 1, mk);

    if (q.big) {
      const r = constrain(300 / q.z * 11, 1, 30) * (1 - 0.7 * mk) * SY;   // nahe Lichtpunkte werden groß
      if (r > 0.5) {
        const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        rg.addColorStop(0, `rgba(255,255,255,${a / 255 * 0.8})`);
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      }
    } else {
      stroke(255, a * 0.5);
      strokeWeight(lerp(0.4 + pow(depth, 2) * 3.4 * q.w, 1.6, mk));
      line(px, py, sx, sy);
    }
  }
  blendMode(BLEND);
}

function keyPressed() {
  if (key === 's') saveCanvas('warp', 'png');
}
