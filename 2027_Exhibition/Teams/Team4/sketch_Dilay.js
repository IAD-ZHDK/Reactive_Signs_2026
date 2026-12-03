
let bubbles = [];
let time = 0;

const PIXEL_SIZE = 8;
const DOT_SIZE = 5.8;
const COUNT = 70;

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  noStroke();

  for (let i = 0; i < COUNT; i++) {
    bubbles.push({
      x: random(width),
      y: random(height),
      r: random(22, 38),
      seed: random(1000),
      speed: random(0.2, 0.6)
    });
  }
}

function draw() {
  background(0);
  time += 0.012;

  // MAUS UNTEN = EINZELNE BUBBLES
  // MAUS OBEN = GESCHMOLZENE FLÜSSIGKEIT

  let merge = map(mouseY, height, 0, 0, 1);
  merge = constrain(merge, 0, 1);
  merge = ease(merge);

  // Lichtposition von links nach rechts
  let lightPosition = mouseX;

  // Langsame, unabhängige Bewegung
  for (let b of bubbles) {
    b.x += sin(time * b.speed + b.seed) * 0.25;
    b.y += cos(time * b.speed + b.seed) * 0.25;

    // Am Bildschirmrand wieder auftauchen
    if (b.x < -80) b.x = width + 80;
    if (b.x > width + 80) b.x = -80;
    if (b.y < -80) b.y = height + 80;
    if (b.y > height + 80) b.y = -80;
  }

  // Unten bleiben die Formen getrennt.
  // Oben werden die Flüssigkeitsformen größer.
  let threshold = map(merge, 0, 1, 1.35, 0.42);

  // Lichtbreite
  let lightWidth = width * 0.20;

  // Runde Pixel zeichnen
  for (let y = 0; y < height; y += PIXEL_SIZE) {
    for (let x = 0; x < width; x += PIXEL_SIZE) {

      let field = 0;

      // Gemeinsames Flüssigkeitsfeld
      for (let b of bubbles) {
        let dx = x - b.x;
        let dy = y - b.y;

        field += (b.r * b.r) /
          (dx * dx + dy * dy + 100);
      }

      // Nur innerhalb der Bubbles zeichnen
      if (field > threshold) {

        let depth = field - threshold;

        // Heller Rand der Bubbles
        let rim = exp(-depth * 2.4);

        // Dunkle Innenseite
        let inside = constrain(depth * 2, 0, 1);

        // Feine diagonale Oberflächenstruktur
        let texture = sin(
          (x + y) * 0.55
        ) * 0.5 + 0.5;

        // HELL-DUNKEL-LICHTSTEUERUNG
        // Das Licht folgt der Maus horizontal.
        let distance = abs(x - lightPosition);

        let beam = exp(
          -pow(distance / lightWidth, 2)
        );

        // Zusätzliche wandernde Reflexion
        let reflection = sin(
          x * 0.018 +
          y * 0.012 +
          map(lightPosition, 0, width, -5, 5) +
          time
        );

        // Dunkle, metallische Innenfläche
        let silver = 15 +
          texture * 12 +
          inside * 8;

        // Helligkeit der Oberfläche
        silver += beam * 32;

        // Silberner Außenrand
        silver += rim * (
          115 + beam * 115
        );

        // Spiegelnde Lichtreflexionen
        silver += max(0, reflection) *
          beam * inside * 35;

        silver = constrain(silver, 0, 255);

        fill(
          silver,
          silver,
          min(255, silver + 7)
        );

        // Runde Pixelpunkte
        circle(
          x + PIXEL_SIZE / 2,
          y + PIXEL_SIZE / 2,
          DOT_SIZE
        );
      }
    }
  }
}

// Weiche Übergänge
function ease(t) {
  return t * t * (3 - 2 * t);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
