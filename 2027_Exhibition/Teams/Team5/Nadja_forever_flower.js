// Reactive Signs 2026 — Nur Linien, ohne Punkte
// - X-Achse: Ringgrösse (klein = Tiefeneffekt sichtbar, gross = Ebenen liegen übereinander)
// - Y-Achse Richtung A: Kreis -> kürzer werdende Striche -> Schwarm   (24 Striche pro Kreis)
// - Y-Achse Richtung B: Kreis -> kurze Striche -> Schwarm              (48 Striche pro Kreis)
//
// Ringe: 3 unabhängige Tiefenebenen (Code-1-Mechanik verstärkt).
// Gelöste Striche: 3 echte Tiefen-/Helligkeitsschichten (hinten dunkel, mitte grau,
// vorn hell/weiss) — jede Schicht reagiert mit eigener Trägheit, Bewegung & Parallaxe.

const FORWARD_SIGN = 1;
const MODE_COUNT = 6;
const STICK_LAYERS = 3; // 0 = hinten (dunkel), 1 = mitte (grau), 2 = vorn (hell/weiss)

// ---------- Grösse ----------
const FLOWER_RADIUS = 0.24;     // Basisradius relativ zur Breite
const STICKS_PER_CIRCLE = 24;   // Striche pro Kreis (Richtung A)
const STICKS_B = 48;            // Striche pro Kreis (Richtung B)
const MAX_RINGS = 14;           // Sechseck-Ringe

// ---------- Bewegung der Ringe ----------
const RING_SPEED = 0.55;
const ROT_SPEED = 0.035;
const ROT_X = 0.25;
const TWIST_X = 0.08;
const TWIST_WAVE = 0.018;
const RING_WAVE = 0.08;
const CENTER_SHIFT = 0.10;
const SPIN_SPEED = 0.22;

// ---------- Einflussbereich der kompletten Ringe ----------
const DEAD_X = 0.08;
const DEAD_Y = 0.13;

// ---------- Übergang Kreis -> Striche -> Schwarm (sanft & schwindelfrei) ----------
const SMOOTH_Y = 0.95;
const CROSSFADE_END = 0.42;
const SWARM_START = 0.52;
const GATHER_SPREAD = 0.78;

// ---------- Tiefeneffekt der Ringe (unabhängige Ebenen) ----------
const FRONT_ZOOM = 1.95;
const SIDE_SHIFT = 0.85;
const DEPTH_SMOOTH = 0.32;

// ---------- Eigenständige 3D-Schichten der gelösten Striche ----------
// Jede Schicht hat eigene Reaktion (Geschwindigkeit, Trägheit, Parallaxe, Helligkeit)
const STICK_LAYER_CFG = [
  // 0: Hinten (dunkel) — langsam, träge, klein, weit hinten
  {
    speedMult: 0.62,
    steerLag: 1.6,
    angLag: 1.8,
    parallaxX: 0.10,
    parallaxY: 0.08,
    scale: 0.72,
    lenMult: 0.82,
    strokeMult: 0.85,
    color: "rgba(115,122,136,0.58)"
  },
  // 1: Mitte (mittelgrau) — mittlere Reaktion
  {
    speedMult: 0.95,
    steerLag: 2.8,
    angLag: 3.0,
    parallaxX: 0.22,
    parallaxY: 0.16,
    scale: 1.0,
    lenMult: 1.0,
    strokeMult: 1.0,
    color: "rgba(185,192,206,0.80)"
  },
  // 2: Vorn (hell / weiss) — direkter, schneller, stärkere Reaktion & Präsenz
  {
    speedMult: 1.38,
    steerLag: 4.6,
    angLag: 4.8,
    parallaxX: 0.38,
    parallaxY: 0.28,
    scale: 1.32,
    lenMult: 1.24,
    strokeMult: 1.25,
    color: "rgba(248,250,255,0.98)"
  }
];

// ---------- Schwarm (alle 30 Sekunden neuer Modus) ----------
const MODE_SECONDS = 30;
const MODE_BLEND_SECONDS = 2.4;
const AGENT_GROUPS = 12;
const AGENT_GROUP_SIZE = 18;
const AGENTS_PER_LAYER = AGENT_GROUPS * AGENT_GROUP_SIZE; // pro Schicht eigene Agenten!
const SWARM_SPEED = 0.15;
const SWARM_STICK_LEN = 0.015;
const SNAKE_SEG = 0.026;
const ROSE_SPEED = 0.20;
const ROSE_SIZE = 0.42;

