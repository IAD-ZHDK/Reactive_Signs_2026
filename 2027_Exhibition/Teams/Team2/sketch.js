// Reactive Signs 2026 — write your poster here.
// Sarah Müller, Natalie Rachoi, Gil Kaufman
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

const COUNT = 34;
const BIG = 7;
const BIG_SIZE = [1.3, 2.1];
const BIG_GAP = 0.55;
const BIG_GAP_SMOOTH = 0.4;
const SIZE_RANGE = [0.55, 1.15];
const LAYOUT_SEED = 3;
const HAIRS = 170;
const HAIRS_BIG = 700;
const LONG_SHARE = 0.14;
const CURL = 0.15;
const HAIR_W = 3.0;
const CORE_PX = 3.2;
const CORE_SWIRL = 1.0;
const HAIR_PX = 1.2;
const CORE_POW = 0.9;
const STAMP_POOL = 14;
const DANDELION_SIZE = 0.53;
const STROKE_SIZE = 0.36;
const CORE_SIZE = 0.1;
const MAX_STAMP = 700;

const LIVE_SMALL = 8;
const LIVE_BIG = 30;
const LIVE_PICK = 0.55;
const LIVE_SEGS = 4;
const SWAY = 0.16;
const SWAY_WILD = 3.2;
const SWAY_SPEED = [0.12, 0.45];
const YAW_SPEED = 0.07;
const YAW_WILD = 1.0;
const YAW_FOLLOW = 2.6;
const YAW_FOLLOW_NEAR = 0.35;
const YAW_FOLLOW_SMOOTH = 1.0;
const PITCH = 0.35;
const ROLL = 0.12;
const SHELL_PAR = 0.06;
const SHELL_SCALE = 0.06;
const BACK_DIM = 0.5;
const TUMBLE_SHARE = 0.4;
const TUMBLE_BIG = 0.3;
const TUMBLE_SPEED = [0.12, 0.32];
const TRAVEL_SHARE = 0.35;
const Z_TRAVEL = 0.5;
const TRAVEL_SPEED = [0.06, 0.14];
const PERSPECTIVE = 0.3;
const DEPTH_DIM = 0.3;

const LIGHT = [-0.55, -0.7, 0.45];
const SHADE_DARK = 0.22;
const SHADE_BRIGHT = 1.45;
const LIGHT_POW = 1.6;
const STROKE_VAR = [0.6, 1.3];
const HIGHLIGHT = 0.06;

const HALO = true;
const HALO_SIZE = 0.55;
const HALO_ALPHA = 0.2;
const HALO_DOT = 0.75;
const HALO_DOT_SIZE = 0.011;
const HALO_PULSE = 0.5;
const HALO_DEEP = 0.6;

const CALM_UNTIL = 0.3;
const WILD_FROM = 0.8;
const JITTER = 0.011;
const SHAKE = 0.07;
const SHAKE_VAR = [0.4, 1.8];
const SHAKE_SPEED = [0.5, 1.8];
const SHAKE_BURST = 2.5;
const PULSE = 0.08;
const PULSE_LIGHT = 0.45;
const PULSE_SPEED = [0.8, 2.4];
const DANCE_SPEED = 5.5;
const VARIANT = 0.12;
const TWITCH = 0.55;
const CROWD = 95;
const CROWD_SIZE = [0.4, 1.2];
const SWARM_RATE = 35;
const SWARM_MAX = 80;
const SWARM_SPEED = 0.45;
const WILD_LEVEL = 1.0;
const BASE_LEVEL = 0.75;

const SILENCE_START = 0.5;
const SILENCE_FULL = 0.12;
const SILENT_BIG = 0.8;
const SILENT_SMALL = 0.45;
const SILENT_DEEP = 0.22;
const BREATH = 0.025;
const CALM_GROW = 0.06;

const SEEDS = 90;
const SEED_RATE = 5;
const SEED_SPEED = 0.008;
const SEED_RISE = 0.6;
const SEED_LIFE = [12, 22];
const SEED_GLOW = 0.4;

const STAND_AFTER = 12;
const STILL_MOVE = 0.08;
const STAND_IN = 2;
const STAND_OUT = 1.5;
const DREH_YAW = 0.18;
const DREH_SWAY = 0.3;
const DREH_SWAY_TIME = 22;
const DREH_TILT = 0.06;
const DREH_FLOAT = 0.012;
const DREH_ORBIT = 0.12;
const DREH_ORBIT_CORE = 0.25;
const DREH_LEAN = 0.25;

const ATTACK_FROM = 0.35;
const ATTACK_FULL = 0.85;
const ATTACKERS = 80;
const ATTACK_SIZE = [0.45, 1.0];
const ATTACK_SPEED = 1.3;
const ATTACK_PULL = 0.55;
const ATTACK_RANGE = 0.35;
const ATTACK_LUNGE = 0.8;
const CROWD_PULL = 0.8;
const ATTACK_LEAN = 0.7;
const ATTACK_GLOW = 0.2;
const SPARK = 0.7;
const ATTACK_SHOW = 0.25;

const INVERT = true;
const INVERT_FROM = 0.96;
const INVERT_MAX = 0.7;
const FLICKER_MIN = 0.34;
const SOS = true;
const SOS_UNIT = 0.34;
const SOS_FROM = 0.15;
const SOS_PATTERN = [1, 1,   1, 1,   3, 3];
const SOFT = true;
const SOFT_FADE = 1.2;
const SOFT_HOLD = 2;
const SOFT_NORMAL = 0.8;

const ECHO = true;
const ECHO_WILD = 0.35;
const ECHO_ZOOM = 0.008; 

const SCREEN_W_M = 1.0, SCREEN_H_M = 2.5;
const SCREEN_BOTTOM_M = 0; 
const PERSON_M = 1.75;
const SHOULDER_M = 0.42;
const VOID_SHAPE = 3;
const VOID_FAR = [0.78, 0.72];
const VOID_HEIGHT_NEAR = (PERSON_M - SCREEN_BOTTOM_M) / SCREEN_H_M;
const VOID_WIDTH_NEAR = SHOULDER_M / SCREEN_W_M / Math.pow(1 - Math.pow((PERSON_M - 0.3 - SCREEN_BOTTOM_M) / (PERSON_M - SCREEN_BOTTOM_M), VOID_SHAPE), 1 / VOID_SHAPE);
const VOID_HEIGHT_FAR = VOID_HEIGHT_NEAR * VOID_FAR[0], VOID_WIDTH_FAR = VOID_WIDTH_NEAR * VOID_FAR[1];
const VOID_RETURN = 0.6;
const VOID_SMOOTH = 0.05;

const FIREFLIES = 60;
const FF_SPEED = 0.004, FF_SPEED_NEAR = 0.22;
const FF_TRAIL = 1;
const FF_SIZE = 2.4, FF_BRIGHT = 0.8;
const FF_BLINK = [0.25, 0.7];
const FF_SILENT = 0.5;

const CALM_SLOW = 0.35;
const DEEP_COUNT = 44;
const DEEP_Z = [0.6, 1.5];
const DEPTH_NEAR = 1.3;
const DEPTH_K = 4;
const FOG = 1.5;
const PERSP_POS = 0.3;
const VP_Y = 0.45;
const SMALL_LEVEL = 0.72;
const DOF = true;
const BLUR_DEEP = 2.5;
const BLUR_FORE = 9;
const FORE_COUNT = 4;
const FORE_SIZE = [1.1, 1.7];
const FORE_Z = [-0.45, -0.2];
const FORE_ALPHA = 0.32;
const FORE_FLOW = 0.008;
const PARALLAX = 1.16;
const FOCUS_Z = 0.4;
const Z_DRIFT = 0.18;
const Z_DRIFT_SPEED = 0.02;
const DEEP_FLOW = -0.006;
const ZOOM_NEAR = 0.12;

const BRIGHTNESS = 150;
const SMOOTHING = 0.03;
const MIRROR_X = true;
const PIXEL_DENSITY = 1;
const SHOW_HUD = false;

