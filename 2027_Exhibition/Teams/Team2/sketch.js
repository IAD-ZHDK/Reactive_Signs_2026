// Reactive Signs 2026 — write your poster here.
// Gil Kaufmann, Natalie Rachoi, Sarah Müller
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height


// =============================================================
//  Reactive Signs – «I contain multitudes»
//  Prototyp 6: viele Bursts im Raum (aus eurer ersten Skizze, strokes.png)
//  Läuft mit der Poster-Library (createPosterCanvas, poster.*) und p5.js 2.0
//
//  Position kommt aus poster.posNormal (Kamera, sonst Maus als Fallback):
//    x → wo man steht: der Burst, der «dort wohnt», kommt nach vorne
//        (grösser, heller), die anderen weichen nach hinten (kleiner, schwächer)
//    y → nah / fern: nah dran explodieren NUR die Bursts, die gerade vorne sind
//    lange keine Bewegung = niemand da (die Bursts wechseln langsam von selbst)
//
//  Tasten:  d → Debug-Ansicht   s → Bild speichern
//  strokes.png muss im gleichen Ordner liegen.
// =============================================================

// ---------- Einstellungen zum Herumspielen ----------
const STRANDS_PER_BURST = 110; // Striche pro Burst
const STROKE_SIZE = 0.3;     // Länge eines langen Strichs (Anteil der Breite)
const CORE_SIZE = 0.1;       // Grösse vom dichten Kern
const BRIGHTNESS = 180;      // Deckkraft eines Strichs (0–255)

const SCALE_BACK = 0.35;     // Grösse ganz hinten (1 = normal)
const SCALE_FRONT = 1.25;    // Grösse ganz vorne
const LIGHT_BACK = 0.25;     // Helligkeit ganz hinten (0..1)
const FRONT_RANGE = 0.22;    // wie nah man «seinem» Burst sein muss, damit er nach vorne kommt
const DEPTH_SPEED = 0.025;   // wie schnell Bursts nach vorne/hinten wandern (kleiner = ruhiger)
const PARALLAX = 0.12;       // wie stark sich vordere Bursts seitlich mitbewegen

const GLOW = 0.7;            // wie stark vordere Bursts leuchten (0 = aus)
const GLOW_SIZE = 2.4;       // Grösse vom Leuchtschein (× Kerngrösse)
const GLOW_STEPS = 32;       // wie weich der Leuchtschein ist (mehr = weicher, langsamer)

const EXPLODE = 0.6;         // wie weit die vorderen explodieren (Anteil der Breite)
const EXPLODE_FROM = 0.55;   // ab welcher Tiefe ein Burst explodieren darf (0 = hinten, 1 = ganz vorne)
                             // → nur die, die gerade vorne/gross sind

const SMOOTHING = 0.04;      // wie träge alles der Person folgt
const PULL = 0.012;          // wie weich die Striche an ihren Platz finden
const TURN = 0.06;           // wie schnell sich die Striche ausrichten
const IDLE_DELAY = 8000;     // ms ohne Bewegung → «niemand da»

// Strich-Atlas: 4 Spalten, jede Zelle 256 × 48 px, Strich-Anfang links
const ATLAS_COLS = 4, CELL_W = 256, CELL_H = 48, STROKE_COUNT = 73;

// Die Bursts: x, y = Platz auf dem Screen (0..1)
//   home = wo man stehen muss (x, 0..1), damit dieser Burst nach vorne kommt
//   tail/flow = Fäden fliessen in eine Richtung (Grad / Stärke), wie in der Skizze
const BURSTS = [
  { x: 0.28, y: 0.13, home: 0.1,  tail: 70,  flow: 0.3 },
  { x: 0.72, y: 0.25, home: 0.9,  tail: 120, flow: 0.2 },
  { x: 0.45, y: 0.41, home: 0.45, tail: 0,   flow: 0 },
  { x: 0.2,  y: 0.58, home: 0.28, tail: 250, flow: 0.35 },
  { x: 0.78, y: 0.63, home: 0.72, tail: 300, flow: 0.25 },
  { x: 0.5,  y: 0.83, home: 0.6,  tail: 200, flow: 0.3 },
];

