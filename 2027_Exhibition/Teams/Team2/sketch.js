// Reactive Signs 2026 — write your poster here.
// Gil Kaufmann, Natalie Rachoi, Sarah Müller
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height
//
// =============================================================
//  Reactive Signs – «I contain multitudes»
//  Prototyp «Wachsen – nur eure Striche»
//  Läuft mit der Poster-Library (createPosterCanvas, poster.*) und p5.js 2.0
//
//  Alles besteht nur aus euren gezeichneten Strichen (strokes.png), keine Code-Linien.
//  Wachsen heisst hier: an das Ende eines Strichs setzt sich ein weiterer Strich an,
//  manchmal gabelt es sich – wie wenn man von Hand weiterzeichnet.
//
//  weit weg      → drei kleine Dandelions
//  näher kommen  → die Striche werden länger, neue Striche setzen an
//  ganz nah      → Strich für Strich wachsen sie zueinander und verbinden sich
//  links/rechts  → alles wird leicht auf die Seite der Person gezogen
//  rechts        → drei Dandelions
//  links         → neue Dandelions entstehen, bis zu neun – ganz links kommen
//                  noch kleine, dunkle Dandelions weit hinten dazu
//
//  NEU: Ausweichen – die Person hat einen unsichtbaren Raum am unteren Rand (folgt x, wächst mit der Nähe).
//       Dandelions und Arme weichen ihm aus, wachsen von ihm weg und werden zur Seite und nach oben gedrückt.
//       und Glühwürmchen, die ganz langsam herumschweben.
//
//  Tasten:  d → Debug-Ansicht (mit fps)   s → Bild speichern
//  strokes.png muss im gleichen Ordner liegen (für BLACK_BG = false: strokes_schwarz.png).
// =============================================================

// ---------- Einstellungen zum Herumspielen ----------
const DANDELIONS = [           // Position (Anteil von Breite / Höhe)
  { x: 0.20, y: 0.14 },
  { x: 0.80, y: 0.40 },
  { x: 0.32, y: 0.76 },
];
// Ruhezustand wie im ersten Prototyp: dichter, leuchtender Kern, aussen einzelne graue Striche
const STRANDS = 125;           // Striche pro Dandelion (mehr = dichter, aber langsamer)
const STRANDS_SPLIT = 80;      // Striche pro abgespaltenem Dandelion
const DANDELION_SIZE = 0.72;   // Grösse eines Dandelions (1 = so gross wie im ersten Prototyp)
const STROKE_SIZE = 0.36;      // Länge eines langen Strichs (Anteil der Breite, wie im ersten Prototyp)
const CORE_SIZE = 0.13;        // Grösse vom dichten Kern
const GROW_LEN = 0.75;         // wie viel länger die Striche beim Näherkommen werden
const CHAIN_SHARE = 0.45;      // Anteil der Striche, an die beim Wachsen weitere Striche ansetzen
const MAX_SEGS = 4;            // wie viele Striche ein Strahl beim Wachsen höchstens aneinanderreiht
const FORK = 0.3;              // wie oft sich ein Strahl gabelt (0 = nie, 1 = an jeder Stelle)
const BEND = 0.35;             // wie stark jeder angesetzte Strich die Richtung ändert

const GROW_START = 0.0;        // ab wie nah das Wachsen anfängt (0 = ganz weit weg, 1 = ganz nah)
const GROW_FULL = 0.5;         // ab wie nah sie ganz ausgewachsen sind
const CONNECT_FROM = 0.35;     // ab wie nah die Dandelions sich verbinden
const CONNECT_FULL = 0.85;     // ab wie nah die Verbindungen ganz da sind
const NEIGHBOURS = 2;          // mit wie vielen Nachbarn sich jedes Dandelion verbindet
const REACH_WIDTH = 0.8;       // wie breit der «Arm» ist, der zum Nachbarn wächst (Winkel)

