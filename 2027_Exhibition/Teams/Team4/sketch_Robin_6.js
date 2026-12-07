// Reactive Signs 2026 — write your poster here.
//
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height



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

let num = 24;
let merge = 0;
let scaleAmount = 1;
let movement = 0;

let spacing = 12;
let whiteScale = 1.25;

// Light settings
let lightHeight = 120;
let lightRange = 280;

// Fluid settings
let fluidSpeed = 0.008;
let fluidStrength = 180;

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  noStroke();
  rectMode(CENTER);

  for (let i = 0; i < num; i++) {
    startX[i] = random(40, width - 40);
    startY[i] = random(40, height - 40);

    targetX[i] = random(width / 3, width * 2 / 3);
    targetY[i] = startY[i];

    radius[i] = random(20, 55);
  }
}

function draw() {
  background(8);

  let time = frameCount * fluidSpeed;

  // Camera tracking
  let trackedX = poster.position.x;
  let trackedY = poster.posNormal.y;

  // X-axis: merging and splitting
  let targetMerge = constrain(trackedX / width, 0, 1);
  merge = lerp(merge, targetMerge, 0.05);

  // X-axis: horizontal movement
  let targetMovement = map(trackedX, 0, width, -width / 2, width / 2);
  movement = lerp(movement, targetMovement, 0.05);

  // Distance: gradual but continuously visible growth
  let normalizedY = constrain(trackedY, 0, 1);

  let growth = normalizedY * 0.4 + pow(normalizedY, 2) * 0.6;

  let targetScale = map(growth, 0, 1, 0.3, 5);
  scaleAmount = lerp(scaleAmount, targetScale, 0.05);

  let currentX = [];
  let currentY = [];
  let whiteShapes = [];

  // Evolving organic liquid movement
  for (let i = 0; i < num; i++) {

    let driftX = map(
      noise(startX[i] * 0.004, startY[i] * 0.004, time),
      0, 1, -130, 130
    );

    let driftY = map(
      noise(startX[i] * 0.004 + 500, startY[i] * 0.004, time),
      0, 1, -90, 90
    );

    currentX[i] = lerp(startX[i], targetX[i], merge)
                  + movement + driftX;

    currentY[i] = lerp(startY[i], targetY[i], merge)
                  + driftY;
  }

  // Draw the pattern
  for (let x = 0; x < width; x += spacing) {
    for (let y = 0; y < height; y += spacing) {

      let field = 0;
      let gradientX = 0;
      let gradientY = 0;

      // Continuously changing fluid deformation
      let waveX = x + map(
        noise(x * 0.004, y * 0.008, time),
        0, 1, -fluidStrength, fluidStrength
      );

      let waveY = y + map(
        noise(x * 0.008 + 500, y * 0.004, time),
        0, 1, -100, 100
      );

      // Smaller secondary deformations
      waveX += map(
        noise(x * 0.015, y * 0.015, time * 0.7),
        0, 1, -35, 35
      );

      waveY += map(
        noise(x * 0.015 + 500, y * 0.015, time * 0.7),
        0, 1, -25, 25
      );

      // Liquid field
      for (let i = 0; i < num; i++) {

        let dx = waveX - currentX[i];
        let dy = waveY - currentY[i];

        dx -= width * round(dx / width);

        let r = radius[i] * scaleAmount;
        let distanceSquared = dx * dx + dy * dy + 1;

        let influence = r ** 2 / distanceSquared;
        let strength = influence ** 2;

        field += strength;

        gradientX -= 4 * strength * dx / distanceSquared;
        gradientY -= 4 * strength * dy / distanceSquared;
      }

      if (field > 0.13) {

        // Simulated 3D surface
        let normalX = -gradientX * 38 / (1 + field);
        let normalY = -gradientY * 38 / (1 + field);
        let normalZ = 1;

        let length = sqrt(
          normalX ** 2 +
          normalY ** 2 +
          normalZ ** 2
        );

        normalX /= length;
        normalY /= length;
        normalZ /= length;

        // Light source follows the tracked person
        let lightX = trackedX - x;
        let lightY = height / 2 - y;
        let lightZ = lightHeight;

        let lightLength = sqrt(
          lightX ** 2 +
          lightY ** 2 +
          lightZ ** 2
        );

        lightX /= lightLength;
        lightY /= lightLength;
        lightZ /= lightLength;

        // Light hitting the curved surface
        let diffuse = max(0,
          normalX * lightX +
          normalY * lightY +
          normalZ * lightZ
        );

        // Shiny reflections
        let halfX = lightX;
        let halfY = lightY;
        let halfZ = lightZ + 1;

        let halfLength = sqrt(
          halfX ** 2 +
          halfY ** 2 +
          halfZ ** 2
        );

        halfX /= halfLength;
        halfY /= halfLength;
        halfZ /= halfLength;

        let reflection = max(0,
          normalX * halfX +
          normalY * halfY +
          normalZ * halfZ
        );

        let highlight = pow(reflection, 20);

        // Distance from the tracked light source
        let lightDistance = dist(trackedX, height / 2, x, y);

        let falloff = 1 / (
          1 + (lightDistance / lightRange) ** 2
        );

        let rim = pow(1 - normalZ, 2);

        // Combine light and shadow
        let light = 0.18 +
                    (diffuse * 0.9 + highlight * 1.2) * falloff +
                    rim * 0.15;

        light = constrain(light, 0, 1);

        // Original shape sizes
        let size = map(light, 0, 1, 5, 14);
        size += noise(x, y) * 2;
        size *= 0.75;

        if (field < 0.5) {
          size *= 0.8;
        }

        // Organic placement
        let px = x + noise(x * 0.8, y) * 3;
        let py = y + noise(x, y * 0.8) * 3;

        // Connected shadow regions
        let shadow = noise(
          (waveX - movement) * 0.008,
          waveY * 0.008
        );

        let selection = ((sin(x * 127.1 + y * 311.7)
                          * 43758.5453 % 1 + 1) % 1);

        // Store white squares
        if (light > 0.85) {

          whiteShapes.push({
            x: px,
            y: py,
            size: size * whiteScale,
            type: "square"
          });

        // Store white circles
        } else if (light > 0.45) {

          whiteShapes.push({
            x: px,
            y: py,
            size: size * whiteScale,
            type: "circle"
          });

        // Gray squares with black circles
        } else if (light > 0.25) {

          if (selection < 0.75) {

            fill(200);
            square(px, py, size);

            let hole = map(light, 0.25, 0.45, 0.9, 0.5);

            fill(8);
            circle(px, py, size * hole);
          }

        // Gray dots and rings
        } else {

          if (shadow > 0.48 && field > 0.25) {

            if (selection < 0.8) {

              fill(100);
              circle(px, py, size * 0.75);

            } else {

              fill(100);
              circle(px, py, size * 0.9);

              fill(8);
              circle(px, py, size * 0.55);
            }
          }
        }
      }
    }
  }

  // Draw white shapes on top
  fill(255);

  for (let s of whiteShapes) {

    if (s.type === "square") {
      square(s.x, s.y, s.size);
    } else {
      circle(s.x, s.y, s.size);
    }
  }
}