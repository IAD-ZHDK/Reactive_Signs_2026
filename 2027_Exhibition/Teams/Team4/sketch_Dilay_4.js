
// REACTIVE SIGNS 2026
// 01 — LIQUID CHROME
// Smooth Fluid Edition
// High Contrast — Liquid Light

let blobs = [];

let num = 22;

let merge = 0;
let scaleAmount = 1;
let movement = 0;

let smoothX = 0;
let smoothY = 0;

let spacing = 8;

// Fluid settings
let fluidSpeed = 0.004;
let fluidStrength = 150;
let driftStrength = 100;

// Light settings
let lightHeight = 110;
let lightRange = 260;

// Surface settings
let threshold = 0.11;
let whiteScale = 1.3;

// Temporal smoothing
let time = 0;


function setup() {

  createPosterCanvas();

  pixelDensity(1);
  noStroke();
  rectMode(CENTER);

  smoothX = width * 0.5;
  smoothY = 0.5;

  blobs = [];

  for (let i = 0; i < num; i++) {

    blobs.push({

      x: random(40, width - 40),
      y: random(40, height - 40),

      tx: random(width * 0.2, width * 0.8),
      ty: random(height * 0.2, height * 0.8),

      r: random(30, 75),

      seed: random(1000),

      driftX: 0,
      driftY: 0

    });

  }
}


