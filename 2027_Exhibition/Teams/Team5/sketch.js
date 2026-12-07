const PHI_INV = 0.618033988749895; // 1 / Phi

let video;
let prevFrame;
let camReady = false;

let smoothX = 0;
let smoothY = 0;
let particles = [];
let mirrorNodes = []; // Speichert alle von der Kamera detektierten interaktiven Fraktal-Punkte

// Raster für Kamera-Bewegungserkennung (Performance-optimiert)
const GRID_COLS = 12;
const GRID_ROWS = 16;
let showPosterText = true;

function setup() {
  createCanvas(windowWidth, windowHeight, P2D);
  pixelDensity(displayDensity());

  // Webcam initialisieren für Multi-Viewer / Multi-Point Tracking
  video = createCapture(VIDEO, () => {
    camReady = true;
  });
  video.size(64, 48); // Niedrige Auflösung für schnelles Pixel-Tracking
  video.hide();
  prevFrame = createImage(64, 48);

  // Partikel im unendlichen Raum
  for (let i = 0; i < 160; i++) {
    particles.push({
      x: random(-1, 1),
      y: random(-1, 1),
      z: random(0.05, 1),
      speed: random(0.0008, 0.0025),
      size: random(0.8, 2.5)
    });
  }
}

function draw() {
  background(0);

  // 1. Kamera auswerten & interaktive Punkte (Multitudes) aktualisieren
  detectCameraPoints();
  updateMirrorNodes();

  // Globale Steuerung (Durchschnitt aller erkannten Punkte oder Maus-Fallback)
  // ACHTUNG: X- und Y-Achse sind hier bewusst umgekehrt (-1)
  let rawTargetX = -((mouseX - width * 0.5) / (width * 0.5));
  let rawTargetY = -((mouseY - height * 0.5) / (height * 0.5));

  if (mirrorNodes.length > 0) {
    let avgX = 0;
    let avgY = 0;
    for (let n of mirrorNodes) {
      avgX += n.normX;
      avgY += n.normY;
    }
    rawTargetX = avgX / mirrorNodes.length;
    rawTargetY = avgY / mirrorNodes.length;
  }

  smoothX = lerp(smoothX, rawTargetX, 0.06);
  smoothY = lerp(smoothY, rawTargetY, 0.06);

  push();
  translate(width * 0.5, height * 0.5);

  // Hintergrund-Raum & Partikel
  drawInfiniteVoid();
  updateAndDrawParticles(0, 0.65);

  // Haupt-Spiegelstruktur (reagiert auf Gesamtraum, invertierte Achsen)
  let mainLayers = 5;
  for (let l = 0; l < mainLayers; l++) {
    let depthNorm = l / (mainLayers - 1);
    let parallaxX = smoothX * map(depthNorm, 0, 1, 18, 160);
    let parallaxY = smoothY * map(depthNorm, 0, 1, 18, 160);
    let layerScale = map(depthNorm, 0, 1, 0.45, 1.15);

    push();
    translate(parallaxX, parallaxY);
    scale(layerScale);
    rotate(l * 1.4 + frameCount * 0.0004 * (l % 2 === 0 ? 1 : -1));

    for (let r = 0; r < 4; r++) {
      push();
      let rootAngle = (r % 2 === 0) ? (r * PI * 0.5 - 0.18) : (r * PI * 0.5 + 0.18);
      rotate(rootAngle);
      let startLen = max(width, height) * 0.18;
      drawBranch(startLen, 0, 6, depthNorm, smoothX, smoothY);
      pop();
    }
    pop();
  }

  updateAndDrawParticles(0.65, 1.0);
  pop();

  // 2. Eigenständige Fraktale für JEDEN von der Kamera detektierten Punkt zeichnen
  drawDetectedFractals();

  // 3. Reduzierte Plakat-Typografie (Toggle mit Taste 'T')
  if (showPosterText) {
    drawPosterTypography();
  }
}