const ATLAS_COLS = 4, CELL_W = 256, CELL_H = 48, STROKE_COUNT = 73;
const STROKE_END = [1.0,0.91,0.97,0.85,0.75,0.7,0.69,0.67,0.6,0.59,0.59,0.52,0.5,0.48,0.48,0.48,0.46,0.45,0.41,0.4,0.38,0.38,0.34,0.35,0.34,0.33,0.33,0.33,0.33,0.33,0.33,0.3,0.29,0.29,0.3,0.29,0.29,0.29,0.28,0.28,0.27,0.26,0.26,0.24,0.24,0.24,0.23,0.23,0.22,0.22,0.22,0.21,0.22,0.21,0.21,0.2,0.2,0.2,0.2,0.2,0.19,0.19,0.2,0.19,0.2,0.18,0.18,0.18,0.18,0.18,0.18,0.18,0.18];
const STROKE_Y = [[7,40],[0,48],[10,38],[13,34],[14,33],[8,40],[6,42],[12,36],[4,43],[15,32],[5,42],[2,46],[15,33],[6,42],[8,40],[13,34],[13,35],[16,32],[7,41],[14,33],[13,34],[16,32],[14,34],[15,33],[13,35],[17,30],[19,29],[16,32],[16,32],[16,31],[14,33],[16,31],[16,31],[17,30],[15,32],[16,31],[17,31],[16,31],[18,29],[16,32],[15,32],[18,30],[18,30],[17,31],[18,30],[16,32],[13,34],[15,33],[17,30],[17,31],[17,30],[16,31],[15,33],[13,34],[16,32],[17,31],[18,30],[16,31],[15,32],[15,33],[18,30],[18,30],[16,31],[15,32],[18,29],[17,30],[18,29],[17,31],[17,31],[17,30],[19,29],[19,29],[16,32]];
const LONG_SPRITES = [0, 3, 4, 7, 9, 12, 15, 16, 17, 19, 20, 21, 23, 24, 25, 27, 28, 29, 30, 31, 33, 35];

let atlas = null, glow = null, haloImg = null;
let dands = [], flies = [], stamps = [], seeds = [];
let person = { x: 0.5, near: 0.5 };
let wild = 0, calm = 0, level = 1;
let lastMove = 0, stillFor = 0, prevX = 0, prevY = 0;
let T = 0, DT = 0, seedAcc = 0, swarmAcc = 0, slowT = 0, hairT = 0;
let attack = 0;
let inv = false, invAmt = 0, invNext = 0, sosT = 0, standOn = false, invV = 0, softT = 0;
let attackers = [], sparks = [], fb = null, fbValid = false, echoAmt = 0;
let stand = 0, viewX = 0.5, drehTilt = 0, drehT = 0;
let calls = 0, jsMs = 0, fpsSmooth = 60, bakeMs = 0, liveCount = 0;
let ctx, PD;
const LN = Math.hypot(LIGHT[0], LIGHT[1], LIGHT[2]);
const LX = LIGHT[0] / LN, LY = LIGHT[1] / LN, LZ = LIGHT[2] / LN;

async function setup() {
  createPosterCanvas();
  pixelDensity(PIXEL_DENSITY);
  ctx = drawingContext;
  PD = pixelDensity();
  prevX = poster.posNormal.x; prevY = poster.posNormal.y;
  atlas = await loadImage('strokes.png');
  let t0 = performance.now();
  makeGlows();
  layout();
  bakeAll();
  makeAttackers();
  bakeMs = performance.now() - t0;
  randomSeed(millis() + 1);
}

