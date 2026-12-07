
// REACTIVE SIGNS 2026
// DEPTH / LIQUID FIELD
// Interactive Organic Surface
// p5.js + PosterControl

let blobs = [];
let num = 22;

let smoothX = 0;
let smoothY = 0;

let fluidTime = 0;

// Visual settings
let spacing = 8;
let fluidSpeed = 0.006;
let distortion = 35;

// Interaction
let interactionStrength = 0;
let scaleAmount = 1;

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  noStroke();

  smoothX = width * 0.5;
  smoothY = height * 0.5;

  // Create organic bodies
  for (let i = 0; i < num; i++) {
    blobs.push({
      x: random(width),
      y: random(height),

      offsetX: random(-width * 0.3, width * 0.3),
      offsetY: random(-height * 0.3, height * 0.3),

      radius: random(35, 85),
      seed: random(1000)
    });
  }
}

function draw() {
  background(0);

  fluidTime += fluidSpeed;

  // --------------------------------
  // TRACKING INPUT
  // --------------------------------

  let targetX = poster.position.x;
  let targetY = poster.position.y;

  smoothX = lerp(smoothX, targetX, 0.045);
  smoothY = lerp(smoothY, targetY, 0.045);

  let normalizedX = constrain(
    poster.posNormal.x, 0, 1
  );

  let normalizedY = constrain(
    poster.posNormal.y, 0, 1
  );

  // Horizontal movement
  let centerX = smoothX;

  // Vertical movement controls depth
  let targetScale = map(
    normalizedY,
    0, 1,
    0.65, 2.2
  );

  scaleAmount = lerp(
    scaleAmount,
    targetScale,
    0.035
  );

  interactionStrength = lerp(
    interactionStrength,
    normalizedX,
    0.035
  );

  // --------------------------------
  // ORGANIC BODY POSITIONS
  // --------------------------------

  let currentX = [];
  let currentY = [];
  let currentR = [];

  for (let i = 0; i < num; i++) {

    let b = blobs[i];

    let noiseX = noise(
      b.seed,
      fluidTime
    );

    let noiseY = noise(
      b.seed + 100,
      fluidTime
    );

    let driftX = map(
      noiseX,
      0, 1,
      -distortion,
      distortion
    );

    let driftY = map(
      noiseY,
      0, 1,
      -distortion,
      distortion
    );

    // Bodies respond to visitor position
    let targetBlobX =
      centerX + b.offsetX;

    let targetBlobY =
      smoothY + b.offsetY;

    let x = lerp(
      b.x,
      targetBlobX,
      0.012
    ) + driftX;

    let y = lerp(
      b.y,
      targetBlobY,
      0.012
    ) + driftY;

    currentX.push(x);
    currentY.push(y);

    currentR.push(
      b.radius * scaleAmount
    );
  }

  // --------------------------------
  // FLUID FIELD
  // --------------------------------

  for (let x = 0; x < width; x += spacing) {

    for (let y = 0; y < height; y += spacing) {

      let waveX = x + map(
        noise(
          x * 0.004,
          y * 0.004,
          fluidTime
        ),
        0, 1,
        -35, 35
      );

      let waveY = y + map(
        noise(
          x * 0.004 + 200,
          y * 0.004,
          fluidTime
        ),
        0, 1,
        -35, 35
      );

      let field = 0;
      let gradientX = 0;
      let gradientY = 0;

      // Metaball calculation
      for (let i = 0; i < num; i++) {

        let dx = waveX - currentX[i];
        let dy = waveY - currentY[i];

        let distanceSquared =
          dx * dx + dy * dy + 1;

        let r = currentR[i];

        let influence =
          r * r / distanceSquared;

        field += influence;

        gradientX -=
          2 * r * r * dx /
          (distanceSquared * distanceSquared);

        gradientY -=
          2 * r * r * dy /
          (distanceSquared * distanceSquared);
      }

      // --------------------------------
      // SURFACE RENDERING
      // --------------------------------

      if (field > 0.35) {

        let normalX = -gradientX * 120;
        let normalY = -gradientY * 120;
        let normalZ = 1;

        let normalLength = sqrt(
          normalX * normalX +
          normalY * normalY +
          normalZ * normalZ
        );

        normalX /= normalLength;
        normalY /= normalLength;
        normalZ /= normalLength;

        // Light source follows visitor
        let lightX = smoothX - x;
        let lightY = smoothY - y;
        let lightZ = 180;

        let lightLength = sqrt(
          lightX * lightX +
          lightY * lightY +
          lightZ * lightZ
        );

        lightX /= lightLength;
        lightY /= lightLength;
        lightZ /= lightLength;

        let diffuse = max(
          0,
          normalX * lightX +
          normalY * lightY +
          normalZ * lightZ
        );

        let reflection = max(
          0,
          normalX * lightX +
          normalY * lightY +
          normalZ * (lightZ + 1)
        );

        let highlight = pow(
          reflection,
          18
        );

        let rim = pow(
          1 - normalZ,
          2
        );

        let lightDistance = dist(
          smoothX,
          smoothY,
          x,
          y
        );

        let falloff = 1 / (
          1 + pow(lightDistance / 280, 2)
        );

        let lighting =
          0.08 +
          diffuse * falloff * 1.5 +
          highlight * falloff * 1.8 +
          rim * 0.7;

        lighting = constrain(
          lighting,
          0,
          1
        );

        // Smooth brightness transitions
        let brightness = map(
          lighting,
          0,
          1,
          25,
          255
        );

        // Fine organic surface details
        let detail = noise(
          x * 0.025,
          y * 0.025,
          fluidTime
        );

        let size = map(
          detail,
          0,
          1,
          2,
          7
        );

        fill(brightness);

        if (lighting > 0.72) {
          square(x, y, size * 1.5);

        } else if (lighting > 0.35) {
          circle(x, y, size);

        } else {
          circle(x, y, size * 0.65);
        }
      }
    }
  }

  // --------------------------------
  // ADDITIONAL LIQUID HIGHLIGHTS
  // --------------------------------

  for (let i = 0; i < num; i++) {

    let x = currentX[i];
    let y = currentY[i];

    let pulse = sin(
      fluidTime * 2 + blobs[i].seed
    );

    let glowSize =
      currentR[i] * (0.15 + pulse * 0.025);

    fill(255, 12);
    circle(x, y, glowSize * 2);

    fill(255, 35);
    circle(x, y, glowSize * 0.6);
  }
}
