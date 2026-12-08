// =============================================================
//  Reactive Signs – «I contain multitudes»
//  Prototyp «From Swarm to Silence» – Version 2.5 (Schatten rauscht, Formen bleiben erkennbar; davor: nah füllt sich der Schatten weiss; davor: grosse hektischer, kleine zerstreuen, unten voller; davor: Schatten in Personengrösse, nah voller, weit ruhiger)
//  p5.js 2.0 + Poster-Library
//
//  When a screen gets too loud, we instinctively step back …
//
//  nah dran     → SWARM: dicht, hell, nervös. Alles zittert, zusätzliche Formen drängen
//                 sich dazu, Glühpunkte schiessen herum. Nichts wächst.
//  zurückgehen  → SILENCE: die meisten Formen sinken ins Dunkel, die grossen beruhigen
//                 sich und atmen langsam. Einzelne Striche lösen sich (Loslassen) und
//                 treiben ganz langsam davon. Es wird leer und still.
//  Void         → der eigene Raum: folgt der Person, schiebt alles sanft weg.
//
//  Alles ist aus euren gescannten Strichen (strokes.png) gebaut. Die Formen werden beim
//  Start einmal vorgezeichnet (schnell), pro Frame werden nur fertige Bilder bewegt.
//
//  Tasten: d → Messwerte   p → Auflösung (1 / 0.75 / 0.5)   s → Bild speichern
// =============================================================

// ---------- Formen ----------
const COUNT = 34;               // kleine Formen
const BIG = 6;                  // grosse
const BIG_SIZE = [1.9, 2.7];    // Grösse der grossen
const BIG_GAP = 0.4;           // so viel Abstand halten die grossen zueinander (Anteil ihrer Grösse)
const SIZE_RANGE = [0.55, 1.15];// Grösse der kleinen
const LAYOUT_SEED = 3;          // andere Zahl = andere Verteilung
const HAIRS = 160;              // Striche pro kleiner Form (kostet nur beim Start)
const HAIRS_BIG = 700;         // Striche pro grosser Form
const LONG_SHARE = 0.14;        // Anteil langer, geschwungener Haare (der Rest bildet den dichten Kern)
const CURL = 0.15;              // wie stark sich die langen Haare biegen (pro Strich)
const HAIR_W = 3.0;             // Dicke der langen Haare am Ansatz (Pixel bei eurem Canvas); zur Spitze hin dünner
const CORE_PX = 3.2;            // Dicke der Kern-Striche (Pixel)
const CORE_SWIRL = 1.0;         // wie verwirbelt der Kern ist (0 = streng strahlenförmig)
const HAIR_PX = 1.2;            // nie dünner als so viele Pixel (sonst zerfällt die Bleistift-Textur in Punkte)
const CORE_POW = 0.9;           // Verteilung im Kern (1 = gleichmässig, grösser = dichter zur Mitte)
const STAMP_POOL = 12;          // so viele verschiedene kleine Formen (dann gedreht/gespiegelt wiederverwendet)
const DANDELION_SIZE = 0.45;
const STROKE_SIZE = 0.36;
const CORE_SIZE = 0.1;           // Grösse vom leuchtenden Kern
const MAX_STAMP = 800;          // max. Bildgrösse einer vorgezeichneten Form (Pixel)
const OUTER = 0.8;              // grosse: Haare, die weiter hinausreichen, werden einzeln gezeichnet (Kugel-Drehung, Zittern)
const MAX_OUTER = 24;           // … höchstens so viele pro grosser Form

// ---------- Nah: Swarm ----------
const CALM_UNTIL = 0.3;         // bis hier ruhig (0 = weit weg, 1 = nah)
const WILD_FROM = 0.8;          // ab hier ganz unruhig
const JITTER = 0.008;           // Zittern der ganzen Form (Anteil der Breite)
const SHAKE = 0.05;             // Hin-und-her-Drehen
const DANCE_SPEED = 5.5;        // Tempo vom Zittern (klein = weich, gross = nervös)
const VARIANT = 0.12;           // Unterschied der zwei Varianten jeder Form → Haare «zucken»
const LIVE = 3;                 // einzeln zuckende Striche pro Form (nah)
const DANCE = 0.3, TWITCH = 0.55;
const CROWD = 95;               // zusätzliche kleine, zittrige Formen, die nah dazukommen (der Screen wird voll)
const CROWD_SIZE = [0.4, 1.2];
const SWARM_RATE = 90;          // nah: so viele Haare pro Sekunde schwirren schnell durchs Bild
const SWARM_MAX = 170;           // … höchstens so viele gleichzeitig
const SWARM_SPEED = 0.45;       // … so schnell (Anteil der Breite pro Sekunde)
const BIG_HECTIC = 0.06;        // nah: grosse schiessen hin und her (Anteil der Breite)
const BIG_HECTIC_SPEED = 1.8;   // … Tempo davon
const FLEE_SHARE = 0.5;         // Anteil der kleinen (oben/Mitte), die sich nah zerstreuen
const WILD_LEVEL = 1.0;         // Helligkeit nah
const BASE_LEVEL = 0.75;        // Helligkeit mittel

// ---------- Weit: Silence ----------
const SILENCE_START = 0.5;      // ab hier (beim Zurückgehen) wird es still
const SILENCE_FULL = 0.12;      // hier ist es ganz still
const SILENT_BIG = 0.8;         // Helligkeit der grossen in der Stille
const SILENT_SMALL = 0.45;      // … der kleinen (werden leiser, bleiben aber da)
const SILENT_DEEP = 0.22;       // … der ganz hinteren
const BREATH = 0.025;           // die grossen atmen in der Stille ganz leicht (Grösse ±)
const CALM_GROW = 0.06;         // in der Stille etwas grösser

// ---------- Loslassen ----------
const SEEDS = 90;               // so viele gelöste Striche gleichzeitig (max)
const SEED_RATE = 5;            // pro Sekunde lösen sich so viele (in voller Stille)
const SEED_SPEED = 0.008;       // Tempo (Anteil der Breite pro Sekunde) – gaaanz langsam
const SEED_RISE = 0.6;          // wie stark sie nach oben treiben (0 = nur nach aussen)
const SEED_LIFE = [12, 22];     // so viele Sekunden treiben sie, bevor sie verblassen
const SEED_GLOW = 0.4;          // kleines Leuchten am Kopf (0 = aus)