function ease(x) { return x * x * (3 - 2 * x); }
function wob(seed, t) { return (noise(seed, t) - 0.5) * 2; }
function wrapM(v, m) { const s = 1 + 2 * m; return (((v + m) % s) + s) % s - m; }
function shade(x, y, z) {
  const l = x * LX + y * LY + z * LZ;
  return SHADE_DARK + (SHADE_BRIGHT - SHADE_DARK) * Math.pow((l + 1) / 2, LIGHT_POW);
}
function strokeVar() { return random() < HIGHLIGHT ? random(1.5, 1.9) : random(STROKE_VAR[0], STROKE_VAR[1]); }
function rotMat(yaw, pitch, roll) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const a = [cy, 0, sy], b = [sp * sy, cp, -sp * cy], c = [-cp * sy, sp, cp * cy];
  return [cr * a[0] - sr * b[0], cr * a[1] - sr * b[1], cr * a[2] - sr * b[2],
          sr * a[0] + cr * b[0], sr * a[1] + cr * b[1], sr * a[2] + cr * b[2],
          c[0], c[1], c[2]];
}
function rot3(M, v) {
  return [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
}

function target(g) { return g || window; }
function setAlpha(g, a) { (g ? g.drawingContext : ctx).globalAlpha = Math.min(1, a); }

function stroke1(g, k, ox, oy, x, y, a, len, sprite, flip, alpha, thick = 1) {
  if (len < 1 || alpha <= 0.003) return;
  const p = target(g);
  setAlpha(g, alpha);
  const c = Math.cos(a) * k, s = Math.sin(a) * k;
  p.resetMatrix();
  p.applyMatrix(c, s, -s * flip, c * flip, ox + x * k, oy + y * k);
  const e = STROKE_END[sprite], y0 = STROKE_Y[sprite][0], y1 = STROKE_Y[sprite][1];
  const h = Math.max(len * CELL_H / CELL_W * thick, HAIR_PX * CELL_H / (y1 - y0));
  p.image(atlas, 0, -h / 2 + h * y0 / CELL_H, len * e, h * (y1 - y0) / CELL_H,
    (sprite % ATLAS_COLS) * CELL_W, Math.floor(sprite / ATLAS_COLS) * CELL_H + y0, CELL_W * e, y1 - y0);
  calls++;
}

function strokeVis(g, k, ox, oy, x, y, a, vis, sp, flip, alpha, px) {
  const len = vis / STROKE_END[sp], span = STROKE_Y[sp][1] - STROKE_Y[sp][0];
  if (len < 1) return;
  stroke1(g, k, ox, oy, x, y, a, len, sp, flip, alpha, px / (len * span / CELL_W));
}

function newCanvas(w, h) {
  const g = createGraphics(Math.max(2, Math.ceil(w)), Math.max(2, Math.ceil(h)));
  if (g.pixelDensity() !== 1) g.pixelDensity(1);
  g.blendMode(ADD);
  return g;
}

function layout() {
  randomSeed(LAYOUT_SEED);
  let asp = height / width, taken = [];
  let bandOrder = shuffle([...Array(BIG).keys()]);
  let side = random() < 0.5 ? 0 : 1;
  for (let i = 0; i < BIG; i++) {
    let band = bandOrder[i], best = null, bestD = -Infinity;
    for (let k = 0; k < 30; k++) {
      let left = (band + side) % 2 === 0;
      let c = { x: left ? random(0.08, 0.45) : random(0.55, 0.92), y: (band + random(0.2, 0.8)) / BIG, size: random(BIG_SIZE[0], BIG_SIZE[1]) };
      let dmin = Infinity;
      for (let t of taken) dmin = min(dmin, dist(c.x, c.y * asp, t.x, t.y * asp));
      if (dmin > bestD) { bestD = dmin; best = c; }
    }
    taken.push(best);
  }
  let rad = (sz) => sz * DANDELION_SIZE * (sz > SIZE_RANGE[1] ? 0.35 : 0.22);
  for (let i = 0; i < COUNT; i++) {
    let sz = random(SIZE_RANGE[0], SIZE_RANGE[1]), best = null, bestD = -Infinity;
    for (let k = 0; k < 4; k++) {
      let c = { x: random(0.05, 0.95), y: random(0.02, 0.98), size: sz };
      let dmin = Infinity;
      for (let t of taken) dmin = min(dmin, dist(c.x, c.y * asp, t.x, t.y * asp) - rad(t.size) - rad(sz));
      if (dmin > bestD) { bestD = dmin; best = c; }
    }
    taken.push(best);
  }
  let groups = [];
  for (let g = 0; g < 6; g++) groups.push({ x: random(0.1, 0.9), y: random(0.05, 0.95) });
  for (let i = 0; i < DEEP_COUNT; i++) {
    let c = random() < 0.55
      ? (g => ({ x: g.x + randomGaussian() * 0.09, y: g.y + randomGaussian() * 0.04 }))(random(groups))
      : { x: random(0.02, 0.98), y: random(0.01, 0.99) };
    taken.push({ x: constrain(c.x, 0.02, 0.98), y: constrain(c.y, 0.01, 0.99), size: random(0.35, 1.6), deep: true });
  }
  for (let i = 0; i < CROWD; i++)
    taken.push({ x: random(0.02, 0.98), y: random(0.01, 0.99), size: random(CROWD_SIZE[0], CROWD_SIZE[1]), crowd: true });
  for (let i = 0; i < FORE_COUNT; i++)
    taken.push({ x: (i + random(0.2, 0.8)) / FORE_COUNT, y: random(0.1, 0.9), size: random(FORE_SIZE[0], FORE_SIZE[1]), fore: true });

  for (let c of taken) {
    let big = !c.deep && !c.crowd && !c.fore && c.size > SIZE_RANGE[1];
    let front = !c.deep && !c.crowd && !c.fore;
    let tumble = front && random() < (big ? TUMBLE_BIG : TUMBLE_SHARE);
    dands.push({
      x: c.x, y: c.y, size: c.size, big,
      deep: !!c.deep, crowd: !!c.crowd, fore: !!c.fore, front,
      dz: c.fore ? random(FORE_Z[0], FORE_Z[1]) : c.crowd ? random(0.05, 0.6) : c.deep ? random(DEEP_Z[0], DEEP_Z[1]) : big ? random(0, 0.15) : random(0.1, 0.7),
      tumble, pitchT: random(TWO_PI), tumbleV: random([-1, 1]) * random(TUMBLE_SPEED[0], TUMBLE_SPEED[1]),
      travel: (front && !big || c.deep) && random() < TRAVEL_SHARE,
      travelPh: random(TWO_PI), travelV: random(TRAVEL_SPEED[0], TRAVEL_SPEED[1]),
      drift: random(1000), seed: random(1000), rs: random(1000),
      spin: random([-1, 1]) * random(0.6, 1.3),
      flip: 1,
      appear: random(0.5),
      fade: random(),
      spare: random(TWO_PI),
      yaw: random(TWO_PI),
      flow: 0, flowV: random(0.5, 1.5),
      shakeA: random(SHAKE_VAR[0], SHAKE_VAR[1]), shakeF: random(SHAKE_SPEED[0], SHAKE_SPEED[1]), sh: random(100),
      pulseF: random(PULSE_SPEED[0], PULSE_SPEED[1]), pp: random(TWO_PI), beat: 0,
      dx: 0, dy: 0, cx: 0, cy: 0, z: 0,
    });
  }
  for (let d of dands) if (d.deep) {
    const e = 1 + PERSP_POS * d.dz;
    d.x = 0.5 + (d.x - 0.5) * e; d.y = VP_Y + (d.y - VP_Y) * e;
  }
}
function depthScale(z) { return z >= 0 ? DEPTH_NEAR / (1 + DEPTH_K * z) : DEPTH_NEAR * (1 - z * 1.5); }
function depthBright(z) { return z >= 0 ? Math.exp(-FOG * z) : 1; }

function bakeForm(nHairs, size, nLive, big) {
  const L = width * STROKE_SIZE * DANDELION_SIZE * size;
  const C = width * CORE_SIZE * DANDELION_SIZE * size;
  const base = BRIGHTNESS / 255;
  const E = { f: [], h: [], v: [], l: [], lv: [] };
  const live = [];
  const SEG = L * 0.25;
  const W = width / 446 * sqrt(size);
  const mk = (x, y, a, vis, sp, b, px, seed) => {
    const e = STROKE_END[sp], len = vis / e, span = STROKE_Y[sp][1] - STROKE_Y[sp][0];
    return [x, y, a, len, sp, random([-1, 1]), b, px / (len * span / CELL_W), seed];
  };
  const chain = (ang0, r0, total, curl, wave, ph, b, seed, curlK = 1, lenK = 1) => {
    let segs = constrain(round(total / SEG), 2, 7);
    let out = [], x = cos(ang0) * r0, y = sin(ang0) * r0, a = ang0;
    for (let j = 0; j < segs; j++) {
      let vis = total / segs * lenK * random(0.9, 1.1);
      if (j > 0) a += (curl + wave * sin(ph + j * 1.3)) * curlK;
      let t = j / segs;
      out.push(mk(x, y, a, vis * 1.15, random(LONG_SPRITES), b * 0.9 * (1 - t * 0.55), HAIR_W * W * (1 - t * 0.65), seed));
      x += cos(a) * vis; y += sin(a) * vis;
    }
    return out;
  };
  for (let i = 0; i < nHairs; i++) {
    let z = random(-1, 1), ang = random(TWO_PI);
    let fr = sqrt(1 - z * z);
    let fore = max(fr, 0.12) * 1.25, persp = 1 + z * PERSPECTIVE;
    let lit = shade(fr * cos(ang), fr * sin(ang), z) * strokeVar();
    let b = base * 1.05 * ease(constrain((fr - 0.15) / 0.25, 0, 1)) * lit;
    let bd = b * lerp(DEPTH_DIM, 1.35, (z + 1) / 2) / 1.05;
    let seed = random(1000);
    if (random() >= LONG_SHARE) {
      let r0 = pow(random(), CORE_POW) * C * fore * persp;
      let a = ang + random(-1, 1) * CORE_SWIRL;
      let sp = floor(random(STROKE_COUNT));
      let e = mk(cos(ang) * r0, sin(ang) * r0, a, L * random(0.07, 0.2) * fore * persp, sp, b * 0.95, CORE_PX * W * random(0.7, 1.2), seed);
      (z < 0 ? E.h : E.f).push(e);
      if (z >= 0) { let e2 = e.slice(); e2[2] += random(-1, 1) * VARIANT * 2; E.v.push(e2); }
      continue;
    }
    let r0 = random(0.55, 1.0) * C, total = L * random(0.45, 1.25);
    let curl = random(-1, 1) * CURL, wave = random(0.2, 0.5), ph = random(TWO_PI);
    if (live.length < nLive && z > -0.7 && random() < LIVE_PICK) {
      let tot = total * 1.1, segs = constrain(round(tot / SEG), 2, LIVE_SEGS);
      let dx = fr * cos(ang), dy = fr * sin(ang);
      let qx = -dy, qy = dx, qn = Math.hypot(qx, qy);
      if (qn < 0.05) { qx = 1; qy = 0; qn = 1; }
      live.push({
        d: [dx, dy, z], q: [qx / qn, qy / qn, 0], n: [0, 0, 0], r0,
        segs: Array.from({ length: segs }, () => tot / segs * random(0.9, 1.1)),
        sp: Array.from({ length: segs }, () => random(LONG_SPRITES)),
        fl: random([-1, 1]), curl, wave, ph, w: HAIR_W * W, b: base * 0.9 * strokeVar(), seed,
        freq: random(SWAY_SPEED[0], SWAY_SPEED[1]), amp: SWAY * random(0.6, 1.4), amp2: SWAY * random(0.3, 0.9),
      });
      let h = live[live.length - 1];
      h.n = [h.d[1] * h.q[2] - h.d[2] * h.q[1], h.d[2] * h.q[0] - h.d[0] * h.q[2], h.d[0] * h.q[1] - h.d[1] * h.q[0]];
      E.l.push(...chain(ang, r0 * fore * persp, total * fore * persp, curl, wave, ph, bd, seed));
      E.lv.push(...chain(ang + random(-1, 1) * VARIANT, r0 * fore * persp, total * fore * persp, curl, wave, ph, bd, seed, random(0.6, 1.4), random(0.85, 1.15)));
      continue;
    }
    let ca = chain(ang, r0 * fore * persp, total * fore * persp, curl, wave, ph, b, seed);
    (z < 0 ? E.h : E.f).push(...ca);
    if (z >= 0) E.v.push(...chain(ang + random(-1, 1) * VARIANT, r0 * fore * persp, total * fore * persp, curl, wave, ph, b, seed, random(0.6, 1.4), random(0.85, 1.15)));
  }
  const tipR = (e) => Math.hypot(e[0] + cos(e[2]) * e[3] * STROKE_END[e[4]], e[1] + sin(e[2]) * e[3] * STROKE_END[e[4]]);
  const extOf = (lists) => { let r = 1; for (let l of lists) for (let e of l) r = max(r, tipR(e) + e[3] * 0.1); return r; };
  const ext = extOf([E.f, E.h, E.v, E.l, E.lv]);
  const res = min(1, MAX_STAMP / (2 * (big ? extOf([E.f, E.h]) : ext)));
  const st = { res, ext, live, H: bakeLayer(E.h, res), F: bakeLayer(E.f, res) };
  if (!big) {
    st.V = bakeLayer(E.v, res);
    const hDim = E.h.map(e => { const e2 = e.slice(); e2[6] *= BACK_DIM; return e2; });
    st.ALL = bakeLayer([...hDim, ...E.f, ...E.l], res);
    st.ALLB = bakeLayer([...hDim, ...E.v, ...E.lv], res);
    if (DOF) { st.BLUR = blurCopy(st.ALL, BLUR_DEEP, res); st.BOKEH = blurCopy(st.ALL, BLUR_FORE, res); }
  }
  return st;
}

function blurCopy(ly, px, res) {
  if (!ly) return null;
  const k = Math.min(0.4, 1.5 / px);
  const pad = Math.ceil(px * 3 * k);
  const g = newCanvas(ly.c.width * k + pad * 2, ly.c.height * k + pad * 2);
  g.blendMode(BLEND);
  g.drawingContext.filter = `blur(${(px * k).toFixed(2)}px)`;
  g.image(ly.c, pad, pad, ly.c.width * k, ly.c.height * k);
  g.drawingContext.filter = 'none';
  const g2 = newCanvas(g.width, g.height);
  g2.blendMode(BLEND);
  g2.image(g, 0, 0);
  g.remove();
  return { c: g2, res: res * k, x: ly.x - pad / (res * k), y: ly.y - pad / (res * k) };
}

function bakeLayer(list, res) {
  if (!list.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let [x, y, a, len, sp] of list) {
    let l = len * STROKE_END[sp], ex = x + cos(a) * l, ey = y + sin(a) * l, pad = len * 0.1;
    x0 = min(x0, x - pad, ex - pad); x1 = max(x1, x + pad, ex + pad);
    y0 = min(y0, y - pad, ey - pad); y1 = max(y1, y + pad, ey + pad);
  }
  const g = newCanvas((x1 - x0) * res + 2, (y1 - y0) * res + 2);
  for (let [x, y, a, len, sp, fl, b, th] of list) stroke1(g, res, 1 - x0 * res, 1 - y0 * res, x, y, a, len, sp, fl, b, th);
  return { c: g, x: x0 - 1 / res, y: y0 - 1 / res };
}

function bakeAll() {
  randomSeed(LAYOUT_SEED + 100);
  for (let i = 0; i < STAMP_POOL; i++) stamps.push(bakeForm(HAIRS, 1, LIVE_SMALL, false));
  for (let d of dands) {
    if (d.big) { d.stamp = bakeForm(HAIRS_BIG, d.size, LIVE_BIG, true); d.scale = 1; }
    else { d.stamp = stamps[floor(random(stamps.length))]; d.scale = d.size; }
    d.rot0 = random(-0.3, 0.3);
    d.rot = d.rot0;
  }
}

function draw() {
  let t0 = performance.now();
  calls = 0; liveCount = 0;
  DT = min(millis() / 1000 - T, 0.1);
  T = millis() / 1000;
  slowT += DT * lerp(1, CALM_SLOW, calm);
  hairT += DT * (1 + wild * 3) * lerp(1, CALM_SLOW, calm);
  readPerson();
  updateSpace();
  resetMatrix();
  setAlpha(null, 1);
  blendMode(BLEND);
  background(0);
  if (!atlas || !dands.length) return;
  drawEcho();

  let wT = ease(constrain((person.near - CALM_UNTIL) / (WILD_FROM - CALM_UNTIL), 0, 1));
  wild = lerp(wild, wT * (1 - stand), 0.03);
  attack = lerp(attack, ease(constrain((person.near - ATTACK_FROM) / (ATTACK_FULL - ATTACK_FROM), 0, 1)) * (1 - stand), 0.04);
  updateInvert();
  let cT = ease(constrain((SILENCE_START - person.near) / (SILENCE_START - SILENCE_FULL), 0, 1));
  calm = lerp(calm, cT, 0.015);
  updateStand();

  blendMode(ADD);
  const tt = T * DANCE_SPEED;
  level = lerp(BASE_LEVEL, WILD_LEVEL, wild);

  for (let d of dands) {
    let z;
    if (d.fore) z = d.dz + 0.06 * wob(d.drift + 11, slowT * Z_DRIFT_SPEED);
    else {
      z = d.dz + Z_DRIFT * (d.deep ? 1.3 : d.big ? 0.4 : 1) * wob(d.drift + 11, slowT * Z_DRIFT_SPEED);
      if (d.travel) z += Z_TRAVEL * Math.sin(slowT * d.travelV + d.travelPh);
      z = constrain(z, 0, DEEP_Z[1] + 0.1);
    }
    d.z = z;
    let near = 1 - z;
    let fx, fy;
    if (d.fore) {
      d.flow += DT * FORE_FLOW * d.flowV * lerp(1, CALM_SLOW, calm) * (1 + wild);
      fx = wrapM(d.x + d.flow, 0.45);
      fy = d.y + 0.03 * wob(d.drift + 3, slowT * 0.02);
    } else if (d.deep) {
      d.flow += DT * DEEP_FLOW * d.flowV * lerp(1, CALM_SLOW, calm) * (1 + 2 * wild);
      fx = wrapM(d.x + d.flow + 0.02 * wob(d.drift, slowT * 0.02), 0.5);
      fy = d.y + 0.015 * wob(d.drift + 3, slowT * 0.025);
    } else {
      fx = d.x + 0.012 * wob(d.drift, slowT * 0.03);
      fy = d.y + 0.006 * wob(d.drift + 3, slowT * 0.03);
    }
    let zoom = (1 + ZOOM_NEAR * ease(person.near) * Math.max(0, near)) / (1 + PERSP_POS * Math.max(0, z));
    let bx = 0.5 + (fx - 0.5) * zoom + (viewX - 0.5) * PARALLAX * (Math.min(z, 1.5) - FOCUS_Z) * 2;
    let by = VP_Y + (fy - VP_Y) * zoom;
    if (stand > 0.002 || d.orbA) [bx, by] = standPos(d, bx, by, z);
    d.sh += DT * DANCE_SPEED * d.shakeF * (0.3 + wild);
    d.burst = Math.pow(Math.max(0, wob(d.seed + 90, T * 0.4)), 3) * SHAKE_BURST;
    d.pp += DT * TWO_PI * d.pulseF * (0.4 + 0.6 * wild);
    d.beat = Math.pow(0.5 + 0.5 * Math.sin(d.pp), 4) * wild;
    let jit = (d.crowd ? 1.6 : 1) * wild * JITTER * width * d.shakeA * (1 + d.burst) * (0.35 + 0.65 * constrain(near, 0, 1));
    let x = bx * width + jit * wob(d.seed, d.sh * 0.7);
    let y = by * height + jit * wob(d.seed + 50, d.sh * 0.7);
    let breath = d.big ? 1 + calm * BREATH * sin(slowT * 0.4 + d.rs) : 1;
    d.drawScale = d.scale * depthScale(z) * (d.front ? 1 + calm * CALM_GROW : 1) * breath * (1 + PULSE * (d.beat - 0.2 * wild));
    let spinK = lerp(YAW_SPEED, YAW_WILD, wild) * lerp(1, CALM_SLOW, calm) * (d.deep ? 0.6 : 1);
    d.yaw += DT * stand * DREH_YAW * (d.deep ? 0.6 : 1);
    d.yaw += DT * d.spin * spinK;
    let fT = (viewX - 0.5) * YAW_FOLLOW * lerp(YAW_FOLLOW_NEAR, 1, 1 - wild) / (1 + 0.5 * Math.max(0, z));
    d.follow = (d.follow ?? fT) + (fT - (d.follow ?? fT)) * (1 - Math.exp(-DT / YAW_FOLLOW_SMOOTH));
    d.rot = d.rot0 + ROLL * wob(d.rs + 7, slowT * 0.03);
    if (d.tumble) d.pitchT += DT * d.tumbleV * lerp(1, CALM_SLOW, calm) * (1 + wild * 1.5);
    if (d.fore) {
      d.cx = x; d.cy = y;
      d.level = lerp(1, 0.5, calm);
      continue;
    }
    if (d.crowd) {
      if (attack > 0.01) {
        const q = personNear(x, y), D = Math.hypot(q[0] - x, q[1] - y);
        const f = attack * CROWD_PULL * Math.exp(-D / (width * 0.5)) * (0.55 + 0.45 * wob(d.seed + 200, T * 0.7));
        x = lerp(x, q[0] + (x - q[0]) * 0.15, f); y = lerp(y, q[1] + (y - q[1]) * 0.15, f);
      }
      d.cx = x; d.cy = y;
      d.level = 1;
      continue;
    }
    let back = Math.exp(-VOID_RETURN * DT);
    d.dx *= back; d.dy *= back;
    if (attack > 0.01) {
      const q = personNear(x, y), vx = q[0] - x, vy = q[1] - y, D = Math.hypot(vx, vy);
      const lunge = 1 + ATTACK_LUNGE * 3 * Math.pow(Math.max(0, wob(d.seed + 300, T * 0.8)), 2);
      const f = attack * ATTACK_PULL * Math.exp(-D / (width * ATTACK_RANGE)) * (d.big ? 0.3 : d.deep ? 0.35 : 1) * lunge;
      const k = 1 - Math.exp(-3 * DT);
      d.dx += (vx * Math.min(f, 0.95) - d.dx) * k; d.dy += (vy * Math.min(f, 0.95) - d.dy) * k;
    }
    d.cx = x + d.dx; d.cy = y + d.dy;
    let silent = d.big ? SILENT_BIG : d.deep ? SILENT_DEEP : SILENT_SMALL;
    let order = ease(constrain(calm * 1.6 - d.fade * 0.6, 0, 1));
    d.level = lerp(1, silent, order);
  }

  const bigs = dands.filter(d => d.big);
  for (const A of bigs) { A.gtx = 0; A.gty = 0; }
  for (let i = 0; i < bigs.length; i++) for (let j = i + 1; j < bigs.length; j++) {
    let A = bigs[i], B = bigs[j];
    let need = (A.stamp.ext * A.drawScale + B.stamp.ext * B.drawScale) * BIG_GAP;
    let vx = B.cx - A.cx, vy = B.cy - A.cy, D = Math.hypot(vx, vy) || 1;
    if (D < need) {
      const o = (need - D) / need, soft = o * o * (3 - 2 * o);
      const push = soft * need * 0.5 / D;
      A.gtx -= vx * push; A.gty -= vy * push; B.gtx += vx * push; B.gty += vy * push;
    }
  }
  const gk = 1 - Math.exp(-DT / BIG_GAP_SMOOTH);
  for (const A of bigs) {
    A.gx = (A.gx || 0) + (A.gtx - (A.gx || 0)) * gk;
    A.gy = (A.gy || 0) + (A.gty - (A.gy || 0)) * gk;
    A.cx += A.gx; A.cy += A.gy;
  }

  for (let d of dands) {
    let vis = 1;
    if (d.crowd) {
      vis = ease(constrain((wild - d.appear) / 0.4, 0, 1));
      if (vis < 0.01) continue;
    }
    let st = d.stamp, sc = d.drawScale;
    let al = level * d.level * depthBright(d.z) * vis * (d.big ? 1 : SMALL_LEVEL) * (1 + PULSE_LIGHT * d.beat)
      * (1 - echoAmt * 0.75);
    if (al < 0.01) continue;
    let rot = d.rot + wild * SHAKE * d.shakeA * (1 + d.burst) * wob(d.rs, d.sh * 0.5);
    let m = wild * constrain(0.5 + 0.9 * wob(d.seed + 5, tt * 0.8), 0, 1);
    drawForm(d, st, sc, al, rot, m, vis, tt);
  }

  drawAttack();
  updateSeeds();
  drawFireflies();
  resetMatrix();
  setAlpha(null, 1);
  blendMode(BLEND);
  keepEcho();
  if (SOFT ? invV > 0.003 : inv) {
    blendMode(DIFFERENCE);
    noStroke();
    fill(255);
    setAlpha(null, SOFT ? invV : 1);
    rect(0, 0, width, height);
    setAlpha(null, 1);
    blendMode(BLEND);
  }
  jsMs = lerp(jsMs, performance.now() - t0, 0.1);
  fpsSmooth = lerp(fpsSmooth, frameRate() || 60, 0.05);
  if (SHOW_HUD) drawHud();
}

function drawForm(d, st, sc, al, rot, m, vis, tt) {
  if (d.front) {
    let pitch = (d.tumble ? d.pitchT : PITCH * wob(d.rs + 2, slowT * 0.05)) + wild * SHAKE * 2 * wob(d.rs + 4, tt * 0.5);
    const M = rotMat(d.yaw + d.follow, pitch, rot);
    const facing = M[8], wF = (facing + 1) / 2;
    let k = st.ext * sc * SHELL_PAR;
    let ox = k * (M[2] - facing * (viewX - 0.5) * 2), oy = k * M[5];
    stamp(st.H, st, d, rot, sc * (1 - SHELL_SCALE * facing), al * lerp(1, BACK_DIM, wF), -ox, -oy);
    if (!d.big) halo(d, sc, al);
    if (d.big) m = 0;
    const aF = al * lerp(BACK_DIM, 1, wF), sF = sc * (1 + SHELL_SCALE * facing);
    stamp(st.F, st, d, rot, sF, aF * (1 - m * 0.85), ox, oy);
    if (m > 0.08 && st.V) stamp(st.V, st, d, rot, sF, aF * m, ox, oy);
    liveHairs(d, M, sc, al, tt);
  } else if (d.fore) {
    stamp(DOF && st.BOKEH ? st.BOKEH : st.ALL, st, d, rot, sc, level * d.level * FORE_ALPHA);
  } else {
    if (d.deep) halo(d, sc, al * HALO_DEEP);
    let bz = DOF && d.deep && st.BLUR ? constrain((d.z - 0.55) / 0.5, 0, 1) : 0;
    let sc2 = sc * (d.crowd ? lerp(0.7, 1, vis) : 1);
    if (bz < 1) stamp(d.crowd && m > 0.5 ? st.ALLB : st.ALL, st, d, rot, sc2, al * (1 - bz));
    if (bz > 0) stamp(st.BLUR, st, d, rot, sc2, al * bz);
  }
}

function stamp(ly, st, d, rot, sc, al, ox = 0, oy = 0) {
  if (!ly || al <= 0.003) return;
  const c = Math.cos(rot) * sc, s = Math.sin(rot) * sc;
  setAlpha(null, al);
  resetMatrix();
  applyMatrix(c, s, -s * d.flip, c * d.flip, d.cx + ox, d.cy + oy);
  const r = ly.res || st.res;
  image(ly.c, ly.x, ly.y, ly.c.width / r, ly.c.height / r);
  calls++;
}

function halo(d, sc, al) {
  if (!HALO || al < 0.01) return;
  const p = 0.85 + 0.15 * Math.sin(T * HALO_PULSE * (1 + wild * 4) + d.rs);
  const r = d.stamp.ext * sc * HALO_SIZE;
  resetMatrix();
  setAlpha(null, HALO_ALPHA * al * p);
  image(haloImg, d.cx - r, d.cy - r, r * 2, r * 2);
  const r2 = width * HALO_DOT_SIZE * Math.sqrt(sc) * (0.9 + 0.2 * p);
  setAlpha(null, HALO_DOT * al * p);
  image(glow, d.cx - r2, d.cy - r2, r2 * 2, r2 * 2);
  calls += 2;
}

function liveHairs(d, M, sc, al, tt) {
  const st = d.stamp;
  if (!st.live.length) return;
  const ext = st.ext, swayK = 1 + wild * SWAY_WILD;
  let leanA = 0, leanK = 0;
  if (stand > 0.01 && d.orbLean !== undefined) { leanA = d.orbLean; leanK = stand * DREH_LEAN; }
  if (attack > 0.01) {
    const q = personNear(d.cx, d.cy), D = Math.hypot(q[0] - d.cx, q[1] - d.cy);
    const k = attack * ATTACK_LEAN * Math.exp(-D / (width * 0.4));
    if (k > leanK) { leanA = Math.atan2(q[1] - d.cy, q[0] - d.cx); leanK = k; }
  }
  for (const h of st.live) {
    const s = h.seed + d.seed;
    const [dx, dy, dz] = rot3(M, h.d), [qx, qy, qz] = rot3(M, h.q), [nx, ny, nz] = rot3(M, h.n);
    const fr = Math.sqrt(Math.max(0, 1 - dz * dz));
    let b = h.b * shade(dx, dy, dz) * lerp(DEPTH_DIM, 1.3, (dz + 1) / 2) * (0.3 + 0.7 * ease(constrain((fr - 0.1) / 0.3, 0, 1)));
    b *= al * (1 + wild * 0.5 * wob(s + 19, tt * 1.7));
    if (b < 0.01) continue;
    const ts = hairT * h.freq;
    let x = dx * h.r0, y = dy * h.r0, z = dz * h.r0;
    let pf = 1 + z / ext * PERSPECTIVE;
    let px = d.cx + x * sc * pf, py = d.cy + y * sc * pf;
    const n = h.segs.length;
    const phi = h.amp2 * swayK * wob(s + 31, ts);
    let theta = 0;
    let tw = wild > 0.05 ? wild * TWITCH * Math.pow(Math.max(0, wob(s + 77, tt * 0.6)), 6) * 6 * (s % 2 < 1 ? 1 : -1) : 0;
    liveCount++;
    for (let j = 0; j < n; j++) {
      const t = j / n;
      if (j > 0) theta += h.curl + h.wave * Math.sin(h.ph + j * 1.3);
      theta += h.amp * swayK * wob(s, ts - j * 0.35) * (j + 1) / n + tw * (j === 0 ? 1 : 0.4);
      const c = Math.cos(theta), sn = Math.sin(theta);
      let ux = c * dx + sn * qx + phi * nx, uy = c * dy + sn * qy + phi * ny, uz = c * dz + sn * qz + phi * nz;
      const ul = Math.hypot(ux, uy, uz) || 1;
      const len = h.segs[j];
      const x2 = x + ux / ul * len, y2 = y + uy / ul * len, z2 = z + uz / ul * len;
      const pf2 = 1 + z2 / ext * PERSPECTIVE;
      let sx = (x2 * pf2 - x * pf) * sc, sy = (y2 * pf2 - y * pf) * sc;
      if (leanK > 0) {
        let a0 = Math.atan2(sy, sx), dA = Math.atan2(Math.sin(leanA - a0), Math.cos(leanA - a0));
        let a1 = a0 + dA * leanK * (j + 1) / n, L2 = Math.hypot(sx, sy);
        sx = Math.cos(a1) * L2; sy = Math.sin(a1) * L2;
      }
      let ex = px + sx, ey = py + sy;
      const vx = ex - px, vy = ey - py;
      strokeVis(null, 1, 0, 0, px, py, Math.atan2(vy, vx), Math.hypot(vx, vy) * 1.12, h.sp[j], h.fl,
        b * (1 - t * 0.55), h.w * (1 - t * 0.65) * sc * (pf + pf2) / 2);
      px = ex; py = ey; x = x2; y = y2; z = z2; pf = pf2;
    }
  }
}

function updateStand() {
  const still = stillFor / 1000 > STAND_AFTER;
  standOn = still;
  const target = standOn ? 1 : 0;
  stand += (target - stand) * (1 - Math.exp(-DT / (target > stand ? STAND_IN : STAND_OUT)));
  drehT = stand < 0.002 ? 0 : drehT + DT;
  const w = drehT * TWO_PI / DREH_SWAY_TIME;
  const sway = 0.5 + DREH_SWAY * (0.8 * Math.sin(w) + 0.2 * Math.sin(w * 2.37));
  viewX = lerp(person.x, sway, ease(stand));
  drehTilt = DREH_TILT * stand * (0.7 * Math.sin(w * 0.83) + 0.3 * Math.sin(w * 1.7));
}
function orbitStep(x, y, k) {
  const ux = (x - 0.5) / 0.5, uy = (y - VP_Y) / 0.5, r = Math.hypot(ux, uy);
  return DT * stand * DREH_ORBIT * k / (DREH_ORBIT_CORE + r);
}
function orbitRot(x, y, a) {
  const ux = x - 0.5, uy = y - VP_Y, c = Math.cos(a), s = Math.sin(a);
  return [0.5 + ux * c - uy * s, VP_Y + ux * s + uy * c];
}
function standPos(d, bx, by, z) {
  const depthK = 1.3 - 0.6 * constrain(z, 0, 1.5) / 1.5;
  if (stand > 0.002) d.orbA = (d.orbA || 0) + orbitStep(bx, by, depthK);
  if (d.orbA) {
    [bx, by] = orbitRot(bx, by, d.orbA);
    const ang = Math.atan2((by - VP_Y) / 0.5, (bx - 0.5) / 0.5);
    d.orbLean = Math.atan2(-Math.cos(ang) * height, Math.sin(ang) * width);
  }
  if (stand <= 0.002) return [bx, by];
  const a = drehTilt * depthK;
  const px = (bx - 0.5) * width, py = (by - VP_Y) * height, c = Math.cos(a), sn = Math.sin(a);
  const fx = DREH_FLOAT * stand * wob(d.rs + 70, T * 0.07), fy = DREH_FLOAT * stand * wob(d.rs + 80, T * 0.06);
  return [0.5 + (px * c - py * sn) / width + fx, VP_Y + (px * sn + py * c) / height + fy];
}

function updateSeeds() {
  seedAcc += SEED_RATE * calm * DT;
  const src = dands.filter(d => d.front && d.level > 0.3);
  while (seedAcc >= 1 && seeds.length < SEEDS && src.length) {
    seedAcc -= 1;
    const bigs = src.filter(q => q.big);
    let d = bigs.length && random() < 0.6 ? random(bigs) : random(src);
    let a = random(TWO_PI), r = d.stamp.ext * d.drawScale * random(0.45, 0.8);
    seeds.push({
      x: d.cx + cos(a) * r, y: d.cy + sin(a) * r, a, ang: a + random(-0.3, 0.3),
      vis: width * random(0.03, 0.06) * (d.big ? 1.2 : 0.9), sp: random(LONG_SPRITES), sp2: random(LONG_SPRITES),
      fl: random([-1, 1]), bend: random(-0.5, 0.5), px: width / 446 * random(1.6, 2.4),
      life: random(SEED_LIFE[0], SEED_LIFE[1]), age: 0, z: random(),
      seed: random(1000), b: random(0.5, 0.9), spin: random(-0.15, 0.15),
    });
  }
  if (seedAcc > 1) seedAcc = 1;
  swarmAcc += SWARM_RATE * wild * wild * DT;
  while (swarmAcc >= 1 && seeds.filter(q => q.fast).length < SWARM_MAX) {
    swarmAcc -= 1;
    let a = random(TWO_PI);
    seeds.push({
      fast: true, x: random(width), y: random(height), a, ang: a,
      vis: width * random(0.04, 0.09), sp: random(LONG_SPRITES), sp2: random(LONG_SPRITES),
      fl: random([-1, 1]), bend: 0, px: width / 446 * random(1.4, 2.2),
      life: random(1.5, 3.5), age: 0, seed: random(1000), b: random(0.4, 0.9), spin: 0,
    });
  }
  if (swarmAcc > 1) swarmAcc = 1;
  const v = lerp(SEED_SPEED, SEED_SPEED * 25, wild) * width;
  for (let i = seeds.length - 1; i >= 0; i--) {
    let s = seeds[i];
    if (s.fast) {
      s.age += DT;
      if (s.age > s.life || wild < 0.05) { seeds.splice(i, 1); continue; }
      s.a += wob(s.seed, T * 1.5) * 4 * DT;
      let sp = SWARM_SPEED * width * (0.6 + 0.4 * wob(s.seed + 2, T));
      s.x += cos(s.a) * sp * DT; s.y += sin(s.a) * sp * DT;
      let env = min(1, s.age / 0.3) * min(1, (s.life - s.age) / 0.6) * wild;
      strokeVis(null, 1, 0, 0, s.x, s.y, s.a + PI, s.vis, s.sp, s.fl, env * s.b * BRIGHTNESS / 255 * 1.5, s.px);
      if (s.x < -width * 0.2 || s.x > width * 1.2 || s.y < -height * 0.1 || s.y > height * 1.1) seeds.splice(i, 1);
      continue;
    }
    s.age += DT * (1 + wild * 6);
    if (s.age > s.life) { seeds.splice(i, 1); continue; }
    let dir = s.a + wob(s.seed, T * 0.15) * 0.8 + wild * wob(s.seed + 3, T * 2) * 3;
    let vx = cos(dir), vy = sin(dir) * (1 - SEED_RISE) - SEED_RISE;
    s.x += vx * v * DT; s.y += vy * v * DT;
    if (stand > 0.002) {
      const fx0 = s.x / width, fy0 = s.y / height, dA = orbitStep(fx0, fy0, lerp(1.2, 0.6, s.z));
      const [nx, ny] = orbitRot(fx0, fy0, dA);
      s.x = nx * width; s.y = ny * height; s.ang += dA;
    }
    s.ang += s.spin * DT + wild * 0.2 * wob(s.seed + 9, T * 3);
    let env = min(1, s.age / 2) * min(1, (s.life - s.age) / 5);
    let al = env * s.b * lerp(0.9, 0.5, wild);
    let A = al * BRIGHTNESS / 255 * 1.6, h = s.vis / 2;
    let a2 = s.ang + s.bend * (1 + 0.3 * wob(s.seed + 5, T * 0.3));
    strokeVis(null, 1, 0, 0, s.x, s.y, s.ang, h * 1.1, s.sp, s.fl, A, s.px);
    strokeVis(null, 1, 0, 0, s.x + cos(s.ang) * h, s.y + sin(s.ang) * h, a2, h * 1.1, s.sp2, s.fl, A * 0.8, s.px * 0.6);
    if (SEED_GLOW > 0) {
      let g = width * 0.006;
      resetMatrix();
      setAlpha(null, al * SEED_GLOW);
      image(glow, s.x - g, s.y - g, g * 2, g * 2);
      calls++;
    }
    if (s.y < -height * 0.05 || s.x < -width * 0.1 || s.x > width * 1.1) seeds.splice(i, 1);
  }
}

function makeGlows() {
  glow = newCanvas(32, 32);
  glow.blendMode(BLEND);
  let g = glow.drawingContext;
  let gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.2, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.15)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  haloImg = newCanvas(96, 96);
  haloImg.blendMode(BLEND);
  g = haloImg.drawingContext;
  gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (let i = 0; i <= 10; i++) {
    let t = i / 10;
    gr.addColorStop(t, `rgba(255,255,255,${(Math.exp(-t * t * 5) * (1 - t)).toFixed(3)})`);
  }
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
  for (let i = 0; i < FIREFLIES; i++) flies.push({
    x: random(), y: random(), z: random(), seed: random(1000), v: random(0.5, 1.4),
    size: random(0.6, 1.4), dim: random(0.5, 1),
    rate: random(FF_BLINK[0], FF_BLINK[1]), ph: random(TWO_PI), t: 0, hist: [],
  });
}

