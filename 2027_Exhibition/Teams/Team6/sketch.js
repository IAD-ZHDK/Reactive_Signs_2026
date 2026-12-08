const CONFIG = {
  seed: 1907,

  mapping: {
    nearIsY0: false,
    flipX: false,
    roomRangeX: [0.06, 0.94],
    roomRangeY: [0.06, 0.94],
    observationEdge: 0.18,
    invasionEdge: 0.92,
    sideDeadZone: 0.10,
    usePosterDepth: true
  },

  tracking: {
    filterMinCutoff: 0.9,
    filterBeta: 4.0,
    filterDerivativeCutoff: 1.0,
    stillnessSpeed: 0.004,
    leaveAfterSeconds: 10,
    enterAfterSeconds: 0.4,
    jumpDistance: 0.22,
    validMargin: 0.15,
    zeroIsLost: true,
    presenceFadeIn: 0.9,
    presenceFadeOut: 0.35,
    proximityRate: 1.4,
    chaosRate: 1.2,
    erraticAccelerationLow: 0.9,
    erraticAccelerationHigh: 5.5,
    erraticAttack: 3.5,
    erraticDecay: 0.6,
    erraticToChaos: 0.45,
    erraticNeutral: 0.3,
    fullEnergySpeed: 0.9
  },

  idle: {
    proximity: 0.04,
    proximityBreath: 0.05,
    chaos: 0.38,
    chaosWander: 0.22,
    periodSeconds: 70
  },

  cells: {
    radiusNear: 0.17,
    radiusFar: 0.05,
    coverage: 0.26,
    minCount: 5,
    maxCount: 64,
    sizeVariation: 0.28,
    restGap: 1.12,
    growRate: 0.7,
    hysteresis: 0.16,
    divideRate: 0.30,
    fuseRate: 0.22,
    churnSecondsHarmony: 11,
    churnSecondsChaos: 3.5,
    mutationChance: 0.3,
    inkDecay: 0.05,
    stretch: 0.55
  },

  flow: {
    frequencyHarmony: 0.9,
    frequencyChaos: 3.4,
    timeScaleHarmony: 0.025,
    timeScaleChaos: 0.32,
    speedHarmony: 0.07,
    speedChaos: 0.30,
    couplingHarmony: 1.6,
    couplingChaos: 3.5,
    gyreSpeed: 0.06,
    alignment: 1.8,
    energyBoost: 0.6,
    maxSpeedHarmony: 0.35,
    maxSpeedChaos: 1.3
  },

  chaos: {
    kickRate: 1.1,
    kickStrength: 0.55,
    divisionAsymmetry: 0.7
  },

  intruder: {
    widthSpan: 0.92,
    farY: 0.62,
    nearY: -0.10,
    radiusFar: 0.30,
    radiusNear: 0.44,
    push: 1.8,
    swirl: 1.6,
    wake: 1.4,
    follow: 0.2,
    stain: 0.9,
    thicken: 1.5,
    darkfieldStart: 0.16,
    darkfieldStrength: 1.3
  },

  wall: {
    nodeCount: 48,
    contactRatio: 0.92,
    keepOutRadii: 0.5,
    absorbSecondsHarmony: 7.0,
    absorbSecondsChaos: 2.5,
    absorbRate: 1.4,
    diffuseHarmony: 0.35,
    diffuseChaos: 0.1,
    decay: 0.07,
    thicknessScale: 0.45,
    maxThickness: 0.22,
    budSize: 0.8,
    budThreshold: 1.0,
    budCooldownSeconds: 4,
    startTissue: 0.6
  },

  look: {
    paperWhite: true,
    gridTarget: 160,
    lineWidthNear: 1.25,
    lineWidthFar: 0.62,
    warpNear: 0.030,
    warpFar: 0.012,
    wobbleHarmony: 0.10,
    wobbleChaos: 0.24,
    fringe: 0.55,
    smoothJoin: 0.14,
    trailHarmony: 0.16,
    trailChaos: 0.46,
    streak: 3.0,
    blockGlitch: 0.35,
    trails: true
  },

  showHud: false
};

const MAX_CELLS = CONFIG.cells.maxCount;
const WALL_NODES = CONFIG.wall.nodeCount;
const CURL_EPSILON = 0.012;

const CELL_LIVE = 0;
const CELL_FUSING = 1;
const CELL_ABSORBING = 2;

/////////////
// Shaders //
/////////////