function draw() {

  background(0);

  time += fluidSpeed;


  // --------------------------------
  // SAFE TRACKING
  // --------------------------------

  let trackedX = width * 0.5;
  let trackedY = 0.5;

  if (
    typeof poster !== "undefined" &&
    poster &&
    poster.position &&
    poster.posNormal
  ) {

    if (Number.isFinite(poster.position.x)) {
      trackedX = constrain(poster.position.x, 0, width);
    }

    if (Number.isFinite(poster.posNormal.y)) {
      trackedY = constrain(poster.posNormal.y, 0, 1);
    }

  }


  // --------------------------------
  // SMOOTH TRACKING
  // --------------------------------

  smoothX += (trackedX - smoothX) * 0.025;
  smoothY += (trackedY - smoothY) * 0.025;

  let targetMerge = constrain(
    smoothX / width,
    0,
    1
  );

  merge += (targetMerge - merge) * 0.025;


  let targetMovement = map(
    smoothX,
    0,
    width,
    -width * 0.4,
    width * 0.4
  );

  movement += (targetMovement - movement) * 0.025;


  let growth = pow(smoothY, 1.4);

  let targetScale = map(
    growth,
    0,
    1,
    0.3,
    4.5
  );

  scaleAmount += (targetScale - scaleAmount) * 0.025;


  // --------------------------------
  // ORGANIC BLOB MOVEMENT
  // --------------------------------

  let currentX = [];
  let currentY = [];
  let currentR = [];


  for (let i = 0; i < num; i++) {

    let b = blobs[i];

    let flow = organicFlow(
      b.x,
      b.y,
      time + b.seed,
      driftStrength
    );

    b.driftX += (flow.x - b.driftX) * 0.025;
    b.driftY += (flow.y - b.driftY) * 0.025;


    let x = lerp(
      b.x,
      b.tx,
      merge
    ) + movement + b.driftX;


    let y = lerp(
      b.y,
      b.ty,
      merge
    ) + b.driftY;


    currentX[i] = x;
    currentY[i] = y;
    currentR[i] = b.r * scaleAmount;

  }


  // --------------------------------
  // FLUID SURFACE
  // --------------------------------

  let whiteShapes = [];


  for (let x = 0; x < width; x += spacing) {

    for (let y = 0; y < height; y += spacing) {

      let flow = organicFlow(
        x,
        y,
        time,
        fluidStrength
      );

      let waveX = x + flow.x;
      let waveY = y + flow.y;

      let field = 0;

      let gradientX = 0;
      let gradientY = 0;


      // METABALL FIELD

      for (let i = 0; i < num; i++) {

        let dx = waveX - currentX[i];
        let dy = waveY - currentY[i];

        // Horizontal wrapping

        dx -= width * round(dx / width);

        let r = currentR[i];

        let distanceSquared =
          dx * dx + dy * dy + 1;

        let influence =
          r * r / distanceSquared;

        let strength =
          influence * influence;

        field += strength;

        gradientX -=
          4 * strength * dx / distanceSquared;

        gradientY -=
          4 * strength * dy / distanceSquared;

      }


      if (field > threshold) {


        // --------------------------------
        // SURFACE NORMALS
        // --------------------------------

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


        // --------------------------------
        // TRACKING LIGHT
        // --------------------------------

        let lightX = smoothX - x;
        let lightY = height * 0.5 - y;
        let lightZ = lightHeight;

        let lightLength = sqrt(
          lightX * lightX +
          lightY * lightY +
          lightZ * lightZ
        );

        lightX /= lightLength;
        lightY /= lightLength;
        lightZ /= lightLength;


        // --------------------------------
        // DIFFUSE LIGHT
        // --------------------------------

        let diffuse = max(
          0,
          normalX * lightX +
          normalY * lightY +
          normalZ * lightZ
        );


        // --------------------------------
        // SPECULAR REFLECTION
        // --------------------------------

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

        let reflection = max(
          0,
          normalX * halfX +
          normalY * halfY +
          normalZ * halfZ
        );

        let highlight = pow(reflection, 24);


        // --------------------------------
        // LIGHT FALLOFF
        // --------------------------------

        let lightDistance = dist(
          smoothX,
          height * 0.5,
          x,
          y
        );

        let falloff = 1 / (
          1 + pow(lightDistance / lightRange, 2)
        );

        let rim = pow(1 - normalZ, 3);


        // --------------------------------
        // FINAL LIGHTING
        // --------------------------------

        let lighting =
          0.035 +
          (diffuse * 1.4 + highlight * 2.4) * falloff +
          rim * 0.4;

        lighting = constrain(lighting, 0, 1);

        lighting = smoothstep(
          0.05,
          0.95,
          lighting
        );


        let size = map(
          lighting,
          0,
          1,
          2,
          15
        );

        let px = x + flow.x * 0.025;
        let py = y + flow.y * 0.025;


        // --------------------------------
        // ORGANIC SHAPE RENDERING
        // --------------------------------

        let selection = noise(
          x * 0.02,
          y * 0.02,
          time * 0.3
        );


        if (lighting > 0.72) {

          whiteShapes.push({
            x: px,
            y: py,
            size: size * whiteScale,
            type: 0
          });

        }

        else if (lighting > 0.4) {

          whiteShapes.push({
            x: px,
            y: py,
            size: size * whiteScale,
            type: 1
          });

        }

        else if (lighting > 0.2) {

          if (selection > 0.2) {

            fill(140);
            square(px, py, size);

            fill(0);
            circle(px, py, size * 0.65);

          }

        }

        else {

          if (selection > 0.55 && field > 0.2) {

            fill(65);
            circle(px, py, size * 0.8);

          }

          else if (selection > 0.35) {

            fill(90);
            circle(px, py, size);

            fill(0);
            circle(px, py, size * 0.45);

          }

        }

      }

    }

  }


  // --------------------------------
  // WHITE HIGHLIGHTS
  // --------------------------------

  fill(255);

  for (let s of whiteShapes) {

    if (s.type === 0) {

      square(s.x, s.y, s.size);

    } else {

      circle(s.x, s.y, s.size);

    }

  }

}


// --------------------------------
// ORGANIC FLOW FUNCTION
// --------------------------------

function organicFlow(x, y, t, strength) {

  let angle = noise(
    x * 0.002,
    y * 0.002,
    t
  ) * TWO_PI * 2;


  let wave = noise(
    x * 0.004 + 100,
    y * 0.004 + 100,
    t * 0.7
  );


  let secondary = noise(
    x * 0.008 + 300,
    y * 0.008,
    t * 0.5
  );


  let flow = wave * (0.7 + secondary * 0.3);


  let driftX =
    cos(angle) * strength * flow +
    sin(angle * 0.5) * strength * 0.2;


  let driftY =
    sin(angle) * strength * flow +
    cos(angle * 0.5) * strength * 0.2;


  return {
    x: driftX,
    y: driftY
  };

}


// --------------------------------
// SMOOTH TRANSITION
// --------------------------------

function smoothstep(edge0, edge1, value) {

  let t = constrain(
    (value - edge0) / (edge1 - edge0),
    0,
    1
  );

  return t * t * (3 - 2 * t);

}