function drawFireflies() {
  resetMatrix();
  let speed = lerp(FF_SPEED, FF_SPEED_NEAR, wild);
  let silent = lerp(1, FF_SILENT, calm);
  for (let f of flies) {
    f.t += DT * lerp(0.04, 0.9, wild);
    let ang = noise(f.seed, f.t) * TWO_PI * 2;
    let dk = lerp(1.2, 0.5, f.z);
    f.x += cos(ang) * speed * f.v * DT * dk;
    f.y += sin(ang) * speed * f.v * DT * width / height * dk;
    if (f.x < -0.02) f.x += 1.04; if (f.x > 1.02) f.x -= 1.04;
    if (f.y < -0.02) f.y += 1.04; if (f.y > 1.02) f.y -= 1.04;
    if (stand > 0.002) {
      const k = 1.1 - 0.6 * f.z;
      [f.x, f.y] = orbitRot(f.x, f.y, orbitStep(f.x, f.y, k));
    }
    let par = (viewX - 0.5) * PARALLAX * (f.z - FOCUS_Z) * 2 * width;
    if (attack > 0.01) {
      const q = personPoint(wob(f.seed + 7, T * 0.3) * 1.2, 0.2 + 0.8 * (0.5 + 0.5 * wob(f.seed + 8, T * 0.3)));
      f.x += (q[0] / width - f.x) * attack * 1.2 * DT; f.y += (q[1] / height - f.y) * attack * 1.2 * DT;
    }
    let pp = [f.x * width + par, f.y * height];
    if (stand > 0.002) {
      const a = drehTilt * (1.1 - 0.6 * f.z), qx = pp[0] - width / 2, qy = pp[1] - VP_Y * height;
      pp = [width / 2 + qx * Math.cos(a) - qy * Math.sin(a), VP_Y * height + qx * Math.sin(a) + qy * Math.cos(a)];
    }
    f.ph += DT * f.rate * lerp(1, 4, wild);
    let tw = 0.5 + 0.5 * sin(f.ph); tw *= tw;
    let s = FF_SIZE * (width / 1000) * f.size * (0.8 + 0.4 * tw) * 2.5 * lerp(1.35, 0.5, f.z);
    let a = FF_BRIGHT * f.dim * (0.2 + 0.8 * tw) * silent * lerp(1, 0.35, f.z);
    let fx = pp[0], fy = pp[1];
    f.hist.unshift([fx, fy]);
    if (f.hist.length > FF_TRAIL + 1) f.hist.length = FF_TRAIL + 1;
    for (let k = f.hist.length - 1; k >= 0; k--) {
      let [hx, hy] = f.hist[k];
      if (k > 0 && (wild < 0.1 || Math.abs(hx - fx) > width * 0.2)) continue;
      setAlpha(null, a * (k === 0 ? 1 : wild * 0.5 * (1 - k / (FF_TRAIL + 1))));
      image(glow, hx - s, hy - s, s * 2, s * 2);
      calls++;
    }
  }
}