let usingPreviewCanvas = false;
let flowerCells = [];

// Tracking & Glättung
let smoothX = 0;
let smoothY = 0;
let frontX = 0, middleX = 0, backX = 0;
let frontDepth = 0, middleDepth = 0, backDepth = 0;
let spin = 0;
let ringTime = 0;

// Pro Tiefenschicht (0=hinten, 1=mitte, 2=vorn) eigene Agenten & eigene Mode-Gewichte
let layerAgents = [[], [], []];
let layerModeW = [
  new Array(MODE_COUNT).fill(0),
  new Array(MODE_COUNT).fill(0),
  new Array(MODE_COUNT).fill(0)
];
let agentsW = 0, agentsH = 0;

function setup() {
  if (typeof createPosterCanvas === "function") {
    createPosterCanvas();
  } else {
    usingPreviewCanvas = true;
    const size = getPreviewSize();
    createCanvas(size.w, size.h);
  }

  noCursor();
  background(0);
  buildFlower(MAX_RINGS);
  initAllLayerAgents();
}

function getPreviewSize() {
  const w = Math.min(windowWidth, windowHeight / 2.5);
  return {
    w: Math.max(1, Math.round(w)),
    h: Math.max(1, Math.round(w * 2.5))
  };
}

function windowResized() {
  if (usingPreviewCanvas) {
    const size = getPreviewSize();
    resizeCanvas(size.w, size.h);
  }
}

