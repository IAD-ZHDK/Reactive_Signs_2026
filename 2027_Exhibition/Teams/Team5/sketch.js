// Reactive Signs 2026 — Nur Linien, ohne Punkte  (POSTER-VERSION fuer VS Code)
// Schwarz/Weiss, abstrakt, 480 x 1200 px
//
// Zonen (Abstand des Pointers von der Mitte, Referenz 480 x 1200 px):
// - innerhalb R1:   Ausgangsform, kein Tiefeneffekt
// - R1 bis R2:      Tiefeneffekt blendet ein; links: Kreise -> kuerzer werdende Striche
// - jenseits R2:
//     unten (+y)    Kreise (inkl. Tiefe) werden groesser und bleiben so
//     oben  (-y)    jeder Strich faellt einzeln wie Laub, von seiner Position auf dem Kreis aus,
//                   und sammelt sich in EINEM Haufen, der am ganzen unteren Rand beginnt
//     links (-x)    zufaellige Murmurations ueber den ganzen Frame, jede Tiefenschicht unabhaengig
//     rechts (+x)   Striche konzentrieren sich an der ganzen rechten Seite und
//                   streuen nach links immer mehr aus (einzelne Striche)
//
// Alle Striche sind einzelne, unabhaengige Striche in 3 Tiefenschichten.

const FORWARD_SIGN = 1;
const STICK_LAYERS = 3; // 0 = hinten, 1 = mitte, 2 = vorn

// ---------- Display ----------
const PURE_BW = true;      // true = nur reines Weiss auf Schwarz, false = Graustufen fuer die Tiefe
const MIN_LINE_PX = 2.0;   // Mindeststrichstaerke in Pixeln (Display-Aufloesung)

// ---------- Groesse ----------
const FLOWER_RADIUS = 0.24;
const STICKS_PER_CIRCLE = 24;
const STICKS_B = 48;
const MAX_RINGS = 14;

// ---------- Bewegungsradien ----------
const REF_WIDTH = 480;
const R1_REF = 120;
const R2_REF = 260;
const GROW_MAX = 0.8;

// ---------- Bewegung der Ringe ----------
const RING_SPEED = 0.55;
const ROT_SPEED = 0.035;
const ROT_X = 0.25;
const TWIST_X = 0.08;
const TWIST_WAVE = 0.018;
const RING_WAVE = 0.08;
const CENTER_SHIFT = 0.10;
const SPIN_SPEED = 0.22;

// ---------- Einflussbereich ----------
const DEAD_X = 0.08;
const DEAD_Y = 0.13;

// ---------- Uebergang Kreis -> Striche -> Schwarm ----------
const SMOOTH_Y = 0.95;
const CROSSFADE_END = 0.42;
const SWARM_START = 0.52;
const GATHER_SPREAD = 0.78;

// ---------- Tiefeneffekt der Ringe ----------
const FRONT_ZOOM = 1.95;
const SIDE_SHIFT = 0.85;
const DEPTH_SMOOTH = 0.32;

// ---------- 3 Tiefenschichten der geloesten Striche ----------
// color = Graustufen-Variante, colorBW = reines Schwarz/Weiss
const STICK_LAYER_CFG = [
  { speedMult: 0.62, steerLag: 1.6, angLag: 1.8, parallaxX: 0.03, parallaxY: 0.08,
    scale: 0.92, lenMult: 0.82, strokeMult: 0.85,
    color: "rgba(115,122,136,0.58)", colorBW: "rgb(255,255,255)" },
  { speedMult: 0.95, steerLag: 2.8, angLag: 3.0, parallaxX: 0.06, parallaxY: 0.16,
    scale: 1.0, lenMult: 1.0, strokeMult: 1.0,
    color: "rgba(185,192,206,0.80)", colorBW: "rgb(255,255,255)" },
  { speedMult: 1.38, steerLag: 4.6, angLag: 4.8, parallaxX: 0.10, parallaxY: 0.28,
    scale: 1.08, lenMult: 1.24, strokeMult: 1.25,
    color: "rgba(248,250,255,0.98)", colorBW: "rgb(255,255,255)" }
];

