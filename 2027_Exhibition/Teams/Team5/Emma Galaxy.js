
// Reactive Signs 2026 — Multitude
// Nadja Kovacs / Tamara Bader / Emma Zhang

// 如果现场走近时花纹反而合拢，把 1 改成 -1。
const FORWARD_SIGN = 1;

// 基础圆半径，占画布宽度的 24%。
const FLOWER_RADIUS = 0.24;

// 走到最近处时，白色层最多放大到原来的 1.50 倍。
const FRONT_ZOOM = 1.50;

// 外圈左右错位的强度。
const SIDE_SHIFT = 0.55;

let frontX = 0;
let middleX = 0;
let backX = 0;
let depth = 0;

let flowerCells = [];
let cachedRings = -1;

function setup() {
  createPosterCanvas();
  noCursor();
}

function draw() {
  background(0);

  if (width <= 0 || height <= 0) return;


  updateTracking();

  const unit = width * FLOWER_RADIUS;
  const time = millis() / 1000;

  // 平滑展开，两端变化较慢。
  const spread = depth * depth * (3 - 2 * depth);

  // 根据当前画布大小生成足够多的圆，覆盖竖屏边缘。
  const visibleRadius = Math.hypot(width / 2, height / 2) / unit;
  const rings = Math.ceil((visibleRadius + SIDE_SHIFT + 2) / 0.866);
  if (rings !== cachedRings) {
    buildFlower(rings);
    cachedRings = rings;
  }

  const lineWidth = Math.max(1, width * 0.003);
  const rotation = time * 0.035;

  // 最近处也只让深灰层轻微放大，三层之间才有纵深。
  if (spread > 0.001) {
    drawFlowerLayer({
      unit,
      rotation: rotation - spread * 0.055,
      zoom: 1 + spread * 0.035,
      shift: backX * spread * SIDE_SHIFT * 0.12,
      shade: 68,
      lineWidth
    });

    drawFlowerLayer({
      unit,
      rotation: rotation - spread * 0.023,
      zoom: 1 + spread * 0.22,
      shift: middleX * spread * SIDE_SHIFT * 0.52,
      shade: 145,
      lineWidth
    });
  }

  // 白色主体最后画，让花瓣轮廓始终清晰。
  drawFlowerLayer({
    unit,
    rotation,
    zoom: 1 + spread * (FRONT_ZOOM - 1),
    shift: frontX * spread * SIDE_SHIFT,
    shade: 245,
    lineWidth
  });
}

function updateTracking() {
  const pos = typeof poster !== "undefined" ? poster.posNormal : null;
  const dt = Math.min(deltaTime / 1000, 0.1);

  if (Number.isFinite(pos?.x)) {
    const targetX = constrain(pos.x * 2 - 1, -1, 1);
    frontX = follow(frontX, targetX, dt, 0.07);
  }

  if (Number.isFinite(pos?.y)) {
    const y = constrain(pos.y, 0, 1);
    const near = FORWARD_SIGN === 1 ? y : 1 - y;

    // 远端保留一段静止区，方便看到完整重合的花纹。
    const targetDepth = constrain((near - 0.18) / 0.72, 0, 1);
    depth = follow(depth, targetDepth, dt, 0.22);
  }

  // 两层灰影依次跟随。改变方向时，延迟最明显。
  middleX = follow(middleX, frontX, dt, 0.30);
  backX = follow(backX, middleX, dt, 0.48);
}

function follow(current, target, dt, seconds) {
  return current + (target - current) * (1 - Math.exp(-dt / seconds));
}

function buildFlower(rings) {
  flowerCells = [];

  // 在六角网格上放置等半径的圆，形成永生花。
  for (let q = -rings; q <= rings; q++) {
    for (let r = -rings; r <= rings; r++) {
      if (Math.abs(q + r) > rings) continue;

      const x = q + r * 0.5;
      const y = r * Math.sqrt(3) / 2;
      const distance = Math.hypot(x, y);

      // 中心圆固定，外圈逐渐获得更大的横向偏移。
      const amount = Math.min(distance / 3.5, 1);
      const outerWeight = amount * amount * (3 - 2 * amount);

      flowerCells.push({ x, y, outerWeight });
    }
  }
}

function drawFlowerLayer(layer) {
  const { unit, rotation, zoom, shift, shade, lineWidth } = layer;

  const radius = unit * zoom;
  const cosA = Math.cos(rotation);
  const sinA = Math.sin(rotation);
  const centerX = width / 2;
  const centerY = height / 2;

  noFill();
  stroke(shade);
  strokeWeight(lineWidth);

  for (const cell of flowerCells) {
    const rotatedX = cell.x * cosA - cell.y * sinA;
    const rotatedY = cell.x * sinA + cell.y * cosA;

    const x = centerX + rotatedX * radius
      + shift * unit * cell.outerWeight;
    const y = centerY + rotatedY * radius;

    // 只绘制可能出现在画布里的圆。
    if (
      x + radius < 0 || x - radius > width ||
      y + radius < 0 || y - radius > height
    ) continue;

    circle(x, y, radius * 2);
  }
}
