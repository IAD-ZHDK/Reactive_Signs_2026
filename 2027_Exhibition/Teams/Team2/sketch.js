// Reactive Signs 2026 — write your poster here.
// Gil Kaufmann, Natalie Rachoi, Sarah Müller
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

// ---------- Einstellungen zum Herumspielen ----------
// Ebenen wechseln sich ab: schwarzer Hintergrund / weisser Hintergrund.
// Immer eine GERADE Anzahl, sonst stossen beim endlosen Wiederholen zwei gleiche aufeinander.
const LAYER_FILES = ['1_dandelion_schwarz.png', '2_wirbel_weiss.png', '3_tropfen_schwarz.png',
                     '4_schnur_weiss.png', '5_hand_schwarz.png', '6_finger_weiss.png'];
const WINDOW_X = 0.5, WINDOW_Y = 0.45; // Mitte des Fensters (Anteil von Breite / Höhe)
const STEP = 0.62;           // Grösse der nächsten Ebene im Verhältnis zur vorherigen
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
  for (let f of LAYER_FILES) layers.push(await loadImage(f));
}

function draw() {
  background(255);
  if (layers.length < LAYER_FILES.length || layers.some((l) => l.width < 10)) return;
  readPerson();

  auto += AUTO_SPEED;
  let z = auto + person.near * LEVELS;   // wie tief man gerade drin ist (in Ebenen)
  // Fluchtpunkt: der Punkt, der beim Zoomen stehen bleibt. Weil das Fenster nicht
  // genau in der Mitte liegt, ist er nicht die Fenstermitte (sonst passt die innere
  // Ebene nicht genau ins Fenster).
  let fx = (WINDOW_X - STEP / 2) / (1 - STEP);
  let fy = (WINDOW_Y - STEP / 2) / (1 - STEP);
  let shift = (person.x - 0.5) * PARALLAX * width;

  // Welche Ebenen sind sichtbar? Von der tiefsten (klein) bis zur vordersten.
  // Das Fenster hat die Form des Plakats: die nächste Ebene passt genau hinein.
  // Die vorderste Ebene ist so gross, dass ihr Fenster den ganzen Screen füllt,
  // wenn sie verschwindet → kein Springen, kein Ausblenden.
  let k0 = floor(z), k1 = floor(z) + 9;
  imageMode(CORNER);
  for (let k = k1; k >= k0; k--) {
    let s = pow(STEP, k - z);            // Massstab dieser Ebene (vorderste: 1 … 1/STEP)
    if (s * width < 2) continue;         // zu klein, sieht man nicht
    let img = layers[((k % layers.length) + layers.length) % layers.length];
    // Parallaxe: vordere Ebenen verschieben sich mehr als hintere
    let ox = shift * (s - pow(STEP, k1 - z));
    let w = width * s, h = height * s;
    image(img, fx * width * (1 - s) + ox, fy * height * (1 - s), w, h);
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