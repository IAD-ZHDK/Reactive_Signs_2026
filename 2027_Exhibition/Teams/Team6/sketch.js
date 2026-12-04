// =====================================================================
// I CONTAIN MULTITUDES  -  v6.1  "LIVE / ZOOM"  (RealSense via the poster library)
//
// CHANGES IN v6.1
//   - Floorplan y is flipped (camera placement): CFG.map.nearIsY0 = false.
//   - Scale is reversed: walking closer = zooming in the microscope.
//     Close = few LARGE cells on the dark (darkfield) background,
//     far = many SMALL cells on white. Line weight, wobble and warp follow
//     the zoom, so large cells also get heavier, slower contours.
// p5.js 1.x + the Reactive Signs poster library (createPosterCanvas, poster.*).
// Still runs standalone in the p5 editor (480 x 1200, mouse = visitor).
//
// NO CONTROLS: the person in the room is the only input. No keys, no toggles.
//   Presence, position and movement come from the RealSense via the poster
//   library. When nobody is tracked, the work runs its own idle state.
//   Everything else is set once in CFG below.
// STRICTLY BLACK & WHITE: every output pixel is pure black or pure white.
//
// ONE SYSTEM, FOUR RULES
//   1  FLOW      every cell rides one curl-noise flow field. Its frequency,
//                tempo and coupling slide from HARMONY (slow, wide, laminar,
//                plus a gentle streaming gyre) to CHAOS (fast, fine, turbulent,
//                plus heavy-tailed kicks).
//   2  SCALE     cell size is set by proximity, and the population follows it
//                through real division and fusion (with hysteresis):
//                close = few large cells (zoomed in, macro), far = many small
//                ones (zoomed out, micro). Approach and the cells first swell,
//                then fuse.
//   3  INVASION  the visitor is an outside force that enters the screen from
//                the bottom edge as they approach. It pushes, stains (inks) and
//                thickens the membranes it touches, and floods the field with
//                darkness. Cells are XOR-ed against that darkness, so closer =
//                darkfield microscope: white cells in black. 
//   4  BOUNDARY  the screen edge is a living wall. Cells that press against it
//                for long enough are absorbed into edge tissue. The tissue
//                creeps along the perimeter and, where it gathers, buds new
//                cells back in: born inked, with a mutated nucleus.
//   The past frame is advected by the same flow (smooth drag in harmony,
//   torn horizontal streaks in chaos), so motion leaves a texture.
//
// FLOORPLAN MAPPING (see CFG.map, all in one place)
//   tracked y   close to the screen = INVASION (zoomed in: large cells, dark)
//               far                 = OBSERVATION (zoomed out: small cells, white)
//               (mouse test: the BOTTOM edge of the canvas = at the screen)
//   tracked x   left = HARMONY, right = CHAOS
//   movement    erratic movement (high acceleration) adds chaos, smooth
//               movement takes a little away. Position stays the main driver.
//   corners     emerge from the combination; nothing switches between modes.
//
// RUNTIME
//   poster.posNormal.x/.y (0..1), poster.position as fallback, mouse only when
//   the poster library is missing, optional poster.depth (0 far..1 near),
//   createPosterCanvas() if present. Shader on a small WEBGL buffer, ping-pong
//   for the previous frame, blitted up with nearest-neighbour scaling.
//
// ON-SITE SETUP (set CFG.hud = true, check, then set it back to false)
//   1  Walk towards the screen: "near" and "prox" must RISE. If not, flip
//      CFG.map.nearIsY0.
//   2  Walk to your left as you face the screen: "chaos" must FALL. If not,
//      flip CFG.map.flipX.
//   3  Walk the whole tracked area and note the lowest / highest posNormal
//      values in the HUD. Put them into CFG.map.roomX / roomY.
//   4  Stand still for 15 s: the HUD should keep saying "visitor". If it drops
//      to idle, lower CFG.track.moveEps. Leave: it should go idle after
//      leaveSeconds. If it never does, raise moveEps a little.
// =====================================================================