const SPLIT_PARTS = 3;         // in wie viele Teile sich ein Dandelion teilt (3 → bis zu 9 Dandelions)
const SPLIT_FROM = 0.65;       // Position (x), ab der das Teilen beginnt (1 = ganz rechts, 0 = ganz links)
const SPLIT_FULL = 0.2;        // Position (x), bei der alle ganz geteilt sind
const SPLIT_TRAVEL = false;    // false = die neuen entstehen direkt an ihrem Platz
                               // true  = sie wachsen aus den drei heraus und wandern an ihren Platz
const SPLIT_SEED = 6;          // andere Zahl = andere Verteilung der Teile (ausprobieren!)
const SIZE_RANGE = [0.5, 0.85]; // die Teile sind unterschiedlich gross
const GROW_VARIETY = 0.35;     // wie unterschiedlich schnell sie wachsen (0 = alle gleich)
const LUMPY = 0.8;             // wie unregelmässig die Form ist (0 = rund, 1 = sehr ungleich)

// ---- NEU: Hintergrund-Objekte (weit hinten, klein, dunkler als alles andere) ----
const BACK_PARTS = 2;          // zusätzliche hintere Dandelions pro Haupt-Dandelion (3 × 2 = +6); 0 = aus
const STRANDS_BACK = 55;       // Striche pro hinterem Dandelion
const SIZE_BACK = [0.22, 0.4]; // Grösse (klein = weit weg)
const BACK_DIM = 0.22;         // Helligkeit (kleiner = dunkler; alle anderen Striche sind heller)
const BACK_FROM = 0.55;        // ab welchem «Teilungsgrad» sie auftauchen (1 = erst ganz am Maximum)

// ---- NEU: Ausweichen (ersetzt den Schatten) ----
// Die Person hat einen unsichtbaren «Raum» (eine Kuppe am unteren Rand). Alles weicht ihm aus.
const AVOID = true;            // false = kein Ausweichen
const AVOID_FAR = 0.12;        // Breite des Raums (Anteil der Screen-Breite), wenn man weit weg ist
const AVOID_NEAR = 0.34;       // Breite, wenn man ganz nah ist
const AVOID_TALL = 2.2;        // Höhe vom unteren Rand (in Breiten) – kleiner = flacher
const AVOID_HOLE = 0.9;        // wie leer der Raum bleibt (1 = ganz leer, 0 = kein Ausweichen)
const AVOID_REACH = 1.9;       // wie weit um den Raum herum alles zur Seite gedrückt wird (grösser = weicher, weiter)
const AVOID_CENTERS = 1;       // wie stark ganze Dandelions wegwandern (0 = nur die Striche weichen, 1 = auch die Mitten)
const AVOID_TURN = 0.45;       // wie stark die Arme beim Wachsen von der Person wegbiegen

// ---- NEU: Glühwürmchen ----
const FIREFLIES = 40;          // Anzahl (0 = aus)
const FF_SPEED = 0.012;        // Tempo (Anteil der Breite pro Sekunde) – klein = sehr langsam
const FF_SIZE = 2.4;           // Grösse in Pixeln (bei 1000 px Breite)
const FF_BRIGHT = 0.8;         // Helligkeit
const FF_BLINK = [0.25, 0.7];  // Tempo des Aufleuchtens (min, max) – klein = langsames Atmen

// ---- Tiefe (3D) ----
const DEPTH = true;            // true = die Striche zeigen auch nach vorne/hinten, das Dandelion dreht sich wie eine Kugel
const ROT_SPEED = 0.12;        // wie schnell sie sich von selbst drehen (0 = gar nicht)
const ROT_PERSON = 1.6;        // wie stark sie sich drehen, wenn man nach links/rechts geht
const TILT = 0.35;             // wie stark sie nach vorne/hinten kippen
const PERSPECTIVE = 0.3;       // vordere Striche grösser, hintere kleiner
const DEPTH_DIM = 0.3;         // Helligkeit ganz hinten (1 = gleich hell wie vorne)

