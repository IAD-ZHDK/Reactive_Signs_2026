// Reactive Signs 2026
// Nadja Kovacs Kovacs / Tamara Bader / Emma Zhang
// Verfügbar aus der Poster-Library:
//   poster.position.x / .y   getrackte Position (Maus als Fallback), in Pixeln
//   poster.posNormal.x / .y  dasselbe, normalisiert 0..1
//   poster.vw / poster.vh    1% der Viewport-Breite / -Höhe

let particles = [];
let LINK_DIST = 120; // Vergrößerte Reichweite für Verbindungen

// letzte getrackte Position, um Bewegung zu erkennen (ersetzt pmouseX/pmouseY)
let prevX = 0;
let prevY = 0;

function setup() {
  createPosterCanvas();

  prevX = poster.position.x;
  prevY = poster.position.y;

  // Initiale Partikel erzeugen
  for (let i = 0; i < 90; i++) {
    particles.push(spawn(random(width), random(height)));
  }
}

function draw() {
  background(10); // Tiefschwarzer Hintergrund

  // getrackte Position der Person (statt mouseX / mouseY)
  const tx = poster.position.x;
  const ty = poster.position.y;

  // Partikel aktualisieren und zeichnen
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];

    p.x += p.vx;
    p.y += p.vy;
    p.life--;

    // Einflussbereich der Person (250 Pixel)
    let d = dist(p.x, p.y, tx, ty);
    if (d < 250) {
      p.vx += (tx - p.x) * 0.0003;
      p.vy += (ty - p.y) * 0.0003;
    }

    // Partikel recyceln, wenn sie abgelaufen oder außerhalb sind
    if (p.life <= 0 || p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30) {
      Object.assign(p, spawn(random(width), random(height)));
    }

    // Glimmer-Effekt (Graustufen)
    let glimmer = p.baseBrightness + sin(frameCount * 0.08 + p.offset) * 40;
    glimmer = constrain(glimmer, 80, 255);

    // Partikel zeichnen
    noStroke();
    fill(glimmer, min(map(p.life, 0, 180, 0, 220), 220));
    circle(p.x, p.y, p.size * (1 + sin(frameCount * 0.05 + p.offset) * 0.25));
  }

  // Verbindungslinien
  strokeWeight(1.0);
  for (let i = 0; i < particles.length; i++) {
    let p = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      let q = particles[j];
      let dq = dist(p.x, p.y, q.x, q.y);
      if (dq < LINK_DIST) {
        stroke(255, 20);
        line(p.x, p.y, q.x, q.y);
      }
    }
  }

  // Neue Partikel bei Bewegung der Person erzeugen.
  // Kleine Schwelle, damit das Zittern des Trackings nicht ständig Partikel erzeugt.
  if (dist(tx, ty, prevX, prevY) > 3) {
    particles.push(spawn(tx + random(-15, 15), ty + random(-15, 15)));
    // Maximale Anzahl begrenzen
    if (particles.length > 160) {
      particles.shift();
    }
  }

  prevX = tx;
  prevY = ty;
}

// Hilfsfunktion zum Erstellen eines Partikels
function spawn(x, y) {
  return {
    x: x,
    y: y,
    vx: random(-0.5, 0.5),
    vy: random(-0.5, 0.5),
    size: random(5, 12),
    baseBrightness: random(100, 255),
    offset: random(100),
    life: random(120, 220)
  };
}