const VERTEX_SHADER = `
precision highp float;
attribute vec3 aPosition;
attribute vec2 aTexCoord;
uniform mat4 uProjectionMatrix;
uniform mat4 uModelViewMatrix;
varying vec2 vTexCoord;

void main() {
  vTexCoord = aTexCoord;
  gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
#define MAX_CELLS ${MAX_CELLS}

uniform vec4 uCellBody[MAX_CELLS];
uniform vec4 uCellPose[MAX_CELLS];
uniform float uCellCount;
uniform sampler2D uWallThickness;
uniform float uWallMaxThickness;
uniform sampler2D uPreviousFrame;
uniform vec2 uGridSize;
uniform vec2 uCanvasSize;
uniform float uPixelSize;
uniform float uTime;
uniform float uFrameIndex;
uniform float uPaperWhite;
uniform float uChaos;
uniform float uDarkfield;
uniform vec4 uIntruder;
uniform float uLineWidth;
uniform float uThicken;
uniform float uCellBlend;
uniform float uWallBlend;
uniform float uWarpAmount;
uniform float uWarpFrequency;
uniform float uWobbleAmount;
uniform float uWobbleFrequency;
uniform float uFringe;
uniform float uInnerMembrane;
uniform float uGrainThreshold;
uniform float uTrailKeep;
uniform float uTrailSegment;
uniform float uTrailAdvect;
uniform float uTrailStreak;
uniform float uBlockGlitch;

varying vec2 vTexCoord;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  return 0.5 * valueNoise(p) + 0.25 * valueNoise(p * 2.03 + 7.1) + 0.125 * valueNoise(p * 4.1 + 3.7);
}

float bayer2(vec2 a) {
  a = floor(a);
  return fract(a.x / 2.0 + a.y * a.y * 0.75);
}

float bayer4(vec2 a) {
  return bayer2(0.5 * a) * 0.25 + bayer2(a);
}

float bayer8(vec2 a) {
  return bayer4(0.5 * a) * 0.25 + bayer2(a);
}

float smoothMin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float readPreviousInk(vec2 uv) {
  float value = texture2D(uPreviousFrame, uv).r;
  return step(0.5, uPaperWhite > 0.5 ? 1.0 - value : value);
}

vec2 warpDomain(vec2 p) {
  vec2 wp = p * uWarpFrequency + vec2(uTime * 0.07, -uTime * 0.05);
  vec2 shift = vec2(fbm(wp), fbm(wp + vec2(41.3, 17.9))) - 0.4375;
  return p + shift * 2.0 * uWarpAmount;
}

float cellDistance(vec2 q, out vec4 nearestBody, out vec4 nearestPose) {
  float field = 1.0e5;
  float nearest = 1.0e5;
  nearestBody = vec4(0.0);
  nearestPose = vec4(1.0, 0.0, 0.0, 0.0);
  for (int i = 0; i < MAX_CELLS; i++) {
    if (float(i) >= uCellCount) break;
    vec4 body = uCellBody[i];
    vec2 delta = q - body.xy;
    float reach = body.z * 2.2 + uCellBlend * 2.0 + 12.0;
    if (dot(delta, delta) > reach * reach) continue;
    vec4 pose = uCellPose[i];
    vec2 aligned = vec2(
      dot(delta, pose.xy) / (1.0 + pose.z),
      dot(delta, vec2(-pose.y, pose.x)) * (1.0 + 0.5 * pose.z)
    );
    float dist = length(aligned) - body.z;
    if (dist < nearest) {
      nearest = dist;
      nearestBody = body;
      nearestPose = pose;
    }
    field = smoothMin(field, dist, uCellBlend);
  }
  return field;
}

float wallDistance(vec2 p) {
  vec2 halfSize = uCanvasSize * 0.5;
  float toLeft = p.x + halfSize.x;
  float toRight = halfSize.x - p.x;
  float toTop = p.y + halfSize.y;
  float toBottom = halfSize.y - p.y;
  float edge = min(min(toLeft, toRight), min(toTop, toBottom));
  float perimeter;
  if (edge == toTop) perimeter = toLeft;
  else if (edge == toRight) perimeter = 2.0 * halfSize.x + toTop;
  else if (edge == toBottom) perimeter = 2.0 * halfSize.x + 2.0 * halfSize.y + toRight;
  else perimeter = 4.0 * halfSize.x + 2.0 * halfSize.y + toBottom;
  float thickness = texture2D(uWallThickness, vec2(perimeter / (4.0 * (halfSize.x + halfSize.y)), 0.5)).r * uWallMaxThickness;
  return thickness > uPixelSize ? edge - thickness : 1.0e5;
}

void main() {
  vec2 gridCell = floor(vTexCoord * uGridSize);
  vec2 uv = (gridCell + 0.5) / uGridSize;
  vec2 p = (uv - 0.5) * uCanvasSize;
  vec2 q = warpDomain(p);

  vec4 body;
  vec4 pose;
  float cellField = cellDistance(q, body, pose);
  float wallField = wallDistance(p);
  float wobble = (valueNoise(q * uWobbleFrequency + vec2(uTime * 0.11, uTime * 0.07) * (1.0 + 4.0 * uChaos)) - 0.5) * 2.0 * uWobbleAmount;
  float cellEdge = cellField + wobble;
  float wallEdge = wallField + wobble * 1.4;
  float shape = smoothMin(cellEdge, wallEdge, uWallBlend * 0.6);

  vec2 toIntruder = q - uIntruder.xy;
  float lineWidth = uLineWidth * (1.0 + uThicken * uIntruder.w * exp(-dot(toIntruder, toIntruder) / (uIntruder.z * uIntruder.z)));
  lineWidth *= 1.0 + uFringe * (valueNoise(q / (uPixelSize * 2.6) + vec2(0.0, uTime * 1.7)) - 0.5) * 2.0;
  float membrane = step(abs(shape), lineWidth);
  float innerMembrane = step(abs(shape + uLineWidth * 3.4), uLineWidth * 0.6) * step(bayer8(gridCell), uInnerMembrane);

  float style = step(1.5, body.w);
  float inkLevel = body.w - 2.0 * style;
  float inside = step(shape, 0.0);
  float insideCell = inside * step(cellEdge, wallEdge);
  float fill = insideCell * step(cellEdge, -(1.0 - inkLevel) * body.z * 1.05 + uPixelSize * 0.5);
  fill = max(fill, inside * (1.0 - insideCell));

  float scratchAngle = uChaos * sin(pose.w * 1.3) * 1.4;
  vec2 scratchSpace = vec2(
    cos(scratchAngle) * q.x + sin(scratchAngle) * q.y,
    -sin(scratchAngle) * q.x + cos(scratchAngle) * q.y
  );
  float scratch = valueNoise(vec2(scratchSpace.x / (uPixelSize * 22.0), scratchSpace.y / (uPixelSize * 1.15)) + 17.0)
    * (0.55 + 0.9 * valueNoise(q / (uPixelSize * 9.0) + 5.0));
  fill *= 1.0 - step(0.70, scratch);

  vec2 nucleusCenter = body.xy + vec2(cos(pose.w), sin(pose.w)) * body.z * 0.30;
  float nucleusDist = length(q - nucleusCenter);
  float nucleusRadius = body.z * 0.2;
  float solidNucleus = step(nucleusDist, nucleusRadius);
  float eyeNucleus = max(
    step(abs(nucleusDist - nucleusRadius * 1.9), max(uLineWidth * 0.8, uPixelSize * 0.55)),
    step(nucleusDist, nucleusRadius * 0.75)
  );
  float nucleus = (style < 0.5 ? solidNucleus : eyeNucleus) * insideCell;
  float inkWithNucleus = abs(fill - nucleus);

  float granules = insideCell * (1.0 - fill) * step(uGrainThreshold, valueNoise(q / (uPixelSize * 1.4) + pose.w * 2.0));
  float cellInk = max(max(membrane, innerMembrane * insideCell), max(inkWithNucleus, granules));

  vec2 darkOffset = toIntruder * vec2(1.0, 0.65);
  float darkness = uDarkfield
    - 0.55 * length(darkOffset) / uCanvasSize.y
    + 0.45 * (fbm(p * uWarpFrequency * 0.6 + vec2(0.0, uTime * 0.03)) - 0.4375);
  float background = step(0.35, darkness + (bayer8(gridCell) - 0.5) * 0.05);
  float ink = abs(cellInk - background);

  float flowAngle = fbm(p * uWarpFrequency * 0.8 + vec2(uTime * 0.04, 0.0)) * 12.566;
  vec2 advect = vec2(cos(flowAngle), sin(flowAngle)) * uTrailAdvect;
  float rowHeight = 1.0 + floor(uChaos * 2.5);
  advect.x += (hash(vec2(floor(gridCell.y / rowHeight), floor(uTime * 10.0))) - 0.5) * 2.0 * uTrailStreak;
  float segment = floor(gridCell.x / max(1.0, uTrailSegment));
  float keep = step(hash(vec2(segment, gridCell.y) + fract(uFrameIndex * 0.1373) * 97.0), uTrailKeep);
  if (keep > 0.5) ink = readPreviousInk(uv - advect / uCanvasSize);

  if (uBlockGlitch > 0.001) {
    float tick = floor(uTime * 12.0);
    vec2 blockSize = vec2(floor(4.0 + hash(vec2(tick, 1.0)) * 14.0), floor(2.0 + hash(vec2(tick, 2.0)) * 10.0));
    vec2 blockId = floor(gridCell / blockSize);
    if (hash(blockId + tick * vec2(7.3, 3.1)) < uBlockGlitch) {
      vec2 sourceCell = gridCell + vec2(floor((hash(blockId + 5.0) - 0.5) * 16.0), floor((hash(blockId + 9.0) - 0.5) * 6.0));
      ink = readPreviousInk((sourceCell + 0.5) / uGridSize);
    }
  }

  float color = uPaperWhite > 0.5 ? 1.0 - ink : ink;
  gl_FragColor = vec4(vec3(color), 1.0);
}
`;