function detectCameraPoints() {
  if (!camReady || video.width === 0) return;

  video.loadPixels();
  prevFrame.loadPixels();

  if (video.pixels.length > 0 && prevFrame.pixels.length > 0) {
    let cellW = video.width / GRID_COLS;
    let cellH = video.height / GRID_ROWS;

    for (let gx = 0; gx < GRID_COLS; gx++) {
      for (let gy = 0; gy < GRID_ROWS; gy++) {
        let diffSum = 0;
        let sampleCount = 0;

        for (let x = floor(gx * cellW); x < floor((gx + 1) * cellW); x += 2) {
          for (let y = floor(gy * cellH); y < floor((gy + 1) * cellH); y += 2) {
            let idx = (x + y * video.width) * 4;
            let r1 = video.pixels[idx];
            let g1 = video.pixels[idx + 1];
            let b1 = video.pixels[idx + 2];

            let r2 = prevFrame.pixels[idx];
            let g2 = prevFrame.pixels[idx + 1];
            let b2 = prevFrame.pixels[idx + 2];

            let d = dist(r1, g1, b1, r2, g2, b2);
            diffSum += d;
            sampleCount++;
          }
        }

        let avgDiff = diffSum / max(1, sampleCount);

        // Schwellenwert für Bewegungserkennung an diesem Punkt
        if (avgDiff > 32) {
          // X- und Y-Achse umkehren!
          // (GRID_COLS - 1 - gx) invertiert X; (GRID_ROWS - 1 - gy) invertiert Y
          let invNormX = map(gx, 0, GRID_COLS - 1, 1, -1);
          let invNormY = map(gy, 0, GRID_ROWS - 1, 1, -1);

          let screenX = map(invNormX, -1, 1, width * 0.12, width * 0.88);
          let screenY = map(invNormY, -1, 1, height * 0.12, height * 0.88);

          spawnOrUpdateMirrorNode(screenX, screenY, invNormX, invNormY, avgDiff);
        }
      }
    }
  }

  // Aktuellen Frame für den nächsten Vergleich speichern
  prevFrame.copy(video, 0, 0, video.width, video.height, 0, 0, prevFrame.width, prevFrame.height);
}

function spawnOrUpdateMirrorNode(x, y, normX, normY, intensity) {
  // Prüfen, ob bereits ein Fraktal-Punkt in der Nähe existiert
  let mergeDist = min(width, height) * 0.14;
  for (let node of mirrorNodes) {
    if (dist(node.targetX, node.targetY, x, y) < mergeDist) {
      node.targetX = lerp(node.targetX, x, 0.35);
      node.targetY = lerp(node.targetY, y, 0.35);
      node.normX = normX;
      node.normY = normY;
      node.life = min(1.0, node.life + 0.18); // Fraktal öffnet sich weiter
      node.energy = constrain(map(intensity, 30, 120, 0.4, 1.5), 0.4, 1.5);
      return;
    }
  }

  // Maximal 8 gleichzeitige eigenständige Spiegel-Fraktale für optimale Framerate
  if (mirrorNodes.length < 8) {
    mirrorNodes.push({
      x: x,
      y: y,
      targetX: x,
      targetY: y,
      normX: normX,
      normY: normY,
      life: 0.25, // Startet klein und entfaltet sich
      energy: 1.0,
      seedAngle: random(TWO_PI),
      rotDir: random() > 0.5 ? 1 : -1
    });
  }
}

function updateMirrorNodes() {
  for (let i = mirrorNodes.length - 1; i >= 0; i--) {
    let n = mirrorNodes[i];
    n.x = lerp(n.x, n.targetX, 0.1);
    n.y = lerp(n.y, n.targetY, 0.1);
    n.life -= 0.012; // Langsames Schließen, wenn keine Bewegung mehr stattfindet

    if (n.life <= 0) {
      mirrorNodes.splice(i, 1);
    }
  }
}

