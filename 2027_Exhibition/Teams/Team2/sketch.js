// Reactive Signs 2026 — write your poster here.
// Gil Kaufmann, Natalie Rachoi, Sarah Müller
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

// ---------- Einstellungen zum Herumspielen ----------
// Die Ebenen (abwechselnd schwarzer / weisser Hintergrund – immer eine GERADE Anzahl).
// Jede Ebene hat ihr Fenster an einer anderen Stelle:
//   x, y = obere linke Ecke des Fensters, s = seine Grösse (Anteil der Ebene)
// Achtung: diese Zahlen müssen zum Loch im jeweiligen Bild passen.
const LAYERS = [
  { file: '1_dandelion_schwarz.png', x: 0.4300, y: 0.0400, s: 0.4600 },
  { file: '2_wirbel_weiss.png', x: 0.1000, y: 0.4800, s: 0.4800 },
  { file: '3_tropfen_schwarz.png', x: 0.4200, y: 0.4100, s: 0.4400 },
  { file: '4_schnur_weiss.png', x: 0.1300, y: 0.0600, s: 0.4600 },
  { file: '5_hand_schwarz.png', x: 0.4100, y: 0.4900, s: 0.4400 },
  { file: '6_finger_weiss.png', x: 0.1500, y: 0.1500, s: 0.5000 },
];
const BLEED = 0.07;          // Beschnitt: die Bilder sind links und rechts je 7 % breiter als das Plakat
                             // (versteckt unter dem Rahmen; verhindert Lücken beim seitlichen Gehen)
const LEVELS = 2.5;          // wie viele Ebenen man hineinzoomt, wenn man ganz nah kommt
const AUTO_SPEED = 0.0012;   // langsames Hineinzoomen von selbst (0 = aus)
const PARALLAX = 0.08;       // Tiefe beim seitlichen Gehen (Anteil der Breite)
const SMOOTHING = 0.03;      // wie träge alles der Person folgt (kleiner = weicher)
const IDLE_DELAY = 8000;     // ms ohne Bewegung → «niemand da»
const MIRROR_X = false;      // true, falls links/rechts von der Kamera vertauscht ist
const PIXEL_DENSITY = 1;

let layers = [];
let person = { x: 0.5, near: 0, idle: true };
let auto = 0;
let showDebug = false;
let lastMove = -IDLE_DELAY;
let prevX = 0, prevY = 0;

async function setup() {
  createPosterCanvas();
  pixelDensity(PIXEL_DENSITY);
  prevX = poster.position.x;
  prevY = poster.position.y;
  for (let L of LAYERS) layers.push(await loadImage(L.file));
}

function draw() {
  background(255);
  if (layers.length < LAYERS.length || layers.some((l) => l.width < 10)) return;
  readPerson();

  auto += AUTO_SPEED;
  let z = auto + person.near * LEVELS;   // wie tief man gerade drin ist (in Ebenen)
  let shift = (person.x - 0.5) * PARALLAX * width;
  let n = floor(z), f = z - n;           // n = aktuelle Ebene, f = wie weit schon Richtung Fenster
  let N = LAYERS.length;
  let cur = LAYERS[((n % N) + N) % N];

  // «Kamera»: zoomt in der aktuellen Ebene auf ihr Fenster zu.
  // Sie läuft auf den Punkt zu, der beim Zoomen stillsteht – so landet sie genau im Fenster.
  let fx = cur.x / (1 - cur.s), fy = cur.y / (1 - cur.s);
  let cs = pow(cur.s, f);                 // Grösse des sichtbaren Ausschnitts (1 → s)
  let camX = fx * (1 - cs), camY = fy * (1 - cs);

  // Lage aller sichtbaren Ebenen in der aktuellen Ebene: jede steckt im Fenster der vorherigen
  let list = [];
  let T = { x: 0, y: 0, s: 1 };
  for (let k = n; k < n + 12; k++) {
    let L = LAYERS[((k % N) + N) % N];
    let sw = (T.s / cs) * width;          // Breite auf dem Screen
    if (sw < 2) break;
    list.push({ img: layers[((k % N) + N) % N], T: { ...T } });
    T = { x: T.x + T.s * L.x, y: T.y + T.s * L.y, s: T.s * L.s }; // nächste Ebene im Fenster
  }

  // von der tiefsten zur vordersten zeichnen
  imageMode(CORNER);
  for (let i = list.length - 1; i >= 0; i--) {
    let e = list[i];
    let sc = e.T.s / cs;                    // Massstab auf dem Screen
    // Tiefe: grosse (vordere) Ebenen verschieben sich mehr als kleine (hintere).
    // (sc - 1) ist beim Ebenenwechsel stetig → kein Springen.
    let ox = shift * (sc - 1);
    // mit Beschnitt zeichnen: das Bild ist links und rechts um BLEED breiter
    image(e.img, ((e.T.x - camX) / cs - BLEED * sc) * width + ox, ((e.T.y - camY) / cs) * height,
          sc * width * (1 + 2 * BLEED), sc * height);
  }

  if (showDebug) drawDebug(z);
}

// ---------- Person ----------
function readPerson() {
  let pxp = poster.position.x, pyp = poster.position.y;
  if (abs(pxp - prevX) > 5 || abs(pyp - prevY) > 5) lastMove = millis();
  prevX = pxp;
  prevY = pyp;
  person.idle = millis() - lastMove > IDLE_DELAY;

  let camX = MIRROR_X ? 1 - poster.posNormal.x : poster.posNormal.x;
  let rawX = person.idle ? 0.5 : camX;
  let rawNear = person.idle ? 0 : poster.posNormal.y;
  rawNear = constrain(map(rawNear, 0.15, 0.9, 0, 1), 0, 1);
  person.x = lerp(person.x, rawX, SMOOTHING);
  person.near = lerp(person.near, rawNear, SMOOTHING);
}

// ---------- Hilfen ----------
function drawDebug(z) {
  noStroke();
  fill(128);
  textSize(12);
  text(`x: ${person.x.toFixed(2)}   nah: ${person.near.toFixed(2)}   ${person.idle ? 'idle' : 'aktiv'}`, 10, 20);
  text(`Tiefe: ${z.toFixed(2)} Ebenen`, 10, 36);
  text(`fps: ${floor(frameRate())}`, 10, 52);
}

function keyPressed() {
  if (key === 'd') showDebug = !showDebug;
  if (key === 's') saveCanvas('zoom', 'png');
}

function windowResized() {
  resizeCanvas(...posterCanvasSize());
}