const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
const mix = (a, b, t) => a + (b - a) * t;
const approach = (current, target, rate, dt) => current + (target - current) * Math.min(1, rate * dt);
const smoothStep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

class OneEuroFilter {
  constructor(minCutoff, beta, derivativeCutoff) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.derivativeCutoff = derivativeCutoff;
    this.value = null;
    this.derivative = 0;
  }

  static alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  reset(value) {
    this.value = value;
    this.derivative = 0;
  }

  filter(input, dt) {
    if (this.value === null) {
      this.value = input;
      return input;
    }
    const rate = (input - this.value) / dt;
    this.derivative += (rate - this.derivative) * OneEuroFilter.alpha(this.derivativeCutoff, dt);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.derivative);
    this.value += (input - this.value) * OneEuroFilter.alpha(cutoff, dt);
    return this.value;
  }
}

const cellBodyData = new Float32Array(MAX_CELLS * 4);
const cellPoseData = new Float32Array(MAX_CELLS * 4);
let packedCellCount = 0;

let frameBuffers = [null, null];
let frameShaders = [null, null];
let lastBufferIndex = -1;
let wallTexture = null;

let pixelSize = 3;
let gridWidth = 0;
let gridHeight = 0;
let fieldWidth = 0;
let fieldHeight = 0;
let minDimension = 0;
let builtWidth = 0;
let builtHeight = 0;

let cells = [];
let wall = [];
let simTime = 0;
let frameIndex = 0;
let eventBudget = 0;
let churnTimer = 5;
let hudElement = null;
let mouseSeen = false;

const state = {
  proximity: 0,
  chaos: CONFIG.idle.chaos,
  presence: 0,
  energy: 0,
  erratic: 0,
  jolt: 0,
  baseRadius: 0,
  targetPopulation: 0,
  gyreDirection: 1,
  intruder: { x: 0, y: 0, vx: 0, vy: 0, radius: 0 }
};

const visitor = {
  source: '-',
  rawX: 0,
  rawY: 0,
  roomX: 0.5,
  roomNear: 1,
  x: 0.5,
  near: 1,
  vx: 0,
  vy: 0,
  prevVx: 0,
  prevVy: 0,
  snapped: true,
  detected: false,
  present: false,
  lastMoveTime: -99,
  seenFor: 0,
  proximityTarget: 0,
  chaosTarget: 0.5,
  filterX: new OneEuroFilter(CONFIG.tracking.filterMinCutoff, CONFIG.tracking.filterBeta, CONFIG.tracking.filterDerivativeCutoff),
  filterNear: new OneEuroFilter(CONFIG.tracking.filterMinCutoff, CONFIG.tracking.filterBeta, CONFIG.tracking.filterDerivativeCutoff)
};

function setup() {
  if (typeof createPosterCanvas === 'function') {
    createPosterCanvas();
  } else {
    createCanvas(480, 1200);
    pixelDensity(1);
  }
  noSmooth();
  buildBuffers();
  resetWorld();
  if (CONFIG.showHud) createHud();
}

function draw() {
  if (width !== builtWidth || height !== builtHeight) {
    buildBuffers();
    resetWorld();
  }
  const dt = Math.min(deltaTime / 1000, 0.05) || 0.016;
  frameIndex++;

  updateVisitor(dt);
  updateState(dt);
  simTime += dt * mix(0.8, 1.35, state.chaos);
  updateCells(dt);
  updateWall(dt);
  regulatePopulation(dt);

  packCells();
  packWall();
  renderField();
  presentField();

  if (frameCount % 6 === 0) updateHud();
}

function buildBuffers() {
  minDimension = Math.min(width, height);
  pixelSize = Math.max(2, Math.round(minDimension / CONFIG.look.gridTarget));
  gridWidth = Math.ceil(width / pixelSize);
  gridHeight = Math.ceil(height / pixelSize);
  fieldWidth = gridWidth * pixelSize;
  fieldHeight = gridHeight * pixelSize;

  for (let i = 0; i < 2; i++) {
    if (frameBuffers[i]) frameBuffers[i].remove();
    frameBuffers[i] = createGraphics(gridWidth, gridHeight, WEBGL);
    frameBuffers[i].pixelDensity(1);
    frameBuffers[i].noStroke();
    frameShaders[i] = frameBuffers[i].createShader(VERTEX_SHADER, FRAGMENT_SHADER);
  }

  if (wallTexture) wallTexture.remove();
  wallTexture = createGraphics(WALL_NODES, 1);
  wallTexture.pixelDensity(1);

  lastBufferIndex = -1;
  builtWidth = width;
  builtHeight = height;
}

function resetWorld() {
  randomSeed(CONFIG.seed);
  noiseSeed(CONFIG.seed);
  cells = [];
  wall = [];

  state.proximity = CONFIG.idle.proximity;
  state.chaos = CONFIG.idle.chaos;
  state.presence = 0;
  state.baseRadius = radiusFor(state.proximity);
  state.targetPopulation = populationFor(state.baseRadius);

  const startCount = Math.round(state.targetPopulation);
  for (let i = 0; i < startCount; i++) {
    const x = random(-fieldWidth * 0.4, fieldWidth * 0.4);
    const y = random(-fieldHeight * 0.42, fieldHeight * 0.42);
    const cell = makeCell(x, y, state.baseRadius);
    cell.ink = random() < 0.35 ? random(0.5, 1) : 0;
    cells.push(cell);
  }
  for (let i = 0; i < 80; i++) separateCells(1.0);

  for (let i = 0; i < WALL_NODES; i++) {
    const hasTissue = random() < 0.12;
    const mass = hasTissue ? Math.pow(state.baseRadius * CONFIG.wall.startTissue * random(0.5, 1.3), 2) : 0;
    wall.push({ mass, cooldown: random(2, 6) });
  }

  eventBudget = 0;
  churnTimer = 5;
}

