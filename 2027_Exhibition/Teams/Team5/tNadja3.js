// Reactive Signs 2026
// Nadja Kovacs Kovacs / Tamara Bader / Emma Zhang
// Verfügbar aus der Poster-Library:
//   poster.position.x / .y   getrackte Position (Maus als Fallback), in Pixeln
//   poster.posNormal.x / .y  dasselbe, normalisiert 0..1
//   poster.vw / poster.vh    1% der Viewport-Breite / -Höhe
//   poster.positions         Array von getrackten Punkten (Multi-Tracking)

let particles = [];
let LINK_DIST = 150; // Erhöhte Reichweite für Verbindungen

function setup() {
  createPosterCanvas();

  // Initiale Partikel mit Tiefenebene (z) für 3D-Effekt erzeugen
  for (let i = 0; i < 110; i++) {
    particles.push(spawn(random(width), random(height)));
  }
}

function draw() {
  background(8, 10, 15); // Tiefster Raum-Hintergrund

  // 1. Alle aktiven Tracking-Punkte erfassen (Multi-Tracking Unterstützung)
  let activePoints = getActivePoints();

  // 2. Partikel nach Tiefe (z) sortieren für realistische Überlappung (Painter's Algorithm)
  particles.sort((a, b) => a.z - b.z);

  let time = frameCount * 0.02;

  // 3. Partikel aktualisieren und zeichnen
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];

    // Autonome Bewegung mit optischem Täuschungs-Muster (Kinetic Depth Effect)
    let opticalWave = sin(time * 0.5 + p.z * 10 + p.offset) * 0.2;
    p.x += p.vx + opticalWave;
    p.y += p.vy + cos(time * 0.4 + p.z * 8) * 0.15;
    p.life--;

    // Unabhängige Interaktion für JEDEN aktiven Punkt der Kamera (Verstärkter Einflussbereich)
    for (let pt of activePoints) {
      let d = dist(p.x, p.y, pt.x, pt.y);
      let influenceRadius = 320; // Stark vergrößerter Einflussbereich

      if (d < influenceRadius) {
        let force = map(d, 0, influenceRadius, 0.0015, 0) * (1.6 - p.z * 0.5);
        p.vx += (pt.x - p.x) * force;
        p.vy += (pt.y - p.y) * force;
        p.interaction = max(p.interaction, map(d, 0, influenceRadius, 1.0, 0.0));
      }
    }

    p.interaction *= 0.93; // Langsames Abklingen der Interaktion

    // Partikel recyceln bei Ablauf oder Randüberschreitung
    if (p.life <= 0 || p.x < -50 || p.x > width + 50 || p.y < -50 || p.y > height + 50) {
      Object.assign(p, spawn(random(width), random(height)));
    }

    // Tiefenabhängige Größe und Helligkeit
    let depthSize = p.size * map(p.z, 0.2, 1.0, 0.5, 1.6);
    let glimmer = p.baseBrightness + sin(frameCount * 0.1 + p.offset) * 50;
    glimmer = constrain(glimmer, 50, 255);

    // Optischer 3D-Schatten-Versatz für Kugel-Effekt
    noStroke();
    fill(0, 110 * p.z);
    circle(p.x + 3.5 * p.z, p.y + 4.5 * p.z, depthSize);

    // Hauptkugel
    fill(glimmer, min(map(p.life, 0, 150, 0, 240), 240));
    circle(p.x, p.y, depthSize);
  }

  // 4. Verbindungslinien (minimal dicker, verstärkt bei Interaktion & Tiefe)
  for (let i = 0; i < particles.length; i++) {
    let p = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      let q = particles[j];

      // Nur Partikel in ähnlicher Tiefe verbinden, um den 3D-Raum zu betonen
      if (abs(p.z - q.z) > 0.4) continue;

      let dq = dist(p.x, p.y, q.x, q.y);
      if (dq < LINK_DIST) {
        let alpha = map(dq, 0, LINK_DIST, 75, 0);
        let interBoost = max(p.interaction, q.interaction) * 130;
        let finalAlpha = constrain(alpha + interBoost, 0, 230);

        // Minimal dicker gestaltete Linien
        let weight = map(p.z, 0.2, 1.0, 1.0, 2.0) + max(p.interaction, q.interaction) * 1.4;

        strokeWeight(weight);
        stroke(225, 240, 255, finalAlpha);
        line(p.x, p.y, q.x, q.y);
      }
    }
  }

  // 5. Neue Partikel an allen aktiven Bewegungspunkten erzeugen
  for (let pt of activePoints) {
    if (random() < 0.35) {
      particles.push(spawn(pt.x + random(-20, 20), pt.y + random(-20, 20)));
      if (particles.length > 180) {
        particles.shift();
      }
    }
  }
}

// Hilfsfunktion zum Ermitteln aller aktiven Tracking-Punkte (Multi-Tracking)
function getActivePoints() {
  let points = [];
  if (typeof poster !== 'undefined') {
    if (Array.isArray(poster.positions) && poster.positions.length > 0) {
      points = poster.positions;
    } else if (Array.isArray(poster.points) && poster.points.length > 0) {
      points = poster.points;
    } else if (poster.position) {
      points = [{ x: poster.position.x, y: poster.position.y }];
    }
  }
  if (points.length === 0) {
    points = [{ x: mouseX, y: mouseY }];
  }
  return points;
}

// Hilfsfunktion zum Erstellen eines Partikels mit Tiefenebene (z)
function spawn(x, y) {
  let z = random(0.2, 1.0); // 0.2 = tiefer Hintergrund, 1.0 = Vordergrund
  return {
    x: x,
    y: y,
    z: z,
    vx: random(-0.3, 0.3),
    vy: random(-0.3, 0.3),
    size: random(6, 16),
    baseBrightness: random(120, 255),
    offset: random(100),
    life: random(150, 250),
    interaction: 0
  };
}