function drawDetectedFractals() {
  for (let n of mirrorNodes) {
    push();
    translate(n.x, n.y);

    // Öffnungs-Skalierung basierend auf Lebensdauer & Bewegungsenergie
    let openScale = sin(n.life * HALF_PI) * n.energy;
    scale(openScale);
    rotate(n.seedAngle + frameCount * 0.005 * n.rotDir);

    // Subtiler Spiegel-Rahmen / Fokus-Ring um den erkannten Punkt
    noFill();
    stroke(255, n.life * 90);
    strokeWeight(0.8);
    circle(0, 0, 24);

    // Eigenständiges Fraktal öffnet sich an diesem Punkt und reagiert auf seine eigenen invertierten Koordinaten
    let subRoots = 4;
    let maxSubDepth = n.life > 0.6 ? 5 : 4;
    let subLen = min(width, height) * 0.09 * openScale;

    for (let r = 0; r < subRoots; r++) {
      push();
      rotate(r * HALF_PI + (n.normX * 0.4));
      // Hier werden die lokalen invertierten Achsen (n.normX, n.normY) an das Fraktal übergeben
      drawBranch(subLen, 0, maxSubDepth, n.life, n.normX * 1.4, n.normY * 1.4);
      pop();
    }

    pop();
  }
}

// Klick/Maus-Interaktion als zusätzlicher manueller Test-Punkt (falls keine Kamera aktiv)
function mouseMoved() {
  let invX = -((mouseX - width * 0.5) / (width * 0.5));
  let invY = -((mouseY - height * 0.5) / (height * 0.5));
  let mappedX = map(invX, -1, 1, 0, width);
  let mappedY = map(invY, -1, 1, 0, height);
  spawnOrUpdateMirrorNode(mappedX, mappedY, invX, invY, 70);
}

function drawInfiniteVoid() {
  let numRings = 18;
  let maxRadius = max(width, height) * 0.85;
  let timeFlow = (frameCount * 0.0025) % 1;

  noFill();

  let numRays = 8;
  for (let i = 0; i < numRays; i++) {
    let angle = (TWO_PI / numRays) * i + QUARTER_PI + frameCount * 0.00015;
    let startX = smoothX * 8;
    let startY = smoothY * 8;
    let endX = cos(angle) * maxRadius + smoothX * 60;
    let endY = sin(angle) * maxRadius + smoothY * 60;

    stroke(255, (i % 2 === 0) ? 18 : 8);
    strokeWeight((i % 2 === 0) ? 0.8 : 0.4);
    line(startX, startY, endX, endY);
  }

  for (let i = 0; i < numRings; i++) {
    let progress = (i + timeFlow) / numRings;
    let perspective = pow(progress, 2.8);
    let r = perspective * maxRadius;

    let px = smoothX * map(perspective, 0, 1, 5, 90);
    let py = smoothY * map(perspective, 0, 1, 5, 90);
    let alpha = map(perspective, 0, 1, 2, 30);

    stroke(255, alpha);
    strokeWeight(map(perspective, 0, 1, 0.2, 1.0));

    push();
    translate(px, py);
    rotate(frameCount * 0.0002 * (i % 2 === 0 ? 1 : -1));
    beginShape();
    let steps = 36;
    for (let s = 0; s <= steps; s++) {
      let a = (TWO_PI / steps) * s;
      let xMod = 1 + 0.16 * cos(4 * a + PI);
      vertex(cos(a) * r * xMod, sin(a) * r * xMod);
    }
    endShape(CLOSE);
    pop();
  }
}

function updateAndDrawParticles(minZ, maxZ) {
  noStroke();
  let spread = max(width, height) * 0.75;

  for (let p of particles) {
    if (minZ === 0) {
      p.z += p.speed;
      if (p.z > 1) {
        p.z = 0.02;
        p.x = random(-1, 1);
        p.y = random(-1, 1);
      }
    }

    if (p.z >= minZ && p.z < maxZ) {
      let perspective = pow(p.z, 1.6);
      let screenX = p.x * spread * perspective + smoothX * map(p.z, 0, 1, 15, 220);
      let screenY = p.y * spread * perspective + smoothY * map(p.z, 0, 1, 15, 220);

      let alpha = sin(p.z * PI) * 210;
      let d = p.size * map(p.z, 0, 1, 0.3, 2.4);

      fill(255, alpha);
      circle(screenX, screenY, d);
    }
  }
}