function readTracker() {
  const T = CONFIG.tracking;
  const lib = typeof poster !== 'undefined' ? poster : null;
  let nx = NaN;
  let ny = NaN;
  let source = '';

  if (lib && lib.posNormal) {
    nx = Number(lib.posNormal.x);
    ny = Number(lib.posNormal.y);
    source = 'poster.posNormal';
  }
  if ((!isFinite(nx) || !isFinite(ny)) && lib && lib.position) {
    nx = Number(lib.position.x) / width;
    ny = Number(lib.position.y) / height;
    source = 'poster.position';
  }

  if (source) {
    const inRange = (v) => v >= -T.validMargin && v <= 1 + T.validMargin;
    let ok = isFinite(nx) && isFinite(ny) && inRange(nx) && inRange(ny);
    if (ok && T.zeroIsLost && nx === 0 && ny === 0) ok = false;
    visitor.source = ok ? source : `${source} (lost)`;
    return { nx: ok ? nx : visitor.rawX, ny: ok ? ny : visitor.rawY, ok, fromPoster: true };
  }

  const mouseInside = mouseSeen && mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  visitor.source = 'mouse (no poster library)';
  return { nx: mouseX / width, ny: mouseY / height, ok: mouseInside, fromPoster: false };
}

function toRoomSpace(nx, ny) {
  const M = CONFIG.mapping;
  let x = clamp01((nx - M.roomRangeX[0]) / (M.roomRangeX[1] - M.roomRangeX[0]));
  const y = clamp01((ny - M.roomRangeY[0]) / (M.roomRangeY[1] - M.roomRangeY[0]));
  if (M.flipX) x = 1 - x;
  return { x, near: M.nearIsY0 ? 1 - y : y };
}

function updateVisitor(dt) {
  const now = millis() / 1000;
  const reading = readTracker();
  if (reading.ok) {
    visitor.rawX = reading.nx;
    visitor.rawY = reading.ny;
  }
  const room = toRoomSpace(reading.nx, reading.ny);

  updatePresence(reading.ok, room, now, dt);
  if (!visitor.detected) return;

  updateMotion(room, dt);
  updateTargets(reading.fromPoster);
}

function updatePresence(ok, room, now, dt) {
  const T = CONFIG.tracking;

  if (ok) {
    const distanceMoved = Math.hypot(room.x - visitor.roomX, room.near - visitor.roomNear);
    const jumped = visitor.detected && distanceMoved > T.jumpDistance;
    if (!visitor.detected || jumped) snapVisitor(room, now);
    else if (distanceMoved / dt > T.stillnessSpeed) visitor.lastMoveTime = now;
    visitor.detected = true;
    visitor.seenFor += dt;
  } else {
    visitor.detected = false;
    visitor.seenFor = 0;
  }

  visitor.roomX = room.x;
  visitor.roomNear = room.near;

  const recentlyMoved = now - visitor.lastMoveTime < T.leaveAfterSeconds;
  visitor.present = visitor.detected && recentlyMoved && visitor.seenFor > T.enterAfterSeconds;
}

function snapVisitor(room, now) {
  visitor.filterX.reset(room.x);
  visitor.filterNear.reset(room.near);
  visitor.x = room.x;
  visitor.near = room.near;
  visitor.vx = 0;
  visitor.vy = 0;
  visitor.prevVx = 0;
  visitor.prevVy = 0;
  visitor.lastMoveTime = now;
  visitor.snapped = true;
}

function updateMotion(room, dt) {
  const T = CONFIG.tracking;
  const prevX = visitor.x;
  const prevNear = visitor.near;

  visitor.x = visitor.filterX.filter(room.x, dt);
  visitor.near = visitor.filterNear.filter(room.near, dt);

  const vx = (visitor.x - prevX) / dt;
  const vy = (visitor.near - prevNear) / dt;
  visitor.vx += (vx - visitor.vx) * Math.min(1, dt * 12);
  visitor.vy += (vy - visitor.vy) * Math.min(1, dt * 12);

  const acceleration = Math.hypot(visitor.vx - visitor.prevVx, visitor.vy - visitor.prevVy) / dt;
  visitor.prevVx = visitor.vx;
  visitor.prevVy = visitor.vy;

  const erraticTarget = smoothStep(T.erraticAccelerationLow, T.erraticAccelerationHigh, acceleration);
  const erraticRate = erraticTarget > state.erratic ? T.erraticAttack : T.erraticDecay;
  state.erratic = approach(state.erratic, erraticTarget, erraticRate, dt);
  if (acceleration > T.erraticAccelerationHigh * 0.8) state.jolt = 1;

  const speed = Math.hypot(visitor.vx, visitor.vy);
  state.energy = approach(state.energy, clamp01(speed / T.fullEnergySpeed), 3, dt);

  if (Math.abs(visitor.vx) > 0.15) {
    state.gyreDirection = approach(state.gyreDirection, Math.sign(visitor.vx), 0.5, dt);
  }
}

function updateTargets(fromPoster) {
  const M = CONFIG.mapping;
  const T = CONFIG.tracking;

  const usePosterDepth = M.usePosterDepth && fromPoster && typeof poster.depth === 'number';
  visitor.proximityTarget = usePosterDepth
    ? clamp01(poster.depth)
    : smoothStep(M.observationEdge, M.invasionEdge, visitor.near);

  const side = (visitor.x - 0.5) * 2;
  const sideBias = 0.5 + 0.5 * (smoothStep(M.sideDeadZone, 1, side) - smoothStep(M.sideDeadZone, 1, -side));
  visitor.chaosTarget = clamp01(sideBias + T.erraticToChaos * (state.erratic - T.erraticNeutral));
}

function updateState(dt) {
  const T = CONFIG.tracking;

  const presenceRate = visitor.present ? T.presenceFadeIn : T.presenceFadeOut;
  state.presence = approach(state.presence, visitor.present ? 1 : 0, presenceRate, dt);
  state.jolt = Math.max(0, state.jolt - dt * 3);
  if (!visitor.present) {
    state.energy = approach(state.energy, 0, 1, dt);
    state.erratic = approach(state.erratic, 0, 0.5, dt);
  }

  const idle = idleTargets();
  const proximityTarget = mix(idle.proximity, visitor.proximityTarget, state.presence);
  const chaosTarget = mix(idle.chaos, visitor.chaosTarget, state.presence);
  state.proximity = approach(state.proximity, proximityTarget, T.proximityRate, dt);
  state.chaos = approach(state.chaos, chaosTarget, T.chaosRate, dt);

  state.baseRadius = radiusFor(state.proximity);
  state.targetPopulation = populationFor(state.baseRadius);

  updateIntruder(dt);
}