// ---------- Helfer ----------
function sstep(a, b, v) {
  const t = constrain((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function smootherstep(a, b, v) {
  const t = constrain((v - a) / (b - a), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function dead(v, d) {
  const a = Math.abs(v);
  if (a < d) return 0;
  return Math.sign(v) * (a - d) / (1 - d);
}

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function follow(current, target, dt, seconds) {
  const amount = 1 - Math.exp(-dt / Math.max(0.001, seconds));
  return current + (target - current) * amount;
}

function lineAngleLerp(from, to, k) {
  let d = to - from;
  d = (((d + HALF_PI) % PI) + PI) % PI - HALF_PI;
  return from + d * k;
}

// =====================================================================
// EIGENSTÄNDIGE SCHWARM-AGENTEN PRO TIEFENSCHICHT (0=hinten, 1=mitte, 2=vorn)
// =====================================================================
function initAllLayerAgents() {
  layerAgents = [[], [], []];
  const baseSp = width * SWARM_SPEED;

  for (let L = 0; L < STICK_LAYERS; L++) {
    layerModeW[L].fill(0);
    layerModeW[L][0] = 1;
    const sp = baseSp * STICK_LAYER_CFG[L].speedMult;

    for (let i = 0; i < AGENTS_PER_LAYER; i++) {
      const a = random(TWO_PI);
      const z = hash(L * 997 + i * 17.3 + 9.1) * 2 - 1;
      layerAgents[L].push({
        x: random(width),
        y: random(height),
        z,
        vx: Math.cos(a) * sp * 0.5,
        vy: Math.sin(a) * sp * 0.5,
        ang: a
      });
    }
  }
  agentsW = width;
  agentsH = height;
}

function updateLayerAgents(L, dt, t) {
  const cfg = STICK_LAYER_CFG[L];
  const list = layerAgents[L];
  const n = list.length;
  const GS = AGENT_GROUP_SIZE;
  const sp = width * SWARM_SPEED * cfg.speedMult;

  // Jede Schicht hat eigenen leichten Zeit-/Reaktionsversatz im 30s-Wechsel
  const layerTime = t + (L - 1) * 0.45;
  const mode = Math.floor(layerTime / MODE_SECONDS) % MODE_COUNT;
  for (let m = 0; m < MODE_COUNT; m++) {
    layerModeW[L][m] = follow(layerModeW[L][m], m === mode ? 1 : 0, dt, MODE_BLEND_SECONDS);
  }

  const wSwarm = layerModeW[L][0];       // 0: Fischschwarm + Jäger
  const wSnakeFollow = layerModeW[L][1]; // 1: gegenseitig in Schlangenlinien folgen
  const wSnakeRose = layerModeW[L][2];   // 2: Schlangenlinien + imaginäre Kreise der ewigen Rose
  const wCloud = layerModeW[L][3];       // 3: in grosser Wolke verteilt bewegen
  const wWindLeaf = layerModeW[L][4];    // 4: wie Blätter im Wind
  const wCycleReset = layerModeW[L][5];  // 5: Übergang zurück zum Zyklusbeginn

  const snakeW = Math.min(1, wSnakeFollow + wSnakeRose);
  const vmax = sp * (1.35 + 1.35 * snakeW + 0.4 * wWindLeaf);

  const margin = width * 0.08;
  const seg = width * SNAKE_SEG * cfg.scale;
  const nearR2 = Math.pow(width * 0.22, 2);
  const sepR = width * 0.036, sepR2 = sepR * sepR;
  const fleeR = width * 0.38, fleeR2 = fleeR * fleeR;

  const cx = width / 2, cy = height / 2;
  const R = width * ROSE_SIZE * cfg.scale;
  const roseT = t * ROSE_SPEED * cfg.speedMult;
  const cR = Math.cos(t * 0.02 + L * 0.5), sR = Math.sin(t * 0.02 + L * 0.5);
  const RA = 0.62, RB = 0.38;

  // Schichtspezifische X-Reaktion (vorn reagiert stärker, hinten sanfter)
  const layerXInfluence = L === 2 ? frontX : (L === 1 ? middleX : backX);

  for (let i = 0; i < n; i++) {
    const a = list[i];
    const g = Math.floor(i / GS);
    const slotInGroup = i % GS;
    const isHead = slotInGroup === 0;
    let ax = 0, ay = 0;

    // Modus 0: Fischschwarm & Jäger
    if (wSwarm > 0.005) {
      let fx = 0, fy = 0;
      if (isHead) {
        let best = -1, bd = 1e18;
        for (let j = 0; j < n; j += 3) {
          if (j % GS === 0) continue;
          const dx = list[j].x - a.x, dy = list[j].y - a.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < bd) { bd = d2; best = j; }
        }
        if (best >= 0) {
          const q = list[best];
          const d = Math.sqrt(bd) || 1;
          fx = ((q.x - a.x) / d * sp * 1.25 - a.vx) * 2.0;
          fy = ((q.y - a.y) / d * sp * 1.25 - a.vy) * 2.0;
        }
      } else {
        let cohx = 0, cohy = 0, alx = 0, aly = 0, cnt = 0;
        let sx = 0, sy = 0, flx = 0, fly = 0;

        for (let j = 0; j < n; j += 2) {
          if (j === i) continue;
          const q = list[j];
          const dx = q.x - a.x, dy = q.y - a.y;
          const d2 = dx * dx + dy * dy;

          if (j % GS === 0) {
            if (d2 < fleeR2) {
              const d = Math.sqrt(d2) || 1;
              const k = 1 - d / fleeR;
              flx -= dx / d * k;
              fly -= dy / d * k;
            }
            continue;
          }

          if (d2 < nearR2) {
            cohx += q.x; cohy += q.y;
            alx += q.vx; aly += q.vy;
            cnt++;
            if (d2 < sepR2) {
              const d = Math.sqrt(d2) || 1;
              const k = 1 - d / sepR;
              sx -= dx / d * k;
              sy -= dy / d * k;
            }
          }
        }

        if (cnt > 0) {
          fx += (cohx / cnt - a.x) * 0.5 + (alx / cnt - a.vx) * 1.3;
          fy += (cohy / cnt - a.y) * 0.5 + (aly / cnt - a.vy) * 1.3;
        }
        fx += sx * sp * 4 + flx * sp * 4.5;
        fy += sy * sp * 4 + fly * sp * 4.5;

        const sc = Math.hypot(a.vx, a.vy) || 1;
        fx += a.vx / sc * (sp * 0.95 - sc) * 1.2;
        fy += a.vy / sc * (sp * 0.95 - sc) * 1.2;
      }
      ax += wSwarm * fx;
      ay += wSwarm * fy;
    }

    // Modus 1 & 2: Schlangenlinien + gegenseitiges Folgen + imaginäre Kreise der ewigen Rose
    if (snakeW > 0.005) {
      if (isHead) {
        const sc = Math.hypot(a.vx, a.vy) || 1;
        const waveFreq = 1.25 + L * 0.25;
        const wave = (2.4 + L * 0.25) * Math.sin(t * waveFreq + g * 1.7 + L) + 1.1 * Math.sin(t * 0.55 + g * 3.1);
        ax += snakeW * (-a.vy * wave + a.vx / sc * (sp * 1.15 - sc) * 2.0);
        ay += snakeW * ( a.vx * wave + a.vy / sc * (sp * 1.15 - sc) * 2.0);

        if (wSnakeRose > 0.005) {
          const th = roseT + g * TWO_PI / AGENT_GROUPS;
          const px = RA * Math.cos(th) + RB * Math.cos(5 * th);
          const py = RA * Math.sin(th) - RB * Math.sin(5 * th);

          const orbitR = width * (0.06 + L * 0.015);
          const orbitAng = t * (1.15 + L * 0.2) + g * 1.1;
          const rx = px + Math.cos(orbitAng) * (orbitR / Math.max(1, R));
          const ry = py + Math.sin(orbitAng) * (orbitR / Math.max(1, R));

          const tx = cx + layerXInfluence * width * 0.08 + R * (rx * cR - ry * sR);
          const ty = cy + R * (rx * sR + ry * cR);

          ax += wSnakeRose * ((tx - a.x) * 11 - a.vx * 3.5);
          ay += wSnakeRose * ((ty - a.y) * 11 - a.vy * 3.5);
        }
      } else {
        const leader = list[i - 1];
        const dx = leader.x - a.x;
        const dy = leader.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const stretch = d - seg;
        const undulate = Math.sin(t * (1.9 + L * 0.35) - slotInGroup * 0.55 + g * 1.4) * sp * 0.45;
        const nx = -dy / d;
        const ny = dx / d;

        ax += snakeW * ((dx / d) * stretch * 36 + (leader.vx - a.vx) * 7.5 + nx * undulate);
        ay += snakeW * ((dy / d) * stretch * 36 + (leader.vy - a.vy) * 7.5 + ny * undulate);
      }
    }

    // Modus 3: grosse Wolke verteilt bewegen
    if (wCloud > 0.005) {
      const nAng = noise(i * 2.13 + L * 19.7, t * (0.12 + L * 0.04)) * TWO_PI * 2;
      const cloudRadiusX = width * (0.36 + L * 0.08);
      const cloudRadiusY = height * (0.36 + L * 0.08);
      const homeAng = hash(L * 509 + i * 41.7 + 3.1) * TWO_PI;
      const homeDist = Math.sqrt(hash(L * 733 + i * 67.3 + 8.9));
      const targetX = cx + layerXInfluence * width * 0.12 + Math.cos(homeAng + t * 0.04 * (L - 1)) * cloudRadiusX * homeDist;
      const targetY = cy + Math.sin(homeAng + t * 0.04 * (L - 1)) * cloudRadiusY * homeDist;

      ax += wCloud * ((targetX - a.x) * 0.65 + Math.cos(nAng) * sp * 0.85 - a.vx * 1.4);
      ay += wCloud * ((targetY - a.y) * 0.65 + Math.sin(nAng) * sp * 0.85 - a.vy * 1.4);
    }

    // Modus 4: wie Blätter im Wind
    if (wWindLeaf > 0.005) {
      const gust = 0.65 + 0.55 * Math.sin(t * (0.6 + L * 0.15) + a.y * 0.004 + L);
      const windX = sp * (1.05 + L * 0.25) * gust;
      const flutterY = Math.sin(t * (2.6 + L * 0.5) + i * 0.73 + L * 2.1) * sp * 0.85;
      const swirl = (noise(a.x * 0.003, a.y * 0.003, t * 0.25 + L) - 0.5) * sp * 1.4;

      ax += wWindLeaf * ((windX + swirl) - a.vx * 1.5);
      ay += wWindLeaf * ((flutterY + swirl * 0.5) - a.vy * 1.5);

      if (a.x > width + margin) a.x = -margin;
      if (a.x < -margin) a.x = width + margin;
      if (a.y > height + margin) a.y = -margin;
      if (a.y < -margin) a.y = height + margin;
    }

    // Modus 5: ruhiger Übergang
    if (wCycleReset > 0.005) {
      const calmAng = noise(i * 5.19 + L * 31, t * 0.09) * TWO_PI * 2;
      ax += wCycleReset * (Math.cos(calmAng) * sp * 0.65 - a.vx * 1.6);
      ay += wCycleReset * (Math.sin(calmAng) * sp * 0.65 - a.vy * 1.6);
    }

    // Weicher Rand
    let bx = 0, by = 0;
    if (a.x < margin) bx = (margin - a.x) / margin;
    else if (a.x > width - margin) bx = -(a.x - (width - margin)) / margin;
    if (a.y < margin) by = (margin - a.y) / margin;
    else if (a.y > height - margin) by = -(a.y - (height - margin)) / margin;
    ax += bx * sp * 2.8 * (1 - wSnakeRose * 0.7);
    ay += by * sp * 2.8 * (1 - wSnakeRose * 0.7);

    // Integration mit schichtspezifischer Trägheit
    const steerFactor = Math.min(1, dt * cfg.steerLag);
    a.vx += ax * dt * steerFactor;
    a.vy += ay * dt * steerFactor;
    const s2 = a.vx * a.vx + a.vy * a.vy;
    if (s2 > vmax * vmax) {
      const k = vmax / Math.sqrt(s2);
      a.vx *= k;
      a.vy *= k;
    }
    a.x += a.vx * dt;
    a.y += a.vy * dt;

    if (Math.hypot(a.vx, a.vy) > 2) {
      const target = Math.atan2(a.vy, a.vx);
      const diff = (((target - a.ang + PI) % TWO_PI) + TWO_PI) % TWO_PI - PI;
      a.ang += diff * (1 - Math.exp(-dt * cfg.angLag));
    }
  }
}

function updateAgents(dt, t) {
  if (
    layerAgents[0].length !== AGENTS_PER_LAYER ||
    agentsW !== width ||
    agentsH !== height
  ) {
    initAllLayerAgents();
  }
  const safeDt = Math.min(dt, 0.05);
  for (let L = 0; L < STICK_LAYERS; L++) {
    updateLayerAgents(L, safeDt, t);
  }
}

// Zeichnet die gelösten Striche getrennt nach Tiefen-/Helligkeitsschicht:
// 0 = hinten (dunkel), 1 = mitte (grau), 2 = vorn (hell/weiss) — jede Schicht mit eigener Reaktion.
function drawLayered3DSwarmSticks(ctx, baseStroke, t, dirA, dirB, rings) {
  const dir = Math.max(dirA, dirB);
  const useA = dirA >= dirB;
  const S = useA ? STICKS_PER_CIRCLE : STICKS_B;
  const swarmP = smootherstep(SWARM_START, 1.0, dir);
  if (swarmP <= 0.002) return;

  const xNorm = (smoothX + 1) * 0.5;
  const ringScale = constrain(lerp(0.45, 1.45, xNorm), 0.35, 1.6);
  const unit = width * FLOWER_RADIUS * ringScale;
  const rotation = ringTime * ROT_SPEED + smoothX * ROT_X;
  const twist = smoothX * TWIST_X + Math.sin(ringTime * 0.25) * TWIST_WAVE;
  const centerX = width / 2 + smoothX * width * CENTER_SHIFT;
  const centerY = height / 2;

  const arcFrac = useA
    ? lerp(1.04, 0.24, smootherstep(0.18, 0.88, dir))
    : lerp(1.04, 0.56, smootherstep(0.18, 0.78, dir));
  const segmentArc = TWO_PI / S;
  const arcLen = segmentArc * arcFrac;

  const cx = width / 2;
  const cy = height / 2;
  const count = 3 * rings * (rings + 1) + 1;

  const layerPaths = [new Path2D(), new Path2D(), new Path2D()];
  const layerXRefs = [backX, middleX, frontX];

  for (let cIdx = 0; cIdx < count; cIdx++) {
    const cell = flowerCells[cIdx];
    const ringAng = rotation + twist * cell.k;
    const cosA = Math.cos(ringAng);
    const sinA = Math.sin(ringAng);

    const rx = centerX + (cell.x * cosA - cell.y * sinA) * unit;
    const ry = centerY + (cell.x * sinA + cell.y * cosA) * unit;
    const radius = unit * (1 + RING_WAVE * Math.sin(ringTime * 0.9 - cell.k * 0.5));
    const spinOffset = spin + cell.phi;
    const ringStickLen = Math.max(4.5, arcLen * radius);

    for (let i = 0; i < S; i++) {
      const g = smootherstep(cell.sStart[i], cell.sStart[i] + GATHER_SPREAD, swarmP);
      if (g <= 0.002) continue;

      // Zuordnung des Strichs zu einer der 3 Tiefen-/Helligkeitsschichten (0=hinten, 1=mitte, 2=vorn)
      const L = Math.min(2, Math.floor(cell.sDepth[i] * 3));
      const cfg = STICK_LAYER_CFG[L];
      const agIdx = cell.sAgent[i] % AGENTS_PER_LAYER;
      const ag = layerAgents[L][agIdx];

      const ja = cell.sAng[i] + t * (0.15 + L * 0.08) * cell.sDir[i];
      const js = width * 0.012 * cell.sJit[i] * cfg.scale;

      // Eigenständige Position & Parallaxe dieser Schicht (kein Schatten der weissen Ebene)
      const relX = (ag.x + Math.cos(ja) * js) - cx;
      const relY = (ag.y + Math.sin(ja) * js) - cy;

      const tx = cx + relX * cfg.scale + layerXRefs[L] * width * cfg.parallaxX;
      const ty = cy + relY * cfg.scale + smoothY * height * cfg.parallaxY * (L - 1) * 0.35;

      const baseAng = i * segmentArc + spinOffset;
      const startX = rx + Math.cos(baseAng) * radius;
      const startY = ry + Math.sin(baseAng) * radius;

      const px = startX + (tx - startX) * g;
      const py = startY + (ty - startY) * g;

      const ang = lineAngleLerp(baseAng + HALF_PI, ag.ang, g);
      const targetLen = width * SWARM_STICK_LEN * cfg.lenMult;
      const len = ringStickLen + (targetLen - ringStickLen) * g;

      const lx = Math.cos(ang) * len * 0.5;
      const ly = Math.sin(ang) * len * 0.5;

      layerPaths[L].moveTo(px - lx, py - ly);
      layerPaths[L].lineTo(px + lx, py + ly);
    }
  }

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Reihenfolge: hinten (dunkel) -> mitte (grau) -> vorn (hell/weiss)
  for (let L = 0; L < STICK_LAYERS; L++) {
    const cfg = STICK_LAYER_CFG[L];
    ctx.lineWidth = Math.max(0.9, baseStroke * cfg.strokeMult);
    ctx.strokeStyle = cfg.color;
    ctx.stroke(layerPaths[L]);
  }

  ctx.restore();
}

// =====================================================================
function draw() {
  if (width <= 0 || height <= 0) return;

  blendMode(BLEND);
  background(0);

  const t = millis() / 1000;
  const dt = Math.min(deltaTime / 1000, 0.1);

  updateTracking(dt);
  updateAgents(Math.min(dt, 0.05), t);

  const xNorm = (smoothX + 1) * 0.5;
  const ringScale = constrain(lerp(0.45, 1.45, xNorm), 0.35, 1.6);
  const baseUnit = width * FLOWER_RADIUS;

  const rotation = ringTime * ROT_SPEED + smoothX * ROT_X;
  const twist = smoothX * TWIST_X + Math.sin(ringTime * 0.25) * TWIST_WAVE;

  const visibleRadius = Math.hypot(width / 2, height / 2) / Math.max(baseUnit * ringScale, 8);
  const rings = Math.min(MAX_RINGS, Math.ceil((visibleRadius + SIDE_SHIFT + 2) / 0.866));

  // Unabhängige Tiefenebenen für die Ringe (Code-1-Mechanik verstärkt)
  const backSpread = backDepth * backDepth * (3 - 2 * backDepth);
  const midSpread = middleDepth * middleDepth * (3 - 2 * middleDepth);
  const frontSpread = frontDepth * frontDepth * (3 - 2 * frontDepth);

  const backRot = -backSpread * 0.095;
  const midRot = -midSpread * 0.042;
  const frontRot = 0;

  const backZoom = 1 + backSpread * 0.14;
  const midZoom = 1 + midSpread * 0.42;
  const frontZoom = 1 + frontSpread * (FRONT_ZOOM - 1);

  const backShift = backX * backSpread * SIDE_SHIFT * 0.22;
  const midShift = middleX * midSpread * SIDE_SHIFT * 0.62;
  const frontShift = frontX * frontSpread * SIDE_SHIFT;

  blendMode(ADD);

  const dirA = constrain(smoothY, 0, 1);
  const dirB = constrain(-smoothY, 0, 1);

  const common = { unit: baseUnit * ringScale, baseUnit, rotation, twist, dirA, dirB, rings };

  if (backSpread > 0.001) {
    drawFlowerLayer({
      ...common,
      depthRot: backRot,
      zoom: backZoom,
      shift: backShift,
      shade: 68
    });
  }

  if (midSpread > 0.001) {
    drawFlowerLayer({
      ...common,
      depthRot: midRot,
      zoom: midZoom,
      shift: midShift,
      shade: 145
    });
  }

  drawFlowerLayer({
    ...common,
    depthRot: frontRot,
    zoom: frontZoom,
    shift: frontShift,
    shade: 245
  });

  // Gelöste Striche in 3 getrennten Tiefen-/Helligkeitsschichten zeichnen
  const baseStroke = Math.max(1.1, width * 0.003);
  drawLayered3DSwarmSticks(drawingContext, baseStroke, t, dirA, dirB, rings);

  blendMode(BLEND);
}

function updateTracking(dt) {
  const tracked = typeof poster !== "undefined" ? poster?.posNormal : null;
  const hasTracking = Number.isFinite(tracked?.x) && Number.isFinite(tracked?.y);

  const rawX = hasTracking ? tracked.x : mouseX / width;
  const rawY = hasTracking ? tracked.y : mouseY / height;

  const targetX = dead(constrain(rawX * 2 - 1, -1, 1), DEAD_X);
  const targetY = dead(constrain(rawY * 2 - 1, -1, 1) * FORWARD_SIGN, DEAD_Y);

  smoothX = follow(smoothX, targetX, dt, 0.28);
  smoothY = follow(smoothY, targetY, dt, SMOOTH_Y);

  const near = 1 - (targetX + 1) * 0.5;
  const targetDepth = constrain((near - 0.16) / 0.74, 0, 1);

  frontDepth = follow(frontDepth, targetDepth, dt, DEPTH_SMOOTH * 0.65);
  middleDepth = follow(middleDepth, targetDepth, dt, DEPTH_SMOOTH * 1.15);
  backDepth = follow(backDepth, targetDepth, dt, DEPTH_SMOOTH * 1.65);

  frontX = follow(frontX, targetX, dt, 0.08);
  middleX = follow(middleX, frontX, dt, 0.34);
  backX = follow(backX, middleX, dt, 0.56);

  ringTime += dt * RING_SPEED;
  spin += dt * RING_SPEED * (0.1 + smoothX * 0.5) * SPIN_SPEED;
}

function buildFlower(rings) {
  flowerCells = [];
  const S = Math.max(STICKS_PER_CIRCLE, STICKS_B);

  const makeCell = (x, y, k, idx, outerWeight, phi) => {
    const seed = k * 97 + idx * 31;
    const cell = {
      x, y, k, idx, phi, outerWeight,
      sAgent: new Array(S), sJit: new Array(S), sAng: new Array(S),
      sDir: new Array(S), sStart: new Array(S), sDepth: new Array(S)
    };
    for (let i = 0; i < S; i++) {
      const h1 = hash(seed + i * 19.1 + 3.3);
      cell.sAgent[i] = Math.floor(h1 * AGENTS_PER_LAYER) % AGENTS_PER_LAYER;
      cell.sJit[i] = hash(seed + i * 43.1 + 7.7);
      cell.sAng[i] = hash(seed + i * 79.7 + 11.1) * TWO_PI;
      cell.sDir[i] = h1 < 0.5 ? 1 : -1;
      cell.sStart[i] = hash(seed + i * 61.3 + 5.5) * (1 - GATHER_SPREAD);
      cell.sDepth[i] = hash(seed + i * 91.7 + 13.9);
    }
    return cell;
  };

  flowerCells.push(makeCell(0, 0, 0, 0, 0, 0));

  for (let k = 1; k <= rings; k++) {
    for (let idx = 0; idx < 6 * k; idx++) {
      const i = Math.floor(idx / k);
      const j = idx % k;
      const a0 = (i * Math.PI) / 3;
      const a1 = ((i + 1) * Math.PI) / 3;

      const x = (k - j) * Math.cos(a0) + j * Math.cos(a1);
      const y = (k - j) * Math.sin(a0) + j * Math.sin(a1);
      const distance = Math.hypot(x, y);

      const amount = Math.min(distance / 3.5, 1);
      const outerWeight = amount * amount * (3 - 2 * amount);

      flowerCells.push(makeCell(x, y, k, idx, outerWeight, idx * 0.61 + k * 0.9));
    }
  }
}

function drawFlowerLayer(layer) {
  const {
    unit, baseUnit, rotation, depthRot, twist, zoom, shift, shade,
    dirA, dirB, rings
  } = layer;

  const spacing = unit * zoom;
  const centerX = width / 2 + smoothX * width * CENTER_SHIFT;
  const centerY = height / 2;
  const baseStroke = Math.max(1.1, width * 0.003);

  const dir = Math.max(dirA, dirB);
  const useA = dirA >= dirB;
  const S = useA ? STICKS_PER_CIRCLE : STICKS_B;
  const sticksOn = dir >= 0.004;

  const arcsIn = smootherstep(0.0, CROSSFADE_END, dir);
  const breakP = useA
    ? smootherstep(0.18, 0.88, dir)
    : smootherstep(0.18, 0.78, dir);
  const arcFrac = useA ? lerp(1.04, 0.24, breakP) : lerp(1.04, 0.56, breakP);
  const swarmP = smootherstep(SWARM_START, 1.0, dir);
  const circleAlpha = 1 - arcsIn;

  const segmentArc = TWO_PI / S;
  const arcLen = segmentArc * arcFrac;

  const pc = new Path2D();
  const ps = new Path2D();

  const count = 3 * rings * (rings + 1) + 1;

  for (let cIdx = 0; cIdx < count; cIdx++) {
    const cell = flowerCells[cIdx];

    const ringAng = rotation + depthRot + twist * cell.k;
    const cosA = Math.cos(ringAng);
    const sinA = Math.sin(ringAng);

    const x = centerX + (cell.x * cosA - cell.y * sinA) * spacing
      + shift * baseUnit * cell.outerWeight;
    const y = centerY + (cell.x * sinA + cell.y * cosA) * spacing;

    const radius = spacing * (1 + RING_WAVE * Math.sin(ringTime * 0.9 - cell.k * 0.5));

    const margin = radius * 1.3;
    const offscreen =
      x + margin < 0 || x - margin > width || y + margin < 0 || y - margin > height;

    if (circleAlpha > 0.004 && !offscreen) {
      pc.moveTo(x + radius, y);
      pc.arc(x, y, radius, 0, TWO_PI);
    }

    if (!sticksOn || arcsIn < 0.004 || offscreen) continue;

    const spinOffset = spin + cell.phi;

    for (let i = 0; i < S; i++) {
      const g = swarmP > 0
        ? smootherstep(cell.sStart[i], cell.sStart[i] + GATHER_SPREAD, swarmP)
        : 0;

      if (g > 0.01) continue;

      const baseAng = i * segmentArc + spinOffset;
      const a0 = baseAng - arcLen * 0.5;
      const a1 = baseAng + arcLen * 0.5;
      ps.moveTo(x + Math.cos(a0) * radius, y + Math.sin(a0) * radius);
      ps.arc(x, y, radius, a0, a1);
    }
  }

  const ctx = drawingContext;
  const blue = Math.min(255, shade + 8);

  ctx.save();
  ctx.lineWidth = baseStroke;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (circleAlpha > 0.004) {
    ctx.strokeStyle = `rgba(${shade},${shade},${blue},${(245 * circleAlpha) / 255})`;
    ctx.stroke(pc);
  }
  if (sticksOn && arcsIn > 0.004) {
    ctx.strokeStyle = `rgba(${shade},${shade},${blue},${(245 * arcsIn) / 255})`;
    ctx.stroke(ps);
  }

  ctx.restore();
}