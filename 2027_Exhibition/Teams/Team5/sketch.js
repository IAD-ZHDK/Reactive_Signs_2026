
function updateTracking(dt) {
  // ==========================================
  // REACTIVE SIGNS 2026 — POSTER CAMERA TRACKING
  // ==========================================

  // Tracking-Daten direkt aus der Poster-Bibliothek
  const rawX = constrain(poster.position.x / Math.max(1, width), 0, 1);
  const rawY = constrain(poster.position.y / Math.max(1, height), 0, 1);

  // ==========================================
  // NORMALISIERTE TRACKING-KOORDINATEN
  // ==========================================

  // X- und Y-Achse invertiert
  const targetX = dead(
    constrain((1 - rawX) * 2 - 1, -1, 1),
    DEAD_X
  );

  const targetY = dead(
    constrain((1 - rawY) * 2 - 1, -1, 1) * FORWARD_SIGN,
    DEAD_Y
  );

  // ==========================================
  // TRACKING-GLÄTTUNG
  // ==========================================

  smoothX = follow(smoothX, targetX, dt, 0.28);
  smoothY = follow(smoothY, targetY, dt, SMOOTH_Y);

  // ==========================================
  // POSTER-TRACKING ZONEN
  // ==========================================

  const z = evaluatePointerZone(
    rawX * width,
    rawY * height
  );

  const directional = z.zone === "directional";
  const dir = z.direction;
  const targetDepth = constrain(z.depth, 0, 1);

  // ==========================================
  // RICHTUNGSABHÄNGIGE EFFEKTE
  // ==========================================

  const sideZone = directional &&
    (dir === "left" || dir === "right");

  const targetDissolve = sideZone
    ? 0.75 + 0.25 * z.intensity
    : 0;

  const targetGrow =
    directional && dir === "bottom"
      ? z.intensity
      : 0;

  const targetFall =
    directional && dir === "top"
      ? 1
      : 0;

  const targetLeftMurm =
    directional && dir === "left"
      ? 1
      : 0;

  const targetRight =
    directional && dir === "right"
      ? 1
      : 0;

  // ==========================================
  // EFFEKT-GLÄTTUNG
  // ==========================================

  zoneDissolve = follow(
    zoneDissolve,
    targetDissolve,
    dt,
    SMOOTH_Y
  );

  zoneGrow = follow(
    zoneGrow,
    targetGrow,
    dt,
    0.6
  );

  zoneFall = follow(
    zoneFall,
    targetFall,
    dt,
    0.6
  );

  zoneLeftDash = follow(
    zoneLeftDash,
    z.leftDash,
    dt,
    0.35
  );

  zoneLeftMurm = follow(
    zoneLeftMurm,
    targetLeftMurm,
    dt,
    0.8
  );

  zoneRight = follow(
    zoneRight,
    targetRight,
    dt,
    0.8
  );

  // ==========================================
  // TIEFENSTEUERUNG
  // ==========================================

  frontDepth = follow(
    frontDepth,
    targetDepth,
    dt,
    DEPTH_SMOOTH * 0.65
  );

  middleDepth = follow(
    middleDepth,
    targetDepth,
    dt,
    DEPTH_SMOOTH * 1.15
  );

  backDepth = follow(
    backDepth,
    targetDepth,
    dt,
    DEPTH_SMOOTH * 1.65
  );

  // ==========================================
  // PARALLAX / BEWEGUNGSSTEUERUNG
  // ==========================================

  frontX = follow(
    frontX,
    targetX,
    dt,
    0.08
  );

  middleX = follow(
    middleX,
    frontX,
    dt,
    0.34
  );

  backX = follow(
    backX,
    middleX,
    dt,
    0.56
  );

  // ==========================================
  // RING-BEWEGUNG / ROTATION
  // ==========================================

  ringTime += dt * RING_SPEED;

  spin +=
    dt *
    RING_SPEED *
    (0.1 + smoothX * 0.5) *
    SPIN_SPEED;
}