// Erweitert um lokale Steuerungsparameter (ctrlX, ctrlY), damit jedes Kamera-Fraktal eigenständig reagiert
function drawBranch(len, depth, maxDepth, layerDepth, ctrlX, ctrlY) {
  if (depth >= maxDepth) {
    if (layerDepth > 0.3) {
      noStroke();
      fill(255, map(layerDepth, 0.3, 1, 40, 220));
      circle(0, 0, map(layerDepth, 0.3, 1, 0.8, 2.2));
    }
    return;
  }

  let depthFactor = map(depth, 0, maxDepth, 1.0, 0.22);
  let layerFactor = map(layerDepth, 0, 1, 0.3, 1.45);
  let sw = map(depth, 0, maxDepth, 2.2, 0.18) * layerFactor;
  let alpha = map(layerDepth, 0, 1, 20, 255) * depthFactor;

  if (depth > maxDepth - 2) {
    stroke(255, alpha);
  } else {
    stroke(170, alpha);
  }
  noFill();
  strokeWeight(sw);

  let curveOffset = sin(frameCount * 0.015 + depth * 0.5) * (len * 0.15);
  bezier(0, 0, curveOffset, -len * 0.3, curveOffset, -len * 0.7, 0, -len);

  if (depth === 2 && layerDepth > 0.35) {
    noStroke();
    fill(255, alpha * 0.9);
    circle(0, -len * 0.5, sw * 2.2);
  }

  translate(0, -len);

  // Invertierte X/Y-Werte steuern Öffnungswinkel und Asymmetrie
  let baseAngle = 0.46 + ctrlY * 0.38;
  let asymTwist = ctrlX * 0.55;
  let globalBreath = sin(frameCount * 0.01) * 0.03;
  let localBreath = sin(frameCount * 0.02 + depth * 0.7) * 0.04;

  if (depth === 2) {
    let pArm = PHI_INV * 0.75;
    let qArm = PHI_INV * 1.15;

    push();
    rotate(baseAngle * 0.8 + asymTwist + localBreath);
    drawBranch(len * pArm, depth + 1, maxDepth, layerDepth, ctrlX, ctrlY);
    pop();

    push();
    rotate(-baseAngle * 0.8 + asymTwist - localBreath);
    drawBranch(len * pArm, depth + 1, maxDepth, layerDepth, ctrlX, ctrlY);
    pop();

    push();
    rotate(baseAngle * 1.55 + asymTwist + globalBreath);
    drawBranch(len * qArm, depth + 1, maxDepth, layerDepth, ctrlX, ctrlY);
    pop();

    push();
    rotate(-baseAngle * 1.55 + asymTwist - globalBreath);
    drawBranch(len * qArm, depth + 1, maxDepth, layerDepth, ctrlX, ctrlY);
    pop();
  } else {
    push();
    rotate((baseAngle * PHI_INV) + asymTwist + localBreath + globalBreath + depth * 0.05);
    drawBranch(len * (PHI_INV * 1.15), depth + 1, maxDepth, layerDepth, ctrlX, ctrlY);
    pop();

    push();
    rotate((-baseAngle * 1.18) + asymTwist - localBreath - globalBreath - depth * 0.04);
    drawBranch(len * (PHI_INV * 0.85), depth + 1, maxDepth, layerDepth, ctrlX, ctrlY);
    pop();
  }
}

function drawPosterTypography() {
  push();
  fill(255, 220);
  noStroke();
  textFont('Helvetica, Arial, sans-serif');
  
  // Reduzierte, plakatartige Typografie am Rand
  let margin = min(width, height) * 0.04;
  textSize(max(14, width * 0.022));
  textStyle(BOLD);
  textAlign(LEFT, TOP);
  text("I CONTAIN MULTITUDES", margin, margin);

  textSize(max(10, width * 0.011));
  textStyle(NORMAL);
  fill(255, 140);
  text("WALT WHITMAN, 1855 — REACTIVE SIGNS", margin, margin + max(20, width * 0.028));

  textAlign(RIGHT, BOTTOM);
  text(`ACTIVE MIRRORS: ${mirrorNodes.length}`, width - margin, height - margin);
  pop();
}

function keyPressed() {
  if (key === 't' || key === 'T') {
    showPosterText = !showPosterText;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}