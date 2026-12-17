
// "I contain multitudes" — Reactive Signs 2026
// Interaktives Poster mit rotierenden Kompassnadeln
// Idle-Rotation bei fehlendem Kameratracking

let needleCircles = [];

const IDLE_ROTATION_SPEED = 0.0008;

function setup() {
  createPosterCanvas();

  angleMode(RADIANS);
  strokeCap(SQUARE);

  let circleConfigs = [
    // Großer Hauptkreis
    { x: 245, y: 465, r: 200, count: 420, lineLen: 180 },

    // Mittlere Kreise
    { x: 115, y: 445, r: 140, count: 280, lineLen: 130 },
    { x: 365, y: 475, r: 130, count: 260, lineLen: 120 },
    { x: 175, y: 785, r: 150, count: 300, lineLen: 140 },
    { x: 375, y: 755, r: 135, count: 270, lineLen: 125 },

    // Kleinere Kreise
    { x: 75, y: 675, r: 90, count: 160, lineLen: 85 },
    { x: 395, y: 895, r: 95, count: 170, lineLen: 90 },
    { x: 145, y: 955, r: 100, count: 180, lineLen: 95 },

    // OBEN – gleichmässig verteilte Halbkreise
    { x: 75, y: 0, r: 90, count: 170, lineLen: 95 },
    { x: 245, y: 0, r: 115, count: 210, lineLen: 110 },
    { x: 420, y: 0, r: 75, count: 140, lineLen: 80 },

    // UNTEN – asymmetrisch verteilte Halbkreise
    { x: 85, y: 1200, r: 105, count: 190, lineLen: 100 },
    { x: 270, y: 1200, r: 85, count: 160, lineLen: 90 },
    { x: 435, y: 1200, r: 115, count: 210, lineLen: 110 },

    // LINKS – unterschiedlich grosse Halbkreise
    { x: 0, y: 180, r: 115, count: 210, lineLen: 110 },
    { x: 0, y: 560, r: 80, count: 150, lineLen: 85 },
    { x: 0, y: 965, r: 105, count: 190, lineLen: 100 },

    // RECHTS – leicht versetzt zum linken Rand
    { x: 480, y: 300, r: 90, count: 170, lineLen: 95 },
    { x: 480, y: 720, r: 115, count: 210, lineLen: 110 },
    { x: 480, y: 1080, r: 80, count: 150, lineLen: 85 },

    // Kleine Akzente im Innenbereich
    { x: 255, y: 375, r: 60, count: 110, lineLen: 55 },

    // Zusätzliches kleines Element
    { x: 390, y: 1120, r: 55, count: 100, lineLen: 55 }
  ];

  // Zufällige Drehrichtungen:
  // Exakt die Hälfte im Uhrzeigersinn,
  // die andere Hälfte gegen den Uhrzeigersinn.

  let directions = circleConfigs.map(() => 1);
  directions.fill(-1, 0, Math.floor(circleConfigs.length / 2));

  // Zufällige Verteilung der Drehrichtungen
  for (let i = directions.length - 1; i > 0; i--) {
    let j = floor(random(i + 1));
    [directions[i], directions[j]] =
      [directions[j], directions[i]];
  }

  for (let i = 0; i < circleConfigs.length; i++) {
    let cfg = circleConfigs[i];

    needleCircles.push(
      new NeedleCircle(
        cfg.x,
        cfg.y,
        cfg.r,
        cfg.count,
        cfg.lineLen,
        cfg.randomPivot || false,
        cfg.startAngle,
        cfg.endAngle,
        directions[i]
      )
    );
  }
}

function draw() {
  background(0);

  // Beide Achsen invertieren
  push();
  translate(width, height);
  scale(-1, -1);

  stroke(255);
  strokeWeight(0.5);
  noFill();

  // Getrackte Position aus Reactive Signs
  const mx = width - poster.position.x;
  const my = height - poster.position.y;

  // Prüfen, ob eine gültige Trackingposition existiert
  const trackingActive =
    poster.position &&
    Number.isFinite(poster.position.x) &&
    Number.isFinite(poster.position.y);

  for (let nc of needleCircles) {

    if (trackingActive) {
      // Tracking aktiv:
      // Automatische Rotation pausieren.
      nc.update(mx, my);

    } else {
      // Kein Tracking:
      // Langsame Eigenrotation fortsetzen.
      nc.idleRotate();
    }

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
    endAngle,
    rotationDirection
  ) {
    this.cx = cx;
    this.cy = cy;
    this.radius = radius;
    this.count = count;
    this.lineLen = lineLen;
    this.randomPivot = randomPivot;

    this.startAngle = startAngle;
    this.endAngle = endAngle;

    this.rotationDirection = rotationDirection;

    // Aktueller Rotationswinkel des gesamten Kreiselements
    this.idleAngle = 0;

    this.pivotAngles = [];
    this.pivotPositions = [];
    this.baseAngles = [];
    this.currentAngles = [];
    this.lengthVariation = [];
    this.pivotOffsets = [];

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

      if (randomPivot) {
        this.pivotOffsets.push(random(0.2, 0.8));
      } else {
        this.pivotOffsets.push(0.5);
      }
    }
  }

  // Automatische Rotation bei fehlendem Tracking
  idleRotate() {

    this.idleAngle +=
      IDLE_ROTATION_SPEED * this.rotationDirection;

    // Nur die Pivot-Positionen bewegen.
    // Die Linien selbst werden nicht separat rotiert.

    for (let i = 0; i < this.count; i++) {

      let angle =
        this.pivotAngles[i] + this.idleAngle;

      this.pivotPositions[i].x =
        this.cx + cos(angle) * this.radius;

      this.pivotPositions[i].y =
        this.cy + sin(angle) * this.radius;
    }
  }

  update(mx, my) {

    // Während des Trackings werden die Pivot-Positionen
    // wieder auf ihre ursprünglichen Positionen gesetzt.

    for (let i = 0; i < this.count; i++) {

      let angle =
        this.pivotAngles[i] + this.idleAngle;

      this.pivotPositions[i].x =
        this.cx + cos(angle) * this.radius;

      this.pivotPositions[i].y =
        this.cy + sin(angle) * this.radius;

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

      let target =
        this.baseAngles[i] + diff * blendFactor;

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