// ---------- Void ----------
const VOID = true;
// Grösse aus echten Massen: eine Person (PERSON_M) steht vor dem Screen
const SCREEN_W_M = 1.0, SCREEN_H_M = 2.5;   // Screen in Metern
const SCREEN_BOTTOM_M = 0;      // wie hoch über dem Boden der Screen beginnt (Meter)
const PERSON_M = 1.75;          // Körpergrösse
const SHOULDER_M = 0.42;        // Schulterbreite des Schattens
const VOID_SHAPE = 3;           // Form: 2 = Ellipse, 3 = eher Schultern/Kopf (wie ein Schatten), 4 = kastig
const VOID_FAR = [0.78, 0.72];  // weit weg: Höhe/Breite im Verhältnis zu nah (etwas kleiner)
const VOID_SOFT = 0.1;          // wie weich der Rand vom Schatten ist (0 = hart)
const VOID_DARK = 1.0;          // wie dunkel der Schatten ist (1 = ganz schwarz, schneidet die Haare ab)
const VOID_MARGIN = 0.0;
// daraus berechnet (Anteil der Screen-Höhe/-Breite):
const VOID_HEIGHT_NEAR = (PERSON_M - SCREEN_BOTTOM_M) / SCREEN_H_M;
const VOID_WIDTH_NEAR = SHOULDER_M / SCREEN_W_M / Math.pow(1 - Math.pow((PERSON_M - 0.3 - SCREEN_BOTTOM_M) / (PERSON_M - SCREEN_BOTTOM_M), VOID_SHAPE), 1 / VOID_SHAPE);
const VOID_HEIGHT_FAR = VOID_HEIGHT_NEAR * VOID_FAR[0], VOID_WIDTH_FAR = VOID_WIDTH_NEAR * VOID_FAR[1];
const VOID_PUSH = 12;           // wie direkt der Void wegschiebt
const VOID_RETURN = 0.35;       // wie schnell alles zurückgleitet
const VOID_SMOOTH = 0.05;

// ---------- Glühpunkte ----------
const FIREFLIES = 60;
const FF_SPEED = 0.004, FF_SPEED_NEAR = 0.22;
const FF_TRAIL = 1;
const FF_SIZE = 2.4, FF_BRIGHT = 0.8;
const FF_BLINK = [0.25, 0.7];
const FF_SILENT = 0.5;          // Helligkeit in der Stille

// ---------- Raum (3D) ----------
const ROT_SPEED = 0.012, ROT_WILD = 0.25;
const CALM_SLOW = 0.35;         // weit weg läuft alles langsamer (0.35 = gut ein Drittel vom Tempo)
const SPHERE = 0.12;            // grosse: vordere/hintere äussere Haare drehen gegeneinander (Kugel)
const PERSPECTIVE = 0.3;
const DEPTH_DIM = 0.3;
const DEEP_COUNT = 24;
const DEPTH_SCALE = [1.15, 0.4];
const DEPTH_BRIGHT = [1.0, 0.28];
const PARALLAX = 0.12;
const ZOOM_NEAR = 0.12;

// ---------- Technik ----------
const BRIGHTNESS = 150;         // Deckkraft eines Strichs (0–255) – Überlagerungen addieren sich zu Weiss
const SMOOTHING = 0.03;
const MIRROR_X = true;          // bei euch ist links/rechts vertauscht
const PIXEL_DENSITY = 1;
const SHOW_HUD = true;

const ATLAS_COLS = 4, CELL_W = 256, CELL_H = 48, STROKE_COUNT = 73;
const STROKE_END = [1.0,0.91,0.97,0.85,0.75,0.7,0.69,0.67,0.6,0.59,0.59,0.52,0.5,0.48,0.48,0.48,0.46,0.45,0.41,0.4,0.38,0.38,0.34,0.35,0.34,0.33,0.33,0.33,0.33,0.33,0.33,0.3,0.29,0.29,0.3,0.29,0.29,0.29,0.28,0.28,0.27,0.26,0.26,0.24,0.24,0.24,0.23,0.23,0.22,0.22,0.22,0.21,0.22,0.21,0.21,0.2,0.2,0.2,0.2,0.2,0.19,0.19,0.2,0.19,0.2,0.18,0.18,0.18,0.18,0.18,0.18,0.18,0.18];
const STROKE_Y = [[7,40],[0,48],[10,38],[13,34],[14,33],[8,40],[6,42],[12,36],[4,43],[15,32],[5,42],[2,46],[15,33],[6,42],[8,40],[13,34],[13,35],[16,32],[7,41],[14,33],[13,34],[16,32],[14,34],[15,33],[13,35],[17,30],[19,29],[16,32],[16,32],[16,31],[14,33],[16,31],[16,31],[17,30],[15,32],[16,31],[17,31],[16,31],[18,29],[16,32],[15,32],[18,30],[18,30],[17,31],[18,30],[16,32],[13,34],[15,33],[17,30],[17,31],[17,30],[16,31],[15,33],[13,34],[16,32],[17,31],[18,30],[16,31],[15,32],[15,33],[18,30],[18,30],[16,31],[15,32],[18,29],[17,30],[18,29],[17,31],[17,31],[17,30],[19,29],[19,29],[16,32]];
// lange Striche für die Haare (ohne Kreuzungen)
const LONG_SPRITES = [0, 3, 4, 7, 9, 12, 15, 16, 17, 19, 20, 21, 23, 24, 25, 27, 28, 29, 30, 31, 33, 35];
// ruhige, eher gerade Striche (für Haare); die mit Kreuzungen/Knicken nur selten
const CALM_SPRITES = [0, 3, 4, 5, 9, 12, 13, 17, 19, 21, 22, 23, 25, 26, 27, 29, 31, 33, 34, 35, 37, 38, 39, 40, 41, 43, 44, 47, 49, 50, 51, 54, 55, 56, 57, 58, 59, 60, 61, 62, 66, 69, 70, 71, 72];

// ---------- intern ----------
let atlasSrc = null, glow = null;
let dands = [], flies = [], stamps = [], seeds = [];
let person = { x: 0.5, near: 0.5 };
let wild = 0, calm = 0;
let lastMove = 0, stillFor = 0, prevX = 0, prevY = 0;
let showHud = SHOW_HUD;
let T = 0, DT = 0, seedAcc = 0, swarmAcc = 0, slowT = 0;   // slowT läuft in der Stille langsamer
let calls = 0, jsMs = 0, fpsSmooth = 60, bakeMs = 0;
let ctx, PD;

// ---------- Nah: alles quetscht sich in den Schatten ----------
const SQUEEZE_BIG = 1.0;        // Grösse der grossen im Schatten
const JITTER_CLOSE = 0.05;      // zusätzliches Zittern ganz nah (Anteil der Breite)
const SHAKE_CLOSE = 0.3;        // zusätzliches Hin-und-her-Drehen ganz nah
const FILL_FROM = 0.5, FILL_FULL = 0.9;  // ab hier / hier ganz weiss (0 = weit, 1 = nah)
const FILL_STROKES = 2500;      // mehr = weisser (kostet nur beim ersten Mal)
const FILL_ALPHA = 0.55;        // Deckkraft dieser Strich-Lage
const IN_BIG = 0.85;            // Helligkeit der grossen im Schatten (tragen die Struktur)
const IN_SMALL = 0.45;          // … der kleinen (leiser → es wird nicht alles weiss)
const IN_CROWD = 0.5;           // Anteil der zusätzlichen Formen, die in den Schatten gehen
const NOISE_FLICKER = 1.4;      // wie stark alles im Schatten flackert
const FILL_PAD = 60;
let rage = 0, jitT = 0;         // rage wächst, je näher man kommt
let fillImg = null, fillW = 0, fillH = 0;

