// Reactive Signs 2026 — write your poster here.
// Gil Kaufmann, Natalie Rachoi, Sarah Müller
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

// ---------- Einstellungen zum Herumspielen ----------
const DANDELIONS = [           // Position (Anteil von Breite / Höhe)
  { x: 0.20, y: 0.14 },
  { x: 0.80, y: 0.40 },
  { x: 0.32, y: 0.76 },
];
const STRANDS = 70;            // Fäden pro Dandelion (jedes abgespaltene bekommt eigene dazu)
const LEN_FAR = [0.04, 0.11];  // Länge der Fäden, wenn man weit weg ist (Anteil der Breite)
const LEN_NEAR = [0.14, 0.48]; // Länge, wenn man ganz nah ist
const TWIGS = 3;               // Verzweigungen pro Faden
const TWIG_DEPTH = 2;          // wie oft sich Zweige nochmals verzweigen

const GROW_START = 0.0;        // ab wie nah das Wachsen anfängt (0 = ganz weit weg, 1 = ganz nah)
const GROW_FULL = 0.6;         // ab wie nah sie ganz ausgewachsen sind
const CONNECT_FROM = 0.35;     // ab wie nah die Dandelions sich verbinden
const CONNECT_FULL = 0.85;     // ab wie nah die Verbindungen ganz da sind

const SPLIT_PARTS = 3;         // in wie viele Teile sich ein Dandelion teilt (3 → bis zu 9 Dandelions)
const SPLIT_FROM = 0.65;       // Position (x), ab der das Teilen beginnt (1 = ganz rechts, 0 = ganz links)
const SPLIT_FULL = 0.2;        // Position (x), bei der alle ganz geteilt sind
const SPLIT_SEED = 6;          // andere Zahl = andere Verteilung der Teile (ausprobieren!)
const SIZE_RANGE = [0.5, 1.25];// die Teile sind unterschiedlich gross
const GROW_VARIETY = 0.35;     // wie unterschiedlich schnell sie wachsen (0 = alle gleich)
const NEIGHBOURS = 2;          // mit wie vielen Nachbarn sich jedes Dandelion verbindet
const REACH_WIDTH = 0.7;       // wie breit der «Arm» ist, der zum Nachbarn wächst (Winkel)
const LUMPY = 0.8;             // wie unregelmässig die Form ist (0 = rund, 1 = sehr ungleich)

const LINE = 0.0028;           // Strichstärke (Anteil der Breite) – fürs LED-Raster nicht zu dünn
const ALPHA = 170;             // Deckkraft der Linien (0–255), Überlagerung macht Dichte
const BLACK_BG = true;         // true = weisse Linien auf Schwarz, false = schwarz auf Weiss

const WOBBLE = 0.9;            // wie stark sich die Fäden krümmen
const JAG = 0.0035;            // wie zittrig (handgezeichnet) die Linien sind
const PULL = 0.12;             // wie stark alles auf die Seite der Person gezogen wird

const AVOID = false;           // Ausweichen: Fäden halten Abstand zur Person (noch Test, keine Prio)
const AVOID_RADIUS = 0.18;     // Grösse der «Silhouette» (Anteil der Breite)

const SMOOTHING = 0.03;        // wie träge alles der Person folgt (kleiner = ruhiger)
const IDLE_DELAY = 8000;       // ms ohne Bewegung → «niemand da»
const MIRROR_X = false;        // true, falls links/rechts von der Kamera vertauscht ist
const PIXEL_DENSITY = 1;       // 1 = schneller (Retina-MacBook)

// ---------- intern ----------
let plants = [];
let person = { x: 0.5, near: 0, presence: 0, split: 0 };
let lastMove = -IDLE_DELAY;
let prevX = 0, prevY = 0;
let showDebug = false;
let T = 0;
let pullX = 0;