// ---------------------------------------------------------------------
// CONFIG: everything you will probably want to tweak
// ---------------------------------------------------------------------
const CFG = {
  seed: 1907,                 // seeded randomness: the same seed = the same opening state

  // --- FLOORPLAN MAPPING + CALIBRATION ------------------------------
  // With the camera in its final position, poster.posNormal reads:
  //   x: 0 = visitor's left (harmony) .. 1 = right (chaos)
  //   y: 1 = at the screen (invasion) .. 0 = far away (observation)
  // Check on site with the HUD: walk up to the screen and watch "prox"
  // rise. If it falls, set nearIsY0 back to true. If left/right are
  // swapped, set flipX to true.
  map: {
    nearIsY0: false,          // false: posNormal.y = 1 is closest to the screen (flipped camera)
    flipX: false,             // true: mirror the horizontal axis (camera faces the room)
    roomX: [0.06, 0.94],      // posNormal.x range that really occurs -> stretched to 0..1
    roomY: [0.06, 0.94],      // posNormal.y range that really occurs -> stretched to 0..1
    observeEdge: 0.18,        // proximity stays 0 in the back of the room (observation zone)
    invadeEdge: 0.92,         // proximity reaches 1 here (right in front of the screen)
    sideDeadZone: 0.10,       // neutral band around the centre line (x), no side bias
    usePosterDepth: true,     // if poster.depth exists (0 far .. 1 near), it overrides y
    intruderX: 0.92,          // how much of the screen width the visitor's x spans
    intruderFarY: 0.62,       // intruder y when far (fraction of height from centre; >0.5 = below the screen)
    intruderNearY: -0.10      // intruder y when right at the screen
  },

  // --- TRACKING / SENSING ---------------------------------------------
  track: {
    minCutoff: 0.9,           // One Euro filter: lower = calmer when slow (kills RealSense jitter)
    beta: 4.0,                // One Euro filter: higher = less lag when fast
    dCutoff: 1.0,
    moveEps: 0.004,           // room units / s that count as "alive". Tiny on purpose: a real person
                              // always jitters; a lost track (frozen value / held mouse) does not
    leaveSeconds: 10,         // frozen for this long = nobody there (poster lib has no presence flag)
    enterSeconds: 0.4,        // must be detected this long before the field reacts
    jumpDist: 0.22,           // room units in ONE frame = a jump (re-acquired / group centre): snap, no shock
    validMargin: 0.15,        // readings further than this outside 0..1 = tracking lost
    zeroIsLost: true,         // treat an exact (0, 0) reading as "no person" (common default value)
    presenceIn: 0.9,          // fade-in speed of the visitor's influence (per s)
    presenceOut: 0.35,        // fade-out speed when they leave (slow = cells calm down gradually)
    proxRate: 1.4,            // how fast proximity follows (per s)
    chaosRate: 1.2,           // how fast the harmony/chaos balance follows (per s)
    erraticLow: 0.9,          // acceleration (room units / s^2) below this = smooth
    erraticHigh: 5.5,         // ... above this = fully erratic
    erraticAttack: 3.5,
    erraticDecay: 0.6,
    erraticToChaos: 0.45,     // how strongly movement quality shifts the balance
    erraticNeutral: 0.3,      // movement quality that changes nothing
    speedFull: 0.9            // room units / s that count as full energy
  },

  // --- IDLE (nobody tracked) -------------------------------------------
  idle: {
    prox: 0.04,               // observation: zoomed out (many small cells)
    proxBreath: 0.05,         // slow breathing of the scale
    chaos: 0.38,              // slightly towards harmony
    chaosWander: 0.22,        // slow drift between the sides
    period: 70                // seconds for one idle wander cycle
  },

  // --- CELLS --------------------------------------------------------------
  cells: {
    macroR: 0.17,             // cell radius when CLOSE: zoomed in (fraction of the screen width)
    microR: 0.05,             // cell radius when FAR: zoomed out
    coverage: 0.26,           // fraction of the screen covered by cells -> target count
    minCells: 5,
    maxCells: 64,             // hard cap (shader array size follows this)
    sizeVar: 0.28,            // individual size variation
    gap: 1.12,                // resting distance (x sum of radii). >1 = membranes keep a gap
    growRate: 0.7,            // how fast radii follow their target (per s)
    hysteresis: 0.16,         // population band before dividing / fusing (prevents flicker)
    divideRate: 0.30,         // divisions per cell per second when the population must grow
    fuseRate: 0.22,           // fusions per cell per second when it must shrink
    churnHarmony: 11,         // seconds between spontaneous fusions at a stable population
    churnChaos: 3.5,
    mutation: 0.3,            // chance a daughter / bud gets the other nucleus type
    inkDecay: 0.05,           // how fast stain fades (per s)
    stretch: 0.55             // elongation along the motion
  },

  // --- FLOW FIELD ---------------------------------------------------------
  flow: {
    freqHarmony: 0.9,         // features per screen width
    freqChaos: 3.4,
    timeHarmony: 0.025,       // how fast the field itself changes
    timeChaos: 0.32,
    speedHarmony: 0.07,       // screen widths / s
    speedChaos: 0.30,
    coupleHarmony: 1.6,       // how tightly cells ride the field (per s)
    coupleChaos: 3.5,
    gyre: 0.06,               // streaming around the tall screen (harmony only), widths / s
    align: 1.8,               // neighbours match velocity (harmony only)
    energyBoost: 0.6,         // visitor speed makes the flow faster
    maxSpeedHarmony: 0.35,    // speed caps, widths / s
    maxSpeedChaos: 1.3
  },

  // --- CHAOS --------------------------------------------------------------
  chaos: {
    kickRate: 1.1,            // impulses per cell per second at full chaos
    kick: 0.55,               // impulse size (widths / s), heavy-tailed
    asym: 0.7                 // divisions become uneven
  },

  // --- VISITOR AS OUTSIDE FORCE ---------------------------------------------
  visitor: {
    radiusFar: 0.30,          // influence radius (widths)
    radiusNear: 0.44,
    push: 1.8,                // radial push (widths / s^2)
    swirl: 1.6,               // flow-around in harmony (widths / s^2)
    wake: 1.4,                // cells dragged along with the visitor's movement
    follow: 0.2,              // cells drift towards the visitor's column (harmony)
    stain: 0.9,               // ink stain per second at the centre of the force
    thicken: 1.5,             // membranes thicken near the intruder (resistance)
    darkStart: 0.16,          // proximity where the darkfield begins to flood in
    dark: 1.3                 // darkfield strength at full proximity
  },

  // --- BOUNDARY TISSUE ------------------------------------------------------
  wall: {
    nodes: 48,                // tissue samples around the perimeter
    contactAt: 0.92,          // a cell is "touching" when its edge distance < r * this
    keepOut: 0.5,             // soft wall: cell centres stay this many radii inside
    absorbHarmony: 7.0,       // seconds of contact before a cell is absorbed
    absorbChaos: 2.5,
    absorbRate: 1.4,          // how fast an absorbed cell drains into the wall (per s)
    diffuseHarmony: 0.35,     // tissue creeping along the edge (per s)
    diffuseChaos: 0.1,
    decay: 0.07,              // tissue slowly dissolves (per s)
    scale: 0.45,              // tissue thickness per absorbed area
    maxThick: 0.22,           // thickest tissue (widths)
    budSize: 0.8,             // bud radius (x current cell radius)
    budAt: 1.0,               // tissue must hold this many buds' worth to bud
    budCooldown: 4,           // seconds per node between buds
    startTissue: 0.6          // initial tissue mounds (x cell radius)
  },

  // --- LOOK -------------------------------------------------------------------
  look: {
    paperWhite: true,         // true = black ink on white; false = inverted
    gridTarget: 160,          // dither pixels across the width (lower = chunkier)
    lineMacro: 1.25,          // membrane half-width in dither pixels, zoomed in (close)
    lineMicro: 0.62,          // ... zoomed out (far)
    warpMacro: 0.030,         // organic wobble of the whole field (widths), zoomed in (close)
    warpMicro: 0.012,
    wobble: 0.10,             // contour irregularity (x cell radius), harmony
    wobbleChaos: 0.24,        //  ... chaos
    fringe: 0.55,             // torn membranes at full chaos
    smoothJoin: 0.14,         // smooth union between cells (x cell radius)
    trailHarmony: 0.16,       // share of pixels kept from the advected previous frame
    trailChaos: 0.46,
    streak: 3.0,              // horizontal shear of the trails at full chaos (dither px)
    blockGlitch: 0.35,        // macroblock stutter on erratic jolts (macro + chaos only)
    trails: true              // frame feedback (drag, streaks, stutter) on / off
  },

  hud: false                  // setup readout. true only while calibrating on site
};

// ---------------------------------------------------------------------
// SHADER  (runs on the small buffer = chunky 1-bit pixels)
//   1 domain warp   2 cell + wall distance field (smooth union)
//   3 membrane, inner membrane, ink, scratches, nucleus, granules
//   4 XOR with the darkfield   5 advected feedback   6 block stutter
// ---------------------------------------------------------------------
const MAXC = CFG.cells.maxCells;
const MAXW = CFG.wall.nodes;

const VERT = `
precision highp float;
attribute vec3 aPosition;
attribute vec2 aTexCoord;
uniform mat4 uProjectionMatrix;
uniform mat4 uModelViewMatrix;
varying vec2 vTexCoord;
void main() {
  vTexCoord = aTexCoord;
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}
`;

