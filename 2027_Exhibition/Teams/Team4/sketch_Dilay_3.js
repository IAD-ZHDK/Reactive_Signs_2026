
// REACTIVE SIGNS 2026
// 01 — LIQUID CHROME

let blobs = [];
let num = 24;
let merge = 0;
let scaleAmount = 1;
let movement = 0;

let spacing = 8;
let fluidSpeed = 0.012;
let fluidStrength = 180;

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  noStroke();

  for (let i = 0; i < num; i++) {
    blobs.push({
      x: random(width),
      y: random(height),
      tx: random(width * 0.2, width * 0.8),
      ty: random(height * 0.2, height * 0.8),
      r: random(30, 75)
    });
  }
}

function draw() {
  background(0);

  let time = frameCount * fluidSpeed;
  let trackedX = poster.position.x;
  let trackedY = constrain(poster.posNormal.y, 0, 1);

  merge = lerp(merge, constrain(trackedX / width, 0, 1), 0.04);
  movement = lerp(movement, map(trackedX, 0, width, -width * 0.4, width * 0.4), 0.05);
  scaleAmount = lerp(scaleAmount, map(pow(trackedY, 1.4), 0, 1, 0.3, 4.5), 0.05);

  let positions = [];

  for (let b of blobs) {
    positions.push({
      x: lerp(b.x, b.tx, merge) + movement +
        map(noise(b.x * 0.004, time), 0, 1, -120, 120),
      y: lerp(b.y, b.ty, merge) +
        map(noise(b.y * 0.004, time + 20), 0, 1, -100, 100),
      r: b.r * scaleAmount
    });
  }

  for (let x = 0; x < width; x += spacing) {
    for (let y = 0; y < height; y += spacing) {
      let wx = x + map(noise(x * 0.005, y * 0.005, time), 0, 1, -fluidStrength, fluidStrength);
      let wy = y + map(noise(x * 0.005 + 200, y * 0.005, time), 0, 1, -100, 100);

      let field = 0;
      let gx = 0;
      let gy = 0;

      for (let b of positions) {
        let dx = wx - b.x;
        let dy = wy - b.y;
        dx -= width * round(dx / width);

        let d = dx * dx + dy * dy + 1;
        let influence = b.r * b.r / d;
        let strength = influence * influence;

        field += strength;
        gx -= 4 * strength * dx / d;
        gy -= 4 * strength * dy / d;
      }

      if (field > 0.12) {
        let nx = -gx * 50 / (1 + field);
        let ny = -gy * 50 / (1 + field);
        let nz = 1;

        let len = sqrt(nx * nx + ny * ny + nz * nz);
        nx /= len;
        ny /= len;
        nz /= len;

        let lx = trackedX - x;
        let ly = height * 0.5 - y;
        let lz = 100;
        let ll = sqrt(lx * lx + ly * ly + lz * lz);

        lx /= ll;
        ly /= ll;
        lz /= ll;

        let diffuse = max(0, nx * lx + ny * ly + nz * lz);
        let specular = pow(max(0, (nx * lx + ny * ly + nz * (lz + 1)) / 1.5), 24);
        let rim = pow(1 - nz, 3);

        let lightDistance = dist(x, y, trackedX, height * 0.5);
        let falloff = 1 / (1 + pow(lightDistance / 220, 2));

        let light = constrain(
          0.04 + (diffuse * 1.5 + specular * 2.5) * falloff + rim,
          0, 1
        );

        let s = map(light, 0, 1, 2, 15);

        if (light > 0.68) {
          fill(255);
          square(x, y, s * 1.3);
        } else if (light > 0.32) {
          fill(210);
          circle(x, y, s);
        } else if (light > 0.16) {
          fill(85);
          square(x, y, s * 0.8);
        }
      }
    }
  }
}