const BLACK_BG = true;         // true = weiss auf Schwarz, false = schwarz auf Weiss
const BRIGHTNESS = 190;        // Deckkraft eines Strichs (0–255) – Überlagerungen addieren sich zu Weiss
const ATLAS_SCALE = 0.5;       // Striche-Bild verkleinern (schneller); 1 = volle Auflösung
const ATLAS_COLS = 4, CELL_W = 256, CELL_H = 48, STROKE_COUNT = 73;
const STROKE_END = [1.0,0.91,0.97,0.85,0.75,0.7,0.69,0.67,0.6,0.59,0.59,0.52,0.5,0.48,0.48,0.48,0.46,0.45,0.41,0.4,0.38,0.38,0.34,0.35,0.34,0.33,0.33,0.33,0.33,0.33,0.33,0.3,0.29,0.29,0.3,0.29,0.29,0.29,0.28,0.28,0.27,0.26,0.26,0.24,0.24,0.24,0.23,0.23,0.22,0.22,0.22,0.21,0.22,0.21,0.21,0.2,0.2,0.2,0.2,0.2,0.19,0.19,0.2,0.19,0.2,0.18,0.18,0.18,0.18,0.18,0.18,0.18,0.18]; // wo jeder Strich im Bild aufhört

const PULL = 0.12;             // wie stark alles auf die Seite der Person gezogen wird

const SMOOTHING = 0.03;        // wie träge alles der Person folgt (kleiner = ruhiger)
const IDLE_RESET = false;      // true = nach IDLE_DELAY ohne Bewegung zurück in den Ruhezustand
const IDLE_DELAY = 8000;       // ms ohne Bewegung (nur wenn IDLE_RESET = true)
const MIRROR_X = false;        // true, falls links/rechts von der Kamera vertauscht ist
const PIXEL_DENSITY = 1;       // 1 = schneller (Retina-MacBook)

// ---------- intern ----------
let plants = [];
let person = { x: 0.5, near: 0, presence: 0, split: 0 };
let lastMove = 0;
let stillFor = 0;          // wie lange jemand schon still steht (ms)
let prevX = 0, prevY = 0;
let showDebug = false;
let T = 0;
let pullX = 0;
let atlas = null;
let drawCount = 0;
let flies = [];
let glow = null;

async function setup() {
  createPosterCanvas();
  pixelDensity(PIXEL_DENSITY);
  prevX = poster.position.x;
  prevY = poster.position.y;
  atlas = await loadImage(BLACK_BG ? 'strokes.png' : 'strokes_schwarz.png');
  shrinkAtlas();
  makeFireflies();

  for (let d of DANDELIONS) {
    // Teil 0 bleibt an Ort, die anderen kommen in layoutParts() dazu
    let parts = [{ dx: 0, dy: 0, size: 1, delay: random(GROW_VARIETY * 0.4), lump: random(1000),
      spin: random([-1, 1]) * random(0.6, 1.3), rs: random(1000) }];
    let p = { home: d, strands: [], g: 0, parts, speed: random(0.025, 0.055) };
    for (let k = 0; k < SPLIT_PARTS + BACK_PARTS; k++) {
      let count = k === 0 ? STRANDS : k < SPLIT_PARTS ? STRANDS_SPLIT : STRANDS_BACK;
      for (let i = 0; i < count; i++) {
        let segs = [];
        for (let j = 0; j < 12; j++) segs.push({
          sprite: floor(random(STROKE_COUNT)),
          flip: random() < 0.5 ? 1 : -1,
          bend: random(-1, 1) * BEND,
          fork: j > 0 && random() < FORK ? random([-1, 1]) * random(0.4, 0.9) : 0,
        });
        p.strands.push({
          part: k,
          ang: random(TWO_PI),
          z: random(-1, 1),                  // Richtung nach vorne/hinten (für die Tiefe)
          f: pow(random(), 2.2),                        // meist nah am Zentrum → dichter Kern
          scale: random(0.3, 0.6),                      // aussen längere Striche (siehe unten)
          max: random() < CHAIN_SHARE ? 1 + random(MAX_SEGS - 1) : 1,  // wie viele Striche er beim Wachsen bekommt
          delay: pow(random(), 1.5) * 0.6,
          reach: random(0.45, 0.8),
          reacher: random() < 0.7,
          sway: random(1000),
          segs,
          sN: 1, sA: 0, sW: 0, sD: 0,
        });
      }
    }
    plants.push(p);
  }

  layoutParts();
  buildEdges();
}