let atlas;
let bursts = [];
let person = { x: 0.5, near: 0 };
let showDebug = false;
let lastMove = -IDLE_DELAY;
let prevX = 0, prevY = 0;

async function setup() {
  createPosterCanvas();
  prevX = poster.position.x;
  prevY = poster.position.y;
  atlas = await loadImage('strokes.png');
  for (let b of BURSTS) {
    let burst = { ...b, depth: random(0.1, 0.3), rest: random(0.05, 0.3), strands: [], cx: 0, cy: 0 };
    for (let i = 0; i < STRANDS_PER_BURST; i++) burst.strands.push(new Strand());
    bursts.push(burst);
  }
}

function draw() {
  background(0);
  if (!atlas) return;
  readPerson();
  updateDepths();

  // von hinten nach vorne zeichnen, damit vordere Bursts die hinteren überdecken
  let order = [...bursts].sort((a, b) => a.depth - b.depth);
  blendMode(ADD);
  for (let b of order) {
    drawingContext.globalAlpha = 1;
    drawGlow(b);
    let light = lerp(LIGHT_BACK, 1, b.depth);
    drawingContext.globalAlpha = (BRIGHTNESS / 255) * light;
    for (let s of b.strands) {
      s.update(b);
      s.show(b);
    }
  }
  drawingContext.globalAlpha = 1;
  blendMode(BLEND);

  if (showDebug) drawDebug();
}

// ---------- Person ----------
function readPerson() {
  let px = poster.position.x, py = poster.position.y;
  if (abs(px - prevX) > 5 || abs(py - prevY) > 5) lastMove = millis();
  prevX = px;
  prevY = py;
  let idle = millis() - lastMove > IDLE_DELAY;

  let rawX = idle ? 0.5 + 0.45 * sin(frameCount * 0.0015) : poster.posNormal.x;
  let rawNear = idle ? 0 : poster.posNormal.y;
  rawNear = constrain(map(rawNear, 0.15, 0.9, 0, 1), 0, 1);
  person.x = lerp(person.x, rawX, SMOOTHING);
  person.near = lerp(person.near, rawNear, SMOOTHING * 0.8);
}

// ---------- Tiefe ----------
function updateDepths() {
  for (let b of bursts) {
    // wie nah steht man «seinem» Platz? → 1 = genau davor
    let c = constrain(1 - abs(person.x - b.home) / FRONT_RANGE, 0, 1);
    c = c * c * (3 - 2 * c);
    let target = lerp(b.rest, 1, c); // sonst: weit hinten (jeder etwas anders)
    b.depth = lerp(b.depth, target, DEPTH_SPEED);

    b.scale = lerp(SCALE_BACK, SCALE_FRONT, b.depth);
    // Parallaxe: vordere Bursts verschieben sich stärker, gegen die Laufrichtung
    let shift = (0.5 - person.x) * PARALLAX * b.depth * width;
    b.cx = b.x * width + shift;
    b.cy = b.y * height;
    // Explosion: nur Bursts, die gerade vorne sind (weicher Übergang ab EXPLODE_FROM)
    let front = constrain((b.depth - EXPLODE_FROM) / (1 - EXPLODE_FROM), 0, 1);
    front = front * front * (3 - 2 * front);
    let n = person.near;
    b.explode = n * n * front;
  }
}

// ---------- Leuchtschein ----------
// Weicher Lichthof hinter dem Kern: viele übereinanderliegende, fast durchsichtige Kreise.
// Nur vordere Bursts leuchten (depth²), beim Explodieren wird das Licht schwächer.
function drawGlow(b) {
  let g = GLOW * b.depth * b.depth * (1 - b.explode * 0.7);
  if (g < 0.01) return;
  let R = CORE_SIZE * width * b.scale * GLOW_SIZE;
  noStroke();
  fill(255, (255 * g * 0.85) / GLOW_STEPS);
  for (let i = GLOW_STEPS; i >= 1; i--) {
    let r = R * pow(i / GLOW_STEPS, 1.5); // innen dichter → heller Kern
    circle(b.cx, b.cy, r * 2);
  }
}

