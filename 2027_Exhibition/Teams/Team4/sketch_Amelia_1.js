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

let drops = [];
let num = 24;
let merge = 0;
let scaleAmount = 2;
let spacing = 12;

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  noStroke();
  rectMode(CENTER);

  for (let i = 0; i < num; i++) {
    drops.push({
      x: random(-width * 0.17, width * 0.3),
      y: random(40, height - 40),
      targetX: random(width * 0.08, width * 0.33),
      r: random(20, 55),
      speed: random(0.3, 1.5)
    });
  }
}

function draw() {
  background(8);

  // Camera tracking
  let trackedX = poster.position.x;
  let trackedY = poster.posNormal.y;

  // Left and right: merging and splitting
  merge = lerp(merge, constrain(trackedX / width, 0, 1), 0.05);

  // Distance from screen: smaller and larger forms
  let target = map(trackedY, 0, 1, 0.3, 5);
  scaleAmount = lerp(scaleAmount, constrain(target, 0.3, 5), 0.05);

  // Automatic horizontal liquid movement
  for (let i = 0; i < num; i++) {
    let d = drops[i];
    d.x += d.speed;
    d.targetX += d.speed;

    let margin = d.r * 10 + 80;
    if (lerp(d.x, d.targetX, merge) > width + margin) {
      d.x -= width + margin * 2;
      d.targetX -= width + margin * 2;
    }

    d.cx = lerp(d.x, d.targetX, merge) + noise(i * 10, frameCount * 0.003) * 100 - 50;
    d.cy = d.y + noise(i * 10 + 500, frameCount * 0.003) * 140 - 70;
  }

  // Draw the liquid field
  for (let x = 0; x < width; x += spacing) {
    for (let y = 0; y < height; y += spacing) {
      let field = 0, gx = 0, gy = 0;

      let wx = x + sin(y * 0.025 + frameCount * 0.015) * 15;
      let wy = y + cos(x * 0.025 + frameCount * 0.015) * 10;

      for (let d of drops) {
        let dx = wx - d.cx, dy = wy - d.cy;
        let distance = dx * dx + dy * dy + 1;
        let strength = ((d.r * scaleAmount) ** 2 / distance) ** 2;

        field += strength;
        gx -= 4 * strength * dx / distance;
        gy -= 4 * strength * dy / distance;
      }

      if (field < 0.13) continue;

      // 3D surface and camera-controlled light
      let n = createVector(-gx * 38 / (1 + field),
                           -gy * 38 / (1 + field), 1).normalize();

      let l = createVector(trackedX - x, height / 2 - y, 120).normalize();

      // Highlights and shadows
      let diffuse = max(0, n.dot(l));
      let reflection = pow(max(0, n.dot(l.copy().add(0, 0, 1).normalize())), 20);
      let rim = pow(1 - n.z, 2);

      let light = constrain(0.08 + diffuse * 0.65 + reflection * 0.8 + rim * 0.25, 0, 1);

      // Original size and placement
      let size = map(light, 0, 1, 5, 14) + noise(x, y) * 2;
      if (field < 0.5) size *= 0.8;

      let px = x + noise(x * 0.8, y) * 3;
      let py = y + noise(x, y * 0.8) * 3;

      // Original shape logic
      if (light > 0.85) {
        fill(255);
        square(px, py, size);
      } else if (light > 0.45) {
        fill(255);
        circle(px, py, size);
      } else if (light > 0.25) {
        fill(200);
        square(px, py, size);
        fill(8);
        circle(px, py, size * map(light, 0.25, 0.45, 0.9, 0.5));
      } else {
        fill(100);
        circle(px, py, size * 0.75);
      }
    }
  }
}