function idleTargets() {
  const I = CONFIG.idle;
  const phase = simTime / I.periodSeconds * TWO_PI;
  const wander = (noise(simTime / I.periodSeconds * 3, 77) - 0.5) * 2;
  return {
    proximity: I.proximity + I.proximityBreath * (0.5 + 0.5 * Math.sin(phase * 1.7)),
    chaos: clamp01(I.chaos + I.chaosWander * wander)
  };
}

function updateIntruder(dt) {
  const C = CONFIG.intruder;
  const intruder = state.intruder;
  const x = (visitor.x - 0.5) * fieldWidth * C.widthSpan;
  const y = mix(C.farY, C.nearY, state.proximity) * fieldHeight;

  if (visitor.snapped) {
    visitor.snapped = false;
  } else {
    intruder.vx = approach(intruder.vx, (x - intruder.x) / dt, 8, dt);
    intruder.vy = approach(intruder.vy, (y - intruder.y) / dt, 8, dt);
  }

  intruder.x = x;
  intruder.y = y;
  intruder.radius = minDimension * mix(C.radiusFar, C.radiusNear, state.proximity);
}

function radiusFor(proximity) {
  const C = CONFIG.cells;
  return minDimension * C.radiusFar * Math.pow(C.radiusNear / C.radiusFar, proximity);
}

function populationFor(radius) {
  const C = CONFIG.cells;
  const count = C.coverage * fieldWidth * fieldHeight / (Math.PI * radius * radius);
  return Math.max(C.minCount, Math.min(C.maxCount, count));
}

function makeCell(x, y, radius) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    radius,
    sizeFactor: 1 + random(-1, 1) * CONFIG.cells.sizeVariation,
    ink: 0,
    nucleusStyle: random() < 0.3 ? 1 : 0,
    nucleusPhase: random(TWO_PI),
    nucleusSpin: random(0.6, 1.4) * (random() < 0.5 ? -1 : 1),
    angle: random(TWO_PI),
    stretch: 0,
    noiseOffset: random(1000),
    status: CELL_LIVE,
    partner: null,
    wallNode: -1,
    contactTime: 0,
    age: 0,
    neighbourVx: 0,
    neighbourVy: 0,
    neighbourCount: 0
  };
}

function liveCount() {
  let count = 0;
  for (const cell of cells) if (cell.status === CELL_LIVE) count++;
  return count;
}

function flowParameters() {
  const F = CONFIG.flow;
  const chaos = state.chaos;
  const unit = minDimension;
  const halfWidth = fieldWidth * 0.5;
  const halfHeight = fieldHeight * 0.5;
  return {
    chaos,
    harmony: 1 - chaos,
    unit,
    halfWidth,
    halfHeight,
    frequency: mix(F.frequencyHarmony, F.frequencyChaos, chaos) / unit,
    time: simTime * mix(F.timeScaleHarmony, F.timeScaleChaos, chaos),
    speed: unit * mix(F.speedHarmony, F.speedChaos, chaos) * (1 + state.energy * F.energyBoost),
    coupling: mix(F.couplingHarmony, F.couplingChaos, chaos),
    gyre: unit * F.gyreSpeed * (1 - chaos) * state.gyreDirection / halfHeight,
    maxSpeed: unit * mix(F.maxSpeedHarmony, F.maxSpeedChaos, chaos)
  };
}

function updateCells(dt) {
  const flow = flowParameters();
  accumulateNeighbourVelocity(flow.harmony);

  for (let i = cells.length - 1; i >= 0; i--) {
    const cell = cells[i];
    cell.age += dt;
    cell.nucleusPhase += dt * cell.nucleusSpin * mix(0.18, 1.1, flow.chaos);

    if (cell.status === CELL_FUSING) {
      if (drainIntoPartner(cell, dt)) cells.splice(i, 1);
      continue;
    }
    if (cell.status === CELL_ABSORBING) {
      if (drainIntoWall(cell, dt)) cells.splice(i, 1);
      continue;
    }
    updateLiveCell(cell, flow, dt);
  }

  separateCells(0.5);
}

function accumulateNeighbourVelocity(harmony) {
  for (const cell of cells) {
    cell.neighbourVx = 0;
    cell.neighbourVy = 0;
    cell.neighbourCount = 0;
  }
  if (harmony <= 0.05) return;

  for (let i = 0; i < cells.length; i++) {
    const a = cells[i];
    if (a.status !== CELL_LIVE) continue;
    for (let j = i + 1; j < cells.length; j++) {
      const b = cells[j];
      if (b.status !== CELL_LIVE) continue;
      const range = (a.radius + b.radius) * 2.2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx * dx + dy * dy >= range * range) continue;
      a.neighbourVx += b.vx;
      a.neighbourVy += b.vy;
      a.neighbourCount++;
      b.neighbourVx += a.vx;
      b.neighbourVy += a.vy;
      b.neighbourCount++;
    }
  }
}

function drainIntoPartner(cell, dt) {
  const partner = cell.partner;
  if (!partner || !cells.includes(partner)) {
    cell.status = CELL_LIVE;
    return false;
  }
  cell.x += (partner.x - cell.x) * Math.min(1, dt * 3);
  cell.y += (partner.y - cell.y) * Math.min(1, dt * 3);
  const area = cell.radius * cell.radius * Math.min(1, dt * 2.2);
  cell.radius = Math.sqrt(Math.max(0, cell.radius * cell.radius - area));
  partner.radius = Math.sqrt(partner.radius * partner.radius + area);
  partner.ink = Math.max(partner.ink, cell.ink * 0.9);
  return cell.radius < 1.5;
}

function drainIntoWall(cell, dt) {
  const node = wall[cell.wallNode];
  const anchor = nodePosition(cell.wallNode);
  cell.x += (anchor.x + anchor.nx * cell.radius * 0.3 - cell.x) * Math.min(1, dt * 2.2);
  cell.y += (anchor.y + anchor.ny * cell.radius * 0.3 - cell.y) * Math.min(1, dt * 2.2);
  const area = cell.radius * cell.radius * Math.min(1, dt * CONFIG.wall.absorbRate);
  cell.radius = Math.sqrt(Math.max(0, cell.radius * cell.radius - area));
  node.mass += area;
  if (cell.radius >= 1.5) return false;
  node.mass += cell.radius * cell.radius;
  return true;
}

function updateLiveCell(cell, flow, dt) {
  cell.radius = approach(cell.radius, state.baseRadius * cell.sizeFactor, CONFIG.cells.growRate, dt);
  cell.ink = Math.max(0, cell.ink - CONFIG.cells.inkDecay * dt);

  applyFlow(cell, flow, dt);
  applyChaosKick(cell, flow, dt);
  applyIntruderForce(cell, flow, dt);
  const speed = integrate(cell, flow.maxSpeed, dt);
  updateShape(cell, speed, flow, dt);
  applyBoundary(cell, flow.chaos, dt);
}