async function setup() {
  createPosterCanvas();
  pixelDensity(PIXEL_DENSITY);
  prevX = poster.position.x;
  prevY = poster.position.y;

  for (let d of DANDELIONS) {
    // Teil 0 bleibt an Ort, die anderen kommen in layoutParts() dazu
    let parts = [{ dx: 0, dy: 0, size: 1, delay: random(GROW_VARIETY * 0.4), lump: random(1000) }];
    let p = { home: d, strands: [], g: 0, parts, speed: random(0.025, 0.055) };
    for (let i = 0; i < STRANDS * SPLIT_PARTS; i++) {
      p.strands.push({
        part: floor(i / STRANDS),
        ang: random(TWO_PI),
        far: random(LEN_FAR[0], LEN_FAR[1]),
        near: random(LEN_NEAR[0], LEN_NEAR[1]) * (random() < 0.15 ? 0.5 : 1),
        reach: random(0.45, 0.8),         // wie weit er Richtung Nachbar wächst
        reacher: random() < 0.75,          // nicht jeder Faden in der Richtung greift hinüber
        delay: pow(random(), 1.5) * 0.6,   // manche wachsen früher, manche später
        seed: random(1000),
        jag: makeJag(),
        twigs: makeTwigs(TWIG_DEPTH),
      });
    }
    plants.push(p);
  }

  layoutParts();

  buildEdges();
}

// Verbindungen: jedes Dandelion (auch jedes abgespaltene Teil) verbindet sich mit
// seinen nächsten Nachbarn. Die drei Haupt-Dandelions sind immer untereinander verbunden.
let edges = [];
function buildEdges() {
  let asp = height / width;
  let nodes = [];
  plants.forEach((p, pi) => p.parts.forEach((q, k) =>
    nodes.push({ pi, k, x: p.home.x + q.dx, y: p.home.y + q.dy })));
  let key = new Set();
  let add = (i, j) => {
    let a = nodes[i], b = nodes[j];
    let id = min(i, j) + '-' + max(i, j);
    if (i === j || key.has(id)) return;
    key.add(id);
    let e = { a, b, delay: random(0.45) };
    edges.push(e);
  };
  nodes.forEach((a, i) => {
    let order = nodes.map((b, j) => ({ j, d: dist(a.x, a.y * asp, b.x, b.y * asp) }))
      .filter(o => o.j !== i).sort((u, v) => u.d - v.d);
    for (let n = 0; n < NEIGHBOURS; n++) add(i, order[n].j);
  });
  // die drei Haupt-Dandelions immer verbinden
  let mains = nodes.map((n, i) => n.k === 0 ? i : -1).filter(i => i >= 0);
  for (let i = 0; i < mains.length; i++)
    for (let j = i + 1; j < mains.length; j++) add(mains[i], mains[j]);
}

// Verteilt die abgespaltenen Teile locker übers Plakat
// (es gibt dichtere und leerere Stellen, wirkt weniger «angerichtet»).
// Danach geht jeder Platz an das nächstgelegene Dandelion (das wandert dann dorthin).
function layoutParts() {
  randomSeed(SPLIT_SEED);
  let asp = height / width;
  let taken = DANDELIONS.map(d => ({ x: d.x, y: d.y }));
  let extra = DANDELIONS.length * (SPLIT_PARTS - 1);
  let spots = [];
  for (let n = 0; n < extra; n++) {
    // ein paar zufällige Kandidaten, davon der mit am meisten Platz:
    // nicht ganz zufällig (sonst Klumpen), nicht ganz gleichmässig (sonst «angerichtet»)
    let best = null, bestD = -1;
    for (let k = 0; k < 6; k++) {
      let c = { x: random(0.1, 0.9), y: random(0.05, 0.95) };
      let dmin = Infinity;
      for (let t of taken) dmin = min(dmin, dist(c.x, c.y * asp, t.x, t.y * asp));
      if (dmin > bestD) { bestD = dmin; best = c; }
    }
    taken.push(best);
    spots.push(best);
  }
  // Plätze verteilen: immer das kürzeste noch freie Paar Dandelion–Platz zuerst
  let pairs = [];
  spots.forEach((sp, si) => plants.forEach((p, pi) =>
    pairs.push({ si, pi, d: dist(sp.x, sp.y * asp, p.home.x, p.home.y * asp) })));
  pairs.sort((a, b) => a.d - b.d);
  let used = new Set();
  for (let pr of pairs) {
    let p = plants[pr.pi];
    if (used.has(pr.si) || p.parts.length >= SPLIT_PARTS) continue;
    used.add(pr.si);
    let sp = spots[pr.si];
    p.parts.push({ dx: sp.x - p.home.x, dy: sp.y - p.home.y,
      size: random(SIZE_RANGE[0], SIZE_RANGE[1]), delay: random(GROW_VARIETY), lump: random(1000) });
  }
  randomSeed(millis() + 1);
}