async function setup() {
  createPosterCanvas();
  pixelDensity(PIXEL_DENSITY);
  ctx = drawingContext;
  PD = pixelDensity();
  prevX = poster.position.x; prevY = poster.position.y;
  const img = await loadImage('strokes.png');
  atlasSrc = img.canvas || img.elt || img;
  let t0 = performance.now();
  makeFireflies();
  layout();
  bakeAll();
  assignSqueeze();
  bakeMs = performance.now() - t0;
  randomSeed(millis() + 1);
}

// ---------- Hilfen ----------
function ease(x) { return x * x * (3 - 2 * x); }
function wob(seed, t) { return (noise(seed, t) - 0.5) * 2; }
function hairSprite() { return random() < 0.85 ? random(CALM_SPRITES) : floor(random(STROKE_COUNT)); }

// Zeichnet einen eurer Striche von (x,y) in Richtung a. thick = Dicke (1 = wie im Scan).
function stroke1(g, k, ox, oy, x, y, a, len, sprite, flip, alpha, thick = 1) {
  if (len < 1 || alpha <= 0.003) return;
  g.globalAlpha = Math.min(1, alpha);
  const c = Math.cos(a) * k, s = Math.sin(a) * k;
  g.setTransform(c, s, -s * flip, c * flip, ox + x * k, oy + y * k);
  const e = STROKE_END[sprite], y0 = STROKE_Y[sprite][0], y1 = STROKE_Y[sprite][1];
  // Dicke: nie dünner als HAIR_PX Pixel (sonst zerfällt die Bleistift-Textur in Punkte)
  const h = Math.max(len * CELL_H / CELL_W * thick, HAIR_PX * CELL_H / (y1 - y0));
  g.drawImage(atlasSrc, (sprite % ATLAS_COLS) * CELL_W, Math.floor(sprite / ATLAS_COLS) * CELL_H + y0, CELL_W * e, y1 - y0,
    0, -h / 2 + h * y0 / CELL_H, len * e, h * (y1 - y0) / CELL_H);
  calls++;
}

// wie stroke1, aber mit sichtbarer Länge und Dicke in Pixeln
function strokeVis(g, k, ox, oy, x, y, a, vis, sp, flip, alpha, px) {
  const len = vis / STROKE_END[sp], span = STROKE_Y[sp][1] - STROKE_Y[sp][0];
  stroke1(g, k, ox, oy, x, y, a, len, sp, flip, alpha, px / (len * span / CELL_W));
}

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.ceil(w)); c.height = Math.max(2, Math.ceil(h));
  const g = c.getContext('2d');
  g.globalCompositeOperation = 'lighter';
  return [c, g];
}