function applyFlow(cell, flow, dt) {
  const e = CURL_EPSILON;
  const nx = cell.x * flow.frequency;
  const ny = cell.y * flow.frequency;
  const t = flow.time;

  let fx = (noise(nx, ny + e, t) - noise(nx, ny - e, t)) / (2 * e) * flow.speed;
  let fy = -(noise(nx + e, ny, t) - noise(nx - e, ny, t)) / (2 * e) * flow.speed;
  fx += -(flow.halfWidth / flow.halfHeight) * cell.y * flow.gyre;
  fy += (flow.halfHeight / flow.halfWidth) * cell.x * flow.gyre;

  cell.vx = approach(cell.vx, fx, flow.coupling, dt);
  cell.vy = approach(cell.vy, fy, flow.coupling, dt);

  if (cell.neighbourCount > 0) {
    const alignment = CONFIG.flow.alignment * flow.harmony;
    cell.vx = approach(cell.vx, cell.neighbourVx / cell.neighbourCount, alignment, dt);
    cell.vy = approach(cell.vy, cell.neighbourVy / cell.neighbourCount, alignment, dt);
  }
}

function applyChaosKick(cell, flow, dt) {
  const C = CONFIG.chaos;
  if (random() >= C.kickRate * flow.chaos * flow.chaos * dt) return;
  const angle = random(TWO_PI);
  const strength = flow.unit * C.kickStrength * (0.3 + Math.pow(random(), 3) * 1.7);
  cell.vx += Math.cos(angle) * strength;
  cell.vy += Math.sin(angle) * strength;
}

function applyIntruderForce(cell, flow, dt) {
  if (state.presence <= 0.01) return;

  const C = CONFIG.intruder;
  const intruder = state.intruder;
  const presence = state.presence;
  const dx = cell.x - intruder.x;
  const dy = cell.y - intruder.y;
  const dist = Math.hypot(dx, dy) || 1;
  const reach = intruder.radius + cell.radius;

  if (dist >= reach) {
    cell.vx += (intruder.x - cell.x) / fieldWidth * flow.unit * C.follow * flow.harmony * presence * dt;
    return;
  }

  const falloff = 1 - dist / reach;
  const push = flow.unit * C.push * falloff * falloff * (0.45 + flow.chaos) * presence;
  const swirlSide = dx < 0 ? -1 : 1;
  const swirl = flow.unit * C.swirl * falloff * flow.harmony * presence * swirlSide;
  const wakeX = intruder.vx * C.wake * falloff * presence;
  const wakeY = intruder.vy * C.wake * falloff * presence;

  cell.vx += (dx / dist * push - dy / dist * swirl + wakeX) * dt;
  cell.vy += (dy / dist * push + dx / dist * swirl + wakeY) * dt;
  cell.ink = Math.min(1, cell.ink + C.stain * falloff * state.proximity * presence * dt);
}

function integrate(cell, maxSpeed, dt) {
  const speed = Math.hypot(cell.vx, cell.vy);
  if (speed > maxSpeed) {
    cell.vx *= maxSpeed / speed;
    cell.vy *= maxSpeed / speed;
  }
  cell.x += cell.vx * dt;
  cell.y += cell.vy * dt;
  return speed;
}

function updateShape(cell, speed, flow, dt) {
  const pulse = flow.chaos * 0.35 * (noise(cell.noiseOffset, simTime * 1.4) - 0.5) * 2;
  const stretchTarget = Math.min(0.75, speed / (flow.unit * 0.45)) * CONFIG.cells.stretch + pulse;
  cell.stretch = approach(cell.stretch, Math.max(-0.3, stretchTarget), 4, dt);

  if (speed <= flow.unit * 0.01) return;
  let turn = Math.atan2(cell.vy, cell.vx) - cell.angle;
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  cell.angle += turn * Math.min(1, dt * 3);
}

function applyBoundary(cell, chaos, dt) {
  const W = CONFIG.wall;
  const margin = cell.radius * W.keepOutRadii;
  const halfWidth = fieldWidth / 2;
  const halfHeight = fieldHeight / 2;

  if (cell.x < -halfWidth + margin) cell.x += (-halfWidth + margin - cell.x) * 0.25;
  else if (cell.x > halfWidth - margin) cell.x -= (cell.x - (halfWidth - margin)) * 0.25;
  if (cell.y < -halfHeight + margin) cell.y += (-halfHeight + margin - cell.y) * 0.25;
  else if (cell.y > halfHeight - margin) cell.y -= (cell.y - (halfHeight - margin)) * 0.25;

  const edgeDistance = Math.min(cell.x + halfWidth, halfWidth - cell.x, cell.y + halfHeight, halfHeight - cell.y);
  if (edgeDistance < cell.radius * W.contactRatio) cell.contactTime += dt;
  else cell.contactTime = Math.max(0, cell.contactTime - dt * 2);

  const absorbAfter = mix(W.absorbSecondsHarmony, W.absorbSecondsChaos, chaos);
  if (cell.contactTime > absorbAfter && cell.age > 3 && liveCount() > CONFIG.cells.minCount) {
    cell.status = CELL_ABSORBING;
    cell.wallNode = nearestNode(cell.x, cell.y);
  }
}

function separateCells(strength) {
  const gap = CONFIG.cells.restGap;
  for (let i = 0; i < cells.length; i++) {
    const a = cells[i];
    if (a.status !== CELL_LIVE) continue;
    for (let j = i + 1; j < cells.length; j++) {
      const b = cells[j];
      if (b.status !== CELL_LIVE) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const rest = (a.radius + b.radius) * gap;
      const distSq = dx * dx + dy * dy;
      if (distSq >= rest * rest) continue;

      const dist = Math.sqrt(distSq) || 0.01;
      const overlap = (rest - dist) * strength;
      const nx = dx / dist;
      const ny = dy / dist;
      const weightA = b.radius * b.radius / (a.radius * a.radius + b.radius * b.radius);
      a.x -= nx * overlap * weightA;
      a.y -= ny * overlap * weightA;
      b.x += nx * overlap * (1 - weightA);
      b.y += ny * overlap * (1 - weightA);
    }
  }
}

function regulatePopulation(dt) {
  const C = CONFIG.cells;
  const live = liveCount();
  const low = state.targetPopulation * (1 - C.hysteresis);
  const high = state.targetPopulation * (1 + C.hysteresis);

  if (live < low && cells.length < C.maxCount) {
    eventBudget += dt * C.divideRate * live;
    while (eventBudget >= 1 && cells.length < C.maxCount) {
      eventBudget -= 1;
      if (!divideCell()) break;
    }
  } else if (live > high && live > C.minCount) {
    eventBudget += dt * C.fuseRate * live;
    while (eventBudget >= 1) {
      eventBudget -= 1;
      if (!fuseCells()) break;
    }
  } else {
    eventBudget = Math.min(eventBudget, 0.5);
    churnTimer -= dt;
    if (churnTimer <= 0) {
      churnTimer = mix(C.churnSecondsHarmony, C.churnSecondsChaos, state.chaos) * random(0.7, 1.3);
      if (live > C.minCount) fuseCells();
    }
  }
}