function makeJag() {
  let j = [];
  for (let i = 0; i <= 16; i++) j.push(random(-1, 1));
  return j;
}

function makeTwigs(depth) {
  let t = [];
  if (depth <= 0) return t;
  for (let i = 0; i < TWIGS; i++) {
    t.push({
      t: random(0.35, 0.95),                       // wo am Faden der Zweig abgeht
      da: random(0.3, 0.9) * (random() < 0.5 ? -1 : 1),
      len: random(0.2, 0.45),
      th: random(0.1, 0.8),                        // ab welchem Wachstum er erscheint
      seed: random(1000),
      jag: makeJag(),
      kids: makeTwigs(depth - 1),
    });
  }
  return t;
}

function draw() {
  T = millis() / 1000;
  readPerson();

  background(BLACK_BG ? 0 : 255);

  pullX = (person.x - 0.5) * 2 * person.presence * PULL * width;

  // Wachstum pro Dandelion: alle wachsen mit der Nähe, die auf der Seite der Person etwas mehr
  for (let p of plants) {
    let side = 1 - min(abs(person.x - p.home.x) * 1.4, 1);
    let grow = constrain((person.near - GROW_START) / (GROW_FULL - GROW_START), 0, 1);
    let target = grow * lerp(0.75, 1, side);
    p.g = lerp(p.g, target, p.speed);
  }

  // Gezeichnet wird direkt mit dem Canvas (drawingContext): ein Pfad pro Faden
  // samt Zweigen – das ist viel schneller als p5-Shapes, sieht aber gleich aus.
  ctx = drawingContext;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'bevel';
  ctx.strokeStyle = BLACK_BG ? `rgba(255,255,255,${ALPHA / 255})` : `rgba(0,0,0,${ALPHA / 255})`;

  // wie weit jeder Teil schon abgespalten ist (die Teile lösen sich nacheinander)
  for (let p of plants) {
    p.off = p.parts.map((q, k) => {
      if (k === 0) return 0;
      let start = (k - 1) / (SPLIT_PARTS - 1) * 0.5;
      return ease(constrain((person.split - start) / (1 - start), 0, 1));
    });
  }

  // Verbindungen
  let link = constrain((person.near - CONNECT_FROM) / (CONNECT_FULL - CONNECT_FROM), 0, 1);
  // Statt eigener Verbindungsfäden wachsen die Fäden selbst zum Nachbarn hinüber:
  // hier wird für jedes Dandelion gesammelt, wohin und wie stark es gerade «greift».
  let reachOf = {};
  for (let e of edges) {
    let vis = 1;   // ein abgespaltener Teil greift erst, wenn er sich gelöst hat
    for (let n of [e.a, e.b]) if (n.k > 0) vis = min(vis, plants[n.pi].off[n.k]);
    let ge = ease(constrain((link - e.delay) / (1 - e.delay), 0, 1)) * vis;
    if (ge < 0.01) continue;
    let A = nodePos(e.a), B = nodePos(e.b);
    let ax = A.x * width, ay = A.y * height, bx = B.x * width, by = B.y * height;
    let D = dist(ax, ay, bx, by);
    if (D < 0.05 * width) continue;   // noch am gleichen Ort
    let th = atan2(by - ay, bx - ax);
    (reachOf[e.a.pi + '_' + e.a.k] ??= []).push({ th, D, g: ge });
    (reachOf[e.b.pi + '_' + e.b.k] ??= []).push({ th: th + PI, D, g: ge });
  }

  // Dandelions
  ctx.lineWidth = max(1, LINE * width);
  for (let p of plants) {
    let off = p.off;
    for (let s of p.strands) {
      let q = p.parts[s.part], o = off[s.part];
      // jeder Teil wächst etwas anders schnell (eigene Verzögerung)
      let dl = s.part === 0 ? q.delay : q.delay * o;
      let gp = constrain((p.g - dl) / (1 - dl), 0, 1);
      let gs = ease(constrain((gp - s.delay * 0.5) / (1 - s.delay * 0.5), 0, 1));
      // unregelmässige Form: auf manchen Seiten wachsen die Fäden länger als auf anderen
      let lump = noise(q.lump + 1.3 * cos(s.ang), q.lump + 1.3 * sin(s.ang), T * 0.03);
      let shape = constrain(1 + LUMPY * (lump - 0.5) * 3.2, 0.25, 1.8);
      let L = lerp(s.far, s.near * shape, gs) * width * lerp(1, q.size, o);
      // Fäden, die Richtung Nachbar zeigen, wachsen zu ihm hinüber und biegen sich zu ihm hin
      // Fäden, die Richtung Nachbar zeigen, verzweigen sich von ihrer Spitze aus
      // Schritt für Schritt zu ihm hin (der Faden selbst wird nicht länger)
      let reachLen = 0, reachDir = 0, steer = 0;
      let reaches = s.reacher && reachOf[plants.indexOf(p) + '_' + s.part];
      if (reaches) {
        let bestW = 0, best = null;
        for (let r of reaches) {
          let d = abs(((s.ang - r.th + PI) % TWO_PI + TWO_PI) % TWO_PI - PI);
          let w = r.g * pow(max(0, 1 - d / REACH_WIDTH), 1.5);
          if (w > bestW) { bestW = w; best = r; }
        }
        if (best) {
          let dd = ((best.th - s.ang + PI) % TWO_PI + TWO_PI) % TWO_PI - PI;
          steer = dd * bestW * 0.4;
          reachDir = dd;
          reachLen = max(0, best.D * s.reach - L) * bestW;
        }
      }
      ctx.beginPath();
      let ox = p.home.x + q.dx * o, oy = p.home.y + q.dy * o;
      // weich nachführen: wenn sich ändert, wohin ein Faden greift (z.B. beim Teilen),
      // biegt er sich langsam um, statt zu verschwinden und neu zu wachsen
      if (s.sL === undefined) { s.sL = L; s.sA = 0; s.sR = 0; s.sD = 0; }
      s.sL = lerp(s.sL, L, 0.06);
      s.sA = lerp(s.sA, steer, 0.04);
      s.sR = lerp(s.sR, reachLen, 0.05);
      s.sD = lerp(s.sD, reachDir, 0.04);
      L = s.sL;
      let ang = s.ang + s.sA;
      // abgespaltene Teile wachsen beim Herauswandern aus dem Nichts
      if (s.part > 0) {
        if (o < 0.01) continue;
        L *= o;
      }
      let home = { x: ox, y: oy };
      let tip = drawBranch(ox * width, oy * height, ang, L, s.seed, s.jag, s.twigs, gs, home, 1);
      if (s.sR > 3) drawReach(tip[0], tip[1], tip[2], s.ang + s.sD, s.sR, 0, s.seed, home);
      ctx.stroke();
    }
  }

  if (showDebug) drawDebug();
}