// ---------- Layout (locker, unregelmässig, sehr unterschiedliche Grössen) ----------
function layout() {
  randomSeed(LAYOUT_SEED);
  let asp = height / width, taken = [];
  // die grossen: über die Höhe verteilt (jede in einem eigenen Streifen), abwechselnd eher
  // links/rechts, damit sie nie übereinander liegen
  let bandOrder = shuffle([...Array(BIG).keys()]);
  let side = random() < 0.5 ? 0 : 1;
  for (let i = 0; i < BIG; i++) {
    let band = bandOrder[i], best = null, bestD = -Infinity;
    for (let k = 0; k < 30; k++) {
      let left = (band + side) % 2 === 0;
      let c = { x: left ? random(0.08, 0.45) : random(0.55, 0.92), y: pow((band + random(0.2, 0.8)) / BIG, 0.75), size: random(BIG_SIZE[0], BIG_SIZE[1]) };
      let dmin = Infinity;
      for (let t of taken) dmin = min(dmin, dist(c.x, c.y * asp, t.x, t.y * asp));
      if (dmin > bestD) { bestD = dmin; best = c; }
    }
    taken.push(best);
  }
  // die kleinen dazwischen: Abstand zum Rand der anderen (so wie sie heute aussehen)
  let rad = (sz) => sz * DANDELION_SIZE * (sz > SIZE_RANGE[1] ? 0.35 : 0.22);
  const low = (t) => 0.02 + 0.97 * (1 - pow(t, 1.5));   // mehr Formen unten
  for (let i = 0; i < COUNT; i++) {
    let yy = low((i + random()) / COUNT);
    let sz = random(SIZE_RANGE[0], SIZE_RANGE[1]), best = null, bestD = -Infinity;
    for (let k = 0; k < 8; k++) {
      let c = { x: random(0.05, 0.95), y: yy, size: sz };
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
      : { x: random(0.02, 0.98), y: low(random()) };
    taken.push({ x: constrain(c.x, 0.02, 0.98), y: constrain(c.y, 0.01, 0.99), size: random(0.35, 1.6), deep: true });
  }
  for (let i = 0; i < CROWD; i++)
    taken.push({ x: random(0.02, 0.98), y: low(random()), size: random(CROWD_SIZE[0], CROWD_SIZE[1]), crowd: true });

  for (let c of taken) {
    let big = !c.deep && !c.crowd && c.size > SIZE_RANGE[1];
    dands.push({
      x: c.x, y: c.y, size: c.size, big,
      deep: !!c.deep, crowd: !!c.crowd, front: !c.deep && !c.crowd,
      dz: c.crowd ? random(0.05, 0.6) : c.deep ? random(0.6, 1) : big ? random(0, 0.15) : random(0.1, 0.7),
      drift: random(1000), seed: random(1000), rs: random(1000),
      spin: random([-1, 1]) * random(0.6, 1.3),
      flip: random() < 0.5 ? 1 : -1,
      appear: random(0.5),
      fade: random(),            // in welcher Reihenfolge die kleinen in der Stille verschwinden
      dx: 0, dy: 0, cx: 0, cy: 0,
      flee: !big && !c.deep && !c.crowd && c.y < 0.65 && random() < FLEE_SHARE, gone: 0, burst: false,
    });
  }
}

// ---------- Vorzeichnen ----------
// Eine Form = viele eurer Striche, die aus einer Mitte strahlen:
// kurze, dichte Striche bilden den leuchtenden Kern, lange geschwungene Haare (aus 2–3
// aneinandergesetzten Strichen, die sich verjüngen) reichen hinaus – wie in eurer Zeichnung.
// Zwei Varianten (A, B) mit leicht anderer Lage: wechselt man nah dazwischen, zucken die Haare.
function bakeForm(nHairs, size, nLive, outer = 1) {
  const L = width * STROKE_SIZE * DANDELION_SIZE * size;
  const C = width * CORE_SIZE * DANDELION_SIZE * size;
  const base = BRIGHTNESS / 255;
  const E = { f: [], h: [], v: [] };   // f = vorne, h = hinten (dunkler), v = vorne Variante B
  const live = [];
  const SEG = L * 0.25;               // Länge eines Strichs in einem langen Haar
  const W = width / 446 * sqrt(size);  // Strichdicke wächst mit der Form (bezogen auf euren Canvas)
  // ein Strich als Eintrag: sichtbare Länge vis und Dicke px werden in Atlas-Masse umgerechnet
  const mk = (x, y, a, vis, sp, b, px, seed) => {
    const e = STROKE_END[sp], len = vis / e, span = STROKE_Y[sp][1] - STROKE_Y[sp][0];
    return [x, y, a, len, sp, random([-1, 1]), b, px / (len * span / CELL_W), seed];
  };
  for (let i = 0; i < nHairs; i++) {
    let z = random(-1, 1), ang = random(TWO_PI);
    let fr = sqrt(1 - z * z);
    let fore = max(fr, 0.12) * 1.25, persp = 1 + z * PERSPECTIVE;
    let b = base * lerp(DEPTH_DIM, 1.35, (z + 1) / 2) * ease(constrain((fr - 0.15) / 0.25, 0, 1));
    let seed = random(1000);
    if (random() >= LONG_SHARE) {
      // Kern: kurze Striche, dicht um die Mitte, leicht verwirbelt
      let r0 = pow(random(), CORE_POW) * C * fore * persp;
      let a = ang + random(-1, 1) * CORE_SWIRL;
      let sp = floor(random(STROKE_COUNT));
      let e = mk(cos(ang) * r0, sin(ang) * r0, a, L * random(0.07, 0.2) * fore * persp, sp, b * 0.95, CORE_PX * W * random(0.7, 1.2), seed);
      (z < 0 ? E.h : E.f).push(e);
      if (z >= 0) { let e2 = e.slice(); e2[2] += random(-1, 1) * VARIANT * 2; E.v.push(e2); }
      continue;
    }
    // langes Haar: aus mehreren langen Strichen, schwingt hinaus und wird zur Spitze dünner
    let r0 = random(0.55, 1.0) * C * fore * persp;   // Haare wachsen aus dem Rand des Kerns
    let total = L * random(0.45, 1.25) * fore * persp;
    let segs = constrain(round(total / SEG), 2, 7);
    let curl = random(-1, 1) * CURL, wave = random(0.2, 0.5), ph = random(TWO_PI);
    const chain = (ang0, curlK, lenK) => {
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
    let ca = chain(ang, 1, 1);
    (z < 0 ? E.h : E.f).push(...ca);
    if (z >= 0) E.v.push(...chain(ang + random(-1, 1) * VARIANT, random(0.6, 1.4), random(0.85, 1.15)));
    if (z > 0.1 && live.length < nLive) live.push(ca[0]);
  }
  const tipR = (e) => Math.hypot(e[0] + cos(e[2]) * e[3] * STROKE_END[e[4]], e[1] + sin(e[2]) * e[3] * STROKE_END[e[4]]);
  let ext = 1;
  for (let k in E) for (let e of E[k]) ext = max(ext, tipR(e) + e[3] * 0.1);
  // grosse: die äussersten Haare einzeln zeichnen (sie drehen wie auf einer Kugel und zittern)
  let out = [];
  if (outer < 1) {
    let cand = [];
    for (let k of ['f', 'h']) for (let e of E[k]) if (tipR(e) > outer * ext) cand.push({ e, k });
    cand.sort((p, q) => tipR(q.e) - tipR(p.e));
    out = cand.slice(0, MAX_OUTER);
    let skip = new Set(out.map(o => o.e));
    for (let k of ['f', 'h']) E[k] = E[k].filter(e => !skip.has(e));
    let skipSeeds = new Set(out.map(o => o.e[8]));
    E.v = E.v.filter(e => !skipSeeds.has(e[8]) || tipR(e) <= outer * ext);
  }
  let inner = 1;
  for (let k in E) for (let e of E[k]) inner = max(inner, tipR(e) + e[3] * 0.1);
  const res = min(1, MAX_STAMP / (2 * inner));
  return { res, ext, out, live,
    A: bakeLayer([...E.h, ...E.f], res),
    B: bakeLayer([...E.h, ...E.v], res) };
}

// Zeichnet eine Liste von Strichen in ein eng zugeschnittenes Bild
function bakeLayer(list, res) {
  if (!list.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let [x, y, a, len, sp] of list) {
    let l = len * STROKE_END[sp], ex = x + cos(a) * l, ey = y + sin(a) * l, pad = len * 0.1;
    x0 = min(x0, x - pad, ex - pad); x1 = max(x1, x + pad, ex + pad);
    y0 = min(y0, y - pad, ey - pad); y1 = max(y1, y + pad, ey + pad);
  }
  const [c, g] = newCanvas((x1 - x0) * res + 2, (y1 - y0) * res + 2);
  for (let [x, y, a, len, sp, fl, b, th] of list) stroke1(g, res, 1 - x0 * res, 1 - y0 * res, x, y, a, len, sp, fl, b, th);
  return { c, x: x0 - 1 / res, y: y0 - 1 / res };
}

function bakeAll() {
  randomSeed(LAYOUT_SEED + 100);
  for (let i = 0; i < STAMP_POOL; i++) stamps.push(bakeForm(HAIRS, 1, LIVE));
  for (let d of dands) {
    if (d.big) { d.stamp = bakeForm(HAIRS_BIG, d.size, LIVE, OUTER); d.scale = 1; }
    else { d.stamp = stamps[floor(random(stamps.length))]; d.scale = d.size; }
    d.rot0 = random(TWO_PI);
  }
}

// ---------- Frame ----------
function draw() {
  let t0 = performance.now();
  calls = 0;
  DT = min(millis() / 1000 - T, 0.1);
  T = millis() / 1000;
  slowT += DT * lerp(1, CALM_SLOW, calm);
  readPerson();
  updateSpace();
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  if (!atlasSrc || !dands.length) return;

  let wT = ease(constrain((person.near - CALM_UNTIL) / (WILD_FROM - CALM_UNTIL), 0, 1));
  wild = lerp(wild, wT, 0.03);
  let cT = ease(constrain((SILENCE_START - person.near) / (SILENCE_START - SILENCE_FULL), 0, 1));
  calm = lerp(calm, cT, 0.015);

  ctx.globalCompositeOperation = 'lighter';
  rage = pow(constrain((person.near - 0.4) / 0.55, 0, 1), 2);
  jitT += DT * DANCE_SPEED * (1 + 1.5 * rage);
  const tt = jitT;
  const level = lerp(BASE_LEVEL, WILD_LEVEL, wild);

  for (let d of dands) {
    let near = 1 - d.dz;
    let zoom = 1 + ZOOM_NEAR * ease(person.near) * near;
    let fx = d.x + 0.012 * wob(d.drift, slowT * 0.03), fy = d.y + 0.006 * wob(d.drift + 3, slowT * 0.03);
    let bx = 0.5 + (fx - 0.5) * zoom - (person.x - 0.5) * PARALLAX * near;
    let by = 0.5 + (fy - 0.5) * zoom;
    let jit = (d.crowd ? 2 : 1) * (wild * JITTER + rage * JITTER_CLOSE) * width * max(near, 0.4);
    let jx = jit * wob(d.seed, tt * 0.7), jy = jit * wob(d.seed + 50, tt * 0.7);
    if (d.big) {
      jx += wild * BIG_HECTIC * width * 2 * wob(d.seed + 11, T * BIG_HECTIC_SPEED);
      jy += wild * BIG_HECTIC * width * 2 * wob(d.seed + 23, T * BIG_HECTIC_SPEED);
    }
    let x = bx * width + jx, y = by * height + jy;
    const sq = d.inside ? ease(wild) : 0;
    const half = space.rx * Math.pow(1 - Math.pow(d.vv || 0, VOID_SHAPE), 1 / VOID_SHAPE);
    const tx = space.x + (d.vu || 0) * half + jx, ty = height - (d.vv || 0) * space.ry + jy;
    let breath = d.big ? 1 + calm * BREATH * sin(slowT * 0.4 + d.rs) : 1;
    d.drawScale = d.scale * lerp(DEPTH_SCALE[0], DEPTH_SCALE[1], d.dz) * (d.front ? 1 + calm * CALM_GROW : 1) * breath;
    if (d.big) d.drawScale *= lerp(1, SQUEEZE_BIG, sq);
    // Void: wegschieben, dann langsam zurückgleiten (um den Void herum, nicht hindurch)
    if (d.crowd) {
      // die zusätzlichen werden nicht weggeschoben (sonst türmen sie sich am Schatten auf),
      // sondern verschwinden einfach, wo der Schatten ist
      d.cx = lerp(x, tx, sq); d.cy = lerp(y, ty, sq);
      d.inVoid = d.inside ? 0 : 1 - constrain((voidNorm(x, y, d.stamp.ext * d.drawScale * 0.15) - 0.9) / 0.2, 0, 1);
      d.rot = (d.rot ?? d.rot0) + DT * d.spin * lerp(ROT_SPEED, ROT_WILD, wild);
      d.level = 1;
      continue;
    }
    let back = Math.exp(-VOID_RETURN * DT);
    d.dx *= back; d.dy *= back;
    let rad = d.stamp.ext * d.drawScale * (d.big ? 0.2 : 0.25) + VOID_MARGIN * width;
    let p = keepOnScreen(pushOut(x + d.dx, y + d.dy, rad), rad);
    let k = 1 - Math.exp(-VOID_PUSH * DT);
    d.dx += (p[0] - x - d.dx) * k; d.dy += (p[1] - y - d.dy) * k;
    d.cx = lerp(x + d.dx, tx, sq); d.cy = lerp(y + d.dy, ty, sq);
    if (d.flee) {   // nah: zerbricht in Striche und stiebt davon
      d.gone = lerp(d.gone, ease(constrain((wild - 0.25) / 0.5, 0, 1)), 1 - Math.exp(-2.5 * DT));
      if (!d.burst && wild > 0.4) { d.burst = true; scatter(d); }
      if (wild < 0.2) d.burst = false;
      let ox = d.cx - space.x, oy = d.cy - (height - space.ry * 0.4), D = Math.hypot(ox, oy) || 1;
      d.cx += ox / D * d.gone * width * 0.7;
      d.cy += oy / D * d.gone * width * 0.7;
    }
    d.rot = (d.rot ?? d.rot0) + DT * d.spin * lerp(ROT_SPEED, ROT_WILD, wild) * lerp(1, CALM_SLOW, calm);
    // Stille: die kleinen sinken nacheinander ins Dunkel, die grossen bleiben
    let silent = d.big ? SILENT_BIG : d.deep ? SILENT_DEEP : SILENT_SMALL;
    let order = ease(constrain(calm * 1.6 - d.fade * 0.6, 0, 1));
    d.level = lerp(1, silent, order);
  }

  // die grossen machen einander Platz (z. B. wenn der Void sie zusammenschiebt)
  const bigs = dands.filter(d => d.big);
  for (let i = 0; i < bigs.length; i++) for (let j = i + 1; j < bigs.length; j++) {
    let A = bigs[i], B = bigs[j];
    let need = (A.stamp.ext * A.drawScale + B.stamp.ext * B.drawScale) * BIG_GAP * (1 - wild);
    let vx = B.cx - A.cx, vy = B.cy - A.cy, D = Math.hypot(vx, vy) || 1;
    if (D < need) {
      let push = (need - D) * 0.5 * (1 - Math.exp(-4 * DT)) / D;
      A.dx -= vx * push; A.dy -= vy * push; B.dx += vx * push; B.dy += vy * push;
    }
  }

  for (let d of dands) {
    let vis = 1;
    if (d.crowd) {
      vis = ease(constrain((wild - d.appear) / 0.4, 0, 1)) * (1 - d.inVoid);
      if (vis < 0.01) continue;
    }
    let st = d.stamp, sc = d.drawScale;
    let al = level * d.level * lerp(DEPTH_BRIGHT[0], DEPTH_BRIGHT[1], d.dz) * vis * (1 - d.gone);
    if (d.inside) {
      al = lerp(al, level * vis * (d.big ? IN_BIG : IN_SMALL), ease(wild));
      al *= max(0, 1 + rage * NOISE_FLICKER * wob(d.seed + 31, tt * 1.6));   // Flackern
    }
    if (al < 0.01) continue;
    let rot = d.rot + (wild * SHAKE + rage * SHAKE_CLOSE) * wob(d.rs, tt * 0.5);
    let sph = SPHERE * sin(T * 0.07 + d.rs) * (1 + wild);
    let m = wild * constrain(0.5 + 0.9 * wob(d.seed + 5, tt * 0.8), 0, 1);
    if (d.front) {
      // grosse zucken über ihre äusseren Haare – sie brauchen nur ein Bild (spart viel Fläche)
      if (d.big) m = 0;
      stamp(st.A, st, d, rot, sc, al * (1 - m * 0.85));
      if (m > 0.08) stamp(st.B, st, d, rot, sc, al * m);
      if (st.out.length) outerHairs(d, rot, sph, sc, al, m, tt);
      if (wild > 0.1) liveStrokes(d, rot, sc, al, tt);
    } else {
      stamp(d.crowd && m > 0.5 ? st.B : st.A, st, d, rot, sc * (d.crowd ? lerp(0.7, 1, vis) : 1), al);
    }
  }

  drawShadow();
  drawFill();
  updateSeeds();
  drawFireflies();
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  jsMs = lerp(jsMs, performance.now() - t0, 0.1);
  fpsSmooth = lerp(fpsSmooth, frameRate() || 60, 0.05);
  if (showHud) drawHud();
}

function stamp(ly, st, d, rot, sc, al) {
  if (!ly || al <= 0.003) return;
  const k = sc * PD, c = Math.cos(rot) * k, s = Math.sin(rot) * k;
  ctx.globalAlpha = Math.min(1, al);
  ctx.setTransform(c, s, -s * d.flip, c * d.flip, d.cx * PD, d.cy * PD);
  ctx.drawImage(ly.c, ly.x, ly.y, ly.c.width / st.res, ly.c.height / st.res);
  calls++;
}

// grosse: die äussersten Haare einzeln (das ganze Haar dreht um die Mitte → bleibt zusammenhängend)
function outerHairs(d, rot, sph, sc, al, m, tt) {
  for (let o of d.stamp.out) {
    let [x, y, a, len, sp, fl, b, th, seed] = o.e;
    let jig = wild * (0.08 * wob(seed, tt) + VARIANT * m * (seed % 2 < 1 ? 1 : -1));
    let r = rot + (o.k === 'h' ? -sph : sph) + jig;
    let cr = Math.cos(r), sr = Math.sin(r), yy = y * d.flip;
    let px = d.cx + (x * cr - yy * sr) * sc, py = d.cy + (x * sr + yy * cr) * sc;
    let ang = a * d.flip + r, vis = len * sc * STROKE_END[sp];
    if (wild < 0.3 && voidNorm(px, py) < 1) continue;            // Ansatz im Schatten → weg
    // reicht das Haar in den Schatten, biegt es sich um ihn herum
    let ex = px + cos(ang) * vis, ey = py + sin(ang) * vis;
    if (voidNorm(ex, ey) < 1.05) { let q = pushOut(ex, ey, width * 0.015); ang = Math.atan2(q[1] - py, q[0] - px); }
    stroke1(ctx, PD, 0, 0, px, py, ang, len * sc, sp, fl, b * al, th);
  }
}

// nah: einzelne Striche zucken lebendig (je unruhiger, desto mehr)
function liveStrokes(d, rot, sc, al, tt) {
  const L = d.stamp.live, n = Math.round(L.length * wild);
  for (let i = 0; i < n; i++) {
    let [x, y, a0, len, sp, fl, b, th, seed] = L[i];
    let twitch = pow(max(0, wob(seed + 77, tt * 0.6)), 6) * 6;
    let a = a0 * d.flip + rot + wild * (DANCE * wob(seed, tt) + TWITCH * twitch * (seed % 2 < 1 ? 1 : -1));
    let fl2 = max(0, wob(seed + 19, tt * 1.7));
    let r0 = Math.hypot(x, y) * sc;
    stroke1(ctx, PD, 0, 0, d.cx + cos(a) * r0, d.cy + sin(a) * r0, a, len * sc * (1 + 0.25 * wob(seed + 9, tt * 1.3)), sp, -fl, b * al * wild * (0.3 + fl2), th);
  }
}

// ---------- Loslassen ----------
// In der Stille lösen sich einzelne Haare aussen von den Formen und treiben ganz langsam
// nach oben/aussen davon, bis sie verblassen. Nah werden sie weggewirbelt und verlöschen schnell.
function updateSeeds() {
  seedAcc += SEED_RATE * calm * DT;
  const src = dands.filter(d => d.front && d.level > 0.3);
  while (seedAcc >= 1 && seeds.length < SEEDS && src.length) {
    seedAcc -= 1;
    // grosse geben mehr ab
    const bigs = src.filter(q => q.big);
    let d = bigs.length && random() < 0.6 ? random(bigs) : random(src);
    let a = random(TWO_PI), r = d.stamp.ext * d.drawScale * random(0.45, 0.8);
    seeds.push({
      x: d.cx + cos(a) * r, y: d.cy + sin(a) * r, a, ang: a + random(-0.3, 0.3),
      vis: width * random(0.03, 0.06) * (d.big ? 1.2 : 0.9), sp: random(LONG_SPRITES), sp2: random(LONG_SPRITES),
      fl: random([-1, 1]), bend: random(-0.5, 0.5), px: width / 446 * random(1.6, 2.4),
      life: random(SEED_LIFE[0], SEED_LIFE[1]), age: 0,
      seed: random(1000), b: random(0.5, 0.9), spin: random(-0.15, 0.15),
    });
  }
  if (seedAcc > 1) seedAcc = 1;
  // nah: Haare schwirren schnell und kreuz und quer durchs Bild (Überforderung)
  swarmAcc += SWARM_RATE * wild * wild * DT;
  while (swarmAcc >= 1 && seeds.filter(q => q.fast).length < SWARM_MAX) {
    swarmAcc -= 1;
    let a = random(TWO_PI);
    seeds.push({
      fast: true, a, ang: a,
      ...(random() < 0.7
        ? { x: space.x + random(-0.9, 0.9) * space.rx, y: height - random() * space.ry }
        : { x: random(width), y: random(height) }),
      vis: width * random(0.04, 0.09), sp: random(LONG_SPRITES), sp2: random(LONG_SPRITES),
      fl: random([-1, 1]), bend: 0, px: width / 446 * random(1.4, 2.2),
      life: random(1.5, 3.5), age: 0, seed: random(1000), b: random(0.4, 0.9), spin: 0,
    });
  }
  if (swarmAcc > 1) swarmAcc = 1;
  const v = lerp(SEED_SPEED, SEED_SPEED * 25, wild) * width;
  for (let i = seeds.length - 1; i >= 0; i--) {
    let s = seeds[i];
    if (s.fast) {   // schwirrendes Haar (nah): schnell, unruhig, kurz
      s.age += DT;
      if (s.age > s.life || wild < 0.05) { seeds.splice(i, 1); continue; }
      s.a += wob(s.seed, T * 1.5) * 4 * DT;
      let sp = SWARM_SPEED * width * (0.6 + 0.4 * wob(s.seed + 2, T));
      s.x += cos(s.a) * sp * DT; s.y += sin(s.a) * sp * DT;
      let p = pushOut(s.x, s.y, width * 0.01); s.x = p[0]; s.y = p[1];
      let env = min(1, s.age / 0.3) * min(1, (s.life - s.age) / 0.6) * wild;
      strokeVis(ctx, PD, 0, 0, s.x, s.y, s.a + PI, s.vis, s.sp, s.fl, env * s.b * BRIGHTNESS / 255 * 1.5, s.px);
      if (s.x < -width * 0.2 || s.x > width * 1.2 || s.y < -height * 0.1 || s.y > height * 1.1) seeds.splice(i, 1);
      continue;
    }
    s.age += DT * (1 + wild * 6);   // nah verlöschen sie schnell
    if (s.age > s.life) { seeds.splice(i, 1); continue; }
    // Richtung: nach aussen, langsam nach oben drehend, sanft schwankend
    let dir = s.a + wob(s.seed, T * 0.15) * 0.8 + wild * wob(s.seed + 3, T * 2) * 3;
    let vx = cos(dir), vy = sin(dir) * (1 - SEED_RISE) - SEED_RISE;
    s.x += vx * v * DT; s.y += vy * v * DT;
    let p = pushOut(s.x, s.y, width * 0.01); s.x = p[0]; s.y = p[1];
    s.ang += s.spin * DT + wild * 0.2 * wob(s.seed + 9, T * 3);
    let env = min(1, s.age / 2) * min(1, (s.life - s.age) / 5);
    let al = env * s.b * lerp(0.9, 0.5, wild);
    // ein kleines Haar aus zwei eurer Striche, leicht gebogen
    let A = al * BRIGHTNESS / 255 * 1.6, h = s.vis / 2;
    let a2 = s.ang + s.bend * (1 + 0.3 * wob(s.seed + 5, T * 0.3));
    strokeVis(ctx, PD, 0, 0, s.x, s.y, s.ang, h * 1.1, s.sp, s.fl, A, s.px);
    strokeVis(ctx, PD, 0, 0, s.x + cos(s.ang) * h, s.y + sin(s.ang) * h, a2, h * 1.1, s.sp2, s.fl, A * 0.8, s.px * 0.6);
    if (SEED_GLOW > 0) {
      let g = width * 0.006;
      ctx.setTransform(PD, 0, 0, PD, 0, 0);
      ctx.globalAlpha = Math.min(1, al * SEED_GLOW);
      ctx.drawImage(glow, s.x - g, s.y - g, g * 2, g * 2);
      calls++;
    }
    if (s.y < -height * 0.05 || s.x < -width * 0.1 || s.x > width * 1.1) seeds.splice(i, 1);
  }
}

// ---------- Glühpunkte ----------
function makeFireflies() {
  const [c, g] = newCanvas(32, 32);
  g.globalCompositeOperation = 'source-over';
  let gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.2, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.15)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  glow = c;
  for (let i = 0; i < FIREFLIES; i++) flies.push({
    x: random(), y: random(), seed: random(1000), v: random(0.5, 1.4),
    size: random(0.6, 1.4), dim: random(0.5, 1),
    rate: random(FF_BLINK[0], FF_BLINK[1]), ph: random(TWO_PI), t: 0, hist: [],
  });
}

function drawFireflies() {
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  let speed = lerp(FF_SPEED, FF_SPEED_NEAR, wild);
  let silent = lerp(1, FF_SILENT, calm);
  for (let f of flies) {
    f.t += DT * lerp(0.04, 0.9, wild);
    let ang = noise(f.seed, f.t) * TWO_PI * 2;
    f.x += cos(ang) * speed * f.v * DT;
    f.y += sin(ang) * speed * f.v * DT * width / height;
    if (f.x < -0.02) f.x += 1.04; if (f.x > 1.02) f.x -= 1.04;
    if (f.y < -0.02) f.y += 1.04; if (f.y > 1.02) f.y -= 1.04;
    let pp = pushOut(f.x * width, f.y * height, width * 0.01);
    f.x = pp[0] / width; f.y = pp[1] / height;
    f.ph += DT * f.rate * lerp(1, 4, wild);
    let tw = 0.5 + 0.5 * sin(f.ph); tw *= tw;
    let s = FF_SIZE * (width / 1000) * f.size * (0.8 + 0.4 * tw) * 2.5;
    let a = FF_BRIGHT * f.dim * (0.2 + 0.8 * tw) * silent;
    let fx = pp[0], fy = pp[1];
    f.hist.unshift([fx, fy]);
    if (f.hist.length > FF_TRAIL + 1) f.hist.length = FF_TRAIL + 1;
    for (let k = f.hist.length - 1; k >= 0; k--) {
      let [hx, hy] = f.hist[k];
      if (k > 0 && (wild < 0.1 || Math.abs(hx - fx) > width * 0.2)) continue;
      ctx.globalAlpha = a * (k === 0 ? 1 : wild * 0.5 * (1 - k / (FF_TRAIL + 1)));
      ctx.drawImage(glow, hx - s, hy - s, s * 2, s * 2);
      calls++;
    }
  }
}

// ---------- Void ----------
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
// Abstand zum Schatten-Rand: < 1 = drin, 1 = am Rand, > 1 = draussen
function voidNorm(x, y, rad = 0) {
  if (!VOID) return 9;
  let u = Math.abs(x - space.x) / (space.rx + rad), v = Math.max(0, (height - y) / (space.ry + rad));
  return Math.pow(Math.pow(u, VOID_SHAPE) + Math.pow(v, VOID_SHAPE), 1 / VOID_SHAPE);
}
// Liegt der Punkt (mit Abstand rad) im Schatten, wird er an den Rand geschoben – unten eher
// zur Seite, weiter oben über den Schatten hinweg. Gibt die neue Position [x, y] zurück.
function pushOut(x, y, rad) {
  if (!VOID) return [x, y];
  let r = voidNorm(x, y, rad);
  if (r >= 1) return [x, y];
  const RX = space.rx + rad, RY = space.ry + rad;
  let u = (x - space.x) / RX, v = Math.max(0, (height - y) / RY);
  if (r < 1e-4) { u = 0; v = 1; r = 1; }
  return [lerp(space.x + u / r * RX, x, wild), lerp(height - v / r * RY, y, wild)];
}

// Weggeschobene Formen bleiben seitlich im Bild und rutschen dafür am Schatten hoch
function keepOnScreen([x, y], rad) {
  let cx = constrain(x, width * 0.06, width * 0.94);
  let q = Math.abs(cx - space.x) / (space.rx + rad);
  if (cx !== x && q < 1) y = Math.min(y, height - Math.pow(1 - Math.pow(q, VOID_SHAPE), 1 / VOID_SHAPE) * (space.ry + rad));
  return [cx, y];
}

// eine fliehende Form zerbricht in einzelne schnelle Striche
function scatter(d) {
  for (let i = 0; i < 14; i++) {
    let a = random(TWO_PI), r = d.stamp.ext * d.drawScale * random(0.1, 0.5);
    seeds.push({
      fast: true, x: d.cx + cos(a) * r, y: d.cy + sin(a) * r, a, ang: a,
      vis: width * random(0.05, 0.1), sp: random(LONG_SPRITES), sp2: random(LONG_SPRITES),
      fl: random([-1, 1]), bend: 0, px: width / 446 * random(1.8, 2.8),
      life: random(1, 2.5), age: 0, seed: random(1000), b: random(0.6, 1), spin: 0,
    });
  }
}

// Der Schatten selbst: eine dunkle Form mit weichem Rand, einmal vorgezeichnet.
// Sie liegt über den Formen und schneidet alle Haare ab, die hineinragen.
let shadowImg = null;
function makeShadow() {
  const W = 160, H = 200;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let u = Math.abs((i + 0.5) / W * 2 - 1), v = 1 - (j + 0.5) / H;
    let r = Math.pow(Math.pow(u, VOID_SHAPE) + Math.pow(v, VOID_SHAPE), 1 / VOID_SHAPE);
    let a = 1 - constrain((r - (1 - VOID_SOFT)) / VOID_SOFT, 0, 1);
    img.data[(j * W + i) * 4 + 3] = 255 * a * a * (3 - 2 * a);
  }
  g.putImageData(img, 0, 0);
  shadowImg = c;
}
function drawShadow() {
  if (!VOID || VOID_DARK <= 0) return;
  if (!shadowImg) makeShadow();
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = VOID_DARK * (1 - ease(wild));
  ctx.drawImage(shadowImg, space.x - space.rx, height - space.ry, space.rx * 2, space.ry + 2);
  calls++;
  ctx.globalCompositeOperation = 'lighter';
}

