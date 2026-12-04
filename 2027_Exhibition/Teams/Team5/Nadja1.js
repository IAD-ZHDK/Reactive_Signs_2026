// Schwarz-weißer Warp-Tunnel für die Poster-Library (Nadja Kovacs / Tamara Bader / Emma Zhang)
//
//  Position Y (poster.posNormal.y) -> Zoom: oben = vorwärts (rein), unten = rückwärts (raus),
//                                     Mitte = fast Stillstand
//  Position X (poster.posNormal.x) -> Kamera schiebt links/rechts UND die Punkte formen Buchstaben:
//                                     links = "X"    rechts = "Y"    Mitte = freier Fluss
//
// Ohne Poster-Library (z.B. im normalen p5 Editor) läuft der Sketch mit der Maus.
// Font: CaveatBrush-Regular.ttf muss im Projekt liegen.

const PARTICLES = 6500;
const FAR_Z = 2200;
const NEAR_Z = 12;
const V_MAX = 8;                 // maximale Geschwindigkeit (rein und raus)
const LETTER_LIST = ['X', 'Y'];  // links, rechts
const REF_ASPECT = 540 / 960;    // Seitenverhältnis, für das die Verteilung entworfen wurde

let partList = [];
let letterPts = [];              // letterPts[i] = { x, y } relativ zur Mitte
let focalLen = 500;
let unit = 1;                    // Skalierung für Pixelwerte (Strichstärke, Radien)
let aspectBoost = 1;
let speedNow = 0, smx = 0, smy = 0, camShift = 0;
let posActive = false;
let fontReady = false;
let isReady = false;
let calmFactor = 1;              // 0.4 bei "reduzierte Bewegung" im Betriebssystem
let lastW = 0, lastH = 0;

function setup() {
  if (typeof createPosterCanvas === 'function') createPosterCanvas();
  else createCanvas(540, 960);

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    calmFactor = 0.4;
  }

  // Schrift mit der nativen Browser-API laden
  const face = new FontFace('CaveatBrush', 'url(CaveatBrush-Regular.ttf)');
  face.load()
    .then((f) => { document.fonts.add(f); fontReady = true; lastW = 0; })
    .catch(() => { fontReady = true; lastW = 0; });   // Fallback: Standardschrift
}

// Position normiert 0..1 (Poster-Library, sonst Maus)
function getPointer() {
  if (typeof poster !== 'undefined' && poster.posNormal) {
    return { x: poster.posNormal.x, y: poster.posNormal.y };
  }
  return { x: constrain(mouseX / width, 0, 1), y: constrain(mouseY / height, 0, 1) };
}

// alles neu aufbauen, wenn sich die Canvas-Größe ändert
function rebuildAll() {
  lastW = width; lastH = height;
  focalLen = height * 0.55;
  unit = height / 960;
  aspectBoost = max(1, (width / height) / REF_ASPECT);

  letterPts = LETTER_LIST.map(makeLetter);
  partList = [];
  for (let i = 0; i < PARTICLES; i++) partList.push(newParticle(true, false));
  isReady = true;
}

