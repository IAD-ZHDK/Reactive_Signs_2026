// Reactive Signs 2026 — write your poster here.
// Amelia's poster variant FINALLY
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

/* function setup() {
  createPosterCanvas();
}

function draw() {
  background(0, 50);

  // Follow the tracked x position across the canvas.
  const x = poster.position.x;

  // Diameter grows and shrinks with the tracked y position.
  const d = map(poster.posNormal.y, 0, 1, poster.vw * 4, poster.vw * 40);

  fill(255);
  noStroke();
  circle(x, height / 2, d);
} */

let startX = [];
let startY = [];
let targetX = [];
let targetY = [];
let radius = [];
let phase = [];
let orbitRadius = [];
let orbitSpeed = [];

let num = 24;
let merge = 0;
let scaleAmount = 1;
let movement = 0;
let whirl = 0;

let spacing = 12;
let shapeScale = 1;

// Smooth liquid movement
let fluidSpeed = 0.0028;

// Whirlpool settings
let whirlRadius = 220;
let whirlSpeed = 8.5;

// Edge transition
let fieldThreshold = 0.035;
let edgeThreshold = 0.35;

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  noStroke();
  rectMode(CENTER);

  let poolX = [
    width * 0.15,
    width * 0.8,
    width * 0.35,
    width * 0.85,
    width * 0.1,
    width * 0.6
  ];

  let poolY = [
    height * 0.15,
    height * 0.25,
    height * 0.43,
    height * 0.55,
    height * 0.78,
    height * 0.9
  ];

  for (let i = 0; i < num; i++) {
    startX[i] = random(40, width - 40);
    startY[i] = random(40, height - 40);

    let group = i % poolX.length;

    targetX[i] = poolX[group] + random(-120, 120);
    targetY[i] = poolY[group] + random(-100, 100);

    radius[i] = random(30, 65);

    phase[i] = random(TWO_PI);
    orbitRadius[i] = random(40, 100);
    orbitSpeed[i] = random(1.5, 3);
  }
}