// Verteilt die abgespaltenen Teile locker übers Plakat
// (es gibt dichtere und leerere Stellen, wirkt weniger «angerichtet»).
// Danach geht jeder Platz an das nächstgelegene Dandelion (das wandert dann dorthin).
// Zuerst die normalen Teile, danach die kleinen, dunklen im Hintergrund.
function layoutParts() {
  randomSeed(SPLIT_SEED);
  let asp = height / width;
  let taken = DANDELIONS.map(d => ({ x: d.x, y: d.y }));

  // n Plätze suchen: ein paar zufällige Kandidaten, davon der mit am meisten Platz
  // (nicht ganz zufällig, sonst Klumpen – nicht ganz gleichmässig, sonst «angerichtet»)
  let pick = (n) => {
    let spots = [];
    for (let i = 0; i < n; i++) {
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
    return spots;
  };
  // Plätze verteilen: immer das kürzeste noch freie Paar Dandelion–Platz zuerst
  let assign = (spots, cap, make) => {
    let pairs = [];
    spots.forEach((sp, si) => plants.forEach((p, pi) =>
      pairs.push({ si, pi, d: dist(sp.x, sp.y * asp, p.home.x, p.home.y * asp) })));
    pairs.sort((a, b) => a.d - b.d);
    let used = new Set();
    for (let pr of pairs) {
      let p = plants[pr.pi];
      if (used.has(pr.si) || p.parts.length >= cap) continue;
      used.add(pr.si);
      let sp = spots[pr.si];
      p.parts.push(make(p, sp));
    }
  };

  assign(pick(DANDELIONS.length * (SPLIT_PARTS - 1)), SPLIT_PARTS, (p, sp) => ({
    dx: sp.x - p.home.x, dy: sp.y - p.home.y,
    size: random(SIZE_RANGE[0], SIZE_RANGE[1]), delay: random(GROW_VARIETY), lump: random(1000),
    spin: random([-1, 1]) * random(0.6, 1.3), rs: random(1000) }));

  // weit hinten: klein und dunkel, tauchen erst auf, wenn fast alles geteilt ist
  assign(pick(DANDELIONS.length * BACK_PARTS), SPLIT_PARTS + BACK_PARTS, (p, sp) => ({
    dx: sp.x - p.home.x, dy: sp.y - p.home.y, far: true, farIdx: p.parts.length - SPLIT_PARTS,
    size: random(SIZE_BACK[0], SIZE_BACK[1]), delay: random(GROW_VARIETY), lump: random(1000),
    spin: random([-1, 1]) * random(0.4, 0.9), rs: random(1000) }));

  randomSeed(millis() + 1);
}

// Verbindungen: jedes Dandelion (auch jedes abgespaltene Teil) verbindet sich mit
// seinen nächsten Nachbarn. Die drei Haupt-Dandelions sind immer untereinander verbunden.
// (Die weit hinteren Dandelions verbinden sich nicht.)
let edges = [];
function buildEdges() {
  let asp = height / width;
  let nodes = [];
  plants.forEach((p, pi) => p.parts.forEach((q, k) => {
    if (!q.far) nodes.push({ pi, k, x: p.home.x + q.dx, y: p.home.y + q.dy });
  }));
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

// Verbindungsfaden von einem Dandelion zum anderen
function nodePos(n) {
  let p = plants[n.pi], q = p.parts[n.k], o = p.off[n.k];
  let m = SPLIT_TRAVEL ? o : 1;
  let X = (p.home.x + q.dx * m) * width, Y = (p.home.y + q.dy * m) * height;
  if (AVOID) { pushCenter(X, Y); X = pv.x; Y = pv.y; }
  return { x: X / width, y: Y / height };
}

function ease(x) { return x * x * (3 - 2 * x); }
function wrapA(a) { return ((a + PI) % TWO_PI + TWO_PI) % TWO_PI - PI; }

function draw() {
  T = millis() / 1000;
  readPerson();
  updateSpace();
  background(BLACK_BG ? 0 : 255);
  pullX = (person.x - 0.5) * 2 * person.presence * PULL * width;

  // Wachstum pro Dandelion: alle wachsen mit der Nähe, die auf der Seite der Person etwas mehr
  for (let p of plants) {
    let side = 1 - min(abs(person.x - p.home.x) * 1.4, 1);
    let grow = constrain((person.near - GROW_START) / (GROW_FULL - GROW_START), 0, 1);
    p.g = lerp(p.g, grow * lerp(0.75, 1, side), p.speed);
    // wie weit jeder Teil schon abgespalten ist (die Teile lösen sich nacheinander;
    // die weit hinteren ganz zum Schluss, erst am Maximum)
    p.off = p.parts.map((q, k) => {
      if (k === 0) return 0;
      let start = q.far
        ? BACK_FROM + (1 - BACK_FROM) * 0.5 * q.farIdx / max(1, BACK_PARTS - 1)
        : (k - 1) / (SPLIT_PARTS - 1) * 0.5;
      return ease(constrain((person.split - start) / (1 - start), 0, 1));
    });
  }

  // wohin jedes Dandelion gerade «greift» (Richtung Nachbar, Abstand, Stärke)
  let link = constrain((person.near - CONNECT_FROM) / (CONNECT_FULL - CONNECT_FROM), 0, 1);
  let reachOf = {};
  for (let e of edges) {
    let vis = 1;   // ein abgespaltener Teil greift erst, wenn er sich gelöst hat
    for (let n of [e.a, e.b]) if (n.k > 0) vis = min(vis, plants[n.pi].off[n.k]);
    let ge = ease(constrain((link - e.delay) / (1 - e.delay), 0, 1)) * vis;
    if (ge < 0.01) continue;
    let A = nodePos(e.a), B = nodePos(e.b);
    let ax = A.x * width, ay = A.y * height, bx = B.x * width, by = B.y * height;
    let D = dist(ax, ay, bx, by);
    if (D < 0.05 * width) continue;
    let th = atan2(by - ay, bx - ax);
    (reachOf[e.a.pi + '_' + e.a.k] ??= []).push({ th, D, g: ge });
    (reachOf[e.b.pi + '_' + e.b.k] ??= []).push({ th: th + PI, D, g: ge });
  }

  // alle Striche sammeln …
  let list = [];
  plants.forEach((p, pi) => {
    for (let s of p.strands) {
      let q = p.parts[s.part], o = p.off[s.part];
      if (s.part > 0 && o < 0.01) continue;
      let dl = s.part === 0 ? q.delay : q.delay * o;
      let gp = constrain((p.g - dl) / (1 - dl), 0, 1);
      let gs = ease(constrain((gp - s.delay * 0.5) / (1 - s.delay * 0.5), 0, 1));
      let lump = noise(q.lump + 1.3 * cos(s.ang), q.lump + 1.3 * sin(s.ang), T * 0.03);
      let shape = constrain(1 + LUMPY * (lump - 0.5) * 2.4, 0.4, 1.6);
      let size = lerp(1, q.size, o) * (s.part > 0 ? o : 1) * DANDELION_SIZE;

      // Tiefe: der Strich zeigt in eine Richtung im Raum, das Dandelion dreht sich.
      // Daraus ergibt sich, wohin er auf dem Bildschirm zeigt, wie lang er wirkt
      // (von vorne gesehen kurz) und wie hell er ist (hinten dunkler).
      let sAng = s.ang, fore = 1, persp = 1, bright = 1;
      if (DEPTH) {
        let xy = sqrt(1 - s.z * s.z);
        let vx = xy * cos(s.ang), vy = xy * sin(s.ang), vz = s.z;
        let yaw = T * ROT_SPEED * q.spin + q.rs + (person.x - 0.5) * ROT_PERSON * person.presence;
        let tilt = sin(T * 0.13 + q.rs) * TILT;
        let x1 = vx * cos(yaw) + vz * sin(yaw), z1 = -vx * sin(yaw) + vz * cos(yaw);
        let y2 = vy * cos(tilt) - z1 * sin(tilt), z2 = vy * sin(tilt) + z1 * cos(tilt);
        sAng = atan2(y2, x1);
        fore = max(sqrt(x1 * x1 + y2 * y2), 0.12) * 1.25;   // *1.25: gleich gross wirkend wie ohne Tiefe
        persp = 1 + z2 * PERSPECTIVE;
        bright = lerp(DEPTH_DIM, 1.35, (z2 + 1) / 2);      // vorne heller als normal, hinten dunkler
      }
      if (q.far) bright *= BACK_DIM;   // die weit hinteren sind dunkler als alles andere
      // Länge wie im ersten Prototyp, beim Wachsen länger (auf manchen Seiten mehr)
      let seg = width * STROKE_SIZE * (s.scale + s.f * 0.6) * size * (1 + gs * GROW_LEN * shape) * fore * persp;
      // erst wird der Strich länger, dann setzen weitere Striche an
      let n = 1 + (s.max - 1) * ease(constrain((gs - 0.15) / 0.85, 0, 1)) * shape;

      // greift dieser Strahl zu einem Nachbarn? dann kommen weitere Striche in dessen Richtung dazu
      let w = 0, dir = 0;
      let reaches = s.reacher && reachOf[pi + '_' + s.part];
      if (reaches) {
        for (let r of reaches) {
          let d = abs(wrapA(sAng - r.th));
          let ww = r.g * pow(max(0, 1 - d / REACH_WIDTH), 1.5);
          if (ww > w) { w = ww; dir = wrapA(r.th - sAng); n = max(n, n + max(0, r.D * s.reach / (seg * 0.45 + 1) - n) * ww); }
        }
      }
      // weich nachführen (kein Springen, wenn sich etwas ändert)
      s.sN = lerp(s.sN, n, 0.05);
      s.sW = lerp(s.sW, w, 0.04);
      s.sD = lerp(s.sD, dir, 0.04);

      let m = SPLIT_TRAVEL ? o : 1;   // wandern oder direkt am Platz entstehen
      let cx = (p.home.x + q.dx * m) * width, cy = (p.home.y + q.dy * m) * height;
      if (AVOID) { pushCenter(cx, cy); cx = pv.x; cy = pv.y; }   // das ganze Dandelion weicht aus
      let home = { x: cx / width, y: cy / height };
      // Startpunkt: im Kern verteilt, wie im ersten Prototyp
      let r = s.f * CORE_SIZE * width * size * (1 + gs * 0.4) * fore * persp;
      let x = cx + cos(sAng) * r, y = cy + sin(sAng) * r;
      let a = sAng + sin(T * 0.4 + s.sway) * 0.04;
      let target = sAng + s.sD;
      let total = min(s.sN, s.segs.length);
      for (let i = 0; i < ceil(total); i++) {
        let sg = s.segs[i];
        let frac = min(1, total - i);
        if (i > 0) a += sg.bend * (1 - s.sW) + wrapA(target - a) * 0.45 * s.sW;
        a += turnAway(x, y, a);   // wächst von der Person weg
        let len = seg * frac * (i === 0 ? 1 : 0.9);
        if (len < 2) break;
        let ex = x + cos(a) * len, ey = y + sin(a) * len;
        list.push([warp(x, y, home), warp(ex, ey, home), sg.sprite, sg.flip, bright]);
        // Gabelung: ein kürzerer Strich zweigt an dieser Stelle ab
        if (sg.fork && frac > 0.2) {
          let fa = a + sg.fork;
          list.push([warp(x, y, home), warp(x + cos(fa) * len * 0.65, y + sin(fa) * len * 0.65, home),
            s.segs[(i + 5) % s.segs.length].sprite, -sg.flip, bright]);
        }
        // der nächste Strich setzt kurz vor dem Ende an (wie beim Zeichnen)
        x += cos(a) * len * STROKE_END[sg.sprite] * 0.9;
        y += sin(a) * len * STROKE_END[sg.sprite] * 0.9;
      }
    }
  });

  // … und auf einmal zeichnen
  drawStrokes(list);
  drawFireflies();
  drawCount = list.length;
  if (showDebug) drawDebug();
}

// Zeichnet eure Striche: jeder von Punkt A nach Punkt B
function drawStrokes(list) {
  if (!atlas || atlas.width < 10) return;
  shrinkAtlas();
  if (BLACK_BG) blendMode(ADD);   // Überlagerungen werden heller → leuchtender Kern, Tiefe
  drawingContext.globalAlpha = BRIGHTNESS / 255;   // schneller als tint()
  let k = atlasScale;
  for (let [A, B, sprite, flip, bright] of list) {
    let dx = B[0] - A[0], dy = B[1] - A[1], len = sqrt(dx * dx + dy * dy);
    if (len < 2) continue;
    drawingContext.globalAlpha = min(1, BRIGHTNESS / 255 * bright);
    let h = len * (CELL_H / CELL_W);
    let sx = (sprite % ATLAS_COLS) * CELL_W, sy = floor(sprite / ATLAS_COLS) * CELL_H;
    push();
    translate(A[0], A[1]);
    rotate(atan2(dy, dx));
    scale(1, flip);
    image(atlas, 0, -h / 2, len, h, sx * k, sy * k, CELL_W * k, CELL_H * k);
    pop();
  }
  drawingContext.globalAlpha = 1;
  blendMode(BLEND);
}

// ---------- Glühwürmchen ----------
// kleines weiches Licht, einmal vorgezeichnet (reines Canvas, schnell)
function makeFireflies() {
  let col = BLACK_BG ? [240, 245, 200] : [40, 40, 40];
  let c = document.createElement('canvas');
  c.width = c.height = 32;
  let x = c.getContext('2d');
  let g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  let rgba = (a) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
  g.addColorStop(0, rgba(1));
  g.addColorStop(0.2, rgba(0.75));
  g.addColorStop(0.5, rgba(0.15));
  g.addColorStop(1, rgba(0));
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  glow = c;
  flies = [];
  for (let i = 0; i < FIREFLIES; i++) flies.push({
    x: random(), y: random(), seed: random(1000),
    v: random(0.5, 1.4),                          // jedes ein bisschen anders schnell
    size: random(0.6, 1.4), dim: random(0.5, 1),  // kleine, schwache wirken weiter weg
    rate: random(FF_BLINK[0], FF_BLINK[1]), ph: random(TWO_PI),
  });
}

function drawFireflies() {
  if (!glow || !flies.length) return;
  let dt = min(deltaTime, 100) / 1000;
  if (BLACK_BG) blendMode(ADD);
  for (let f of flies) {
    // sehr langsam in eine Richtung, die sich weich ändert
    let ang = noise(f.seed, T * 0.04) * TWO_PI * 2;
    f.x += cos(ang) * FF_SPEED * f.v * dt;
    f.y += sin(ang) * FF_SPEED * f.v * dt * width / height;
    if (f.x < -0.02) f.x += 1.04; if (f.x > 1.02) f.x -= 1.04;
    if (f.y < -0.02) f.y += 1.04; if (f.y > 1.02) f.y -= 1.04;
    // langsames Aufleuchten und Verblassen
    let tw = 0.5 + 0.5 * sin(T * f.rate + f.ph);
    tw *= tw;
    let s = FF_SIZE * (width / 1000) * f.size * (0.8 + 0.4 * tw);
    drawingContext.globalAlpha = FF_BRIGHT * f.dim * (0.2 + 0.8 * tw);
    let fx = f.x * width, fy = f.y * height;
    pushAway(fx, fy, AVOID_HOLE, AVOID_REACH);
    drawingContext.drawImage(glow, pv.x - s, pv.y - s, s * 2, s * 2);
  }
  drawingContext.globalAlpha = 1;
  blendMode(BLEND);
}

// ---------- Ausweichen ----------
// Der Raum der Person: eine Halbellipse am unteren Rand, folgt x, wächst mit der Nähe.
const space = { x: 0, rx: 1, ry: 1 };
const pv = { x: 0, y: 0 };      // Ergebnis von pushAway()

function updateSpace() {
  let Sw = width * lerp(AVOID_FAR, AVOID_NEAR, ease(person.near)) * person.presence;
  let w = 1 + (noise(7.7, T * 0.1) - 0.5) * 0.25;   // atmet ganz leicht
  space.x = person.x * width;
  space.rx = max(1, Sw * 0.55 * w);
  space.ry = max(1, Sw * AVOID_TALL * w);
}

// Schiebt einen Punkt aus dem Raum heraus (nach oben und zur Seite). Alles innerhalb von «reach»
// wird nach aussen zusammengedrückt, nichts überkreuzt sich. Ergebnis in pv.
function pushAway(x, y, hole, reach) {
  pv.x = x; pv.y = y;
  if (!AVOID || space.rx < 3) return;
  let u = (x - space.x) / space.rx, v = min((y - height) / space.ry, -0.0001);
  let r = sqrt(u * u + v * v);
  if (r >= reach) return;
  let r2 = hole + r * (reach - hole) / reach;
  pv.x = space.x + u / r * r2 * space.rx;
  pv.y = height + v / r * r2 * space.ry;
}

// Mitte eines ganzen Dandelions: weicht weiter und weicher aus als einzelne Striche
function pushCenter(x, y) {
  pushAway(x, y, AVOID_HOLE * 1.1, AVOID_REACH * 1.6);
  let k = constrain(AVOID_CENTERS, 0, 1);
  pv.x = lerp(x, pv.x, k); pv.y = lerp(y, pv.y, k);
}

// Beim Wachsen biegt sich ein Arm von der Person weg
function turnAway(x, y, a) {
  if (!AVOID || AVOID_TURN <= 0 || space.rx < 3) return 0;
  let u = (x - space.x) / space.rx, v = min((y - height) / space.ry, -0.0001);
  let r = sqrt(u * u + v * v), reach = AVOID_REACH * 1.5;
  if (r >= reach) return 0;
  let away = atan2(min(y - height, -1), x - space.x);   // weg vom Raum, nie nach unten
  let k = ease(1 - r / reach);
  return wrapA(away - a) * AVOID_TURN * k;
}

// Das Bild mit euren Strichen wird einmal verkleinert – auf dem Screen sind die
// Striche kleiner als im Scan, und kleine Bilder zeichnen viel schneller.
let atlasScale = 1;
function shrinkAtlas() {
  if (!atlas || atlas.width < 10 || atlasScale !== 1) return;
  atlasScale = ATLAS_SCALE;
  atlas.resize(round(atlas.width * atlasScale), round(atlas.height * atlasScale));
}

// Verschiebt einen Punkt: Zug zur Seite der Person + Ausweichen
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

  pushAway(x, y, AVOID_HOLE, AVOID_REACH);   // Striche werden zur Seite und nach oben gedrückt
  x = pv.x; y = pv.y;
  return [x, y];
}

// ---------- Person ----------
function readPerson() {
  let px = poster.position.x, py = poster.position.y;
  if (abs(px - prevX) > 5 || abs(py - prevY) > 5) lastMove = millis();
  prevX = px;
  prevY = py;
  // stillFor = wie lange die Person schon still steht (in ms) – für ein späteres Easter Egg
  stillFor = millis() - lastMove;
  let idle = IDLE_RESET && stillFor > IDLE_DELAY;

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
  noFill(); stroke(255, 90);   // Raum der Person: innen leer, aussen beginnt das Wegdrücken
  ellipse(space.x, height, 2 * space.rx * AVOID_HOLE, 2 * space.ry * AVOID_HOLE);
  ellipse(space.x, height, 2 * space.rx * AVOID_REACH, 2 * space.ry * AVOID_REACH);
  noStroke();
  fill(BLACK_BG ? 255 : 0);
  textSize(16);
  let state = `still ${(stillFor / 1000).toFixed(0)} s`;
  text(`x ${person.x.toFixed(2)}  nah ${person.near.toFixed(2)}  split ${person.split.toFixed(2)}  ${state}  ${nf(frameRate(), 2, 0)} fps  ${drawCount} Striche`, 20, 30);
  noFill();
}

function keyPressed() {
  if (key === 'd') showDebug = !showDebug;
  if (key === 's') saveCanvas('wachsen', 'png');
}