// ---------- Buchstaben in Zielpunkte umwandeln ----------
function makeLetter(ch) {
  const W = width, H = height;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff';
  c.font = Math.round(H * 0.73) + 'px CaveatBrush, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(ch, W / 2, H / 2);
  const data = c.getImageData(0, 0, W, H).data;

  const pts = [];
  const step = max(2, Math.round(H / 480));
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (data[(y * W + x) * 4] > 128) {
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

  const tx = new Float32Array(PARTICLES), ty = new Float32Array(PARTICLES);
  for (let k = 0; k < PARTICLES; k++) {
    const q = pts.length ? pts[floor(random(pts.length))] : [mx, my];
    tx[k] = (q[0] - mx) * s;
    ty[k] = (q[1] - my) * s;
  }
  return { x: tx, y: ty };
}

// ---------- Partikel ----------
function newParticle(initial, backward) {
  const side = random() < 0.5 ? -1 : 1;
  const gap = 6;
  return {
    x: randomGaussian() * 700 * aspectBoost,
    y: side * (gap + pow(random(), 2.2) * 900),
    z: initial ? random(NEAR_Z, FAR_Z)
      : backward ? random(NEAR_Z * 1.5, NEAR_Z * 5)
      : FAR_Z * random(0.85, 1),
    big: random() < 0.07,
    w: random(0.5, 1.4),
    v: random(0.7, 1.4),
    ph: random(TWO_PI),
    d: random(0.5),              // Verzögerung beim Morphen
    fade: initial ? 1 : 0        // weiches Einblenden, kein Aufpoppen
  };
}

function ease3(t) { return t * t * (3 - 2 * t); }

function deadZone(v, zone) {     // Totzone um die Mitte
  const a = abs(v);
  return a < zone ? 0 : Math.sign(v) * (a - zone) / (1 - zone);
}

function draw() {
  background(0);
  if (!fontReady) return;
  if (width !== lastW || height !== lastH) rebuildAll();
  if (!isReady) return;

  const t = frameCount * 0.01;
  const ctx = drawingContext;
  const cx = width / 2, cy = height / 2;

  // --- Position -> -1..1, vor der ersten Bewegung neutral ---
  const ptr = getPointer();
  if (ptr.x !== 0 || ptr.y !== 0) posActive = true;
  const nx = posActive ? constrain(ptr.x * 2 - 1, -1, 1) : 0;
  const ny = posActive ? constrain(ptr.y * 2 - 1, -1, 1) : 0;
  smx = lerp(smx, nx, 0.04);
  smy = lerp(smy, ny, 0.04);

  // Zoom: oben = vorwärts, unten = rückwärts; stark geglättet
  const vTarget = -deadZone(smy, 0.12) * V_MAX * calmFactor;
  speedNow = lerp(speedNow, vTarget, 0.03);

  // Kamera links/rechts
  camShift = lerp(camShift, smx * 220 * aspectBoost, 0.05);

  // Buchstaben-Morph: Stärke aus Abstand zur Mitte, Buchstabe aus der Seite
  const letter = smx < 0 ? 0 : 1;
  const m = ease3(constrain(map(abs(smx), 0.25, 0.75, 0, 1), 0, 1));

  // --- Leuchten um den Horizont ---
  push();
  translate(cx, cy);
  scale(1, 0.22);
  const ga = 1 - 0.6 * m;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.9);
  g.addColorStop(0, `rgba(255,255,255,${0.30 * ga})`);
  g.addColorStop(0.25, `rgba(255,255,255,${0.11 * ga})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-width, -width, width * 2, width * 2);
  pop();

  // --- dunkles Band ---
  const bh = 38 * unit;
  const band = ctx.createLinearGradient(0, cy - bh, 0, cy + bh);
  band.addColorStop(0, 'rgba(0,0,0,0)');
  band.addColorStop(0.5, `rgba(0,0,0,${0.92 * (1 - m)})`);
  band.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, cy - bh, width, bh * 2);

  // --- Partikel ---
  blendMode(ADD);
  noFill();
  const L = letterPts[letter];

  for (let i = 0; i < PARTICLES; i++) {
    const q = partList[i];
    const sp = speedNow * q.v;
    const zPrev = q.z + sp * 2.4;   // Streifenlänge folgt der Geschwindigkeit
    q.z -= sp;

    const sway = sin(t * 2 + q.ph) * 5;
    const wx = q.x - camShift * 1.5 + sway;

    let sx = cx + wx / q.z * focalLen;
    let sy = cy + q.y / q.z * focalLen;
    let px = cx + wx / zPrev * focalLen;
    let py = cy + q.y / zPrev * focalLen;

    // Respawn: vorwärts weit hinten, rückwärts nah vorne
    if (q.z < NEAR_Z) { partList[i] = newParticle(false, false); continue; }
    if (q.z > FAR_Z) { partList[i] = newParticle(false, true); continue; }
    if (speedNow > 0.05 && (sx < -80 || sx > width + 80 || sy < -80 || sy > height + 80)) {
      partList[i] = newParticle(false, false); continue;
    }
    q.fade = min(1, q.fade + 0.02);

    // --- Morph in Buchstabe ---
    const mk = ease3(constrain(m * 1.5 - q.d, 0, 1));
    if (mk > 0.001) {
      const tx = cx + L.x[i] + sin(t * 1.3 + q.ph) * 1.5 * unit;
      const ty = cy + L.y[i] + cos(t * 1.1 + q.ph * 1.7) * 1.5 * unit;
      sx = lerp(sx, tx, mk); sy = lerp(sy, ty, mk);
      px = lerp(px, tx, mk); py = lerp(py, ty, mk);
    }

    const depth = 1 - q.z / FAR_Z;
    let a = constrain(pow(depth, 2.2) * 330 * q.w + 6, 0, 255);   // fern dunkel, nah hell
    a = lerp(a, 190, mk) * lerp(q.fade, 1, mk);

    if (q.big) {
      const r = constrain(300 / q.z * 11, 1, 30) * unit * (1 - 0.7 * mk);   // nahe Lichtpunkte werden groß
      if (r > 0.5) {
        const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        rg.addColorStop(0, `rgba(255,255,255,${a / 255 * 0.8})`);
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      }
    } else {
      stroke(255, a * 0.5);
      strokeWeight(lerp(0.4 + pow(depth, 2) * 3.4 * q.w, 1.6, mk) * max(1, unit));
      line(px, py, sx, sy);
    }
  }
  blendMode(BLEND);
}

function keyPressed() {
  if (key === 's') saveCanvas('warp', 'png');
}