const space = { x: 0, rx: 1, ry: 1 };
let voidX = 0.5;
function updateSpace() {
  voidX = lerp(voidX, person.x, VOID_SMOOTH);
  let n = ease(person.near);
  let breath = 1 + (noise(7.7, T * 0.1) - 0.5) * 0.05;
  space.x = voidX * width;
  space.rx = max(1, width * lerp(VOID_WIDTH_FAR, VOID_WIDTH_NEAR, n) / 2 * breath);
  space.ry = max(1, height * lerp(VOID_HEIGHT_FAR, VOID_HEIGHT_NEAR, n) * breath);
}
function personPoint(u, v) {
  v = constrain(v, 0, 1);
  const um = Math.pow(Math.max(0, 1 - Math.pow(v, VOID_SHAPE)), 1 / VOID_SHAPE);
  return [space.x + constrain(u, -1, 1) * um * space.rx, height - v * space.ry];
}
function personNear(x, y) {
  const v = constrain((height - y) / space.ry, 0, 0.97);
  return personPoint((x - space.x) / (space.rx * Math.pow(Math.max(1e-3, 1 - Math.pow(v, VOID_SHAPE)), 1 / VOID_SHAPE)), v);
}

function makeAttackers() {
  for (let i = 0; i < ATTACKERS; i++) attackers.push({
    x: random(width), y: random(-0.2, 0.3) * height, vx: 0, vy: 0, st: random(stamps), sz: random(ATTACK_SIZE[0], ATTACK_SIZE[1]),
    mode: 0, t: 0, hold: 0.5, tu: random(-1, 1), tv: random(0.05, 1), seed: random(1000), a: 0, rot: random(TWO_PI),
  });
}
function drawAttack() {
  blendMode(ADD);
  if (attack > 0.01 && ATTACK_GLOW > 0) {
    const g = 0.7 + 0.3 * Math.sin(T * 5 + Math.sin(T * 1.7) * 2);
    const r = Math.max(space.rx, space.ry * 0.5) * 1.6;
    resetMatrix();
    setAlpha(null, attack * ATTACK_GLOW * g);
    image(haloImg, space.x - r, height - space.ry * 0.55 - r, r * 2, r * 2);
    calls++;
  }
  const n = Math.max(0, (attack - ATTACK_SHOW) / (1 - ATTACK_SHOW)) * ATTACKERS;
  const show = ease(constrain((attack - ATTACK_SHOW) / 0.25, 0, 1));
  const cy = height - space.ry * 0.5;
  for (let i = 0; i < attackers.length; i++) {
    const A = attackers[i], on = i < n;
    A.a = lerp(A.a, on ? 1 : 0, on ? 0.04 : 0.08);
    if (!on && A.a < 0.02) {
      const a = random(TWO_PI); A.x = space.x + cos(a) * width; A.y = cy + sin(a) * height * 0.6; A.vx = A.vy = 0; A.mode = 0; A.t = 0;
      continue;
    }
    A.t += DT;
    const sp = ATTACK_SPEED * width * (0.6 + 0.8 * wild) * (0.7 + 0.6 * (A.seed % 1));
    if (A.mode === 0 && on) {
      const [tx, ty] = personPoint(A.tu, A.tv), dx = tx - A.x, dy = ty - A.y, D = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, 5 * DT);
      A.vx += (dx / D * sp - A.vx) * k; A.vy += (dy / D * sp - A.vy) * k;
      if (D < width * 0.03 || A.t > 2.5) {
        if (SPARK > 0 && sparks.length < 60) sparks.push({ x: A.x, y: A.y, t: 0, s: random(0.6, 1.3) });
        const a = Math.atan2(A.y - cy, A.x - space.x) + random(-0.9, 0.9);
        A.vx = cos(a) * sp * 0.9; A.vy = sin(a) * sp * 0.9;
        A.mode = 1; A.t = 0; A.hold = random(0.25, 0.9);
      }
    } else {
      const k = Math.exp(-2.2 * DT); A.vx *= k; A.vy *= k;
      if (A.t > A.hold) { A.mode = 0; A.t = 0; A.tu = random(-1, 1); A.tv = random(0.05, 1); }
    }
    const j = width * 0.004 * (1 + wild * 2);
    A.x += A.vx * DT + j * wob(A.seed, T * 9); A.y += A.vy * DT + j * wob(A.seed + 4, T * 9);
    const speed = Math.hypot(A.vx, A.vy), ang = Math.atan2(A.vy, A.vx);
    A.rot += DT * (2 + speed / width * 6) * (A.seed % 2 < 1 ? 1 : -1);
    const al = A.a * show * level * SMALL_LEVEL * (0.8 + 0.4 * (A.mode === 0 ? 1 : 0)) * (1 - echoAmt * 0.75);
    const tl = Math.min(width * 0.12, speed * 0.07);
    if (tl > 4) {
      strokeVis(null, 1, 0, 0, A.x, A.y, ang + PI, tl, LONG_SPRITES[i % LONG_SPRITES.length], 1, al * 0.5 * BRIGHTNESS / 255 * 1.5, width / 446 * 2);
    }
    const st = A.st;
    stamp(st.ALL, st, { cx: A.x, cy: A.y, flip: 1 }, A.rot, A.sz * (1 + 0.25 * Math.sin(T * 8 + A.seed)), al);
    halo({ cx: A.x, cy: A.y, rs: A.seed, stamp: st }, A.sz, al * 0.4);
  }
  resetMatrix();
  for (let i = sparks.length - 1; i >= 0; i--) {
    const S = sparks[i]; S.t += DT;
    if (S.t > 0.35) { sparks.splice(i, 1); continue; }
    const r = width * 0.035 * S.s * (0.4 + S.t * 3);
    setAlpha(null, SPARK * (1 - S.t / 0.35));
    image(glow, S.x - r, S.y - r, r * 2, r * 2);
    calls++;
  }
}