// ---------- Agenten (einzelne, unabhaengige Striche) ----------
const AGENT_GROUPS = 40;        // Murmuration-Gruppen pro Schicht
const AGENT_GROUP_SIZE = 18;
const AGENTS_PER_LAYER = AGENT_GROUPS * AGENT_GROUP_SIZE;
const SWARM_SPEED = 0.09;
const SWARM_STICK_LEN = 0.015;
const STEER_GAIN = 3.0;         // Lebendigkeit der Steuerung (hoeher = reaktiver)
const RIGHT_POWER = [2.0, 2.4, 2.9]; // je hoeher, desto dichter am rechten Rand (pro Schicht)

// ---------- Laub-Fall & Haufen ----------
const FALL_DELAY_MAX = 8;       // Sekunden: jeder Strich beginnt zu einem zufaelligen Zeitpunkt
const FALL_START_ZONE = 0.35;   // ab diesem Fall-Gewicht duerfen Striche starten
const PILE_COLS = 96;
const PILE_STEP = 2.2;          // Hoehenzuwachs pro gelandetem Strich (in Strichstaerken)
const PILE_REPOSE = 1.6;        // Boeschung: Strich rutscht zur tieferen Nachbarspalte

let flowerCells = [];

// Tracking & Glaettung
let smoothX = 0;
let smoothY = 0;
let frontX = 0, middleX = 0, backX = 0;
let frontDepth = 0, middleDepth = 0, backDepth = 0;
let spin = 0;
let ringTime = 0;

// Zonen-Zustaende (geglaettet)
let zoneDissolve = 0;     // links / rechts: Kreise -> Striche -> Schwarm
let zoneGrow = 0;         // unten
let zoneFall = 0;         // oben
let zoneLeftDash = 0;     // links R1..R2
let zoneLeftMurm = 0;     // links jenseits R2: Murmuration
let zoneRight = 0;        // rechts jenseits R2: Konzentration rechts

// Haufen
let pileH = new Float32Array(PILE_COLS);
let fallActive = false;

// Agenten pro Tiefenschicht
let layerAgents = [[], [], []];
let agentsW = 0, agentsH = 0;

// Zwischenspeicher pro Ring (3 Schichten)
const RX = new Float64Array(3);
const RY = new Float64Array(3);
const RR = new Float64Array(3);