const FRAG = `
precision highp float;
#define MAXC ${MAXC}

uniform vec4 uC[MAXC];      // cell: x, y, radius, ink + 2*style
uniform vec4 uE[MAXC];      // cell: axis x, axis y, stretch, nucleus phase
uniform float uCount;
uniform sampler2D uWallTex; // tissue thickness along the perimeter (1 row, clockwise from top-left)
uniform float uWallMax;
uniform sampler2D uPrev;
uniform vec2 uRes;
uniform vec2 uCanvas;
uniform float uPix;
uniform float uTime;
uniform float uFrame;
uniform float uPaper;
uniform float uProx;
uniform float uChaos;
uniform float uDark;
uniform vec4 uI;            // intruder: x, y, radius, presence
uniform float uLineW;
uniform float uThick;
uniform float uKCell;
uniform float uKWall;
uniform float uWarp;
uniform float uWarpF;
uniform float uWob;
uniform float uWobF;
uniform float uFringe;
uniform float uInner;
uniform float uGrain;
uniform float uKeep;
uniform float uSeg;
uniform float uAdvect;
uniform float uStreak;
uniform float uBlock;

varying vec2 vTexCoord;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  return 0.5 * vnoise(p) + 0.25 * vnoise(p * 2.03 + 7.1) + 0.125 * vnoise(p * 4.1 + 3.7);
}
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

void main() {
  vec2 cell = floor(vTexCoord * uRes);
  vec2 uv = (cell + 0.5) / uRes;
  vec2 p = (uv - 0.5) * uCanvas;

  // 1. organic domain warp: big and slow when far, fine when close
  vec2 wp = p * uWarpF + vec2(uTime * 0.07, -uTime * 0.05);
  vec2 q = p + (vec2(fbm(wp), fbm(wp + vec2(41.3, 17.9))) - 0.4375) * 2.0 * uWarp;

  // 2a. cells: elongated discs, smooth union, remember the nearest one
  float d = 1.0e5, best = 1.0e5;
  vec4 nc = vec4(0.0), ne = vec4(1.0, 0.0, 0.0, 0.0);
  for (int i = 0; i < MAXC; i++) {
    if (float(i) >= uCount) break;
    vec4 c = uC[i];
    vec2 dv = q - c.xy;
    float reach = c.z * 2.2 + uKCell * 2.0 + 12.0;
    if (dot(dv, dv) > reach * reach) continue;
    vec4 e = uE[i];
    vec2 ld = vec2(dot(dv, e.xy) / (1.0 + e.z), dot(dv, vec2(-e.y, e.x)) * (1.0 + 0.5 * e.z));
    float di = length(ld) - c.z;
    if (di < best) { best = di; nc = c; ne = e; }
    d = smin(d, di, uKCell);
  }
  // 2b. wall tissue: a band along the screen edge whose thickness creeps and bulges
  vec2 hc = uCanvas * 0.5;
  float el = p.x + hc.x, er = hc.x - p.x, et = p.y + hc.y, eb = hc.y - p.y;
  float eg = min(min(el, er), min(et, eb));
  float sp;
  if (eg == et) sp = el;
  else if (eg == er) sp = 2.0 * hc.x + et;
  else if (eg == eb) sp = 2.0 * hc.x + 2.0 * hc.y + er;
  else sp = 4.0 * hc.x + 2.0 * hc.y + eb;
  float th = texture2D(uWallTex, vec2(sp / (4.0 * (hc.x + hc.y)), 0.5)).r * uWallMax;
  float dw = th > uPix ? eg - th : 1.0e5;
  // 2c. irregular contours (continuous in space, so merges stay seamless)
  float wob = (vnoise(q * uWobF + vec2(uTime * 0.11, uTime * 0.07) * (1.0 + 4.0 * uChaos)) - 0.5) * 2.0 * uWob;
  float dc = d + wob;
  float dwl = dw + wob * 1.4;
  float D = smin(dc, dwl, uKWall * 0.6);            // cells melt into the wall where they touch

  // 3a. membrane: thick near the intruder (resistance), torn in chaos
  vec2 toI = q - uI.xy;
  float lw = uLineW * (1.0 + uThick * uI.w * exp(-dot(toI, toI) / (uI.z * uI.z)));
  lw *= 1.0 + uFringe * (vnoise(q / (uPix * 2.6) + vec2(0.0, uTime * 1.7)) - 0.5) * 2.0;
  float memb = step(abs(D), lw);
  // 3b. inner membrane: dotted when far, solid when close (micro = intricate)
  float inner = step(abs(D + uLineW * 3.4), uLineW * 0.6) * step(bayer8(cell), uInner);

  // 3c. ink: a stained cell fills from its centre outwards, scratched like a print
  float style = step(1.5, nc.w);
  float inkV = nc.w - 2.0 * style;
  float inside = step(D, 0.0);
  float inCell = inside * step(dc, dwl);
  float fill = inCell * step(dc, -(1.0 - inkV) * nc.z * 1.05 + uPix * 0.5);
  fill = max(fill, inside * (1.0 - inCell));         // the wall tissue is solid ink
  float sa = uChaos * sin(ne.w * 1.3) * 1.4;          // scratch direction: level in harmony, tumbling in chaos
  vec2 rq = vec2(cos(sa) * q.x + sin(sa) * q.y, -sin(sa) * q.x + cos(sa) * q.y);
  float st = vnoise(vec2(rq.x / (uPix * 22.0), rq.y / (uPix * 1.15)) + 17.0) * (0.55 + 0.9 * vnoise(q / (uPix * 9.0) + 5.0));
  fill *= 1.0 - step(0.70, st);

  // 3d. nucleus: solid dot or eye (ring + dot); inverts inside ink
  vec2 np = nc.xy + vec2(cos(ne.w), sin(ne.w)) * nc.z * 0.30;
  float dn = length(q - np);
  float nr = nc.z * 0.2;
  float nuc = style < 0.5 ? step(dn, nr) : max(step(abs(dn - nr * 1.9), max(uLineW * 0.8, uPix * 0.55)), step(dn, nr * 0.75));
  nuc *= inCell;
  float inkC = abs(fill - nuc);

  // 3e. cytoplasm granules: sparse when far, intricate when close
  float gr = inCell * (1.0 - fill) * step(uGrain, vnoise(q / (uPix * 1.4) + ne.w * 2.0));

  float cellInk = max(max(memb, inner * inCell), max(inkC, gr));

  // 4. darkfield: the outside force floods the medium from where the visitor is
  vec2 dI = toI * vec2(1.0, 0.65);
  float dk = uDark - 0.55 * length(dI) / uCanvas.y + 0.45 * (fbm(p * uWarpF * 0.6 + vec2(0.0, uTime * 0.03)) - 0.4375);
  float bg = step(0.35, dk + (bayer8(cell) - 0.5) * 0.05);
  float ink = abs(cellInk - bg);                      // XOR: white cells in black when close

  // 5. feedback: the previous frame, advected by the flow (drag) and sheared (streaks)
  float a = fbm(p * uWarpF * 0.8 + vec2(uTime * 0.04, 0.0)) * 12.566;
  vec2 adv = vec2(cos(a), sin(a)) * uAdvect;
  float rowH = 1.0 + floor(uChaos * 2.5);
  adv.x += (hash(vec2(floor(cell.y / rowH), floor(uTime * 10.0))) - 0.5) * 2.0 * uStreak;
  float seg = floor(cell.x / max(1.0, uSeg));
  float keep = step(hash(vec2(seg, cell.y) + fract(uFrame * 0.1373) * 97.0), uKeep);
  if (keep > 0.5) {
    float pv = texture2D(uPrev, uv - adv / uCanvas).r;
    ink = step(0.5, uPaper > 0.5 ? 1.0 - pv : pv);   // re-binarise (texture filtering)
  }

  // 6. block stutter: stale macroblocks on erratic jolts (macro chaos corner)
  if (uBlock > 0.001) {
    float stepT = floor(uTime * 12.0);
    vec2 bsz = vec2(floor(4.0 + hash(vec2(stepT, 1.0)) * 14.0), floor(2.0 + hash(vec2(stepT, 2.0)) * 10.0));
    vec2 bid = floor(cell / bsz);
    if (hash(bid + stepT * vec2(7.3, 3.1)) < uBlock) {
      vec2 sc = cell + vec2(floor((hash(bid + 5.0) - 0.5) * 16.0), floor((hash(bid + 9.0) - 0.5) * 6.0));
      float pv2 = texture2D(uPrev, (sc + 0.5) / uRes).r;
      ink = step(0.5, uPaper > 0.5 ? 1.0 - pv2 : pv2);
    }
  }

  float col = uPaper > 0.5 ? 1.0 - ink : ink;
  gl_FragColor = vec4(vec3(col), 1.0);
}
`;