function updateInvert() {
  const p = INVERT ? ease(constrain((poster.posNormal.y - INVERT_FROM) / (1 - INVERT_FROM), 0, 1)) * (1 - stand) : 0;
  invAmt = lerp(invAmt, p, 0.05);
  if (SOFT) {
    let target = 0;
    if (!standOn && invAmt >= SOS_FROM) {
      const cycle = SOFT_FADE + SOFT_HOLD + SOFT_FADE + SOFT_NORMAL;
      let t = softT % cycle;
      if (t < SOFT_FADE) target = ease(t / SOFT_FADE);
      else if ((t -= SOFT_FADE) < SOFT_HOLD) target = 1;
      else if ((t -= SOFT_HOLD) < SOFT_FADE) target = 1 - ease(t / SOFT_FADE);
      else target = 0;
      softT += DT;
    } else softT = 0;
    const step = 1.5 * DT / SOFT_FADE;
    invV += constrain(target - invV, -step, step);
    inv = invV > 0.5;
    return;
  }
  if (SOS) {
    if (standOn || invAmt < SOS_FROM) { inv = false; sosT = 0; return; }
    const unit = Math.max(SOS_UNIT, FLICKER_MIN);
    let total = 0;
    for (const u of SOS_PATTERN) total += u;
    let t = (sosT / unit) % total, i = 0;
    while (t >= SOS_PATTERN[i]) { t -= SOS_PATTERN[i]; i++; }
    inv = i % 2 === 0;
    sosT += DT;
    return;
  }
  if (invAmt < 0.02) { inv = false; return; }
  if (T >= invNext) {
    const want = random() < invAmt * INVERT_MAX;
    if (want !== inv) inv = want;
    invNext = T + random(FLICKER_MIN, FLICKER_MIN * (3.5 - 2.5 * invAmt));
  }
}