function draw() {
  background(8);

  let time = frameCount * fluidSpeed;

  // Camera tracking
  let trackedX = poster.position.x;
  let trackedY = poster.posNormal.y;

  let normalizedY = constrain(trackedY, 0, 1);

  // X-axis: horizontal movement
  let targetMovement = map(
    constrain(trackedX, 0, width),
    0, width,
    -width * 0.35, width * 0.35
  );

  movement = lerp(movement, targetMovement, 0.035);

  // Distance: slow growth of individual drops
  let growth = pow(normalizedY, 2.8);

  let targetScale = map(
    growth, 0, 1, 0.5, 2.8
  );

  scaleAmount = lerp(
    scaleAmount, targetScale, 0.035
  );

  // Drops merge shortly before the whirl
  let targetMerge = map(
    normalizedY, 0.65, 0.8, 0, 1
  );

  targetMerge = constrain(targetMerge, 0, 1);
  merge = lerp(merge, targetMerge, 0.025);

  // Whirlpool forms when the viewer approaches
  let targetWhirl = map(
    normalizedY, 0.8, 1, 0, 1
  );

  targetWhirl = constrain(targetWhirl, 0, 1);
  whirl = lerp(whirl, targetWhirl, 0.025);

  // Autonomous whirlpool movement
  let whirlX = width / 2
             + movement * 0.5
             + sin(time * 2) * 45 * whirl;

  let whirlY = height * 0.5
             + cos(time * 1.5) * 65 * whirl;

  let currentX = [];
  let currentY = [];
  let whiteShapes = [];

  // Liquid movement
  for (let i = 0; i < num; i++) {
    let driftX = map(
      noise(
        startX[i] * 0.003,
        startY[i] * 0.003,
        time
      ),
      0, 1, -140, 140
    );

    let driftY = map(
      noise(
        startX[i] * 0.003 + 500,
        startY[i] * 0.003,
        time
      ),
      0, 1, -160, 160
    );

    // Independent orbital movement
    let orbitAngle = time * orbitSpeed[i] + phase[i];
    let orbitAmount = lerp(0.7, 1, merge);

    let orbitX = cos(orbitAngle) * orbitRadius[i] * orbitAmount;
    let orbitY = sin(orbitAngle) * orbitRadius[i] * orbitAmount;

    // Independent drops
    let freeX = lerp(
      startX[i], targetX[i], merge
    ) + movement + driftX + orbitX;

    let freeY = lerp(
      startY[i], targetY[i], merge
    ) + driftY + orbitY;

    // Continuous autonomous whirlpool rotation
    let progress = i / (num - 1);

    let angle = progress * TWO_PI * 2.8
              + time * whirlSpeed
              + noise(i * 0.25, time) * 1.2;

    let spiralRadius = map(
      progress, 0, 1, 20, whirlRadius
    );

    spiralRadius += map(
      noise(i * 0.3, time * 0.8),
      0, 1, -30, 30
    );

    let spiralX = whirlX + cos(angle) * spiralRadius;
    let spiralY = whirlY + sin(angle) * spiralRadius * 1.15;

    currentX[i] = lerp(freeX, spiralX, whirl);
    currentY[i] = lerp(freeY, spiralY, whirl);
  }

  // Draw liquid pattern
  for (let x = 0; x < width; x += spacing) {
    for (let y = 0; y < height; y += spacing) {

      let field = 0;

      // Distance from whirlpool center
      let centerDX = x - whirlX;
      let centerDY = y - whirlY;

      let centerDistance = sqrt(
        centerDX * centerDX +
        centerDY * centerDY
      );

      let centerAngle = atan2(centerDY, centerDX);

      // Organic fluid deformation
      let waveX = x + map(
        noise(x * 0.006, y * 0.006, time),
        0, 1, -28, 28
      );

      let waveY = y + map(
        noise(x * 0.006 + 500, y * 0.006, time),
        0, 1, -24, 24
      );

      waveX += sin(y * 0.02 + time * 3.1) * 8;
      waveY += cos(x * 0.02 + time * 2.6) * 6;

      // Whirlpool distortion
      let twist = map(
        constrain(centerDistance, 0, 300),
        0, 300, 2.2, 0
      );

      twist *= whirl;

      let twistedX = whirlX
        + cos(centerAngle + twist) * centerDistance;

      let twistedY = whirlY
        + sin(centerAngle + twist) * centerDistance;

      waveX = lerp(waveX, twistedX, whirl * 0.82);
      waveY = lerp(waveY, twistedY, whirl * 0.82);

      // Liquid field
      for (let i = 0; i < num; i++) {
        let dx = waveX - currentX[i];
        let dy = waveY - currentY[i];

        let mergeScale = lerp(1, 0.8, merge);

        let localScale = lerp(
          scaleAmount * mergeScale,
          scaleAmount * 0.85,
          whirl
        );

        let r = radius[i] * localScale;
        let influence = r ** 2 / (dx * dx + dy * dy + 1);

        field += influence ** 2;
      }

      // Darker center for clearer whirlpool
      let holeFade = map(
        centerDistance, 24, 70, 0, 1
      );

      holeFade = constrain(holeFade, 0, 1);

      field = lerp(
        field, field * holeFade, whirl * 0.92
      );

      if (field > fieldThreshold) {

        // Softer animated light and shadow
        let texture = noise(
          waveX * 0.01,
          waveY * 0.01,
          time * 0.4
        );

        let light = map(
          texture, 0.25, 0.75, 0, 1
        );

        // Gradual contour reflections
        let reflection = 1 - abs(field - 1.1) / 0.5;
        reflection = constrain(reflection, 0, 1);
        light += reflection * 0.2;

        // Bright center in the whirlpool
        let centerGlow = map(
          centerDistance, 0, 260, 0.35, 0
        );

        centerGlow = constrain(centerGlow, 0, 0.35);
        light += centerGlow * whirl;

        // Spiral arms
        let armSignal = sin(
          centerAngle * 3.2 -
          centerDistance * 0.085 -
          time * whirlSpeed * 0.9
        );

        let armMask = map(armSignal, -1, 1, 0, 1);

        let armZone = map(
          centerDistance,
          45, whirlRadius * 1.8,
          1, 0
        );

        armZone = constrain(armZone, 0, 1) * whirl;

        light += map(
          armMask, 0, 1, -0.18, 0.22
        ) * armZone;

        light = constrain(light, 0, 1);

        // Original shape sizes
        let size = map(light, 0, 1, 4, 12.5);
        size += noise(x * 0.02, y * 0.02) * 0.8;
        size *= shapeScale;

        let sizeFade = map(
          field, edgeThreshold, 0.5, 0.8, 1
        );

        sizeFade = constrain(sizeFade, 0.8, 1);
        size *= sizeFade;

        // Placement
        let jitterAmount = lerp(1.5, 0.5, whirl);

        let px = x + noise(
          x * 0.08, y * 0.08
        ) * jitterAmount;

        let py = y + noise(
          x * 0.08 + 500, y * 0.08
        ) * jitterAmount;

        let selection = noise(x * 0.12, y * 0.12);

        let shapeSelection = (
          (sin(x * 127.1 + y * 311.7)
          * 43758.5453 % 1 + 1) % 1
        );

        // OUTER EDGE
        if (field < edgeThreshold) {

          let edge = map(
            field,
            fieldThreshold,
            edgeThreshold,
            0, 1
          );

          edge = constrain(edge, 0, 1);
          edge = pow(edge, 0.75);

          let edgeSize = map(edge, 0, 1, 0, 5);
          edgeSize *= shapeScale;

          let edgeGray = map(edge, 0, 1, 8, 145);

          let blackAmount = map(
            edge, 0, 0.5, 1, 0
          );

          blackAmount = constrain(blackAmount, 0, 1);

          if (
            edge < 0.5 &&
            shapeSelection < blackAmount
          ) {
            fill(8);
            circle(px, py, edgeSize);

          } else if (
            edge > 0.65 && selection > 0.55
          ) {
            fill(edgeGray);
            circle(px, py, edgeSize);

            fill(8);
            circle(px, py, edgeSize * 0.5);

          } else {
            fill(edgeGray);
            circle(px, py, edgeSize);
          }

        // BRIGHTEST HIGHLIGHTS
        } else if (light > 0.85) {

          whiteShapes.push({
            x: px,
            y: py,
            size: size * 1.05,
            brightness: 255
          });

        // WHITE CIRCLES
        } else if (light > 0.51) {

          let brightness = map(
            light, 0.48, 0.85, 210, 250
          );

          brightness = constrain(brightness, 210, 250);

          whiteShapes.push({
            x: px,
            y: py,
            size: size,
            brightness: brightness
          });

        // ADDITIONAL GRAY SQUARES WITH BLACK DOTS
        } else if (light > 0.48) {

          fill(190);
          square(px, py, size * 0.95);

          fill(8);
          circle(px, py, size * 0.55);

        // ORIGINAL GRAY MIDTONES
        } else if (light > 0.28) {

          let gray = map(light, 0.28, 0.48, 140, 190);

          if (shapeSelection < 0.35) {
            fill(gray);
            square(px, py, size * 0.95);

            let hole = map(
              light, 0.28, 0.48, 0.65, 0
            );

            fill(8);
            circle(px, py, size * hole);

          } else {
            fill(gray);
            circle(px, py, size * 0.85);
          }

        // GRAY RINGS
        } else if (light > 0.16) {

          let gray = map(
            light, 0.16, 0.28, 100, 140
          );

          fill(gray);
          circle(px, py, size * 0.85);

          let hole = map(
            light, 0.16, 0.28, 0, 0.53
          );

          fill(8);
          circle(px, py, size * hole);

        // DARK GRAY CIRCLES
        } else {

          let gray = map(light, 0, 0.16, 65, 100);

          fill(gray);
          circle(px, py, size * 0.85);
        }
      }
    }
  }

  // White highlights on top
  for (let s of whiteShapes) {
    fill(s.brightness);
    circle(s.x, s.y, s.size);
  }
}