function divideCell() {
  let parent = null;
  let bestScore = -1;
  for (const cell of cells) {
    if (cell.status !== CELL_LIVE || cell.age < 1.2) continue;
    const score = cell.radius * random(0.85, 1.15);
    if (score > bestScore) {
      bestScore = score;
      parent = cell;
    }
  }
  if (!parent) return false;

  const chaos = state.chaos;
  const asymmetry = CONFIG.chaos.divisionAsymmetry * 0.4;
  const angle = mix(parent.angle + HALF_PI, random(TWO_PI), chaos);
  const share = mix(0.5, random(0.5 - asymmetry, 0.5 + asymmetry), chaos);
  const area = parent.radius * parent.radius;
  const parentRadius = Math.sqrt(area * share);
  const daughterRadius = Math.sqrt(area * (1 - share));
  const ox = Math.cos(angle);
  const oy = Math.sin(angle);

  const daughter = makeCell(parent.x + ox * daughterRadius * 0.5, parent.y + oy * daughterRadius * 0.5, daughterRadius);
  parent.x -= ox * parentRadius * 0.5;
  parent.y -= oy * parentRadius * 0.5;
  parent.radius = parentRadius;

  daughter.nucleusStyle = random() < CONFIG.cells.mutationChance ? 1 - parent.nucleusStyle : parent.nucleusStyle;
  daughter.ink = parent.ink;
  daughter.angle = parent.angle;
  daughter.sizeFactor = parent.sizeFactor * random(0.9, 1.1);

  const kick = minDimension * 0.12;
  parent.vx -= ox * kick;
  parent.vy -= oy * kick;
  daughter.vx = parent.vx + ox * kick * 2;
  daughter.vy = parent.vy + oy * kick * 2;
  parent.age = 0;
  daughter.age = 0;

  cells.push(daughter);
  return true;
}

function fuseCells() {
  let first = null;
  let second = null;
  let bestGap = 1e9;
  for (let i = 0; i < cells.length; i++) {
    const a = cells[i];
    if (a.status !== CELL_LIVE || a.age < 1.5) continue;
    for (let j = i + 1; j < cells.length; j++) {
      const b = cells[j];
      if (b.status !== CELL_LIVE || b.age < 1.5) continue;
      const radii = a.radius + b.radius;
      const gap = (Math.hypot(b.x - a.x, b.y - a.y) - radii) / radii + random(0, 0.05);
      if (gap < bestGap) {
        bestGap = gap;
        first = a;
        second = b;
      }
    }
  }
  if (!first || bestGap > 0.6) return false;

  const larger = first.radius >= second.radius ? first : second;
  const smaller = larger === first ? second : first;
  smaller.status = CELL_FUSING;
  smaller.partner = larger;
  larger.age = 0;
  return true;
}

function nodePosition(index) {
  const perimeter = 2 * (fieldWidth + fieldHeight);
  const s = (index + 0.5) * perimeter / WALL_NODES;
  const halfWidth = fieldWidth / 2;
  const halfHeight = fieldHeight / 2;
  if (s < fieldWidth) return { x: -halfWidth + s, y: -halfHeight, nx: 0, ny: -1 };
  if (s < fieldWidth + fieldHeight) return { x: halfWidth, y: -halfHeight + (s - fieldWidth), nx: 1, ny: 0 };
  if (s < 2 * fieldWidth + fieldHeight) return { x: halfWidth - (s - fieldWidth - fieldHeight), y: halfHeight, nx: 0, ny: 1 };
  return { x: -halfWidth, y: halfHeight - (s - 2 * fieldWidth - fieldHeight), nx: -1, ny: 0 };
}

function nearestNode(x, y) {
  const halfWidth = fieldWidth / 2;
  const halfHeight = fieldHeight / 2;
  const perimeter = 2 * (fieldWidth + fieldHeight);
  const toLeft = x + halfWidth;
  const toRight = halfWidth - x;
  const toTop = y + halfHeight;
  const toBottom = halfHeight - y;
  const closest = Math.min(toLeft, toRight, toTop, toBottom);

  let s;
  if (closest === toTop) s = x + halfWidth;
  else if (closest === toRight) s = fieldWidth + (y + halfHeight);
  else if (closest === toBottom) s = fieldWidth + fieldHeight + (halfWidth - x);
  else s = 2 * fieldWidth + fieldHeight + (halfHeight - y);
  return Math.floor(s / perimeter * WALL_NODES) % WALL_NODES;
}

function updateWall(dt) {
  const W = CONFIG.wall;
  const diffusion = Math.min(0.45, mix(W.diffuseHarmony, W.diffuseChaos, state.chaos) * dt);
  const previous = wall.map((node) => node.mass);

  for (let i = 0; i < WALL_NODES; i++) {
    const left = previous[(i + WALL_NODES - 1) % WALL_NODES];
    const right = previous[(i + 1) % WALL_NODES];
    const diffused = previous[i] + diffusion * (left + right - 2 * previous[i]);
    wall[i].mass = Math.max(0, diffused * (1 - W.decay * dt));
    wall[i].cooldown -= dt;
  }

  budFromWall();
}

function budFromWall() {
  const W = CONFIG.wall;
  const C = CONFIG.cells;
  const budRadius = state.baseRadius * W.budSize;
  const budArea = budRadius * budRadius;

  const crowded = liveCount() >= state.targetPopulation * (1 + 2 * C.hysteresis);
  if (crowded || cells.length >= C.maxCount) return;

  for (let i = 0; i < WALL_NODES; i++) {
    const node = wall[i];
    if (node.mass < budArea * W.budThreshold || node.cooldown > 0) continue;

    const anchor = nodePosition(i);
    const radius = Math.sqrt(budArea);
    const bud = makeCell(anchor.x - anchor.nx * radius * 1.4, anchor.y - anchor.ny * radius * 1.4, radius);
    bud.vx = -anchor.nx * minDimension * 0.25;
    bud.vy = -anchor.ny * minDimension * 0.25;
    bud.ink = 1;
    bud.nucleusStyle = random() < 0.5 + C.mutationChance * 0.5 ? 1 : 0;
    bud.sizeFactor = random(0.8, 1.2);

    node.mass -= budArea;
    node.cooldown = mix(W.budCooldownSeconds, W.budCooldownSeconds * 0.4, state.chaos);
    cells.push(bud);
    return;
  }
}