// ---------------------------------------------------------------------
// HELPERS / STATE
// ---------------------------------------------------------------------
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const ease = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, rate * dt);

const LIVE = 0, FUSING = 1, WALLING = 2;

const cData = new Float32Array(MAXC * 4), eData = new Float32Array(MAXC * 4);
let wallTex = null;   // 1-row graphics holding the tissue thickness
let cCount = 0, wCount = 0;

let pgs = [null, null], shs = [null, null], lastIdx = -1;
let gs = 3, gw = 0, gh = 0, WW = 0, HH = 0, minDim = 0, lastW = 0, lastH = 0;

let cells = [], wall = [];
let simTime = 0, frameNo = 0, eventBudget = 0, churnTimer = 5;
let hudEl = null, mouseSeen = false;
const seed = CFG.seed;


// S = the whole interaction state. Everything visual is derived from these.
const S = {
  prox: 0, chaos: CFG.idle.chaos, presence: 0, energy: 0, erratic: 0, jolt: 0,
  rBase: 0, target: 0, gyreDir: 1,
  ix: 0, iy: 0, ivx: 0, ivy: 0, iR: 0
};

// raw + filtered visitor in room units (0..1)
const V = {
  init: false, rx: 0.5, ry: 1, x: 0.5, y: 1, vx: 0, vy: 0, pvx: 0, pvy: 0,
  rawX: 0, rawY: 0, src: '-', snap: true,
  detected: false, lastMove: -99, seenFor: 0, present: false,
  proxT: 0, chaosT: 0.5, fx: null, fy: null
};

// One Euro filter: adaptive smoothing (steady when slow, responsive when fast)
function OneEuro(minCutoff, beta, dCutoff) {
  this.minCutoff = minCutoff; this.beta = beta; this.dCutoff = dCutoff;
  this.x = null; this.dx = 0;
}
OneEuro.prototype.alpha = function (cutoff, dt) { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); };
OneEuro.prototype.filter = function (v, dt) {
  if (this.x === null) { this.x = v; return v; }
  const dv = (v - this.x) / dt;
  this.dx += (dv - this.dx) * this.alpha(this.dCutoff, dt);
  const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
  this.x += (v - this.x) * this.alpha(cutoff, dt);
  return this.x;
};

// ---------------------------------------------------------------------
// SETUP / DRAW
// ---------------------------------------------------------------------
function setup() {
  if (typeof createPosterCanvas === 'function') createPosterCanvas();
  else { createCanvas(480, 1200); pixelDensity(1); }
  noSmooth();
  buildGrid();
  resetWorld();

  if (!CFG.hud) return;                             // museum: no overlay at all
  hudEl = createDiv('');
  hudEl.style('position', 'fixed');
  hudEl.style('left', '8px');
  hudEl.style('top', '8px');
  hudEl.style('font', '11px/1.35 monospace');
  hudEl.style('pointer-events', 'none');
  hudEl.style('white-space', 'pre');
}

function draw() {
  if (width !== lastW || height !== lastH) { buildGrid(); resetWorld(); }
  const dt = Math.min(deltaTime / 1000, 0.05) || 0.016;
  frameNo++;

  updateVisitor(dt);
  updateState(dt);
  simTime += dt * mix(0.8, 1.35, S.chaos);   // the medium's clock: slower in harmony
  updateCells(dt);
  updateWall(dt);
  regulatePopulation(dt);
  pack();
  renderShader();
  blit();

  if (frameCount % 6 === 0) updateHud();
}

function buildGrid() {
  minDim = Math.min(width, height);
  gs = Math.max(2, Math.round(minDim / CFG.look.gridTarget));
  gw = Math.ceil(width / gs);
  gh = Math.ceil(height / gs);
  WW = gw * gs; HH = gh * gs;
  for (let k = 0; k < 2; k++) {
    if (pgs[k]) pgs[k].remove();
    pgs[k] = createGraphics(gw, gh, WEBGL);
    pgs[k].pixelDensity(1);
    pgs[k].noStroke();
    shs[k] = pgs[k].createShader(VERT, FRAG);
  }
  if (wallTex) wallTex.remove();
  wallTex = createGraphics(MAXW, 1);
  wallTex.pixelDensity(1);
  lastIdx = -1;
  lastW = width; lastH = height;
}

function resetWorld() {
  randomSeed(seed); noiseSeed(seed);
  cells = []; wall = [];
  S.prox = CFG.idle.prox; S.chaos = CFG.idle.chaos; S.presence = 0;
  S.rBase = radiusFor(S.prox); S.target = targetCount(S.rBase);
  const n = Math.round(S.target);
  for (let i = 0; i < n; i++) {
    const c = makeCell(random(-WW * 0.4, WW * 0.4), random(-HH * 0.42, HH * 0.42), S.rBase);
    c.ink = random() < 0.35 ? random(0.5, 1) : 0;
    cells.push(c);
  }
  for (let k = 0; k < 80; k++) separate(1.0);
  for (let i = 0; i < CFG.wall.nodes; i++) {
    const m = random() < 0.12 ? Math.pow(S.rBase * CFG.wall.startTissue * random(0.5, 1.3), 2) : 0;
    wall.push({ m, cool: random(2, 6) });
  }
  eventBudget = 0; churnTimer = 5;
}

// ---------------------------------------------------------------------
// SENSING: tracker -> room position (0..1) -> proximity, side, movement quality
// ---------------------------------------------------------------------
function readTracker() {
  // Returns { nx, ny, ok, lib } in raw posNormal space (0..1).
  // If your poster build ever exposes a "person detected" flag, AND it into ok
  // here; it is cleaner than the frozen-value heuristic in updateVisitor().
  const T = CFG.track;
  const P = (typeof poster !== 'undefined') ? poster : null;
  let nx = NaN, ny = NaN, src = '';
  if (P && P.posNormal) { nx = Number(P.posNormal.x); ny = Number(P.posNormal.y); src = 'poster.posNormal'; }
  if ((!isFinite(nx) || !isFinite(ny)) && P && P.position) {
    nx = Number(P.position.x) / width; ny = Number(P.position.y) / height; src = 'poster.position';
  }
  if (src) {
    // the library is running: validate what the camera hands us
    let ok = isFinite(nx) && isFinite(ny) &&
      nx >= -T.validMargin && nx <= 1 + T.validMargin &&
      ny >= -T.validMargin && ny <= 1 + T.validMargin;
    if (ok && T.zeroIsLost && nx === 0 && ny === 0) ok = false;
    V.src = ok ? src : src + ' (lost)';
    return { nx: ok ? nx : V.rawX, ny: ok ? ny : V.rawY, ok, lib: true };
  }
  // no poster library (plain p5 editor): the mouse is the visitor
  const inside = mouseSeen && mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  V.src = 'mouse (no poster lib)';
  return { nx: mouseX / width, ny: mouseY / height, ok: inside, lib: false };
}

