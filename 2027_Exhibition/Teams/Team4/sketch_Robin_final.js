
// REACTIVE SIGNS 2026
// Organic Water Whirlpool — Full Screen Version

// ARRAYS
let startX = [];
let startY = [];
let targetX = [];
let targetY = [];
let radius = [];
let phase = [];
let orbitRadius = [];
let orbitSpeed = [];

// GLOBAL VARIABLES
let num = 36;
let merge = 0;
let scaleAmount = 1;
let movement = 0;
let whirl = 1;

// GRID
let columns = 82;
let spacing;
let shapeScale = 40;

// FLUID
let fluidSpeed = 0.0028;
let whirlRadius = 270;
let whirlSpeed = 20;

// EDGE
let fieldThreshold = 31;
let edgeThreshold = 48;


// SETUP
function setup() {

  createPosterCanvas();

  pixelDensity(1);
  whirlRadius = max(width, height) * 0.68;
  noStroke();
  rectMode(CENTER);

  // SIX LIQUID POOLS

  let poolX = [
    width * 0.15, width * 0.8,
    width * 0.35, width * 0.85,
    width * 0.1, width * 0.6
  ];

  let poolY = [
    height * 0.15, height * 0.25,
    height * 0.43, height * 0.55,
    height * 0.78, height * 0.9
  ];

  // INITIAL WATER DROPS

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


// DRAW
function draw() {

  background(8);
  noStroke();
  rectMode(CENTER);

  // RESPONSIVE GRID

  spacing = width / columns;

  let rows = ceil(height / spacing);

  shapeScale = spacing / 12;

  let time = frameCount * fluidSpeed;


  // CAMERA TRACKING

  const trackedX = poster.position.x;

  let normalizedY = constrain(poster.posNormal.y, 0, 1);


  // HORIZONTAL MOVEMENT

  let targetMovement = map(
    constrain(trackedX, 0, width),
    0, width,
    -width * 0.35,
    width * 0.35
  );

  movement = lerp(movement, targetMovement, 0.035);


  // GROWTH

  let growth = pow(normalizedY, 2.8);

  let targetScale = map(growth, 0, 1, 0.5, 2.8);

  scaleAmount = lerp(scaleAmount, targetScale, 0.035);


  // MERGING

  let targetMerge = map(normalizedY, 0.65, 0.8, 0, 1);

  merge = lerp(
    merge,
    constrain(targetMerge, 0, 1),
    0.025
  );


  // WHIRLPOOL TRANSITION

  let targetWhirl = map(normalizedY, 0.8, 1, 0, 1);

  whirl = lerp(
    whirl,
    constrain(targetWhirl, 0, 1),
    0.025
  );


  // WHIRLPOOL CENTER

  let whirlX = width / 2 + movement * 0.15;
  let whirlY = height / 2;


  // TEMPORARY ARRAYS

  let currentX = [];
  let currentY = [];
  let whiteShapes = [];


  // MOVEMENT OF WATER DROPS

  for (let i = 0; i < num; i++) {

    // PERLIN NOISE

    let driftX = map(
      noise(startX[i] * 0.003,
      startY[i] * 0.003, time),
      0, 1, -140, 140
    );

    let driftY = map(
      noise(startX[i] * 0.003 + 500,
      startY[i] * 0.003, time),
      0, 1, -160, 160
    );


    // ORBITAL MOVEMENT

    let orbitAngle = time * orbitSpeed[i] + phase[i];

    let orbitAmount = lerp(0.7, 1, merge);

    let orbitX = cos(orbitAngle)
      * orbitRadius[i] * orbitAmount;

    let orbitY = sin(orbitAngle)
      * orbitRadius[i] * orbitAmount;


    // FREE MOVEMENT

    let freeX = lerp(startX[i], targetX[i], merge)
      + movement + driftX + orbitX;

    let freeY = lerp(startY[i], targetY[i], merge)
      + driftY + orbitY;


    // RANDOMIZED SPIRAL POSITION

    let progress = constrain(
      (i + map(noise(i * 3.7), 0, 1, -0.42, 0.42))
      / (num - 1),
      0, 1
    );

    let angle = progress * TWO_PI * 3.4
      + time * whirlSpeed
      + phase[i] * 0.55
      + noise(i * 0.25, time) * 1.2;

    let spiralRadius = map(progress, 0, 1, 12, whirlRadius);

    spiralRadius += map(
      noise(i * 2.9 + 100),
      0, 1, -38, 38
    );

    let spiralX = whirlX + cos(angle) * spiralRadius
      * (width / max(width, height)) * 0.70;

    let spiralY = whirlY + sin(angle) * spiralRadius
      * (height / max(width, height)) * 0.70;


    // TRANSITION

    currentX[i] = lerp(freeX, spiralX, whirl);

    currentY[i] = lerp(freeY, spiralY, whirl);
  }


  // LIQUID SCALE

  let mergeScale = lerp(1, 0.8, merge);

  let localScale = lerp(
    scaleAmount * mergeScale,
    scaleAmount * 0.85,
    whirl
  );


  // GRID LOOP

  for (let col = 0; col < columns; col++) {

    for (let row = 0; row < rows; row++) {

      let x = col * spacing + spacing / 2;
      let y = row * spacing + spacing / 2;

      let field = 0;


      // DISTANCE FROM WHIRLPOOL CENTER

      let centerDX = x - whirlX;
      let centerDY = y - whirlY;

      let centerDistance = sqrt(
        centerDX ** 2 + centerDY ** 2
      );


      // ANGLE

      let centerAngle = atan2(centerDY, centerDX);


      // ORGANIC DEFORMATION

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


      // WHIRLPOOL DISTORTION

      let twist = map(
        constrain(centerDistance, 0, max(width, height) * 0.78),
        0, max(width, height) * 0.78, 4.2, 0
      ) * whirl;

      let twistedX = whirlX
        + cos(centerAngle + twist) * centerDistance;

      let twistedY = whirlY
        + sin(centerAngle + twist) * centerDistance;

      waveX = lerp(waveX, twistedX, whirl * 0.82);

      waveY = lerp(waveY, twistedY, whirl * 0.82);


      // LIQUID FIELD / METABALLS

      for (let i = 0; i < num; i++) {

        let dx = waveX - currentX[i];

        let dy = waveY - currentY[i];

        let r = radius[i] * localScale;

        let influence = r ** 2
          / (dx * dx + dy * dy + 1);

        field += influence ** 2;
      }


      // DARK WHIRLPOOL CENTER

      let holeFade = constrain(
        map(centerDistance, 42, 135, 0, 1),
        0, 1
      );

      field = lerp(
        field,
        field * holeFade,
        whirl * 0.92
      );


      // DRAW ONLY VISIBLE AREAS

      if (field > fieldThreshold) {

        // LIGHT AND SHADOW

        let texture = noise(
          waveX * 0.01,
          waveY * 0.01,
          time * 0.4
        );

        let light = map(texture, 0.25, 0.75, 0, 1);


        // REFLECTIONS

        let reflection = constrain(
          1 - abs(field - 1.1) / 0.5,
          0, 1
        );

        light += reflection * 0.2;


        // CENTER GLOW

        let centerGlow = constrain(
          map(centerDistance, 0, max(width, height) * 0.48, 0.22, 0),
          0, 0.22
        );

        light += centerGlow * whirl;


        // SPIRAL HIGHLIGHTS

        let armSignal = sin(
          centerAngle * 3
          - centerDistance * (5.2 / max(width, height))
          - time * whirlSpeed * 0.9
        );

        let armMask = map(armSignal, -1, 1, 0, 1);

        let armZone = constrain(
          map(centerDistance, 35, whirlRadius * 1.45, 1, 0),
          0, 1
        ) * whirl;

        light += map(armMask, 0, 1, -0.18, 0.22) * armZone;

        light = constrain(light, 0, 1);


        // SHAPE SIZE

        let size = map(light, 0, 1, 3.2, 10.5);

        size += noise(col * 0.24, row * 0.24) * 0.8;

        size *= shapeScale;

        let sizeFade = constrain(
          map(field, edgeThreshold, 0.5, 0.8, 1),
          0.8, 1
        );

        size *= sizeFade;


        // GRID POSITION

        let px = x;
        let py = y;


        // STABLE RANDOM SHAPE SELECTION

        let selection = noise(
          col * 1.44,
          row * 1.44
        );

        let shapeSelection = (
          (sin(col * 127.1 + row * 311.7)
          * 43758.5453 % 1 + 1) % 1
        );

        let randomY = (
          (sin(col * 269.5 + row * 183.3)
          * 24634.6345 % 1 + 1) % 1
        );


        // RANDOM POSITION OFFSET

        px = x + (shapeSelection - 0.5)
          * spacing * 0.58;

        py = y + (randomY - 0.5)
          * spacing * 0.58;


        // OUTER GRADIENT

        if (field < edgeThreshold) {

          let edge = map(
            field,
            fieldThreshold,
            edgeThreshold,
            0, 1
          );

          edge = pow(constrain(edge, 0, 1), 0.75);

          let edgeSize = map(edge, 0, 1, 0, 5)
            * shapeScale;

          let edgeGray = map(edge, 0, 1, 8, 145);

          let blackAmount = constrain(
            map(edge, 0, 0.5, 1, 0),
            0, 1
          );


          if (edge < 0.5 && shapeSelection < blackAmount) {

            fill(8);

            circle(px, py, edgeSize);

          } else if (edge > 0.65 && selection > 0.55) {

            fill(edgeGray);

            circle(px, py, edgeSize);

            fill(8);

            circle(px, py, edgeSize * 0.5);

          } else {

            fill(edgeGray);

            circle(px, py, edgeSize);
          }


        // BRIGHTEST WHITE CIRCLES

        } else if (light > 0.85) {

          whiteShapes.push({
            x: px,
            y: py,
            size: size * 1.05,
            brightness: 255
          });


        // WHITE CIRCLES

        } else if (light > 0.51) {

          let brightness = constrain(
            map(light, 0.48, 0.85, 210, 250),
            210, 250
          );

          whiteShapes.push({
            x: px,
            y: py,
            size: size,
            brightness: brightness
          });


        // GRAY SQUARES WITH BLACK DOTS

        } else if (light > 0.48) {

          fill(190);

          square(px, py, size * 0.95);

          fill(8);

          circle(px, py, size * 0.55);


        // GRAY MIDTONES

        } else if (light > 0.28) {

          let gray = map(light, 0.28, 0.48, 140, 190);

          if (shapeSelection < 0.35) {

            fill(gray);

            square(px, py, size * 0.95);

            let hole = map(light, 0.28, 0.48, 0.65, 0);

            fill(8);

            circle(px, py, size * hole);

          } else {

            fill(gray);

            circle(px, py, size * 0.85);
          }


        // GRAY RINGS

        } else if (light > 0.16) {

          let gray = map(light, 0.16, 0.28, 100, 140);

          let hole = map(light, 0.16, 0.28, 0, 0.53);

          fill(gray);

          circle(px, py, size * 0.85);

          fill(8);

          circle(px, py, size * hole);


        // DARK GRAY CIRCLES

        } else {

          fill(map(light, 0, 0.16, 65, 100));

          circle(px, py, size * 0.85);
        }
      }
    }
  }


  // DRAW WHITE HIGHLIGHTS LAST

  for (let s of whiteShapes) {

    fill(s.brightness);

    circle(s.x, s.y, s.size);
  }
}