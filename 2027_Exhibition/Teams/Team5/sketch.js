// Reactive Signs 2026 — I contain multitudes
// Kompassnadeln, die um ihren EIGENEN Mittelpunkt rotieren

let needleCircles = [];

function setup() {
  createPosterCanvas();
  angleMode(RADIANS);
  strokeCap(SQUARE);

  // Referenz-Canvas war 480 x 1200 (1m x 2,5m)
  // Alles wird relativ zur Viewport-Größe skaliert.
  const baseW = 480;
  const baseH = 1200;

  const sx = width / baseW;
  const sy = height / baseH;
  const s = min(sx, sy); // gleichmäßige Skalierung der Linienlängen

  function px(v) { return v * sx; }
  function py(v) { return v * sy; }

  // Halbkreis-Parameter (dynamisch, da random() bei setup läuft)
  const halfLeft = {
    r: random(80, 120) * s,
    lineLen: random(90, 130) * s
  };
  const halfRight = {
    r: random(80, 120) * s,
    lineLen: random(90, 130) * s
  };

  let circleConfigs = [
    // Großer Hauptkreis: imaginärer Kreis berührt den linken Rand
    { x: px(200), y: py(515), r: px(200), count: 420, lineLen: 180 * s },

    // Mittlere Kreise
    { x: px(115), y: py(445), r: px(140), count: 280, lineLen: 130 * s },
    { x: px(365), y: py(475), r: px(130), count: 260, lineLen: 120 * s },
    { x: px(175), y: py(785), r: px(150), count: 300, lineLen: 140 * s },
    { x: px(375), y: py(755), r: px(135), count: 270, lineLen: 125 * s },

    // Kleinere Kreise
    { x: px(75),  y: py(675), r: px(90),  count: 160, lineLen: 85 * s },
    { x: px(395), y: py(895), r: px(95),  count: 170, lineLen: 90 * s },
    { x: px(145), y: py(955), r: px(100), count: 180, lineLen: 95 * s },

    // Oben
    { x: px(195), y: py(245), r: px(110), count: 200, lineLen: 105 * s },
    { x: px(345), y: py(275), r: px(105), count: 190, lineLen: 100 * s },

    // Zusätzliche Kreise im oberen Bereich
    { x: px(105), y: py(115), r: px(90),  count: 170, lineLen: 95 * s, randomPivot: true },
    { x: px(335), y: py(135), r: px(100), count: 190, lineLen: 105 * s, randomPivot: true },

    // Unten (Anschnitt)
    { x: px(95), y: py(1105), r: px(120), count: 240, lineLen: 115 * s },

    // Seitliche Überlappungen
    { x: px(35),  y: py(545), r: px(100), count: 180, lineLen: 95 * s },
    { x: px(445), y: py(585), r: px(95),  count: 170, lineLen: 90 * s },

    // Kleine Akzente
    { x: px(255), y: py(375), r: px(60), count: 110, lineLen: 55 * s },

    // Versetztes Element oben rechts
    { x: px(375), y: py(175), r: px(110), count: 220, lineLen: 105 * s },

    // Exakter Halbkreis am linken Rand, nach innen ausgerichtet
    {
      x: px(0),
      y: py(180),
      r: halfLeft.r,
      count: 200,
      lineLen: halfLeft.lineLen,
      startAngle: -HALF_PI,
      endAngle: HALF_PI
    },

    // Exakter Halbkreis am rechten Rand, nach innen ausgerichtet
    {
      x: px(480),
      y: py(1020),
      r: halfRight.r,
      count: 200,
      lineLen: halfRight.lineLen,
      startAngle: HALF_PI,
      endAngle: HALF_PI + PI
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
  stroke(255);
  strokeWeight(0.5);

  // Mausposition aus dem Template-Tracker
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
    for (let i = 0; i < this.count; i++) {
      let px = this.pivotPositions[i].x;
      let py = this.pivotPositions[i].y;

      let dx = mx - px;
      let dy = my - py;
      let targetAngle = atan2(dy, dx);
      let mouseDist = dist(mx, my, px, py);

      // Einflussbereich relativ zur Canvas-Diagonale skalieren
      const maxDist = dist(0, 0, width, height) * 0.5;

      let influence = constrain(
        map(mouseDist, 0, maxDist, 1.0, 0.1),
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