function updateVisitor(dt) {
  const T = CFG.track, M = CFG.map, now = millis() / 1000;
  const r = readTracker();
  let nx = r.nx, ny = r.ny;

  if (r.ok) { V.rawX = nx; V.rawY = ny; }

  // calibrate: real range -> 0..1, orientation from the config
  let x = clamp01((nx - M.roomX[0]) / (M.roomX[1] - M.roomX[0]));
  let y = clamp01((ny - M.roomY[0]) / (M.roomY[1] - M.roomY[0]));
  if (M.flipX) x = 1 - x;
  const near = M.nearIsY0 ? 1 - y : y;          // 0 far .. 1 at the screen

  if (!V.init) { V.fx = new OneEuro(T.minCutoff, T.beta, T.dCutoff); V.fy = new OneEuro(T.minCutoff, T.beta, T.dCutoff); V.init = true; }

  // presence: valid reading + not frozen for leaveSeconds (+ seen for enterSeconds)
  if (r.ok) {
    const step = Math.hypot(x - V.rx, near - V.ry);
    const jumped = V.detected && step > T.jumpDist;   // re-acquired / second person -> group centre leapt
    if (!V.detected || jumped) {
      // snap: restart the filters at the new spot so the leap is not read as a violent movement
      V.fx.x = x; V.fx.dx = 0; V.fy.x = near; V.fy.dx = 0;
      V.x = x; V.y = near; V.vx = V.vy = V.pvx = V.pvy = 0;
      V.lastMove = now; V.snap = true;
    } else if (step / dt > T.moveEps) V.lastMove = now;
    V.detected = true;
    V.seenFor += dt;
  } else { V.detected = false; V.seenFor = 0; }
  V.rx = x; V.ry = near;
  const moving = now - V.lastMove < T.leaveSeconds;
  V.present = V.detected && moving && V.seenFor > T.enterSeconds;
  if (!V.detected) return;

  // smoothed position + velocity + acceleration
  const px = V.x, py = V.y;
  V.x = V.fx.filter(x, dt); V.y = V.fy.filter(near, dt);
  const vx = (V.x - px) / dt, vy = (V.y - py) / dt;
  V.vx += (vx - V.vx) * Math.min(1, dt * 12);
  V.vy += (vy - V.vy) * Math.min(1, dt * 12);
  const acc = Math.hypot(V.vx - V.pvx, V.vy - V.pvy) / dt;
  V.pvx = V.vx; V.pvy = V.vy;

  // movement quality: erratic = high acceleration, with attack / decay
  const eT = sstep(T.erraticLow, T.erraticHigh, acc);
  S.erratic = ease(S.erratic, eT, eT > S.erratic ? T.erraticAttack : T.erraticDecay, dt);
  if (acc > T.erraticHigh * 0.8) S.jolt = 1;                 // a jolt for the block stutter
  S.energy = ease(S.energy, clamp01(Math.hypot(V.vx, V.vy) / T.speedFull), 3, dt);

  // proximity: the observation zone is flat, the invasion zone saturates
  V.proxT = (M.usePosterDepth && r.lib && typeof poster.depth === 'number') ? clamp01(poster.depth)
    : sstep(M.observeEdge, M.invadeEdge, V.y);
  // side: centre band neutral, left = harmony (0), right = chaos (1)
  const side = (V.x - 0.5) * 2;
  const bias = 0.5 + 0.5 * (sstep(M.sideDeadZone, 1, side) - sstep(M.sideDeadZone, 1, -side));
  V.chaosT = clamp01(bias + T.erraticToChaos * (S.erratic - T.erraticNeutral));

  // harmony: the streaming direction follows the visitor's walking direction
  if (Math.abs(V.vx) > 0.15) S.gyreDir = ease(S.gyreDir, Math.sign(V.vx), 0.5, dt);
}

function updateState(dt) {
  const T = CFG.track, I = CFG.idle;
  S.presence = ease(S.presence, V.present ? 1 : 0, V.present ? T.presenceIn : T.presenceOut, dt);
  S.jolt = Math.max(0, S.jolt - dt * 3);
  if (!V.present) { S.energy = ease(S.energy, 0, 1, dt); S.erratic = ease(S.erratic, 0, 0.5, dt); }

  // idle: an autonomous slow wander, observation scale
  const ph = simTime / I.period * TWO_PI;
  const idleProx = I.prox + I.proxBreath * (0.5 + 0.5 * Math.sin(ph * 1.7));
  const idleChaos = clamp01(I.chaos + I.chaosWander * (noise(simTime / I.period * 3, 77) - 0.5) * 2);

  // targets blend continuously between idle and visitor, then ease (no snapping)
  const pT = mix(idleProx, V.proxT, S.presence);
  const cT = mix(idleChaos, V.chaosT, S.presence);
  S.prox = ease(S.prox, pT, T.proxRate, dt);
  S.chaos = ease(S.chaos, cT, T.chaosRate, dt);

  S.rBase = radiusFor(S.prox);
  S.target = targetCount(S.rBase);

  // intruder: the visitor's footprint on the screen. Rises from below the bottom edge as they approach.
  const M = CFG.map;
  const ix = (V.x - 0.5) * WW * M.intruderX;
  const iy = mix(M.intruderFarY, M.intruderNearY, S.prox) * HH;
  if (V.snap) { V.snap = false; }                     // after a jump: move the intruder, no wake shock
  else {
    S.ivx = ease(S.ivx, (ix - S.ix) / dt, 8, dt);
    S.ivy = ease(S.ivy, (iy - S.iy) / dt, 8, dt);
  }
  S.ix = ix; S.iy = iy;
  S.iR = minDim * mix(CFG.visitor.radiusFar, CFG.visitor.radiusNear, S.prox);
}

// ZOOM: closer = larger. Log interpolation = perceptually even growth from micro to macro.
function radiusFor(prox) { return minDim * CFG.cells.microR * Math.pow(CFG.cells.macroR / CFG.cells.microR, prox); }
function targetCount(r) {
  const C = CFG.cells;
  return Math.max(C.minCells, Math.min(C.maxCells, C.coverage * WW * HH / (Math.PI * r * r)));
}

// ---------------------------------------------------------------------
// CELLS
// ---------------------------------------------------------------------
function makeCell(x, y, r) {
  return {
    x, y, vx: 0, vy: 0, r, size: 1 + random(-1, 1) * CFG.cells.sizeVar,
    ink: 0, style: random() < 0.3 ? 1 : 0, nph: random(TWO_PI), nspin: random(0.6, 1.4) * (random() < 0.5 ? -1 : 1),
    ang: random(TWO_PI), stretch: 0, seed: random(1000), state: LIVE, tgt: null, contact: 0, age: 0, ax: 0, ay: 0
  };
}