// ---------- Schatten füllen ----------
// wer sich nah in den Schatten quetscht, und wohin (gleichmässig verteilt)
function assignSqueeze() {
  randomSeed(LAYOUT_SEED + 200);
  let k = 0;
  for (let d of dands) {
    d.inside = d.big || (!d.deep && !d.flee && !(d.crowd && random() > IN_CROWD));
    if (!d.inside) continue;
    k++;
    d.vv = 0.02 + 0.93 * ((k * 0.618034) % 1);
    d.vu = ((k * 0.414214) % 1) * 2 - 1;
  }
  const bigs = dands.filter(d => d.big).sort((a, b) => a.y - b.y);
  bigs.forEach((d, i) => { d.vv = 0.08 + 0.8 * (i + 0.5) / bigs.length; d.vu = (i % 2 ? 1 : -1) * 0.35; });
}

// dichte Lage aus euren Strichen für das fast volle Weiss
function makeFill() {
  fillW = width * VOID_WIDTH_NEAR; fillH = height * VOID_HEIGHT_NEAR;
  const [c, g] = newCanvas(fillW + 2 * FILL_PAD, fillH + 2 * FILL_PAD);
  for (let i = 0; i < FILL_STROKES; i++) {
    let u = random(-1, 1), v = random();
    if (Math.pow(Math.abs(u), VOID_SHAPE) + Math.pow(v, VOID_SHAPE) > 1) continue;
    strokeVis(g, 1, 0, 0, FILL_PAD + (u + 1) / 2 * fillW, FILL_PAD + (1 - v) * fillH,
      random(TWO_PI), random(20, 55), random(LONG_SPRITES), random([-1, 1]), 0.8, random(1.5, 3.5));
  }
  fillImg = c;
}

