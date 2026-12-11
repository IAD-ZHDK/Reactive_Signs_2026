// Reactive Signs 2026 — "I contain multitudes"
//
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

let needleCircles = [];

// Design reference size (the original poster was 480 x 1200 px)
const REF_W = 480;
const REF_H = 1200;

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  angleMode(RADIANS);
  strokeCap(SQUARE);

  // Scale factor: map reference coordinates onto the actual canvas
  const sx = width / REF_W;
  const sy = height / REF_H;

  let circleConfigs = [
    // Großer Hauptkreis: imaginärer Kreis berührt den linken Rand
    { x: 200, y: 515, r: 200, count: 420, lineLen: 180 },

    // Mittlere Kreise
    { x: 115, y: 445, r: 140, count: 280, lineLen: 130 },
    { x: 365, y: 475, r: 130, count: 260, lineLen: 120 },
    { x: 175, y: 785, r: 150, count: 300, lineLen: 140 },
    { x: 375, y: 755, r: 135, count: 270, lineLen: 125 },

    // Kleinere Kreise
    { x: 75, y: 675, r: 90, count: 160, lineLen: 85 },
    { x: 395, y: 895, r: 95, count: 170, lineLen: 90 },
    { x: 145, y: 955, r: 100, count: 180, lineLen: 95 },

    // Oben
    { x: 195, y: 245, r: 110, count: 200, lineLen: 105 },
    { x: 345, y: 275, r: 105, count: 190, lineLen: 100 },

    // Zusätzliche Kreise im oberen Bereich
    { x: 105, y: 115, r: 90, count: 170, lineLen: 95, randomPivot: true },
    { x: 335, y: 135, r: 100, count: 190, lineLen: 105, randomPivot: true },

    // Unten (Anschnitt)
    { x: 95, y: 1105, r: 120, count: 240, lineLen: 115 },

    // Seitliche Überlappungen
    { x: 35, y: 545, r: 100, count: 180, lineLen: 95 },
    { x: 445, y: 585, r: 95, count: 170, lineLen: 90 },

    // Kleine Akzente
    { x: 255, y: 375, r: 60, count: 110, lineLen: 55 },

    // Versetztes Element oben rechts
    { x: 375, y: 175, r: 110, count: 220, lineLen: 105 },

    // Exakter Halbkreis am linken Rand, nach innen ausgerichtet
    {
      x: 0,
      y: 180,
      r: random(80, 120),
      count: 200,
      lineLen: random(90, 130),
      startAngle: -HALF_PI,
      endAngle: HALF_PI
    },

    // Exakter Halbkreis am rechten Rand, nach innen ausgerichtet
    {
      x: 480,
      y: 1020,
      r: random(80, 120),
      count: 200,
      lineLen: random(90, 130),
      startAngle: HALF_PI,
      endAngle: HALF_PI + PI
    }
  ];

  for (let cfg of circleConfigs) {
    needleCircles.push(
      new NeedleCircle(
        cfg.x * sx,
        cfg.y * sy,
        cfg.r * sx,
        cfg.count,
        cfg.lineLen * sx,
        cfg.randomPivot || false,
        cfg.startAngle,
        cfg.endAngle
      )
    );
  }
}

function draw() {
  background(0);
  stroke(255);
  strokeWeight(0.5);

  // Use the poster library's tracked position (mouse fallback)
  const mx = poster.position.x;
  const my = poster.position.y;

  for (let nc of needleCircles) {
    nc.update(mx, my);
    nc.display();
  }
}

class NeedleCircle {
  constructor(
    cx,
    cy,
    radius,
    count,
    lineLen,
    randomPivot,
    startAngle,
    endAngle
  ) {
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;
    this.count = count;
    this.lineLen = lineLen;
    this.randomPivot = randomPivot;

    this.startAngle = startAngle;
    this.endAngle = endAngle;

    this.pivotAngles = [];
    this.pivotPositions = [];
    this.baseAngles = [];
    this.currentAngles = [];
    this.lengthVariation = [];
    this.pivotOffsets = [];

    for (let i = 0; i < count; i++) {
      let angle;

      if (startAngle !== undefined && endAngle !== undefined) {
        angle = startAngle + (endAngle - startAngle) * i / (count - 1);
      } else {
        angle = TWO_PI * i / count;
      }

      this.pivotAngles.push(angle);

      this.pivotPositions.push({
        x: cx + cos(angle) * radius,
        y: cy + sin(angle) * radius
      });

      this.baseAngles.push(angle);
      this.currentAngles.push(angle);
      this.lengthVariation.push(random(0.7, 1.3));

      if (randomPivot) {
        this.pivotOffsets.push(random(0.2, 0.8));
      } else {
        this.pivotOffsets.push(0.5);
      }
    }
  }

  update(mx, my) {
    // Influence radius scales with viewport so behaviour stays consistent
    const influenceRadius = 600 * (width / REF_W);

    for (let i = 0; i < this.count; i++) {
      let px = this.pivotPositions[i].x;
      let py = this.pivotPositions[i].y;

      let dx = mx - px;
      let dy = my - py;
      let targetAngle = atan2(dy, dx);
      let mouseDist = dist(mx, my, px, py);

      let influence = constrain(
        map(mouseDist, 0, influenceRadius, 1.0, 0.1),
        0.1,
        1.0
      );

      let personality =
        0.3 + 0.7 * (this.lengthVariation[i] - 0.7) / 0.6;

      let blendFactor = influence * personality * 0.9;

      let diff = targetAngle - this.baseAngles[i];
      while (diff > PI) diff -= TWO_PI;
      while (diff < -PI) diff += TWO_PI;

      let target = this.baseAngles[i] + diff * blendFactor;
      this.currentAngles[i] = lerp(this.currentAngles[i], target, 0.15);
    }
  }

  display() {
    for (let i = 0; i < this.count; i++) {
      let angle = this.currentAngles[i];
      let len = this.lineLen * this.lengthVariation[i];

      let px = this.pivotPositions[i].x;
      let py = this.pivotPositions[i].y;

      let offset = this.pivotOffsets[i];
      let startDist = -offset * len;
      let endDist = (1 - offset) * len;

      let x1 = px + cos(angle) * startDist;
      let y1 = py + sin(angle) * startDist;
      let x2 = px + cos(angle) * endDist;
      let y2 = py + sin(angle) * endDist;

      line(x1, y1, x2, y2);
    }
  }
}