function updateCells(dt) {
  const U = minDim, ch = S.chaos, F = CFG.flow, V2 = CFG.visitor, Wc = CFG.wall;
  const fF = mix(F.freqHarmony, F.freqChaos, ch) / U;
  const T = simTime * mix(F.timeHarmony, F.timeChaos, ch);
  const spd = U * mix(F.speedHarmony, F.speedChaos, ch) * (1 + S.energy * F.energyBoost);
  const couple = mix(F.coupleHarmony, F.coupleChaos, ch);
  const a = WW * 0.5, b = HH * 0.5, gyre = U * F.gyre * (1 - ch) * S.gyreDir / b;
  const maxSp = U * mix(F.maxSpeedHarmony, F.maxSpeedChaos, ch);
  const e = 0.012, harm = 1 - ch;

  // neighbour velocity (alignment in harmony = coherent, related motion)
  for (const c of cells) { c.ax = 0; c.ay = 0; c.nw = 0; }
  if (harm > 0.05) {
    for (let i = 0; i < cells.length; i++) {
      const p = cells[i]; if (p.state !== LIVE) continue;
      for (let j = i + 1; j < cells.length; j++) {
        const o = cells[j]; if (o.state !== LIVE) continue;
        const R = (p.r + o.r) * 2.2, dx = o.x - p.x, dy = o.y - p.y;
        if (dx * dx + dy * dy < R * R) { p.ax += o.vx; p.ay += o.vy; p.nw++; o.ax += p.vx; o.ay += p.vy; o.nw++; }
      }
    }
  }

  for (let i = cells.length - 1; i >= 0; i--) {
    const c = cells[i];
    c.age += dt;
    c.nph += dt * c.nspin * mix(0.18, 1.1, ch);

    if (c.state === FUSING) {                         // drains into its partner
      const o = c.tgt;
      if (!o || !cells.includes(o)) { c.state = LIVE; continue; }
      c.x += (o.x - c.x) * Math.min(1, dt * 3); c.y += (o.y - c.y) * Math.min(1, dt * 3);
      const dA = c.r * c.r * Math.min(1, dt * 2.2);
      c.r = Math.sqrt(Math.max(0, c.r * c.r - dA));
      o.r = Math.sqrt(o.r * o.r + dA);
      o.ink = Math.max(o.ink, c.ink * 0.9);
      if (c.r < 1.5) cells.splice(i, 1);
      continue;
    }
    if (c.state === WALLING) {                        // drains into the wall tissue
      const n = c.tgt, P = nodePos(n);
      c.x += (P.x + P.nx * c.r * 0.3 - c.x) * Math.min(1, dt * 2.2);
      c.y += (P.y + P.ny * c.r * 0.3 - c.y) * Math.min(1, dt * 2.2);
      const dA = c.r * c.r * Math.min(1, dt * Wc.absorbRate);
      c.r = Math.sqrt(Math.max(0, c.r * c.r - dA));
      wall[n].m += dA;
      if (c.r < 1.5) { wall[n].m += c.r * c.r; cells.splice(i, 1); }
      continue;
    }

    // radius follows the scale (cells contract as you approach, then multiply)
    c.r = ease(c.r, S.rBase * c.size, CFG.cells.growRate, dt);
    c.ink = Math.max(0, c.ink - CFG.cells.inkDecay * dt);

    // RULE 1: flow = curl noise + streaming gyre
    const nx = c.x * fF, ny = c.y * fF;
    let fx = (noise(nx, ny + e, T) - noise(nx, ny - e, T)) / (2 * e) * spd;
    let fy = -(noise(nx + e, ny, T) - noise(nx - e, ny, T)) / (2 * e) * spd;
    fx += -(a / b) * c.y * gyre;
    fy += (b / a) * c.x * gyre;
    c.vx = ease(c.vx, fx, couple, dt);
    c.vy = ease(c.vy, fy, couple, dt);
    if (c.nw > 0) {
      c.vx = ease(c.vx, c.ax / c.nw, F.align * harm, dt);
      c.vy = ease(c.vy, c.ay / c.nw, F.align * harm, dt);
    }

    // chaos: heavy-tailed kicks (erratic, but bounded and intentional)
    if (random() < CFG.chaos.kickRate * ch * ch * dt) {
      const ka = random(TWO_PI), km = U * CFG.chaos.kick * (0.3 + Math.pow(random(), 3) * 1.7);
      c.vx += Math.cos(ka) * km; c.vy += Math.sin(ka) * km;
    }

    // RULE 3: the visitor as an outside force
    if (S.presence > 0.01) {
      const dx = c.x - S.ix, dy = c.y - S.iy, d = Math.hypot(dx, dy) || 1, R = S.iR + c.r;
      if (d < R) {
        const k = 1 - d / R, pr = S.presence;
        const push = U * V2.push * k * k * (0.45 + ch) * pr;
        const side = dx < 0 ? -1 : 1;
        const sw = U * V2.swirl * k * harm * pr * side;
        c.vx += (dx / d * push - dy / d * sw + S.ivx * V2.wake * k * pr) * dt;
        c.vy += (dy / d * push + dx / d * sw + S.ivy * V2.wake * k * pr) * dt;
        c.ink = Math.min(1, c.ink + V2.stain * k * S.prox * pr * dt);
      } else {
        c.vx += (S.ix - c.x) / WW * U * V2.follow * harm * S.presence * dt;
      }
    }

    // integrate with a speed cap
    const sp = Math.hypot(c.vx, c.vy);
    if (sp > maxSp) { c.vx *= maxSp / sp; c.vy *= maxSp / sp; }
    c.x += c.vx * dt; c.y += c.vy * dt;

    // shape: stretch along the motion, pulsing in chaos
    const stT = Math.min(0.75, sp / (U * 0.45)) * CFG.cells.stretch + ch * 0.35 * (noise(c.seed, simTime * 1.4) - 0.5) * 2;
    c.stretch = ease(c.stretch, Math.max(-0.3, stT), 4, dt);
    if (sp > U * 0.01) { let da = Math.atan2(c.vy, c.vx) - c.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); c.ang += da * Math.min(1, dt * 3); }

    // RULE 4: the boundary. Soft wall + contact clock -> absorption into tissue
    const m = c.r * Wc.keepOut, hx = WW / 2, hy = HH / 2;
    if (c.x < -hx + m) c.x += (-hx + m - c.x) * 0.25; else if (c.x > hx - m) c.x -= (c.x - (hx - m)) * 0.25;
    if (c.y < -hy + m) c.y += (-hy + m - c.y) * 0.25; else if (c.y > hy - m) c.y -= (c.y - (hy - m)) * 0.25;
    const edge = Math.min(c.x + hx, hx - c.x, c.y + hy, hy - c.y);
    if (edge < c.r * Wc.contactAt) c.contact += dt; else c.contact = Math.max(0, c.contact - dt * 2);
    if (c.contact > mix(Wc.absorbHarmony, Wc.absorbChaos, ch) && c.age > 3 && liveCount() > CFG.cells.minCells) {
      c.state = WALLING; c.tgt = nearestNode(c.x, c.y);
    }
  }
  separate(0.5);
}

