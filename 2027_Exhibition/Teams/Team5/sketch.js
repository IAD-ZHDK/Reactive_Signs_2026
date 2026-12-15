
let needleCircles = [];

function setup() {
  createPosterCanvas();

  angleMode(RADIANS);
  strokeCap(SQUARE);

  let circleConfigs = [
    // Grösster Kreis – weiter nach links und unten verschoben
    { x: 145, y: 570, r: 200, count: 420, lineLen: 180 },

    { x: 115, y: 445, r: 140, count: 280, lineLen: 130 },
    { x: 365, y: 475, r: 130, count: 260, lineLen: 120 },
    { x: 175, y: 785, r: 150, count: 300, lineLen: 140 },
    { x: 375, y: 755, r: 135, count: 270, lineLen: 125 },
    { x: 75, y: 675, r: 90, count: 160, lineLen: 85 },
    { x: 395, y: 895, r: 95, count: 170, lineLen: 90 },
    { x: 145, y: 955, r: 100, count: 180, lineLen: 95 },

    { x: 75, y: 115, r: 90, count: 170, lineLen: 95, randomPivot: true },
    { x: 405, y: 135, r: 100, count: 190, lineLen: 105, randomPivot: true },
    { x: 210, y: 275, r: 65, count: 130, lineLen: 65, randomPivot: true },

    { x: 95, y: 1105, r: 120, count: 240, lineLen: 115 },
    { x: 35, y: 545, r: 100, count: 180, lineLen: 95 },
    { x: 445, y: 585, r: 95, count: 170, lineLen: 90 },
    { x: 255, y: 375, r: 60, count: 110, lineLen: 55 },
    { x: 375, y: 175, r: 110, count: 220, lineLen: 105 },
    { x: 285, y: 1120, r: 105, count: 210, lineLen: 100 },

    // Drei neue kleinere, unterschiedlich grosse Kreiselemente
    { x: 425, y: 330, r: 42, count: 85, lineLen: 45 },
    { x: 55, y: 875, r: 55, count: 105, lineLen: 55 },
    { x: 340, y: 1040, r: 32, count: 70, lineLen: 38 },

    // Randkreise
    {
      x: 0,
      y: 180,
      r: random(80, 120),
      count: 200,
      lineLen: random(90, 130),
      startAngle: -HALF_PI,
      endAngle: HALF_PI
    },
    {
      x: 480,
      y: 1020,
      r: random(80, 120),
      count: 200,
      lineLen: random(90, 130),
      startAngle: HALF_PI,
      endAngle: HALF_PI + PI
    },
    {
      x: 240,
      y: 0,
      r: 55,
      count: 110,
      lineLen: 55,
      startAngle: 0,
      endAngle: PI
    }
  ];

  for (let cfg of circleConfigs) {
    needleCircles.push(
      new NeedleCircle(
        cfg.x,
        cfg.y,
        cfg.r,
        cfg.count,
        cfg.lineLen,
        cfg.randomPivot || false,
        cfg.startAngle,
        cfg.endAngle
      )
    );
  }
}

function draw() {
  background(0);

  push();

  // 180° Drehung und zusätzliche horizontale Spiegelung
  translate(0, height);
  scale(1, -1);

  stroke(255);
  strokeWeight(0.5);
  noFill();

  // Tracking-Koordinaten bleiben unverändert
  const mx = poster.position.x;
  const my = poster.position.y;

  for (let nc of needleCircles) {
    nc.update(mx, my);
    nc.display();
  }

  pop();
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
    this.depthFactors = [];

    for (let i = 0; i < count; i++) {
      let angle;

      if (
        startAngle !== undefined &&
        endAngle !== undefined
      ) {
        angle =
          startAngle +
          (endAngle - startAngle) * i / (count - 1);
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

      this.pivotOffsets.push(
        randomPivot ? random(0.2, 0.8) : 0.5
      );

      this.depthFactors.push(random(0.65, 1.35));
    }
  }

  update(mx, my) {
    let normalizedX = map(mx, 0, width, -1, 1);
    let normalizedY = map(my, 0, height, -1, 1);

    for (let i = 0; i < this.count; i++) {
      let px = this.pivotPositions[i].x;
      let py = this.pivotPositions[i].y;

      let dx = mx - px;
      let dy = my - py;

      let targetAngle = atan2(dy, dx);
      let mouseDist = dist(mx, my, px, py);

      let influence = constrain(
        map(mouseDist, 0, 600, 1.0, 0.1),
        0.1,
        1.0
      );

      let personality =
        0.3 +
        0.7 * (this.lengthVariation[i] - 0.7) / 0.6;

      let blendFactor = influence * personality * 0.9;

      let diff = targetAngle - this.baseAngles[i];

      while (diff > PI) diff -= TWO_PI;
      while (diff < -PI) diff += TWO_PI;

      let trackingAngle =
        this.baseAngles[i] + diff * blendFactor;

      let localX = (px - this.cx) / this.radius;
      let localY = (py - this.cy) / this.radius;

      let depth = this.depthFactors[i];

      let perspectiveX =
        normalizedX * localY * 0.28 * depth;

      let perspectiveY =
        normalizedY * localX * 0.28 * depth;

      let parallaxAngle =
        perspectiveX - perspectiveY;

      let spatialAngle =
        trackingAngle + parallaxAngle;

      let target =
        this.baseAngles[i] +
        (spatialAngle - this.baseAngles[i]);

      let angleDiff = target - this.currentAngles[i];

      while (angleDiff > PI) angleDiff -= TWO_PI;
      while (angleDiff < -PI) angleDiff += TWO_PI;

      this.currentAngles[i] += angleDiff * 0.055;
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