let ctx;
function ease(x) { return x * x * (3 - 2 * x); }

// Ein Faden mit Zweigen (rekursiv). Zweige haben weniger Punkte und kein Rauschen (schneller).
const SEGS = [0, 16, 7, 4];
function drawBranch(x, y, ang, L, seed, jag, twigs, g, home, level) {
  const N = SEGS[level];
  let px = x, py = y;
  let pts = [x, y];
  let angs = [ang];
  let v = warp(x, y, home);
  ctx.moveTo(v[0], v[1]);
  let jw = JAG * width * min(1, L / (0.05 * width));
  for (let i = 1; i <= N; i++) {
    let t = i / N;
    let a = level === 1
      ? ang + WOBBLE * (noise(seed, t * 1.3, T * 0.12) - 0.5) * 2 * t
      : ang + (seed % 1 - 0.5) * WOBBLE * t;
    px += cos(a) * L / N;
    py += sin(a) * L / N;
    let j = jag[i] * jw;
    let qx = px - sin(a) * j, qy = py + cos(a) * j;
    pts.push(qx, qy);
    angs.push(a);
    v = warp(qx, qy, home);
    ctx.lineTo(v[0], v[1]);
  }

  let tip = [pts[N * 2], pts[N * 2 + 1], angs[N]];
  // Zweige
  if (L < 4) return tip;
  for (let tw of twigs) {
    let vis = constrain((g - tw.th) / 0.3, 0, 1);
    if (level === 1 && vis <= 0 && tw.th < 0.4) vis = 0.35; // weit weg: ein paar kleine Zweige
    if (vis <= 0) continue;
    let k = round(tw.t * N);
    drawBranch(pts[k * 2], pts[k * 2 + 1], angs[k] + tw.da, L * tw.len * vis * (1 - tw.t * 0.5),
      tw.seed, tw.jag, tw.kids, g, home, level + 1);
  }
  return tip;
}