function liveCount() { let n = 0; for (const c of cells) if (c.state === LIVE) n++; return n; }

// pressure between cells: position-based, bigger cells move less
function separate(k) {
  const gap = CFG.cells.gap;
  for (let i = 0; i < cells.length; i++) {
    const p = cells[i]; if (p.state !== LIVE) continue;
    for (let j = i + 1; j < cells.length; j++) {
      const o = cells[j]; if (o.state !== LIVE) continue;
      const dx = o.x - p.x, dy = o.y - p.y, rest = (p.r + o.r) * gap;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rest * rest) continue;
      const d = Math.sqrt(d2) || 0.01, f = (rest - d) * k, nx = dx / d, ny = dy / d;
      const wp = o.r * o.r / (p.r * p.r + o.r * o.r);
      p.x -= nx * f * wp; p.y -= ny * f * wp;
      o.x += nx * f * (1 - wp); o.y += ny * f * (1 - wp);
    }
  }
}

// RULE 2: population follows the scale through division and fusion
function regulatePopulation(dt) {
  const C = CFG.cells, n = liveCount(), ch = S.chaos;
  const lo = S.target * (1 - C.hysteresis), hi = S.target * (1 + C.hysteresis);
  if (n < lo && cells.length < C.maxCells) {
    eventBudget += dt * C.divideRate * n;           // mitosis cascades: more cells, more divisions
    while (eventBudget >= 1 && cells.length < C.maxCells) { eventBudget -= 1; if (!divide()) break; }
  } else if (n > hi && n > C.minCells) {
    eventBudget += dt * C.fuseRate * n;
    while (eventBudget >= 1) { eventBudget -= 1; if (!fuse()) break; }
  } else {
    eventBudget = Math.min(eventBudget, 0.5);
    churnTimer -= dt;                                 // metabolism: a stable tissue still renews itself
    if (churnTimer <= 0) { churnTimer = mix(C.churnHarmony, C.churnChaos, ch) * random(0.7, 1.3); if (n > C.minCells) fuse(); }
  }
}

function divide() {
  let best = null, bs = -1;
  for (const c of cells) {
    if (c.state !== LIVE || c.age < 1.2) continue;
    const s = c.r * random(0.85, 1.15);
    if (s > bs) { bs = s; best = c; }
  }
  if (!best) return false;
  const c = best, ch = S.chaos;
  // harmony: split across the flow, even halves (daughters line up in the stream)
  // chaos: random axis, uneven halves
  const ang = mix(c.ang + HALF_PI, random(TWO_PI), ch);
  const share = mix(0.5, random(0.5 - CFG.chaos.asym * 0.4, 0.5 + CFG.chaos.asym * 0.4), ch);
  const A = c.r * c.r, r1 = Math.sqrt(A * share), r2 = Math.sqrt(A * (1 - share));
  const ox = Math.cos(ang), oy = Math.sin(ang);
  const b = makeCell(c.x + ox * r2 * 0.5, c.y + oy * r2 * 0.5, r2);
  c.x -= ox * r1 * 0.5; c.y -= oy * r1 * 0.5; c.r = r1;
  b.style = random() < CFG.cells.mutation ? 1 - c.style : c.style;
  b.ink = c.ink; b.ang = c.ang; b.size = c.size * random(0.9, 1.1);
  const kick = minDim * 0.12;
  c.vx -= ox * kick; c.vy -= oy * kick; b.vx = c.vx + ox * kick * 2; b.vy = c.vy + oy * kick * 2;
  c.age = 0; b.age = 0;
  cells.push(b);
  return true;
}

function fuse() {
  // the two closest touching cells; the smaller drains into the larger
  let pa = null, pb = null, bestGap = 1e9;
  for (let i = 0; i < cells.length; i++) {
    const p = cells[i]; if (p.state !== LIVE || p.age < 1.5) continue;
    for (let j = i + 1; j < cells.length; j++) {
      const o = cells[j]; if (o.state !== LIVE || o.age < 1.5) continue;
      const g = (Math.hypot(o.x - p.x, o.y - p.y) - (p.r + o.r)) / (p.r + o.r) + random(0, 0.05);
      if (g < bestGap) { bestGap = g; pa = p; pb = o; }
    }
  }
  if (!pa || bestGap > 0.6) return false;
  const big = pa.r >= pb.r ? pa : pb, small = big === pa ? pb : pa;
  small.state = FUSING; small.tgt = big; big.age = 0;
  return true;
}

// ---------------------------------------------------------------------
// WALL TISSUE (perimeter, clockwise from the top-left corner)
// ---------------------------------------------------------------------
function nodePos(i) {
  const N = CFG.wall.nodes, P = 2 * (WW + HH), s = (i + 0.5) * P / N, hx = WW / 2, hy = HH / 2;
  if (s < WW) return { x: -hx + s, y: -hy, nx: 0, ny: -1 };
  if (s < WW + HH) return { x: hx, y: -hy + (s - WW), nx: 1, ny: 0 };
  if (s < 2 * WW + HH) return { x: hx - (s - WW - HH), y: hy, nx: 0, ny: 1 };
  return { x: -hx, y: hy - (s - 2 * WW - HH), nx: -1, ny: 0 };
}

function nearestNode(x, y) {
  const hx = WW / 2, hy = HH / 2, N = CFG.wall.nodes, P = 2 * (WW + HH);
  const dl = x + hx, dr = hx - x, dt = y + hy, db = hy - y, m = Math.min(dl, dr, dt, db);
  let s;
  if (m === dt) s = x + hx;
  else if (m === dr) s = WW + (y + hy);
  else if (m === db) s = WW + HH + (hx - x);
  else s = 2 * WW + HH + (hy - y);
  return Math.floor(s / P * N) % N;
}

function updateWall(dt) {
  const Wc = CFG.wall, N = Wc.nodes, ch = S.chaos;
  // creep along the edge (1D diffusion on a ring) + slow dissolution
  const D = Math.min(0.45, mix(Wc.diffuseHarmony, Wc.diffuseChaos, ch) * dt);
  const prev = wall.map(w => w.m);
  for (let i = 0; i < N; i++) {
    const l = prev[(i + N - 1) % N], r = prev[(i + 1) % N];
    wall[i].m = Math.max(0, (prev[i] + D * (l + r - 2 * prev[i])) * (1 - Wc.decay * dt));
    wall[i].cool -= dt;
  }
  // budding: gathered tissue releases a new, transformed cell
  const rb = S.rBase * Wc.budSize, budA = rb * rb;
  if (liveCount() >= S.target * (1 + 2 * CFG.cells.hysteresis) || cells.length >= CFG.cells.maxCells) return;
  for (let i = 0; i < N; i++) {
    const w = wall[i];
    if (w.m < budA * Wc.budAt || w.cool > 0) continue;
    const P = nodePos(i), rr = Math.sqrt(budA);
    const c = makeCell(P.x - P.nx * rr * 1.4, P.y - P.ny * rr * 1.4, rr);
    c.vx = -P.nx * minDim * 0.25; c.vy = -P.ny * minDim * 0.25;
    c.ink = 1;                                          // born from the boundary: inked
    c.style = random() < 0.5 + CFG.cells.mutation * 0.5 ? 1 : 0;
    c.size = random(0.8, 1.2);
    w.m -= budA; w.cool = mix(Wc.budCooldown, Wc.budCooldown * 0.4, ch);
    cells.push(c);
    break;                                              // at most one bud per frame
  }
}

