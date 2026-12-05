// Reactive Signs — Against Gravity in grayscale

// Global variables
let waterBuffer;
let viewerX;
let viewerY;
let wake = 0;
let time = 0;

const bufferWidth = 240;
const nearAtHighY = true;

function setup() {
  if (typeof createPosterCanvas === "function") {
    createPosterCanvas();
  } else {
    createCanvas(windowWidth, windowHeight);
  }
}

function draw() {
  if (width < 1 || height < 1) return;

  const tracked = typeof poster === "undefined" ? null : poster?.posNormal;
  const inputX = Number.isFinite(tracked?.x) ? tracked.x : mouseX / width;
  const inputY = Number.isFinite(tracked?.y) ? tracked.y : mouseY / height;
  const targetX = constrain(inputX, 0, 1);
  const targetY = constrain(nearAtHighY ? inputY : 1 - inputY, 0, 1);

  const dt = constrain(deltaTime / 1000, 0.001, 0.06);
  time += dt;

  if (viewerX === undefined) {
    viewerX = targetX;
    viewerY = targetY;
  }

  // Sideways movement pushes a fold through the sheet.
  const previousX = viewerX;
  viewerX = lerp(viewerX, targetX, 1 - Math.exp(-12 * dt));
  viewerY = lerp(viewerY, targetY, 1 - Math.exp(-5 * dt));

  const sidewaysSpeed = (viewerX - previousX) / dt;
  wake = lerp(wake, constrain(sidewaysSpeed, -1, 1), 1 - Math.exp(-4 * dt));

  const bufferHeight = max(1, round(bufferWidth * height / width));

  if (!waterBuffer) {
    waterBuffer = createGraphics(bufferWidth, bufferHeight);
    waterBuffer.pixelDensity(1);
  } else if (waterBuffer.height !== bufferHeight) {
    waterBuffer.resizeCanvas(bufferWidth, bufferHeight);
  }

  drawWater();
  image(waterBuffer, 0, 0, width, height);
}

function drawWater() {
  const w = waterBuffer.width;
  const h = waterBuffer.height;

  // The sheet rises first. Its opening appears near the front of the room.
  const lift = smoothTransition(viewerY, 0.06, 0.86);
  const opening = smoothTransition(viewerY, 0.78, 0.98);
  const pull = viewerX - 0.5;
  const centreY = lerp(0.78, 0.53, lift);
  const halfHeight = lerp(0.056, 0.39, lift);

  waterBuffer.loadPixels();
  const pixels = waterBuffer.pixels;

  for (let row = 0; row < h; row++) {
    const y = (row + 0.5) / h;
    const drift = Math.sin(y * 16 - time * 0.7);
    const baseX = 0.5 + pull * 0.12 + drift * lift * 0.035;

    for (let col = 0; col < w; col++) {
      const x = (col + 0.5) / w;
      const px = x - baseX;
      const bend = px * (pull * 0.36 + wake * 0.11);
      const py = y - centreY - bend + 0.019 * Math.sin(px * 13 + time * 0.64);
      const outerEdge = 1 - Math.hypot(px / 0.395, py / halfHeight);
      let gray = 0;

      if (outerEdge > -0.025) {
        // The opening drifts sideways and reveals receding reflections.
        const holeX = px - pull * 0.12 + py * 0.24;
        const holeY = py + 0.035 + 0.025 * Math.sin(holeX * 14);
        const holeDistance = Math.hypot(holeX / 0.235, holeY / 0.29);
        const holeEdge = (holeDistance - opening) * 1.45;
        const edge = opening > 0 ? min(outerEdge, holeEdge) : outerEdge;

        // Curved highlights and a bright waterline make the surface look glossy.
        const fold = Math.sin(px * 11 + py * 15 - time * 0.8);
        const phase = px * 22 + py * 16 + fold * 2.8 + drift * 0.6 + wake * px * 8;
        const shine = (0.5 + 0.5 * Math.cos(phase)) ** 12;
        const rim = Math.exp(-abs(edge) * 44);
        const glass = 14 + 52 * (0.5 + 0.5 * fold) + 117 * shine
          + 151 * rim * (0.62 + 0.38 * fold);

        let reflection = 0;
        if (holeEdge < 0) {
          const depth = holeDistance / opening;
          const echo = -Math.log(max(0.02, depth)) * 25 + holeX * 11;
          reflection = (0.5 + 0.5 * Math.cos(echo)) ** 14 * depth * depth * 105;
        }

        gray = lerp(reflection, glass, smoothTransition(edge, -0.018, 0.018));
      }

      // Give every channel the same value to keep the image in grayscale.
      const index = (row * w + col) * 4;
      pixels[index] = gray;
      pixels[index + 1] = gray;
      pixels[index + 2] = gray;
      pixels[index + 3] = 255;
    }
  }

  waterBuffer.updatePixels();
}

function smoothTransition(value, start, end) {
  const amount = constrain((value - start) / (end - start), 0, 1);
  return amount * amount * (3 - 2 * amount);
}

function windowResized() {
  if (typeof createPosterCanvas !== "function") {
    resizeCanvas(windowWidth, windowHeight);
  }
}