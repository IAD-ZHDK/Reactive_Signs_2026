
// REACTIVE SIGNS 2026
// AMELIA — VERSION 3.2
// LIQUID WATER REFLECTION
// Maussteuerung zum Testen in VS Code

let startX = [];
let startY = [];
let targetX = [];
let targetY = [];
let radius = [];
let phase = [];

let num = 24;

let merge = 0;
let scaleAmount = 1;
let movement = 0;

let spacing = 9;

let fluidSpeed = 0.004;
let fluidStrength = 45;
let rippleStrength = 22;

let lightHeight = 220;
let lightRange = 550;

let fieldThreshold = 0.008;
let edgeThreshold = 0.12;


function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  noStroke();
  rectMode(CENTER);

  // Partikel initialisieren
  for (let i = 0; i < num; i++) {

    startX[i] = random(40, width - 40);
    startY[i] = random(40, height - 40);

    targetX[i] = random(width * 0.2, width * 0.8);
    targetY[i] = random(height * 0.2, height * 0.8);

    radius[i] = random(55, 95);
    phase[i] = random(TWO_PI);
  }
}


function draw() {

  background(8);

  let time = frameCount * fluidSpeed;

  // MOUSE CONTROLS
  // Horizontal: reflection movement
  // Vertical: liquid transformation

  let trackedX = constrain(mouseX, 0, width);
  let trackedY = constrain(mouseY / height, 0, 1);

  // Horizontal reflection movement

  let targetMovement = map(
    trackedX,
    0,
    width,
    -width * 0.3,
    width * 0.3
  );

  movement = lerp(
    movement,
    targetMovement,
    0.04
  );

  // Liquid transformation

  let depth = pow(trackedY, 1.7);

  let targetMerge = map(
    depth,
    0.15,
    0.85,
    0,
    1
  );

  merge = lerp(
    merge,
    constrain(targetMerge, 0, 1),
    0.035
  );

  let targetScale = map(
    depth,
    0,
    1,
    0.9,
    2.5
  );

  scaleAmount = lerp(
    scaleAmount,
    targetScale,
    0.04
  );

  let water = smoothstep(0.1, 0.9, depth);

  let lightX = trackedX;
  let lightY = height * 0.35;

  let currentX = [];
  let currentY = [];
  let highlights = [];

  // PARTICLE MOVEMENT

  for (let i = 0; i < num; i++) {

    let driftX = map(
      noise(startX[i] * 0.003, time),
      0,
      1,
      -90,
      90
    );

    let driftY = map(
      noise(startY[i] * 0.003, time + 100),
      0,
      1,
      -90,
      90
    );

    let orbit = time * 0.7 + phase[i];

    currentX[i] =
      lerp(startX[i], targetX[i], merge)
      + driftX
      + movement * 0.35
      + cos(orbit) * 20 * (1 - merge);

    currentY[i] =
      lerp(startY[i], targetY[i], merge)
      + driftY
      + sin(orbit) * 20 * (1 - merge);
  }


  // LIQUID SURFACE

  for (let x = 0; x < width; x += spacing) {

    for (let y = 0; y < height; y += spacing) {

      let waveX = x + map(
        noise(
          x * 0.004,
          y * 0.004,
          time
        ),
        0,
        1,
        -fluidStrength,
        fluidStrength
      );

      let waveY = y + map(
        noise(
          x * 0.004 + 500,
          y * 0.004,
          time
        ),
        0,
        1,
        -fluidStrength,
        fluidStrength
      );

      waveY += sin(
        x * 0.018 - time * 3
      ) * rippleStrength;

      waveY += sin(
        x * 0.035 + time * 2
      ) * 12 * water;


      // FIELD CALCULATION

      let field = 0;
      let gradientX = 0;
      let gradientY = 0;

      for (let i = 0; i < num; i++) {

        let dx = waveX - currentX[i];
        let dy = waveY - currentY[i];

        let r = radius[i] * scaleAmount;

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


      if (field < fieldThreshold) {
        continue;
      }


      // SURFACE NORMALS

      let normalX = -gradientX * 25;
      let normalY = -gradientY * 25;
      let normalZ = 1;

      normalX +=
        cos(x * 0.025 + time * 2) * 0.4 * water;

      normalY +=
        sin(y * 0.025 - time * 2) * 0.4 * water;

      let normalLength = sqrt(
        normalX * normalX +
        normalY * normalY +
        normalZ * normalZ
      );

      normalX /= normalLength;
      normalY /= normalLength;
      normalZ /= normalLength;


      // LIGHT DIRECTION

      let lx = lightX - x;
      let ly = lightY - y;
      let lz = lightHeight;

      let lightDistance = sqrt(
        lx * lx + ly * ly + lz * lz
      );

      lx /= lightDistance;
      ly /= lightDistance;
      lz /= lightDistance;


      // DIFFUSE LIGHTING

      let diffuse = max(
        0,
        normalX * lx +
        normalY * ly +
        normalZ * lz
      );


      // SPECULAR REFLECTION

      let hx = lx;
      let hy = ly;
      let hz = lz + 1;

      let halfLength = sqrt(
        hx * hx +
        hy * hy +
        hz * hz
      );

      hx /= halfLength;
      hy /= halfLength;
      hz /= halfLength;

      let specular = max(
        0,
        normalX * hx +
        normalY * hy +
        normalZ * hz
      );

      let reflection = pow(specular, 18);


      // LIGHT FALLOFF

      let falloff = 1 / (
        1 +
        pow(
          dist(lightX, lightY, x, y) / lightRange,
          2
        )
      );


      // MOVING REFLECTION BAND

      let lightBand = exp(
        -pow(
          (x - lightX) / (width * 0.22),
          2
        )
      );

      let light =
        0.32 +
        diffuse * 0.65 * falloff +
        reflection * 2.2 * falloff +
        lightBand * 0.55 * water;

      let rim = pow(1 - normalZ, 2);

      light += rim * 0.5 * water;


      // WATER TEXTURE

      let texture = noise(
        waveX * 0.012,
        waveY * 0.012,
        time
      );

      light += map(
        texture,
        0,
        1,
        -0.05,
        0.08
      );

      light = constrain(light, 0, 1);

      let size = map(
        light,
        0,
        1,
        5,
        14
      );

      size *= 1 + water * 0.3;


      // PIXEL POSITION

      let px =
        x + noise(x * 0.08, y * 0.08) * 2;

      let py =
        y + noise(x * 0.08 + 500, y * 0.08) * 2;


      // EDGE SHADING

      if (field < edgeThreshold) {

        let edge = constrain(
          map(
            field,
            fieldThreshold,
            edgeThreshold,
            0,
            1
          ),
          0,
          1
        );

        fill(
          map(edge, 0, 1, 35, 155)
        );

        circle(
          px,
          py,
          size * edge
        );

      } else if (light > 0.72) {

        highlights.push({
          x: px,
          y: py,
          size: size * 1.3,
          brightness: 255
        });

      } else if (light > 0.42) {

        highlights.push({
          x: px,
          y: py,
          size: size,
          brightness: map(
            light,
            0.42,
            0.72,
            190,
            255
          )
        });

      } else if (light > 0.20) {

        fill(
          map(light, 0.20, 0.42, 90, 195)
        );

        circle(
          px,
          py,
          size
        );

      } else {

        fill(65);

        circle(
          px,
          py,
          size * 0.8
        );
      }
    }
  }


  // DRAW HIGHLIGHTS

  for (let s of highlights) {

    fill(s.brightness);

    circle(
      s.x,
      s.y,
      s.size
    );
  }
}


// SMOOTH TRANSITION

function smoothstep(a, b, x) {

  let t = constrain(
    (x - a) / (b - a),
    0,
    1
  );

  return t * t * (3 - 2 * t);
}


// RESPONSIVE CANVAS

function windowResized() {

  resizeCanvas(
    windowWidth,
    windowHeight
  );
}