// ---------------------------------------------------------------------
// PACK uniforms
// ---------------------------------------------------------------------
function pack() {
  let n = 0;
  for (const c of cells) {
    if (n >= MAXC) break;
    const o = n * 4;
    cData[o] = c.x; cData[o + 1] = c.y; cData[o + 2] = c.r; cData[o + 3] = Math.min(1, c.ink) + 2 * c.style;
    eData[o] = Math.cos(c.ang); eData[o + 1] = Math.sin(c.ang); eData[o + 2] = c.stretch; eData[o + 3] = c.nph;
    n++;
  }
  cCount = n;
  // tissue thickness: absorbed area spread over one node's stretch of edge
  const spacing = 2 * (WW + HH) / MAXW, hMax = minDim * CFG.wall.maxThick;
  wallTex.loadPixels();
  let m = 0;
  for (let i = 0; i < MAXW; i++) {
    const h = Math.min(hMax, CFG.wall.scale * Math.PI * wall[i].m / spacing);
    if (h > 1) m++;
    const v = Math.round(h / hMax * 255), o = i * 4;
    wallTex.pixels[o] = v; wallTex.pixels[o + 1] = v; wallTex.pixels[o + 2] = v; wallTex.pixels[o + 3] = 255;
  }
  wallTex.updatePixels();
  wCount = m;
}

// ---------------------------------------------------------------------
// RENDER: shader on the small buffer, then blit it up (nearest = chunky pixels)
// ---------------------------------------------------------------------
function renderShader() {
  const L = CFG.look, Vc = CFG.visitor, pr = S.prox, ch = S.chaos, rB = S.rBase;
  const w = lastIdx < 0 ? 0 : 1 - lastIdx, r = lastIdx < 0 ? 1 : lastIdx;
  const P = pgs[w], Sh = shs[w];
  P.shader(Sh);
  Sh.setUniform('uPrev', pgs[r]);
  Sh.setUniform('uC', cData); Sh.setUniform('uE', eData); Sh.setUniform('uCount', cCount);
  Sh.setUniform('uWallTex', wallTex);
  Sh.setUniform('uWallMax', minDim * CFG.wall.maxThick);
  Sh.setUniform('uRes', [gw, gh]);
  Sh.setUniform('uCanvas', [WW, HH]);
  Sh.setUniform('uPix', gs);
  Sh.setUniform('uTime', simTime);
  Sh.setUniform('uFrame', frameNo);
  Sh.setUniform('uPaper', L.paperWhite ? 1 : 0);
  Sh.setUniform('uProx', pr);
  Sh.setUniform('uChaos', ch);
  Sh.setUniform('uDark', S.presence * sstep(Vc.darkStart, 1, pr) * Vc.dark);
  Sh.setUniform('uI', [S.ix, S.iy, S.iR, S.presence * pr]);
  Sh.setUniform('uLineW', gs * mix(L.lineMicro, L.lineMacro, pr));      // zoomed in = heavier line
  Sh.setUniform('uThick', Vc.thicken);
  Sh.setUniform('uKCell', rB * L.smoothJoin);
  Sh.setUniform('uKWall', rB * 0.35);
  Sh.setUniform('uWarp', minDim * mix(L.warpMicro, L.warpMacro, pr) * (1 + ch * 0.8));
  Sh.setUniform('uWarpF', mix(5.0, 1.6, pr) * (1 + ch * 0.6) / minDim);   // zoomed in = broad, slow wobble
  Sh.setUniform('uWob', rB * mix(L.wobble, L.wobbleChaos, ch));
  Sh.setUniform('uWobF', 1 / (rB * mix(0.9, 0.42, ch)));
  Sh.setUniform('uFringe', ch * ch * L.fringe);
  Sh.setUniform('uInner', sstep(0.3, 0.9, pr));
  Sh.setUniform('uGrain', mix(0.93, 0.79, pr));
  const keep = CFG.look.trails ? mix(L.trailHarmony, L.trailChaos, ch) * mix(0.6, 1, S.presence) : 0;
  Sh.setUniform('uKeep', keep);
  Sh.setUniform('uSeg', mix(1, 14, ch * ch));
  Sh.setUniform('uAdvect', gs * mix(0.8, 1.6, ch));
  Sh.setUniform('uStreak', gs * L.streak * ch * ch * (0.35 + S.erratic));
  Sh.setUniform('uBlock', CFG.look.trails ? L.blockGlitch * S.jolt * ch * (1 - 0.7 * pr) * S.presence : 0);
  P.rect(-gw / 2, -gh / 2, gw, gh);
  lastIdx = w;
}

function blit() {
  const src = pgs[Math.max(0, lastIdx)];
  background(CFG.look.paperWhite ? 255 : 0);
  if (typeof _renderer !== 'undefined' && _renderer && _renderer.isP3D) {
    // poster canvas is WEBGL: origin is the centre, keep pixels sharp
    try { _renderer.getTexture(src).setInterpolation(NEAREST, NEAREST); } catch (err) { /* ignore */ }
    translate(-width / 2, -height / 2);
  } else {
    drawingContext.imageSmoothingEnabled = false;
  }
  image(src, 0, 0, gw * gs, gh * gs);
}

// ---------------------------------------------------------------------
// HUD (setup readout only: CFG.hud = true while calibrating, false in the museum)
// ---------------------------------------------------------------------
function updateHud() {
  if (!hudEl || !CFG.hud) return;
  const pw = CFG.look.paperWhite;
  const vw = (typeof poster !== 'undefined' && poster.vw) ? poster.vw : width / 100;
  hudEl.style('font', Math.max(11, Math.round(vw * 1.6)) + 'px/1.35 monospace');
  hudEl.style('color', pw ? '#fff' : '#000');
  hudEl.style('background', pw ? '#000' : '#fff');
  hudEl.style('padding', '4px 6px');
  hudEl.html(
    (V.present ? 'visitor' : 'idle') + '\n' +
    'posNormal ' + nf(V.rawX, 1, 3) + '  ' + nf(V.rawY, 1, 3) + '\n' +
    'near ' + nf(V.ry, 1, 2) + '  prox ' + nf(S.prox, 1, 2) + '  chaos ' + nf(S.chaos, 1, 2) + '\n' +
    'cells ' + liveCount() + '  fps ' + nf(frameRate(), 2, 0)
  );
}

// ---------------------------------------------------------------------
// INPUT: none. Mouse only stands in for the visitor when the poster
// library is missing (plain p5 editor).
// ---------------------------------------------------------------------
function mouseMoved() { mouseSeen = true; }
function mouseDragged() { mouseSeen = true; }