function setup() {
  createPosterCanvas();
  noCursor();
  background(0);
  buildFlower(MAX_RINGS);
  initAllLayerAgents();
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

// Grundstrichstaerke (nie duenner als MIN_LINE_PX)
function baseStrokeWidth() {
  return Math.max(MIN_LINE_PX, width * 0.004);
}

// ---------- Zone des Pointers (x, y in Canvas-Pixeln) ----------
function evaluatePointerZone(x, y) {
  const k = width / REF_WIDTH;
  const R1 = R1_REF * k;
  const R2 = R2_REF * k;
  const cxp = width / 2;
  const cyp = height / 2;

  const stretchX = R2 / Math.min(R2, cxp * 0.75);
  const dx = (x - cxp) * stretchX;
  const dy = y - cyp;
  const pointerDist = Math.hypot(dx, dy);

  const isLeftHalf = dx < 0 && Math.abs(dx) >= Math.abs(dy);
  const prog = pointerDist <= R1 ? 0 : Math.min(1, (pointerDist - R1) / Math.max(1, R2 - R1));
  const leftDash = isLeftHalf ? prog : 0;

  if (pointerDist <= R1) {
    return { zone: "base", depth: 0, direction: null, intensity: 0, leftDash: 0 };
  }
  if (pointerDist <= R2) {
    return { zone: "depth", depth: prog, direction: null, intensity: prog, leftDash };
  }

  let direction;
  if (Math.abs(dx) >= Math.abs(dy)) direction = dx < 0 ? "left" : "right";
  else direction = dy < 0 ? "top" : "bottom";

  const horizontal = direction === "left" || direction === "right";
  const maxReach = horizontal ? cxp * stretchX : cyp;
  const intensity = Math.min(1, (pointerDist - R2) / Math.max(1, maxReach - R2));

  return {
    zone: "directional",
    depth: 1,
    direction,
    intensity,
    leftDash: direction === "left" ? 1 : 0
  };
}

// =====================================================================
// AGENTEN: einzelne, unabhaengige Striche pro Tiefenschicht
// =====================================================================
function initAllLayerAgents() {
  layerAgents = [[], [], []];
  const baseSp = width * SWARM_SPEED;

  for (let L = 0; L < STICK_LAYERS; L++) {
    const sp = baseSp * STICK_LAYER_CFG[L].speedMult;
    for (let i = 0; i < AGENTS_PER_LAYER; i++) {
      const a = random(TWO_PI);
      layerAgents[L].push({
        x: random(width),
        y: random(height),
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

  // Gewichte der Verhaltensweisen
  const wM = zoneLeftMurm * (1 - zoneFall);
  const wR = zoneRight * (1 - zoneFall) * (1 - wM);
  const wIdle = constrain(1 - wM - wR, 0, 1);

  const vmax = sp * (1.35 + 0.55 * wM);
  const margin = width * 0.04;
  const cx = width / 2, cy = height / 2;
  const steerFactor = Math.min(1, dt * cfg.steerLag * STEER_GAIN);
  const murmSepR = width * 0.024;
  const murmSepR2 = murmSepR * murmSepR;
  const pw = RIGHT_POWER[L];

  for (let i = 0; i < n; i++) {
    const a = list[i];
    const gi = Math.floor(i / GS);
    let ax = 0, ay = 0;

    // Ruhiges, zufaelliges Treiben (Mitte / oben / unten)
    if (wIdle > 0.005) {
      const calmAng = noise(i * 5.19 + L * 31, t * 0.09) * TWO_PI * 2;
      ax += wIdle * (Math.cos(calmAng) * sp * 0.65 - a.vx * 1.6);
      ay += wIdle * (Math.sin(calmAng) * sp * 0.65 - a.vy * 1.6);
    }

    // LINKS: Murmuration - Gruppen mit eigenem Flugweg ueber den ganzen Frame,
    // jede Tiefenschicht hat ihre eigenen Gruppen und Wege
    if (wM > 0.005) {
      const gSeed = L * 97 + gi * 23.7;
      const f1 = 0.07 + 0.05 * hash(gSeed + 1.1);
      const f2 = 0.06 + 0.05 * hash(gSeed + 2.2);
      const fcx = cx
        + Math.sin(t * f1 * 2 + gSeed) * width * 0.40 * (0.6 + 0.4 * hash(gSeed + 3.3))
        + Math.sin(t * f1 * 0.7 + gSeed * 2) * width * 0.08;
      const fcy = cy
        + Math.sin(t * f2 * 2 + gSeed * 1.7) * height * 0.42 * (0.6 + 0.4 * hash(gSeed + 4.4))
        + Math.sin(t * f2 * 0.8 + gSeed * 3) * height * 0.08;

      let gCohX = 0, gCohY = 0, gAlX = 0, gAlY = 0, gCnt = 0;
      let gSepX = 0, gSepY = 0;
      const startIdx = gi * GS;
      const endIdx = Math.min(n, startIdx + GS);

      for (let j = startIdx; j < endIdx; j++) {
        if (j === i) continue;
        const q = list[j];
        const dx = q.x - a.x, dy = q.y - a.y;
        const d2 = dx * dx + dy * dy;
        gCohX += q.x; gCohY += q.y;
        gAlX += q.vx; gAlY += q.vy;
        gCnt++;
        if (d2 < murmSepR2) {
          const d = Math.sqrt(d2) || 1;
          const k = 1 - d / murmSepR;
          gSepX -= dx / d * k;
          gSepY -= dy / d * k;
        }
      }

      const cohX = gCnt > 0 ? gCohX / gCnt : fcx;
      const cohY = gCnt > 0 ? gCohY / gCnt : fcy;
      const alX = gCnt > 0 ? gAlX / gCnt : sp;
      const alY = gCnt > 0 ? gAlY / gCnt : 0;

      // Schwarmwelle (laeuft durch die Gruppe)
      const wavePhase = t * 1.85 + a.x * 0.008 + a.y * 0.006 + L * 1.4 + gi * 0.9;
      const waveX = Math.cos(wavePhase) * sp * 0.75;
      const waveY = Math.sin(wavePhase) * sp * 0.95;

      ax += wM * ((fcx - a.x) * 0.75 + (cohX - a.x) * 1.45 + (alX - a.vx) * 1.85 + gSepX * sp * 3.8 + waveX);
      ay += wM * ((fcy - a.y) * 0.75 + (cohY - a.y) * 1.45 + (alY - a.vy) * 1.85 + gSepY * sp * 3.8 + waveY);
    }

    // RECHTS: Konzentration an der ganzen rechten Seite, nach links immer mehr gestreut.
    // Jeder Strich hat sein eigenes Zuhause (dichte Verteilung zum rechten Rand hin)
    // und wandert individuell darum herum.
    if (wR > 0.005) {
      const u = hash(L * 829 + i * 53.1 + 2.3);
      const hy = hash(L * 613 + i * 29.3 + 5.7);
      const homeX = width * (0.955 - 0.94 * Math.pow(u, pw));
      const homeY = height * (0.03 + 0.94 * hy);

      // Streuung waechst, je weiter links das Zuhause liegt
      const leftness = 1 - homeX / width;
      const ox = (noise(i * 1.7 + L * 11.3, t * 0.15) - 0.5) * width * (0.04 + 0.35 * leftness);
      const oy = (noise(i * 2.9 + L * 7.7, t * 0.13 + 50) - 0.5) * height * 0.10;
      const nAng = noise(i * 2.13 + L * 19.7, t * 0.2 + 90) * TWO_PI * 2;

      ax += wR * ((homeX + ox - a.x) * 0.9 + Math.cos(nAng) * sp * 1.0 - a.vx * 1.4);
      ay += wR * ((homeY + oy - a.y) * 0.9 + Math.sin(nAng) * sp * 1.0 - a.vy * 1.4);
    }

    // Weicher Rand
    let bx = 0, by = 0;
    if (a.x < margin) bx = (margin - a.x) / margin;
    else if (a.x > width - margin) bx = -(a.x - (width - margin)) / margin;
    if (a.y < margin) by = (margin - a.y) / margin;
    else if (a.y > height - margin) by = -(a.y - (height - margin)) / margin;
    ax += bx * sp * 2.8;
    ay += by * sp * 2.8;

    // Integration mit schichtspezifischer Traegheit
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

// =====================================================================
// LAUB-FALL: Zustand pro Strich
//   0 = noch auf dem Kreis, 1 = faellt, 2 = liegt im Haufen, 3 = startet ausserhalb (faellt nie)
// =====================================================================
function resetFall() {
  for (const cell of flowerCells) {
    cell.fState.fill(0);
    cell.fT.fill(0);
  }
  pileH.fill(0);
  fallActive = false;
}

// Haufen: Strich landet in Spalte c und rutscht bei zu steiler Boeschung zur tieferen Nachbarspalte.
function landOnPile(x, inc) {
  const colW = width / PILE_COLS;
  let c = constrain(Math.floor(x / colW), 0, PILE_COLS - 1);
  const c0 = c;
  const repose = inc * PILE_REPOSE;
  for (let k = 0; k < 8; k++) {
    const l = c > 0 ? pileH[c - 1] : Infinity;
    const r = c < PILE_COLS - 1 ? pileH[c + 1] : Infinity;
    if (l < pileH[c] - repose && l <= r) c--;
    else if (r < pileH[c] - repose) c++;
    else break;
  }
  const y = height - 1.5 - pileH[c];
  pileH[c] = Math.min(pileH[c] + inc, height * 0.16);
  return { x: x + (c - c0) * colW, y };
}

// =====================================================================
// GELOESTE STRICHE: Schwarm- und Fallzustand, getrennt nach Tiefenschicht
// =====================================================================
function drawLayered3DSwarmSticks(ctx, baseStroke, t, dt, dirA, dirB, rings, p) {
  const dir = Math.max(dirA, dirB);
  const useA = dirA >= dirB;
  const S = useA ? STICKS_PER_CIRCLE : STICKS_B;
  const swarmP = smootherstep(SWARM_START, 1.0, dir);

  if (zoneFall > 0.02) fallActive = true;
  else if (fallActive) resetFall();
  const fallOn = fallActive;

  if (swarmP <= 0.002 && !fallOn) return;

  const { unit, baseUnit, rotation, twist, LP } = p;
  const centerX = width / 2 + smoothX * width * CENTER_SHIFT;
  const centerY = height / 2;
  const cx = width / 2;
  const cy = height / 2;

  const leftShrink = constrain(zoneLeftDash, 0, 1);
  const arcFrac = useA
    ? lerp(1.04, 0.24, Math.max(smootherstep(0.18, 0.88, dir), leftShrink * 0.85))
    : lerp(1.04, 0.56, smootherstep(0.18, 0.78, dir));
  const segmentArc = TWO_PI / S;
  const arcLen = segmentArc * arcFrac;
  const count = 3 * rings * (rings + 1) + 1;

  const layerPaths = [new Path2D(), new Path2D(), new Path2D()];
  const layerXRefs = [backX, middleX, frontX];
  const par = (1 - zoneFall) * (1 - zoneRight * 0.9) * (1 - zoneLeftMurm * 0.7);
  const wf = zoneFall;
  const pileInc = baseStroke * PILE_STEP;
  const fdt = Math.min(dt, 0.05);

  for (let cIdx = 0; cIdx < count; cIdx++) {
    const cell = flowerCells[cIdx];

    // Position des Rings in jeder der 3 Tiefenschichten (identisch zu drawFlowerLayer)
    for (let L = 0; L < 3; L++) {
      const lp = LP[L];
      const ringAng = rotation + lp.rot + twist * cell.k;
      const cosA = Math.cos(ringAng);
      const sinA = Math.sin(ringAng);
      const spacing = unit * lp.zoom;
      RX[L] = centerX + (cell.x * cosA - cell.y * sinA) * spacing + lp.shift * baseUnit * cell.outerWeight;
      RY[L] = centerY + (cell.x * sinA + cell.y * cosA) * spacing;
      RR[L] = spacing * (1 + RING_WAVE * Math.sin(ringTime * 0.9 - cell.k * 0.5));
    }
    const spinOffset = spin + cell.phi;

    for (let i = 0; i < S; i++) {
      const L = Math.min(2, Math.floor(cell.sDepth[i] * 3));
      const cfg = STICK_LAYER_CFG[L];
      const radius = RR[L];
      const baseAng = i * segmentArc + spinOffset;
      const startX = RX[L] + Math.cos(baseAng) * radius;
      const startY = RY[L] + Math.sin(baseAng) * radius;
      const tangentAng = baseAng + HALF_PI;
      const ringStickLen = Math.max(3.0, arcLen * radius * (1 - leftShrink * 0.45));

      // ----- Fall-Zustandsmaschine -----
      let st = cell.fState[i];
      if (fallOn && i < STICKS_PER_CIRCLE) {
        if (st === 0 && zoneFall > FALL_START_ZONE) {
          cell.fT[i] += fdt;
          if (cell.fT[i] > cell.fDelay[i]) {
            if (startX > 0 && startX < width && startY < height * 0.98) {
              // faellt von genau dieser Position auf dem Kreis los
              cell.fState[i] = 1;
              cell.fOX[i] = startX;
              cell.fOY[i] = startY;
              cell.fY[i] = 0;
              cell.fV[i] = 0;
              st = 1;
            } else {
              cell.fState[i] = 3;
              st = 3;
            }
          }
        }
        if (st === 1) {
          const h = cell.fH[i];
          const vT = height * (0.09 + 0.09 * h);
          cell.fV[i] += (vT - cell.fV[i]) * Math.min(1, fdt * 1.2);
          cell.fY[i] += cell.fV[i] * fdt;
          const ramp = Math.min(1, cell.fY[i] / (height * 0.05));
          const sway = Math.sin(t * (0.8 + 0.9 * h) + cell.fPh[i]) * width * 0.07 * (0.4 + cell.fH2[i]) * ramp;
          const fx = cell.fOX[i] + sway;
          const fy = cell.fOY[i] + cell.fY[i];
          const colW = width / PILE_COLS;
          const col = constrain(Math.floor(fx / colW), 0, PILE_COLS - 1);
          const groundY = height - 1.5 - pileH[col];
          if (fy >= groundY) {
            const land = landOnPile(fx, pileInc);
            cell.fLX[i] = land.x;
            cell.fLY[i] = land.y;
            cell.fLA[i] = (cell.fH2[i] - 0.5) * 0.9; // fast waagrecht
            cell.fState[i] = 2;
            st = 2;
          }
        }
      }
      const falling = st === 1 || st === 2;

      // ----- normale Position (Kreis oder Schwarm) -----
      const g = swarmP > 0
        ? smootherstep(cell.sStart[i], cell.sStart[i] + GATHER_SPREAD, swarmP)
        : 0;
      if (g <= 0.002 && !falling) continue;

      let px = startX, py = startY, ang = tangentAng, len = ringStickLen;

      if (g > 0.002) {
        const ag = layerAgents[L][cell.sAgent[i] % AGENTS_PER_LAYER];
        const ja = cell.sAng[i] + t * (0.15 + L * 0.08) * cell.sDir[i];
        const js = width * 0.016 * cell.sJit[i] * cfg.scale;
        const relX = (ag.x + Math.cos(ja) * js) - cx;
        const relY = (ag.y + Math.sin(ja) * js) - cy;

        const tx = cx + relX * cfg.scale + layerXRefs[L] * width * cfg.parallaxX * par;
        const ty = cy + relY * cfg.scale + smoothY * height * cfg.parallaxY * (L - 1) * 0.35 * par;

        px = startX + (tx - startX) * g;
        py = startY + (ty - startY) * g;
        ang = lineAngleLerp(tangentAng, ag.ang, g);
        const targetLen = width * SWARM_STICK_LEN * cfg.lenMult * (1 - leftShrink * 0.25);
        len = ringStickLen + (targetLen - ringStickLen) * g;
      }

      // ----- Fall-/Haufenposition einblenden -----
      if (falling && wf > 0.002) {
        const leafLen = width * SWARM_STICK_LEN * cfg.lenMult * 1.3;
        let fpx, fpy, fang, flen;
        if (st === 1) {
          const h = cell.fH[i];
          const ramp = Math.min(1, cell.fY[i] / (height * 0.05));
          const sway = Math.sin(t * (0.8 + 0.9 * h) + cell.fPh[i]) * width * 0.07 * (0.4 + cell.fH2[i]) * ramp;
          fpx = cell.fOX[i] + sway;
          fpy = cell.fOY[i] + cell.fY[i];
          const tumble = HALF_PI + Math.sin(t * (1.6 + h) + cell.fPh[i]) * 1.1;
          fang = lineAngleLerp(tangentAng, tumble, ramp);
          flen = lerp(ringStickLen, leafLen, ramp);
        } else {
          fpx = cell.fLX[i];
          fpy = cell.fLY[i];
          fang = cell.fLA[i];
          flen = leafLen;
        }
        px = lerp(px, fpx, wf);
        py = lerp(py, fpy, wf);
        ang = lineAngleLerp(ang, fang, wf);
        len = lerp(len, flen, wf);
      }

      const lx = Math.cos(ang) * len * 0.5;
      const ly = Math.sin(ang) * len * 0.5;
      layerPaths[L].moveTo(px - lx, py - ly);
      layerPaths[L].lineTo(px + lx, py + ly);
    }
  }

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let L = 0; L < STICK_LAYERS; L++) {
    const cfg = STICK_LAYER_CFG[L];
    ctx.lineWidth = Math.max(MIN_LINE_PX, baseStroke * cfg.strokeMult);
    ctx.strokeStyle = PURE_BW ? cfg.colorBW : cfg.color;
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
  const baseUnit = width * FLOWER_RADIUS * (1 + zoneGrow * GROW_MAX);

  const rotation = ringTime * ROT_SPEED + smoothX * ROT_X;
  const twist = smoothX * TWIST_X + Math.sin(ringTime * 0.25) * TWIST_WAVE;

  const visibleRadius = Math.hypot(width / 2, height / 2) / Math.max(baseUnit * ringScale, 8);
  const rings = Math.min(MAX_RINGS, Math.ceil((visibleRadius + SIDE_SHIFT + 2) / 0.866));

  // Unabhaengige Tiefenebenen
  const backSpread = backDepth * backDepth * (3 - 2 * backDepth);
  const midSpread = middleDepth * middleDepth * (3 - 2 * middleDepth);
  const frontSpread = frontDepth * frontDepth * (3 - 2 * frontDepth);

  const LP = [
    { rot: -backSpread * 0.095, zoom: 1 + backSpread * 0.14, shift: backX * backSpread * SIDE_SHIFT * 0.22 },
    { rot: -midSpread * 0.042, zoom: 1 + midSpread * 0.42, shift: middleX * midSpread * SIDE_SHIFT * 0.62 },
    { rot: 0, zoom: 1 + frontSpread * (FRONT_ZOOM - 1), shift: frontX * frontSpread * SIDE_SHIFT }
  ];

  blendMode(ADD);

  // Oben: Kreise brechen zu Strichen auf (ohne zu sammeln), dann fallen sie einzeln
  const dirA = constrain(Math.max(zoneDissolve, zoneLeftDash * 0.85, zoneFall * 0.5), 0, 1);
  const dirB = 0;

  const unit = baseUnit * ringScale;
  const common = { unit, baseUnit, rotation, twist, dirA, dirB, rings };

  if (backSpread > 0.001) {
    drawFlowerLayer({ ...common, depthRot: LP[0].rot, zoom: LP[0].zoom, shift: LP[0].shift, shade: 68 });
  }
  if (midSpread > 0.001) {
    drawFlowerLayer({ ...common, depthRot: LP[1].rot, zoom: LP[1].zoom, shift: LP[1].shift, shade: 145 });
  }
  drawFlowerLayer({ ...common, depthRot: LP[2].rot, zoom: LP[2].zoom, shift: LP[2].shift, shade: 245 });

  drawLayered3DSwarmSticks(drawingContext, baseStrokeWidth(), t, dt, dirA, dirB, rings,
    { unit, baseUnit, rotation, twist, LP });

  blendMode(BLEND);
}

function updateTracking(dt) {
  // Position nur ueber das Poster-Framework (nicht mouseX / mouseY)
  const rawX = Number.isFinite(poster.posNormal.x) ? poster.posNormal.x : 0.5;
  const rawY = Number.isFinite(poster.posNormal.y) ? poster.posNormal.y : 0.5;

  const targetX = dead(constrain(rawX * 2 - 1, -1, 1), DEAD_X);
  const targetY = dead(constrain(rawY * 2 - 1, -1, 1) * FORWARD_SIGN, DEAD_Y);

  smoothX = follow(smoothX, targetX, dt, 0.28);
  smoothY = follow(smoothY, targetY, dt, SMOOTH_Y);

  const z = evaluatePointerZone(
    constrain(rawX, 0, 1) * width,
    constrain(rawY, 0, 1) * height
  );
  const directional = z.zone === "directional";
  const dir = z.direction;

  const targetDepth = constrain(z.depth, 0, 1);

  const sideZone = directional && (dir === "left" || dir === "right");
  const targetDissolve = sideZone ? 0.75 + 0.25 * z.intensity : 0;
  const targetGrow = directional && dir === "bottom" ? z.intensity : 0;
  const targetFall = directional && dir === "top" ? 1 : 0;
  const targetLeftMurm = directional && dir === "left" ? 1 : 0;
  const targetRight = directional && dir === "right" ? 1 : 0;

  zoneDissolve = follow(zoneDissolve, targetDissolve, dt, SMOOTH_Y);
  zoneGrow = follow(zoneGrow, targetGrow, dt, 0.6);
  zoneFall = follow(zoneFall, targetFall, dt, 0.6);
  zoneLeftDash = follow(zoneLeftDash, z.leftDash, dt, 0.35);
  zoneLeftMurm = follow(zoneLeftMurm, targetLeftMurm, dt, 0.8);
  zoneRight = follow(zoneRight, targetRight, dt, 0.8);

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
      sDir: new Array(S), sStart: new Array(S), sDepth: new Array(S),
      // Laub-Fall pro Strich
      fState: new Uint8Array(S),
      fT: new Float32Array(S),
      fDelay: new Float32Array(S),
      fOX: new Float32Array(S), fOY: new Float32Array(S),
      fY: new Float32Array(S), fV: new Float32Array(S),
      fLX: new Float32Array(S), fLY: new Float32Array(S), fLA: new Float32Array(S),
      fH: new Float32Array(S), fH2: new Float32Array(S), fPh: new Float32Array(S)
    };
    for (let i = 0; i < S; i++) {
      const h1 = hash(seed + i * 19.1 + 3.3);
      cell.sAgent[i] = Math.floor(h1 * AGENTS_PER_LAYER) % AGENTS_PER_LAYER;
      cell.sJit[i] = hash(seed + i * 43.1 + 7.7);
      cell.sAng[i] = hash(seed + i * 79.7 + 11.1) * TWO_PI;
      cell.sDir[i] = h1 < 0.5 ? 1 : -1;
      cell.sStart[i] = hash(seed + i * 61.3 + 5.5) * (1 - GATHER_SPREAD);
      cell.sDepth[i] = hash(seed + i * 91.7 + 13.9);

      cell.fDelay[i] = hash(seed + i * 37.9 + 21.3) * FALL_DELAY_MAX;
      cell.fH[i] = hash(seed + i * 53.3 + 33.1);
      cell.fH2[i] = hash(seed + i * 67.7 + 41.9);
      cell.fPh[i] = hash(seed + i * 71.3 + 55.5) * TWO_PI;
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
  const baseStroke = baseStrokeWidth();

  const dir = Math.max(dirA, dirB);
  const useA = dirA >= dirB;
  const S = useA ? STICKS_PER_CIRCLE : STICKS_B;
  const sticksOn = dir >= 0.004;

  const leftShrink = constrain(zoneLeftDash, 0, 1);
  const arcsIn = Math.max(smootherstep(0.0, CROSSFADE_END, dir), leftShrink);
  const breakP = useA
    ? Math.max(smootherstep(0.18, 0.88, dir), leftShrink)
    : smootherstep(0.18, 0.78, dir);
  const arcFrac = useA
    ? lerp(1.04, 0.14, breakP) * (1 - leftShrink * 0.45)
    : lerp(1.04, 0.56, breakP);
  const swarmP = smootherstep(SWARM_START, 1.0, dir);
  const circleAlpha = 1 - arcsIn;

  const segmentArc = TWO_PI / S;
  const arcLen = segmentArc * arcFrac;
  const hideFalling = zoneFall > 0.3;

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
      // Striche, die schon fallen oder im Haufen liegen, sind nicht mehr Teil des Kreises
      if (hideFalling && cell.fState[i] !== 0 && cell.fState[i] !== 3) continue;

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

  // Reines Weiss bei PURE_BW, sonst die Graustufen der Tiefenschichten
  const r = PURE_BW ? 255 : shade;
  const b = PURE_BW ? 255 : Math.min(255, shade + 8);
  const alphaBase = PURE_BW ? 1 : 245 / 255;

  ctx.save();
  ctx.lineWidth = baseStroke;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (circleAlpha > 0.004) {
    ctx.strokeStyle = `rgba(${r},${r},${b},${alphaBase * circleAlpha})`;
    ctx.stroke(pc);
  }
  if (sticksOn && arcsIn > 0.004) {
    ctx.strokeStyle = `rgba(${r},${r},${b},${alphaBase * arcsIn})`;
    ctx.stroke(ps);
  }

  ctx.restore();
}