// Verbindungsfaden von einem Dandelion zum anderen
function nodePos(n) {
  let p = plants[n.pi], q = p.parts[n.k], o = p.off[n.k];
  return { x: p.home.x + q.dx * o, y: p.home.y + q.dy * o };
}

// Wachstum zum Nachbarn: kurze Stücke, die sich unterwegs gabeln.
// Jedes Stück dreht sich ein wenig Richtung Ziel, mit Zufall – so entsteht ein
// verzweigtes Geflecht statt eines langen, geraden Fadens.
function rnd(seed, i) { let x = sin(seed * 12.9898 + i * 78.233) * 43758.5453; return x - floor(x); }
function drawReach(x, y, a, target, rem, gen, seed, home) {
  let seg = min(rem, width * (0.04 + 0.04 * rnd(seed, gen)));
  let dd = ((target - a + PI) % TWO_PI + TWO_PI) % TWO_PI - PI;
  let a2 = a + dd * 0.4 + (rnd(seed, gen + 9) - 0.5) * 0.7;
  const N = 5;
  let v = warp(x, y, home);
  ctx.moveTo(v[0], v[1]);
  let bendA = (rnd(seed, gen + 17) - 0.5) * 0.6;
  let mids = [];
  for (let i = 1; i <= N; i++) {
    let t = i / N;
    let aa = a2 + bendA * (t - 0.5);
    x += cos(aa) * seg / N;
    y += sin(aa) * seg / N;
    let j = (rnd(seed, gen * 7 + i) - 0.5) * JAG * width;
    let px = x - sin(aa) * j, py = y + cos(aa) * j;
    v = warp(px, py, home);
    ctx.lineTo(v[0], v[1]);
    if (i === 2 || i === 4) mids.push([px, py, aa]);
  }
  // kleine Seitenzweige
  for (let k = 0; k < mids.length; k++) {
    if (rnd(seed, gen * 3 + k + 40) < 0.5) continue;
    let m = mids[k], side = rnd(seed, gen + k + 60) < 0.5 ? -1 : 1;
    drawBranch(m[0], m[1], m[2] + side * (0.5 + 0.5 * rnd(seed, gen + k)), seg * 0.45,
      seed + gen + k, TWIG_JAG, [], 1, home, 3);
  }
  rem -= seg;
  if (rem < 3 || gen > 10) return;
  let fa = a2 + bendA * 0.5;
  if (gen < 7 && rnd(seed, gen + 33) < 0.4) {
    // Gabelung: zwei Äste wachsen weiter, beide Richtung Ziel
    drawReach(x, y, fa + 0.35, target, rem * 0.9, gen + 1, seed * 1.31 + 1, home);
    drawReach(x, y, fa - 0.35, target, rem * 0.7, gen + 1, seed * 1.73 + 2, home);
  } else {
    drawReach(x, y, fa, target, rem, gen + 1, seed + 3.7, home);
  }
}
const TWIG_JAG = Array.from({ length: 17 }, (_, i) => Math.sin(i * 2.3));