function drawFill() {
  const amt = ease(constrain((person.near - FILL_FROM) / (FILL_FULL - FILL_FROM), 0, 1));
  if (!VOID || amt < 0.01) return;
  if (!fillImg) makeFill();
  const sx = space.rx * 2 / fillW, sy = space.ry / fillH;
  for (let i = 0; i < 2; i++) {   // zwei gespiegelte Lagen, die gegeneinander zittern
    let jx = rage * width * 0.09 * wob(i * 31, jitT * 1.7);
    let jy = rage * width * 0.09 * wob(i * 31 + 9, jitT * 1.7);
    ctx.setTransform(i ? -PD : PD, 0, 0, PD, space.x * PD, 0);
    ctx.globalAlpha = amt * FILL_ALPHA * constrain(1 + 1.8 * wob(i * 57, jitT * 1.3), 0.2, 1.6);
    ctx.drawImage(fillImg, -(fillW / 2 + FILL_PAD) * sx + jx, height - (fillH + FILL_PAD) * sy + jy,
      (fillW + 2 * FILL_PAD) * sx, (fillH + 2 * FILL_PAD) * sy);
    calls++;
  }
}

// ---------- Person ----------
function readPerson() {
  let px = poster.position.x, py = poster.position.y;
  if (abs(px - prevX) > 5 || abs(py - prevY) > 5) lastMove = millis();
  prevX = px; prevY = py;
  stillFor = millis() - lastMove;   // für ein späteres Easter Egg
  let camX = MIRROR_X ? 1 - poster.posNormal.x : poster.posNormal.x;
  person.x = lerp(person.x, camX, SMOOTHING);
  person.near = lerp(person.near, constrain(map(poster.posNormal.y, 0.15, 0.9, 0, 1), 0, 1), SMOOTHING * 0.7);
}

