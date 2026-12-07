
// Reactive Signs 2026
// High Contrast — Liquid Light / Amelia Variant

let startX = [];
let startY = [];
let targetX = [];
let targetY = [];
let radius = [];

let num = 28;
let merge = 0;
let scaleAmount = 1;
let movement = 0;

let spacing = 10;
let whiteScale = 1.5;

// Light settings
let lightHeight = 90;
let lightRange = 240;

// Fluid settings
let fluidSpeed = 0.012;
let fluidStrength = 220;

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  noStroke();
  rectMode(CENTER);

  for (let i = 0; i < num; i++) {
    startX[i] = random(40, width - 40);
    startY[i] = random(40, height - 40);

    targetX[i] = random(width * 0.25, width * 0.75);
    targetY[i] = random(height * 0.2, height * 0.8);

    radius[i] = random(25, 65);
  }
}

function draw() {
  background(0);

  let time = frameCount * fluidSpeed;

  // Tracking
  let trackedX = poster.position.x;
  let trackedY = poster.posNormal.y;

  // Horizontal interaction
  let targetMerge = constrain(trackedX / width, 0, 1);
  merge = lerp(merge, targetMerge, 0.045);

  let targetMovement = map(
    trackedX, 0, width, -width * 0.45, width * 0.45
  );

  movement = lerp(movement, targetMovement, 0.06);

  // Vertical interaction: much stronger scaling
  let normalizedY = constrain(trackedY, 0, 1);

  let growth = pow(normalizedY, 1.4);

  let targetScale = map(growth, 0, 1, 0.2, 6);
  scaleAmount = lerp(scaleAmount, targetScale, 0.06);

  let currentX = [];
  let currentY = [];
  let whiteShapes = [];

  // Organic moving liquid bodies
  for (let i = 0; i < num; i++) {

    let driftX = map(
      noise(startX[i] * 0.004, startY[i] * 0.004, time),
      0, 1, -170, 170
    );

    let driftY = map(
      noise(startX[i] * 0.004 + 500, startY[i] * 0.004, time),
      0, 1, -120, 120
    );

    currentX[i] =
      lerp(startX[i], targetX[i], merge)
      + movement + driftX;

    currentY[i] =
      lerp(startY[i], targetY[i], merge)
      + driftY;
  }

  // High contrast liquid field
  for (let x = 0; x < width; x += spacing) {
    for (let y = 0; y < height; y += spacing) {

      let field = 0;
      let gradientX = 0;
      let gradientY = 0;

      // Strong fluid distortion
      let waveX = x + map(
        noise(x * 0.004, y * 0.008, time),
        0, 1, -fluidStrength, fluidStrength
      );

      let waveY = y + map(
        noise(x * 0.008 + 500, y * 0.004, time),
        0, 1, -130, 130
      );

      waveX += map(
        noise(x * 0.015, y * 0.015, time * 0.8),
        0, 1, -45, 45
      );

      waveY += map(
        noise(x * 0.015 + 500, y * 0.015, time * 0.8),
        0, 1, -35, 35
      );

      // Calculate metaball field
      for (let i = 0; i < num; i++) {

        let dx = waveX - currentX[i];
        let dy = waveY - currentY[i];

        dx -= width * round(dx / width);

        let r = radius[i] * scaleAmount;
        let distanceSquared = dx * dx + dy * dy + 1;

        let influence = r * r / distanceSquared;
        let strength = influence * influence;

        field += strength;

        gradientX -= 4 * strength * dx / distanceSquared;
        gradientY -= 4 * strength * dy / distanceSquared;
      }

      if (field > 0.11) {

        // Surface normals
        let normalX = -gradientX * 48 / (1 + field);
        let normalY = -gradientY * 48 / (1 + field);
        let normalZ = 1;

        let normalLength = sqrt(
          normalX * normalX +
          normalY * normalY +
          normalZ * normalZ
        );

        normalX /= normalLength;
        normalY /= normalLength;
        normalZ /= normalLength;

        // Tracking-controlled light
        let lightX = trackedX - x;
        let lightY = height / 2 - y;
        let lightZ = lightHeight;

        let lightLength = sqrt(
          lightX * lightX +
          lightY * lightY +
          lightZ * lightZ
        );

        lightX /= lightLength;
        lightY /= lightLength;
        lightZ /= lightLength;

        // Diffuse lighting
        let diffuse = max(0,
          normalX * lightX +
          normalY * lightY +
          normalZ * lightZ
        );

        // Sharp specular reflection
        let halfX = lightX;
        let halfY = lightY;
        let halfZ = lightZ + 1;

        let halfLength = sqrt(
          halfX * halfX +
          halfY * halfY +
          halfZ * halfZ
        );

        halfX /= halfLength;
        halfY /= halfLength;
        halfZ /= halfLength;

        let reflection = max(0,
          normalX * halfX +
          normalY * halfY +
          normalZ * halfZ
        );

        let highlight = pow(reflection, 32);

        // Light falloff
        let lightDistance = dist(
          trackedX, height / 2, x, y
        );

        let falloff = 1 / (
          1 + pow(lightDistance / lightRange, 2)
        );

        let rim = pow(1 - normalZ, 3);

        // Stronger contrast curve
        let lighting =
          0.04 +
          (diffuse * 1.3 + highlight * 2.2) * falloff +
          rim * 0.35;

        lighting = constrain(lighting, 0, 1);

        // Harder light thresholds
        let size = map(lighting, 0, 1, 3, 16);
        size *= 0.8;

        let px = x + noise(x * 0.8, y) * 3;
        let py = y + noise(x, y * 0.8) * 3;

        let shadow = noise(
          (waveX - movement) * 0.008,
          waveY * 0.008
        );

        let selection = (
          (sin(x * 127.1 + y * 311.7) *
          43758.5453 % 1 + 1) % 1
        );

        // Pure white highlights
        if (lighting > 0.72) {

          whiteShapes.push({
            x: px,
            y: py,
            size: size * whiteScale,
            type: "square"
          });

        } else if (lighting > 0.38) {

          whiteShapes.push({
            x: px,
            y: py,
            size: size * whiteScale,
            type: "circle"
          });

        // Strong gray / black transitions
        } else if (lighting > 0.19) {

          if (selection < 0.85) {

            fill(150);
            square(px, py, size);

            fill(0);
            circle(px, py, size * 0.72);
          }

        } else {

          if (shadow > 0.48 && field > 0.22) {

            if (selection < 0.75) {

              fill(65);
              circle(px, py, size * 0.8);

            } else {

              fill(90);
              circle(px, py, size);

              fill(0);
              circle(px, py, size * 0.48);
            }
          }
        }
      }
    }
  }

  // Bright white elements on top
  fill(255);

  for (let s of whiteShapes) {

    if (s.type === "square") {
      square(s.x, s.y, s.size);
    } else {
      circle(s.x, s.y, s.size);
    }
  }
}