function echoTarget() {
  return ECHO ? wild * ECHO_WILD * (1 - calm) : 0;
}
function drawEcho() {
  echoAmt = lerp(echoAmt, echoTarget(), 0.05);
  if (echoAmt < 0.01 || !fbValid) return;
  const f = DT * 60;
  const zoom = 1 + ECHO_ZOOM * f;
  const rot = wild * 0.004 * wob(3, T * 0.5) * f;
  const cx = space.x, cy = height - space.ry * 0.5;
  resetMatrix();
  translate(cx, cy); rotate(rot); scale(zoom, zoom); translate(-cx, -cy);
  blendMode(BLEND);
  setAlpha(null, Math.pow(echoAmt, f));
  image(fb, 0, 0, width, height);
  resetMatrix();
  setAlpha(null, 1);
  calls++;
}
function keepEcho() {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  if (echoTarget() < 0.005 && echoAmt < 0.01) { fbValid = false; return; }
  if (!fb || fb.canvas.width !== W || fb.canvas.height !== H) {
    if (fb) fb.remove();
    fb = createGraphics(width, height);
    if (fb.pixelDensity() !== PD) fb.pixelDensity(PD);
  }
  fb.resetMatrix();
  fb.blendMode(REPLACE);
  fb.drawingContext.drawImage(ctx.canvas, 0, 0, width, height);
  fbValid = true;
}

