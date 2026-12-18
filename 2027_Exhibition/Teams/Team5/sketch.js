let needleCircles = [];

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  angleMode(RADIANS);
  strokeCap(SQUARE);

  let circleConfigs = [
    { x: 190, y: 600, r: 200, count: 420, lineLen: 180 },

    { x: 120, y: 450, r: 100, count: 280, lineLen: 105 },
    { x: 360, y: 480, r: 130, count: 260, lineLen: 120 },
    
    { x: 380, y: 750, r: 135, count: 270, lineLen: 125 },

    { x: 80, y: 680, r: 70, count: 160, lineLen: 65 },
   
    { x: 150, y: 950, r: 100, count: 180, lineLen: 95 },
    { x: 330, y: 980, r: 85, count: 150, lineLen: 80 },

    { x: 200, y: 250, r: 110, count: 200, lineLen: 105 },
    { x: 340, y: 280, r: 105, count: 190, lineLen: 100 },

    { x: 110, y: 120, r: 90, count: 170, lineLen: 95, randomPivot: true },
    { x: 330, y: 130, r: 100, count: 190, lineLen: 105, randomPivot: true },

    { x: 100, y: 1100, r: 120, count: 240, lineLen: 115 },
    { x: 300, y: 1120, r: 110, count: 220, lineLen: 105 },

   
    { x: 450, y: 580, r: 95, count: 170, lineLen: 90 },

    { x: 120, y: 880, r: 70, count: 130, lineLen: 65 },


    { x: 480, y: 0, r: random(80, 120), count: 200, lineLen: random(90, 130) },

    { x: 240, y: 0, r: 105, count: 200, lineLen: 100 },
    { x: 240, y: 1200, r: 115, count: 220, lineLen: 110 },
    { x: 0, y: 330, r: 205, count: 410, lineLen: 190 },
    { x: 480, y: 850, r: 220, count: 440, lineLen: 205 },
  ];

  for (let cfg of circleConfigs) {
    needleCircles.push(
      new NeedleCircle(
        cfg.x,
        cfg.y,
        cfg.r,
        cfg.count,
        cfg.lineLen,
        cfg.randomPivot || false
      )
    );
  }
}

function draw() {
  background(0);
  stroke(255);
  strokeWeight(0.5);

  push();
  scale(width / 480, height / 1200);

  // Version A: invertiert (Kamera verkehrt herum installiert)
  const x = (1 - constrain(poster.posNormal.x, 0, 1)) * 480;
  const y = (1 - constrain(poster.posNormal.y, 0, 1)) * 1200;

  for (let nc of needleCircles) {
    nc.update(x, y);
    nc.display();
  }

  pop();
}

class NeedleCircle {
  constructor(cx, cy, radius, count, lineLen, randomPivot) {
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;
    this.count = count;
    this.lineLen = lineLen;
    this.randomPivot = randomPivot;

    this.pivotAngles = [];
    this.pivotPositions = [];
    this.baseAngles = [];
    this.currentAngles = [];
    this.lengthVariation = [];
    this.pivotOffsets = [];

    for (let i = 0; i < count; i++) {
      let angle = TWO_PI * i / count;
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
    for (let i = 0; i < this.count; i++) {
      let px = this.pivotPositions[i].x;
      let py = this.pivotPositions[i].y;

      let dx = mx - px;
      let dy = my - py;
      let targetAngle = atan2(dy, dx);
      let posDist = dist(mx, my, px, py);

      let influence = constrain(
        map(posDist, 0, 600, 1.0, 0.1),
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

      this.currentAngles[i] = lerp(
        this.currentAngles[i],
        target,
        0.15
      );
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