// ---------- Messwerte ----------
function browserName() {
  const u = navigator.userAgent;
  return /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'anderer';
}
function drawHud() {
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  const lines = [
    `${fpsSmooth.toFixed(0)} fps   ${calls} drawImage   ${jsMs.toFixed(1)} ms Code/Frame   (p = Auflösung)`,
    `Canvas ${width}×${height}  pixelDensity ${PD}  (Bildschirm ${displayDensity()})  ${browserName()}`,
    `nah ${person.near.toFixed(2)}  unruhe ${wild.toFixed(2)}  stille ${calm.toFixed(2)}  Haare frei ${seeds.length}  Schatten ${(space.ry / height * SCREEN_H_M + SCREEN_BOTTOM_M).toFixed(2)} m  still ${(stillFor / 1000).toFixed(0)} s`,
  ];
  const fs = max(11, width / 70), top = 40;
  ctx.font = `${fs}px monospace`;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, top, width, fs * 1.35 * lines.length + 8);
  ctx.fillStyle = '#ff5050';
  lines.forEach((l, i) => ctx.fillText(l, 8, top + fs * 1.3 * (i + 1)));
  ctx.strokeStyle = 'rgba(255,0,0,0.5)';
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {   // Umriss vom Schatten
    let t = i / 60 * PI, c = cos(t), s2 = sin(t);
    let x = space.x + Math.sign(c) * pow(abs(c), 2 / VOID_SHAPE) * space.rx, y = height - pow(s2, 2 / VOID_SHAPE) * space.ry;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
}

function keyPressed() {
  if (key === 'd') showHud = !showHud;
  if (key === 'p') {
    const steps = [1, 0.75, 0.5];
    pixelDensity(steps[(steps.indexOf(PD) + 1) % steps.length]);
    PD = pixelDensity(); ctx = drawingContext;
  }
  if (key === 's') saveCanvas('swarm-to-silence', 'png');
}