// Verschiebt einen Punkt: Zug zur Person + (optional) Ausweichen
function warp(x, y, home, tLink) {
  let f;
  if (home) {
    let dx = x - home.x * width, dy = y - home.y * height;
    let d = sqrt(dx * dx + dy * dy) / width;
    f = 0.15 + pow(min(d / 0.35, 1.3), 1.3);    // Spitzen werden stärker gezogen als der Kern
  } else {
    f = 0.15 + 0.85 * sin(PI * (tLink ?? 0.5)); // Verbindungen hängen in der Mitte durch
  }
  x += pullX * f;

  if (AVOID && person.presence > 0.01) {
    let ppx = person.x * width, ppy = lerp(0.45, 0.8, person.near) * height;
    let r = AVOID_RADIUS * width * person.presence;
    let ddx = x - ppx, ddy = (y - ppy) * 0.5, dd = sqrt(ddx * ddx + ddy * ddy);
    if (dd < r && dd > 0.01) {
      let push = (r - dd) / dd;
      x += ddx * push;
      y += ddy * push * 2;
    }
  }
  return [x, y];
}

// ---------- Person ----------
function readPerson() {
  let px = poster.position.x, py = poster.position.y;
  if (abs(px - prevX) > 5 || abs(py - prevY) > 5) lastMove = millis();
  prevX = px;
  prevY = py;
  let idle = millis() - lastMove > IDLE_DELAY;

  let camX = MIRROR_X ? 1 - poster.posNormal.x : poster.posNormal.x;
  let rawX = idle ? 0.5 : camX;
  let rawNear = idle ? 0 : constrain(map(poster.posNormal.y, 0.15, 0.9, 0, 1), 0, 1);
  person.x = lerp(person.x, rawX, SMOOTHING);
  person.near = lerp(person.near, rawNear, SMOOTHING * 0.7);
  person.presence = lerp(person.presence, idle ? 0 : 1, SMOOTHING);
  let rawSplit = idle ? 0 : constrain((SPLIT_FROM - camX) / (SPLIT_FROM - SPLIT_FULL), 0, 1);
  person.split = lerp(person.split, rawSplit, SMOOTHING * 0.7);
}

// ---------- Debug ----------
function drawDebug() {
  noStroke();
  fill(255, 0, 0);
  circle(person.x * width, lerp(0.45, 0.8, person.near) * height, 20);
  fill(BLACK_BG ? 255 : 0);
  textSize(16);
  let state = millis() - lastMove > IDLE_DELAY ? 'idle' : 'aktiv';
  text(`x ${person.x.toFixed(2)}  nah ${person.near.toFixed(2)}  ${state}  ${nf(frameRate(), 2, 0)} fps`, 20, 30);
  noFill();
}

function keyPressed() {
  if (key === 'd') showDebug = !showDebug;
  if (key === 's') saveCanvas('wachsen', 'png');
}