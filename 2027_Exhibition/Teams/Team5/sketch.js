// Reactive Signs 2026 — write your poster here.
// Nadja Kovacs/ Tamara Bader/ Emma Zhang
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

// 画面状态
let chromosomeX = 0;
let chromosomeDepth = 0;
let middleShadowX = 0;
let backShadowX = 0;

const chromosomeParticles = createChromosomeParticles();

function draw() {
  background(0, 50);

  // 直接读取人的位置
  const trackedX = poster.position.x;
  const trackedY = poster.posNormal.y;

  // 左右位置映射到 -1 ～ 1，前后位置映射到 0 ～ 1
  const targetX = Number.isFinite(trackedX)
    ? constrain(map(trackedX, 0, width, -1, 1), -1, 1)
    : chromosomeX;

  const targetDepth = Number.isFinite(trackedY)
    ? constrain(trackedY, 0, 1)
    : chromosomeDepth;

  const time = millis() / 1000;
  const dt = Math.min(deltaTime / 1000, 0.15);

  // 白色主体先动，两层灰影依次追上
  const follow = (seconds) => 1 - Math.exp(-dt / seconds);

  chromosomeX += (targetX - chromosomeX) * follow(0.055);
  chromosomeDepth += (targetDepth - chromosomeDepth) * follow(0.2);
  middleShadowX += (chromosomeX - middleShadowX) * follow(0.43);
  backShadowX += (middleShadowX - backShadowX) * follow(0.65);

  // 前段走位用于观察完整的 X，继续靠近才进入粒子
  const progress = constrain((chromosomeDepth - 0.32) / 0.65, 0, 1);
  const dive = progress * progress * (3 - 2 * progress);
  const zoom = 1 + 3.4 * dive * dive;

  // 用 600 × 1500 的设计坐标，适配 1 : 2.5 的海报
  const ctx = drawingContext;
  const posterScale = Math.min(width / 600, height / 1500);

  ctx.save();
  ctx.translate(
    (width - 600 * posterScale) / 2,
    (height - 1500 * posterScale) / 2
  );
  ctx.scale(posterScale, posterScale);

  // 以 X 的交叉点为缩放中心
  ctx.save();
  ctx.translate(300, 624);
  ctx.scale(zoom, zoom);
  ctx.translate(-300, -624);
  ctx.globalAlpha = Math.max(0, 1 - dive * 2.2);

  if (ctx.globalAlpha > 0.001) {
    const backOffset = backShadowX - chromosomeX;
    const middleOffset = middleShadowX - chromosomeX;

    if (Math.abs(backOffset) > 0.008) {
      drawStrands(ctx, backShadowX, time, "#616161", 72 * backOffset);
    }

    if (Math.abs(middleOffset) > 0.008) {
      drawStrands(ctx, middleShadowX, time, "#ababab", 50 * middleOffset);
    }

    drawStrands(ctx, chromosomeX, time, "#ffffff", 0);
  }

  ctx.restore();

  if (dive > 0) {
    drawRoundParticles(ctx, dive, zoom, time);
  }

  ctx.restore();
}

// 越靠近下端，左右走位带来的长短变化越明显
function legOffset(arm, x, distanceFromCenter) {
  const progress = Math.max(0, distanceFromCenter / 0.6);
  const amount = arm * x > 0 ? 228 : 110;
  return -arm * x * amount * progress * progress;
}

function drawStrands(ctx, x, time, color, offset) {
  const z = chromosomeDepth;
  ctx.strokeStyle = color;

  for (const arm of [-1, 1]) {
    for (let strand = 0; strand < 44; strand++) {
      const p = strand / 43;
      const phase = p * 6.283;

      ctx.beginPath();

      for (let i = 0; i <= 165; i++) {
        const u = i / 165;
        const v = u - 0.4;
        const envelope = Math.pow(Math.sin(Math.PI * u), 0.28);
        const pinch = 0.24 + 0.76 * Math.min(1, Math.abs(v) * 8);
        const wave = phase + u * (12 + 3 * z) + x * 1.6 + time * 0.18;

        const center =
          300 + arm * (14 + Math.abs(v) * 355)
          + x * 48 * Math.sin(u * 5) * arm;

        const shadowShift =
          48 * Math.tanh(offset / 48)
          * (0.2 + 0.8 * Math.pow(Math.abs(v) / 0.6, 0.8));

        const px =
          center + shadowShift + envelope * pinch
          * ((p - 0.5) * (58 + 85 * z) + Math.cos(wave) * (20 + 53 * z));

        const py =
          120 + u * 1260
          + envelope * Math.sin(wave) * (6 + 22 * z)
          + legOffset(arm, x, v);

        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }

      ctx.lineWidth = strand % 9 < 3 ? 1.9 : 1.35;
      ctx.stroke();
    }
  }
}

// 每个粒子都有固定的起点、深度和尺寸，缩小时能聚回线束
function createChromosomeParticles() {
  const particles = [];
  let seed = 31907;

  function randomUnit() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // 2 侧 × 44 束 × 75 个圆点 = 6,600 个粒子
  for (const arm of [-1, 1]) {
    for (let strand = 0; strand < 44; strand++) {
      for (let i = 0; i < 75; i++) {
        const u = (i + randomUnit()) / 75;
        const v = u - 0.4;
        const depth = randomUnit();
        const envelope = Math.pow(Math.sin(Math.PI * u), 0.28);
        const pinch = 0.24 + 0.76 * Math.min(1, Math.abs(v) * 8);

        particles.push({
          arm,
          u,
          v,
          p: strand / 43,
          weight: envelope * pinch,
          dx: (randomUnit() - 0.5) * 710,
          dy: (randomUnit() - 0.5) * 980,
          depth,
          phase: randomUnit() * Math.PI * 2
        });
      }
    }
  }

  // 远处的先画，近处的后画
  particles.sort((a, b) => a.depth - b.depth);
  return particles;
}

function drawRoundParticles(ctx, dive, zoom, time) {
  const x = chromosomeX;
  const z = chromosomeDepth;
  const spread = Math.pow(dive, 1.35);

  ctx.fillStyle = "#ffffff";

  for (const particle of chromosomeParticles) {
    const { arm, u, v, p, weight, dx, dy, depth, phase } = particle;

    const wave = p * 6.283 + u * (12 + 3 * z) + x * 1.6 + time * 0.18;

    const strandX =
      arm * (14 + Math.abs(v) * 355)
      + x * 48 * Math.sin(u * 5) * arm
      + weight * ((p - 0.5) * (58 + 85 * z)
      + Math.cos(wave) * (20 + 53 * z));

    const strandY =
      1260 * v
      + weight * Math.sin(wave) * (6 + 22 * z)
      + legOffset(arm, x, v);

    const perspective = 1 / (1 - 0.76 * dive * depth);

    const px = 300 + perspective * (
      strandX * zoom
      + spread * (dx + 26 * Math.sin(time * 0.28 + phase) - x * 65 * depth)
    );

    const py = 624 + perspective * (
      strandY * zoom
      + spread * (dy + 32 * Math.cos(time * 0.24 + phase))
    );

    // 大多数是小点，少数是大颗粒
    const sizeVariation = 0.6 + 2.3 * Math.pow(phase / (2 * Math.PI), 5);
    const radius =
      (0.9 + (0.65 + depth * 1.55) * dive * perspective) * sizeVariation;

    if (px < -radius || px > 600 + radius ||
        py < -radius || py > 1500 + radius) continue;

    ctx.globalAlpha = Math.min(1, dive * 3.5) * (0.22 + 0.78 * depth);
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}