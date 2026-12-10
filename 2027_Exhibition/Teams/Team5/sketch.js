// Reactive Signs 2026 — "I contain multitudes"
// Compass needles rotating around their own pivot points.

let needleCircles = [];

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  angleMode(RADIANS);
  strokeCap(SQUARE);

  // Scale factor: original design was 480 x 1200
  // We map relative coordinates to the actual canvas size.
  const sx = width / 480;
  const sy = height / 1200;

  let circleConfigs = [
    // Großer Hauptkreis (zentral)
    { x: 240, y: 600, r: 200, count: 180, lineLen: 180 },

    // Mittlere Kreise
    { x: 120, y: 450, r: 140, count: 120, lineLen: 130 },
    { x: 360, y: 480, r: 130, count: 110, lineLen: 120 },
    { x: 180, y: 780, r: 150, count: 130, lineLen: 140 },
    { x: 380, y: 750, r: 135, count: 115, lineLen: 125 },

    // Kleinere Kreise
    { x: 80,  y: 680, r: 90,  count: 70,  lineLen: 85 },
    { x: 400, y: 900, r: 95,  count: 75,  lineLen: 90 },
    { x: 150, y: 950, r: 100, count: 80,  lineLen: 95 },
    { x: 330, y: 980, r: 85,  count: 65,  lineLen: 80 },

    // Oben
    { x: 200, y: 250, r: 110, count: 90,  lineLen: 105 },
    { x: 340, y: 280, r: 105, count: 85,  lineLen: 100 },

    // Unten (Anschnitt)
    { x: 100, y: 1100, r: 120, count: 100, lineLen: 115 },
    { x: 300, y: 1120, r: 110, count: 90,  lineLen: 105 },

    // Seitliche Überlappungen
    { x: 30,  y: 550, r: 100, count: 80,  lineLen: 95 },
    { x: 450, y: 580, r: 95,  count: 75,  lineLen: 90 },

    // Kleine Akzente
    { x: 260, y: 380, r: 60,  count: 50,  lineLen: 55 },
    { x: 120, y: 880, r: 70,  count: 55,  lineLen: 65 },
  ];

  for (let cfg of circleConfigs) {
    needleCircles.push(
      new NeedleCircle(
        cfg.x * sx,
        cfg.y * sy,
        cfg.r * Math.min(sx, sy),
        cfg.count,
        cfg.lineLen * Math.min(sx, sy)
      )
    );
  }
}

function draw() {
  background(0);        // black
  stroke(255);          // white
  strokeWeight(1.2);

  // Use poster.position for mouse tracking (fallback included in library)
  const mx = poster.position.x;
  const my = poster.position.y;

  for (let nc of needleCircles) {
    nc.update(mx, my);
    nc.display();
  }
}

class NeedleCircle {
  constructor(cx, cy, radius, count, lineLen) {
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;
    this.count = count;
    this.lineLen = lineLen;

    // Position of each needle's pivot (on a ring around the circle centre)
    this.pivotAngles = [];
    this.pivotPositions = [];
    this.baseAngles = [];
    this.currentAngles = [];
    this.lengthVariation = [];

    for (let i = 0; i < count; i++) {
      let angle = TWO_PI * i / count;
      this.pivotAngles.push(angle);

      // Pivot lies on the ring with radius = this.radius
      this.pivotPositions.push({
        x: cx + cos(angle) * radius,
        y: cy + sin(angle) * radius
      });

      // Base orientation of the needle: radially outward
      this.baseAngles.push(angle);
      this.currentAngles.push(angle);

      this.lengthVariation.push(random(0.7, 1.3));
    }
  }

  update(mx, my) {
    for (let i = 0; i < this.count; i++) {
      // Direction from pivot to mouse
      let px = this.pivotPositions[i].x;
      let py = this.pivotPositions[i].y;

      let dx = mx - px;
      let dy = my - py;
      let targetAngle = atan2(dy, dx);
      let mouseDist = dist(mx, my, px, py);

      // Influence based on distance (scaled to canvas size)
      const maxDist = Math.max(width, height);
      let influence = constrain(map(mouseDist, 0, maxDist * 0.5, 1.0, 0.1), 0.1, 1.0);

      // Individual personality per needle
      let personality = 0.3 + 0.7 * (this.lengthVariation[i] - 0.7) / 0.6;

      let blendFactor = influence * personality * 0.9;

      // Shortest angular difference between base orientation and mouse direction
      let diff = targetAngle - this.baseAngles[i];
      while (diff > PI) diff -= TWO_PI;
      while (diff < -PI) diff += TWO_PI;

      let target = this.baseAngles[i] + diff * blendFactor;

      // Smooth interpolation
      this.currentAngles[i] = lerp(this.currentAngles[i], target, 0.15);
    }
  }

  display() {
    for (let i = 0; i < this.count; i++) {
      let angle = this.currentAngles[i];
      let len = this.lineLen * this.lengthVariation[i];

      // Pivot of the needle
      let px = this.pivotPositions[i].x;
      let py = this.pivotPositions[i].y;

      // Line around its own centre: half length in both directions
      let halfLen = len * 0.5;

      let x1 = px - cos(angle) * halfLen;
      let y1 = py - sin(angle) * halfLen;
      let x2 = px + cos(angle) * halfLen;
      let y2 = py + sin(angle) * halfLen;

      line(x1, y1, x2, y2);
    }
  }
}