function readPerson() {
  const nx = poster.posNormal.x, ny = poster.posNormal.y;
  if (Number.isFinite(nx) && Number.isFinite(ny)) {
    if (Math.hypot(nx - prevX, ny - prevY) > STILL_MOVE) { lastMove = millis(); prevX = nx; prevY = ny; }
  }
  stillFor = millis() - lastMove;
  let camX = MIRROR_X ? 1 - poster.posNormal.x : poster.posNormal.x;
  person.x = lerp(person.x, camX, SMOOTHING);
  person.near = lerp(person.near, constrain(map(poster.posNormal.y, 0.15, 0.9, 0, 1), 0, 1), SMOOTHING * 0.7);
}

function browserName() {
  const u = navigator.userAgent;
  return /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'anderer';
}
function drawHud() {
  resetMatrix();
  const lines = [
    `${fpsSmooth.toFixed(0)} fps   ${calls} image()   ${jsMs.toFixed(1)} ms Code/Frame   ${liveCount} 3D-Haare`,
    `Canvas ${width}×${height}  pixelDensity ${PD}  (Bildschirm ${displayDensity()})  ${browserName()}  Start ${bakeMs.toFixed(0)} ms`,
    `nah ${person.near.toFixed(2)}  unruhe ${wild.toFixed(2)}  stille ${calm.toFixed(2)}  standbild ${stand.toFixed(2)}  unschärfe ${DOF ? 'an' : 'aus'}  still ${(stillFor / 1000).toFixed(0)} s`,
    `angriff ${attack.toFixed(2)}  invert ${invAmt.toFixed(2)}${INVERT ? '' : ' aus'}  echo ${echoAmt.toFixed(2)}  Haare frei ${seeds.length}  Person ${(space.ry / height * SCREEN_H_M + SCREEN_BOTTOM_M).toFixed(2)} m`,
  ];
  const fs = max(11, width / 70), top = 40;
  blendMode(BLEND);
  setAlpha(null, 1);
  noStroke();
  fill(0, 0, 0, 0.7 * 255);
  rect(0, top, width, fs * 1.35 * lines.length + 8);
  fill(255, 80, 80);
  textFont('monospace');
  textSize(fs);
  textAlign(LEFT, BASELINE);
  lines.forEach((l, i) => text(l, 8, top + fs * 1.3 * (i + 1)));
  stroke(255, 0, 0, 0.5 * 255);
  strokeWeight(1);
  noFill();
  beginShape();
  for (let i = 0; i <= 60; i++) {
    let t = i / 60 * PI, c = cos(t), s2 = sin(t);
    vertex(space.x + Math.sign(c) * pow(abs(c), 2 / VOID_SHAPE) * space.rx, height - pow(s2, 2 / VOID_SHAPE) * space.ry);
  }
  endShape();
}