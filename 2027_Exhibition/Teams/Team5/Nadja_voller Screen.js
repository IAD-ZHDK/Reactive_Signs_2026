// "I contain multitudes" - Interaktives Poster
// Angepasst auf das Reactive Signs 2026 Template

let needleCircles = [];

function setup() {
createPosterCanvas();
pixelDensity(1);
angleMode(RADIANS);
strokeCap(SQUARE);

// Alle Koordinaten relativ zur Canvas-Breite/-Höhe (Canvas: 480 x 1200)
const W = width;
const H = height;
const sx = W / 480;
const sy = H / 1200;

let circleConfigs = [
// Großer Hauptkreis (zentral)
{ x: 240, y: 600, r: 200, count: 360, lineLen: 180 },

// Mittlere Kreise
{ x: 120, y: 450, r: 140, count: 240, lineLen: 130 },
{ x: 360, y: 480, r: 130, count: 220, lineLen: 120 },
{ x: 180, y: 780, r: 150, count: 260, lineLen: 140 },
{ x: 380, y: 750, r: 135, count: 230, lineLen: 125 },

// Kleinere Kreise
{ x: 80, y: 680, r: 90, count: 140, lineLen: 85 },
{ x: 400, y: 900, r: 95, count: 150, lineLen: 90 },
{ x: 150, y: 950, r: 100, count: 160, lineLen: 95 },
{ x: 330, y: 980, r: 85, count: 130, lineLen: 80 },

// Oben
{ x: 200, y: 250, r: 110, count: 180, lineLen: 105 },
{ x: 340, y: 280, r: 105, count: 170, lineLen: 100 },

// Zwei zusätzliche Kreise im oberen leeren Bereich
{ x: 90, y: 120, r: 100, count: 160, lineLen: 95 },
{ x: 300, y: 100, r: 115, count: 180, lineLen: 110 },

// Unten (Anschnitt)
{ x: 100, y: 1100, r: 120, count: 200, lineLen: 115 },
{ x: 300, y: 1120, r: 110, count: 180, lineLen: 105 },

// Seitliche Überlappungen
{ x: 30, y: 550, r: 100, count: 160, lineLen: 95 },
{ x: 450, y: 580, r: 95, count: 150, lineLen: 90 },

// Kleine Akzente
{ x: 260, y: 380, r: 60, count: 100, lineLen: 55 },
{ x: 120, y: 880, r: 70, count: 110, lineLen: 65 },
];

for (let cfg of circleConfigs) {
needleCircles.push(
new NeedleCircle(
cfg.x * sx, cfg.y * sy,
cfg.r * sx, cfg.count,
cfg.lineLen * sx
)
);
}
}

function draw() {
background(0); // schwarzer Hintergrund
stroke(255); // weiße Linien
strokeWeight(0.4);

// Mausposition aus dem Poster-Tracking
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

this.pivotAngles = [];
this.pivotPositions = [];
this.baseAngles = [];
this.currentAngles = [];
this.lengthVariation = [];

for (let i = 0; i < count; i++) {
let angle = TWO_PI * i / count;
this.pivotAngles.push(angle);

// Drehpunkt liegt auf dem Ring mit Radius = this.radius
this.pivotPositions.push({
x: cx + cos(angle) * radius,
y: cy + sin(angle) * radius
});

// Grundausrichtung der Nadel: radial nach außen
this.baseAngles.push(angle);
this.currentAngles.push(angle);

this.lengthVariation.push(random(0.7, 1.3));
}
}

update(mx, my) {
for (let i = 0; i < this.count; i++) {
// Richtung von Drehpunkt zur Maus
let px = this.pivotPositions[i].x;
let py = this.pivotPositions[i].y;

let dx = mx - px;
let dy = my - py;
let targetAngle = atan2(dy, dx);
let mouseDist = dist(mx, my, px, py);

// Einfluss basierend auf Distanz (600px-Skala auf Viewport-Breite normiert)
let influence = constrain(
map(mouseDist, 0, poster.vw * 125, 1.0, 0.1),
0.1,
1.0
);

// Individuelle Persönlichkeit pro Nadel
let personality =
0.3 + 0.7 * (this.lengthVariation[i] - 0.7) / 0.6;

let blendFactor = influence * personality * 0.9;

// Kürzester Winkelunterschied zwischen Grundausrichtung und Mausrichtung
let diff = targetAngle - this.baseAngles[i];
while (diff > PI) diff -= TWO_PI;
while (diff < -PI) diff += TWO_PI;

let target = this.baseAngles[i] + diff * blendFactor;

// Weiche Interpolation
this.currentAngles[i] = lerp(this.currentAngles[i], target, 0.15);
}
}

display() {
for (let i = 0; i < this.count; i++) {
let angle = this.currentAngles[i];
let len = this.lineLen * this.lengthVariation[i];

// Drehpunkt der Nadel
let px = this.pivotPositions[i].x;
let py = this.pivotPositions[i].y;

// Linie um den eigenen Mittelpunkt: halbe Länge in beide Richtungen
let halfLen = len * 0.5;

let x1 = px - cos(angle) * halfLen;
let y1 = py - sin(angle) * halfLen;
let x2 = px + cos(angle) * halfLen;
let y2 = py + sin(angle) * halfLen;

line(x1, y1, x2, y2);
}
}
}