// Reactive Signs 2026 — write your poster here.
// Nadja Kovacs/ Tamara Bader/ Emma Zhang
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

// REACTIVE SIGNS – "Multitude" (atoms + X chromosome)  |  VERSION FOR THE SCREEN
// Put this into  2027_Exhibition/Teams/TeamX/sketch.js
// Black & white. Tracking comes ONLY from poster.posNormal (0..1),
// x = left <-> right, y = toward <-> away from the screen (depth).
//
// FORWARD  : the multitude gathers into a narrow, calm, sharp X, links grow
// BACKWARD : the X dissolves, atoms drift apart, fewer links
// LEFT/RIGHT: the X leans toward the person
// ALWAYS   : atoms near the person are drawn in and glow, moving sends out pulse rings

// If "forward" turns out to be mirrored on the real screen, set this to false.
const FORWARD_IS_TOP = true;
const showDebug = false;

function setup() {
  createPosterCanvas();
  initSketch();
}

function readInput() {
  tx = poster.posNormal.x;
  ty = poster.posNormal.y;
}

// ================= shared core (identical in both versions) =================
const N = 300;                 // number of atoms (the "multitude")
let nodes = [];
let rings = [];
let tx = 0.5, ty = 0.5;        // target position (0..1)
let sx = 0.5, sy = 0.5;        // smoothed position
let psx = 0.5, psy = 0.5;      // previous smoothed position
let lastSpawn = 0;

function initSketch() {
  randomSeed(7);
  noiseSeed(7);
  buildNodes();
  background(0);
}

// Layout: an X made of two crossing double strands + free atoms
function buildNodes() {
  nodes = [];
  const W = width, H = height;
  const k = W / 480;
  for (let i = 0; i < N; i++) {
    let hx, hy;
    if (random() < 0.22) {
      hx = random(-W / 2, W / 2);       // free atoms over the whole poster
      hy = random(-H / 2, H / 2);
    } else {
      const arm = floor(random(4));
      const dirx = arm % 2 === 0 ? -1 : 1;
      const diry = arm < 2 ? -1 : 1;
      const t = pow(random(), 1.3);                  // denser near the centre
      const ex = dirx * 0.36 * W;
      const ey = diry * 0.44 * H;
      const bow = sin(t * PI) * 26 * k * dirx * diry; // slightly curved arms
      const strand = random() < 0.5 ? -1 : 1;        // two chromatids
      let off = (strand * (10 + t * 16) + randomGaussian() * 5) * k;
      off *= constrain(t * 6, 0.3, 1);               // pinch at the centromere
      hx = ex * t + bow + off;
      hy = ey * t + randomGaussian() * 6 * k;
    }
    const r = random();
    const size = r < 0.7 ? random(3, 5) : r < 0.95 ? random(6, 9) : random(12, 16);
    nodes.push({
      hx, hy,
      x: W / 2 + hx,
      y: H / 2 + hy,
      size,
      atom: size >= 6,
      seed: random(1000),
      phase: random(TWO_PI),
      spd: random(0.01, 0.035) * (random() < 0.5 ? -1 : 1),
      boost: 0
    });
  }
}

function dz(a) {                // small dead zone around the centre
  const t = 0.08;
  return abs(a) < t ? 0 : (a - Math.sign(a) * t) / (1 - t);
}

function draw() {
  const W = width, H = height;
  const k = W / 480;            // scale factor so line widths follow the screen size

  readInput();
  psx = sx; psy = sy;
  sx = lerp(sx, tx, 0.07);
  sy = lerp(sy, ty, 0.07);

  background(0, 40);            // translucent black -> soft trails

  const t = millis() * 0.001;
  const u = dz((FORWARD_IS_TOP ? -(sy - 0.5) : (sy - 0.5)) * 2); // +1 forward, -1 backward
  const v = dz((sx - 0.5) * 2);                                   // -1 left, +1 right
  const px = sx * W, py = sy * H;                                 // person on the poster
  const R = 260 * k;                                              // attraction radius

  const sc = (1 - 0.4 * u) * (1 + 0.02 * sin(t * 0.8));          // breathing + contract/expand
  const squeeze = 1 - 0.25 * u;
  const amp = (14 - 8 * u) * k;                                   // calm when forward
  const shear = 0.3 * v;

  // ---- update atoms ----
  for (const n of nodes) {
    let lx = n.hx * sc * squeeze;
    let ly = n.hy * sc;
    lx += ly * shear;
    lx += (noise(n.seed, t * 0.15) - 0.5) * 2 * amp;
    ly += (noise(n.seed + 100, t * 0.15) - 0.5) * 3 * amp;

    let tgtX = W / 2 + lx;
    let tgtY = H / 2 + ly;

    const d = dist(tgtX, tgtY, px, py);
    n.boost = 0;
    if (d < R) {
      const f = 1 - d / R;
      tgtX += (px - tgtX) * f * f * 0.35;
      tgtY += (py - tgtY) * f * f * 0.35;
      n.boost = f;
    }
    n.x = lerp(n.x, tgtX, 0.08);
    n.y = lerp(n.y, tgtY, 0.08);
    n.phase += n.spd;
  }

  // ---- links (thick enough for the screen, max 4 per atom) ----
  const maxD = (95 + 40 * u) * k;
  const cnt = new Array(N).fill(0);
  strokeCap(ROUND);
  for (let i = 0; i < N; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < N; j++) {
      if (cnt[i] >= 4) break;
      if (cnt[j] >= 4) continue;
      const b = nodes[j];
      if (abs(a.x - b.x) > maxD) continue;
      const dd = dist(a.x, a.y, b.x, b.y);
      if (dd < maxD) {
        const f = dd / maxD;
        const boost = max(a.boost, b.boost);
        stroke(255, map(f, 0, 1, 217, 38) + boost * 38);
        strokeWeight(map(f, 0, 1, 3.4, 2) * k);
        line(a.x, a.y, b.x, b.y);
        cnt[i]++; cnt[j]++;
      }
    }
  }

  // ---- atoms ----
  for (const n of nodes) {
    const s = n.size * k * (1 + n.boost * 0.6);
    noStroke();
    fill(255, 30 + n.boost * 46);
    circle(n.x, n.y, s * 2.6);                         // glow
    fill(255);
    circle(n.x, n.y, s);                               // nucleus
    if (n.atom) {
      noFill();
      stroke(255, 178);
      strokeWeight(2 * k);
      circle(n.x, n.y, s * 2.6);                       // orbit
      noStroke();
      fill(255);
      circle(n.x + cos(n.phase) * s * 1.3, n.y + sin(n.phase) * s * 1.3, 4 * k); // electron
    }
  }

  if (showDebug) {
    noStroke();
    fill(255);
    circle(px, py, 14 * k);
    textSize(14 * k);
    text('x ' + sx.toFixed(2) + '  y ' + sy.toFixed(2) + '  fwd ' + u.toFixed(2), 10 * k, 20 * k);
  }
}