// ---------- ein Strich ----------
class Strand {
  constructor() {
    this.sprite = floor(random(STROKE_COUNT));
    this.theta = random(TWO_PI);
    this.f = pow(random(), 1.8);           // meist nah am Zentrum → dichter Kern
    this.follow = random();
    this.len = random(0.3, 0.6) + this.f * 0.6;
    this.seed = random(1000);
    this.scatter = p5.Vector.random2D().mult(random(0.05, 1));
    this.spin = random(-0.008, 0.008);
    this.free = random(TWO_PI);
    this.pos = null;
    this.vel = createVector(0, 0);
    this.ang = this.theta;
  }

  update(b) {
    // Platz im Burst (mit «Strömung» in eine Richtung, wie in der Skizze)
    let tail = radians(b.tail);
    let diff = atan2(sin(tail - this.theta), cos(tail - this.theta));
    let a = this.theta + diff * b.flow * this.follow;
    let reach = 1 + b.flow * this.follow * this.follow * 5;
    let breath = 1 + 0.06 * sin(frameCount * 0.012 + b.home * 20);
    let r = this.f * CORE_SIZE * width * b.scale * reach * breath;
    let tx = b.cx + cos(a) * r;
    let ty = b.cy + sin(a) * r;

    // Explosion: Striche fliegen auseinander und treiben
    let spread = b.explode * width * EXPLODE * b.scale;
    tx += this.scatter.x * spread;
    ty += this.scatter.y * spread * 1.6;
    let t = frameCount * 0.004;
    let wander = (3 + b.explode * 30) * b.scale;
    tx += (noise(this.seed, t) - 0.5) * 2 * wander;
    ty += (noise(this.seed + 99, t) - 0.5) * 2 * wander;

    if (!this.pos) this.pos = createVector(tx, ty);
    this.vel.x += (tx - this.pos.x) * PULL;
    this.vel.y += (ty - this.pos.y) * PULL;
    this.vel.mult(0.88);
    this.pos.add(this.vel);

    this.free += this.spin;
    let sway = sin(frameCount * 0.012 + this.seed) * 0.1;
    let target = a + sway + b.explode * this.free;
    let d = atan2(sin(target - this.ang), cos(target - this.ang));
    this.ang += d * TURN;
  }

  show(b) {
    let sx = (this.sprite % ATLAS_COLS) * CELL_W;
    let sy = floor(this.sprite / ATLAS_COLS) * CELL_H;
    let len = width * STROKE_SIZE * this.len * b.scale * (1 + b.explode * 0.4);
    let h = len * (CELL_H / CELL_W);
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.ang);
    image(atlas, 0, -h / 2, len, h, sx, sy, CELL_W, CELL_H);
    pop();
  }
}

// ---------- Hilfen ----------
function drawDebug() {
  noStroke();
  fill(255);
  textSize(12);
  let state = millis() - lastMove > IDLE_DELAY ? 'idle' : 'aktiv';
  text(`x: ${person.x.toFixed(2)}   nah: ${person.near.toFixed(2)}   ${state}`, 10, 20);
  text(`Tiefe: ${bursts.map((b) => b.depth.toFixed(2)).join(' / ')}`, 10, 36);
  text(`fps: ${floor(frameRate())}`, 10, 52);
  // «home» jedes Bursts als Markierung unten
  stroke(255, 80);
  for (let b of bursts) line(b.home * width, height - 12, b.home * width, height);
}

function keyPressed() {
  if (key === 'd') showDebug = !showDebug;
  if (key === 's') saveCanvas('multitudes', 'png');
}

function windowResized() {
  resizeCanvas(...posterCanvasSize());
}