function packCells() {
  let count = 0;
  for (const cell of cells) {
    if (count >= MAX_CELLS) break;
    const o = count * 4;
    cellBodyData[o] = cell.x;
    cellBodyData[o + 1] = cell.y;
    cellBodyData[o + 2] = cell.radius;
    cellBodyData[o + 3] = Math.min(1, cell.ink) + 2 * cell.nucleusStyle;
    cellPoseData[o] = Math.cos(cell.angle);
    cellPoseData[o + 1] = Math.sin(cell.angle);
    cellPoseData[o + 2] = cell.stretch;
    cellPoseData[o + 3] = cell.nucleusPhase;
    count++;
  }
  packedCellCount = count;
}

function packWall() {
  const spacing = 2 * (fieldWidth + fieldHeight) / WALL_NODES;
  const maxThickness = minDimension * CONFIG.wall.maxThickness;

  wallTexture.loadPixels();
  for (let i = 0; i < WALL_NODES; i++) {
    const thickness = Math.min(maxThickness, CONFIG.wall.thicknessScale * Math.PI * wall[i].mass / spacing);
    const value = Math.round(thickness / maxThickness * 255);
    const o = i * 4;
    wallTexture.pixels[o] = value;
    wallTexture.pixels[o + 1] = value;
    wallTexture.pixels[o + 2] = value;
    wallTexture.pixels[o + 3] = 255;
  }
  wallTexture.updatePixels();
}

function renderField() {
  const L = CONFIG.look;
  const C = CONFIG.intruder;
  const proximity = state.proximity;
  const chaos = state.chaos;
  const baseRadius = state.baseRadius;
  const intruder = state.intruder;

  const writeIndex = lastBufferIndex < 0 ? 0 : 1 - lastBufferIndex;
  const readIndex = lastBufferIndex < 0 ? 1 : lastBufferIndex;
  const buffer = frameBuffers[writeIndex];
  const program = frameShaders[writeIndex];

  const trailKeep = L.trails ? mix(L.trailHarmony, L.trailChaos, chaos) * mix(0.6, 1, state.presence) : 0;
  const blockGlitch = L.trails ? L.blockGlitch * state.jolt * chaos * (1 - 0.7 * proximity) * state.presence : 0;

  const uniforms = {
    uPreviousFrame: frameBuffers[readIndex],
    uCellBody: cellBodyData,
    uCellPose: cellPoseData,
    uCellCount: packedCellCount,
    uWallThickness: wallTexture,
    uWallMaxThickness: minDimension * CONFIG.wall.maxThickness,
    uGridSize: [gridWidth, gridHeight],
    uCanvasSize: [fieldWidth, fieldHeight],
    uPixelSize: pixelSize,
    uTime: simTime,
    uFrameIndex: frameIndex,
    uPaperWhite: L.paperWhite ? 1 : 0,
    uChaos: chaos,
    uDarkfield: state.presence * smoothStep(C.darkfieldStart, 1, proximity) * C.darkfieldStrength,
    uIntruder: [intruder.x, intruder.y, intruder.radius, state.presence * proximity],
    uLineWidth: pixelSize * mix(L.lineWidthFar, L.lineWidthNear, proximity),
    uThicken: C.thicken,
    uCellBlend: baseRadius * L.smoothJoin,
    uWallBlend: baseRadius * 0.35,
    uWarpAmount: minDimension * mix(L.warpFar, L.warpNear, proximity) * (1 + chaos * 0.8),
    uWarpFrequency: mix(5.0, 1.6, proximity) * (1 + chaos * 0.6) / minDimension,
    uWobbleAmount: baseRadius * mix(L.wobbleHarmony, L.wobbleChaos, chaos),
    uWobbleFrequency: 1 / (baseRadius * mix(0.9, 0.42, chaos)),
    uFringe: chaos * chaos * L.fringe,
    uInnerMembrane: smoothStep(0.3, 0.9, proximity),
    uGrainThreshold: mix(0.93, 0.79, proximity),
    uTrailKeep: trailKeep,
    uTrailSegment: mix(1, 14, chaos * chaos),
    uTrailAdvect: pixelSize * mix(0.8, 1.6, chaos),
    uTrailStreak: pixelSize * L.streak * chaos * chaos * (0.35 + state.erratic),
    uBlockGlitch: blockGlitch
  };

  buffer.shader(program);
  for (const name in uniforms) program.setUniform(name, uniforms[name]);
  buffer.rect(-gridWidth / 2, -gridHeight / 2, gridWidth, gridHeight);
  lastBufferIndex = writeIndex;
}

function presentField() {
  const source = frameBuffers[Math.max(0, lastBufferIndex)];
  background(CONFIG.look.paperWhite ? 255 : 0);

  const isWebGLCanvas = typeof _renderer !== 'undefined' && _renderer && _renderer.isP3D;
  if (isWebGLCanvas) {
    try {
      _renderer.getTexture(source).setInterpolation(NEAREST, NEAREST);
    } catch (err) {
      console.warn('Could not set nearest-neighbour filtering:', err);
    }
    translate(-width / 2, -height / 2);
  } else {
    drawingContext.imageSmoothingEnabled = false;
  }

  image(source, 0, 0, gridWidth * pixelSize, gridHeight * pixelSize);
}

function createHud() {
  const paperWhite = CONFIG.look.paperWhite;
  hudElement = createDiv('');
  hudElement.style('position', 'fixed');
  hudElement.style('left', '8px');
  hudElement.style('top', '8px');
  hudElement.style('pointer-events', 'none');
  hudElement.style('white-space', 'pre');
  hudElement.style('padding', '4px 6px');
  hudElement.style('color', paperWhite ? '#fff' : '#000');
  hudElement.style('background', paperWhite ? '#000' : '#fff');
}

function updateHud() {
  if (!hudElement) return;
  const viewportUnit = typeof poster !== 'undefined' && poster.vw ? poster.vw : width / 100;
  hudElement.style('font', `${Math.max(11, Math.round(viewportUnit * 1.6))}px/1.35 monospace`);
  hudElement.html([
    visitor.present ? 'visitor' : 'idle',
    `source ${visitor.source}`,
    `posNormal ${nf(visitor.rawX, 1, 3)}  ${nf(visitor.rawY, 1, 3)}`,
    `near ${nf(visitor.roomNear, 1, 2)}  prox ${nf(state.proximity, 1, 2)}  chaos ${nf(state.chaos, 1, 2)}`,
    `cells ${liveCount()}  fps ${nf(frameRate(), 2, 0)}`
  ].join('\n'));
}

function mouseMoved() {
  mouseSeen = true;
}

function mouseDragged() {
  mouseSeen = true;
}