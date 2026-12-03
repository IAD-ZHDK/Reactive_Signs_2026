// Reactive Signs 2026
// Interactive Forest Poster – Grayscale

// Global variables
let img;
let particles = [];
let cellSize = 6;

let trackedX = 0.5;
let trackedY = 1;

let reverseY = false;
let previousWidth = 0;
let previousHeight = 0;

let imageReady = false;

// Setup
async function setup() {
  createPosterCanvas();
  noStroke();

  // Load image (p5.js 1.x and 2.x)
  try {
    if (typeof p5.VERSION === "string" &&
        p5.VERSION.startsWith("1.")) {

      loadImage("forest.jpg", function (loadedImage) {
        img = loadedImage;
        createParticles();
        imageReady = true;
      }, function (error) {
        console.error("Image loading failed:", error);
      });

    } else {
      img = await loadImage("forest.jpg");
      createParticles();
      imageReady = true;
    }
  } catch (error) {
    console.error("Image loading failed:", error);
  }
}

// Create particle grid
function createParticles() {
  particles = [];

  // Scale image proportionally
  let scaleFactor = max(
    width / img.width,
    height / img.height
  );

  let imageWidth = img.width * scaleFactor;
  let imageHeight = img.height * scaleFactor;

  // Center image
  let offsetX = (width - imageWidth) / 2;
  let offsetY = (height - imageHeight) / 2;

  img.loadPixels();

  // Nested loops
  for (let y = cellSize / 2; y < height; y += cellSize) {
    for (let x = cellSize / 2; x < width; x += cellSize) {

      let imageX = constrain(
        floor((x - offsetX) / scaleFactor),
        0, img.width - 1
      );

      let imageY = constrain(
        floor((y - offsetY) / scaleFactor),
        0, img.height - 1
      );

      // Read pixel color
      let pixelColor = img.get(imageX, imageY);

      // Convert RGB to grayscale
      let gray =
        pixelColor[0] * 0.299 +
        pixelColor[1] * 0.587 +
        pixelColor[2] * 0.114;

      // Store particle
      particles.push({
        x: x,
        y: y,
        originX: x,
        originY: y,
        diameter: cellSize * 0.85,
        col: gray
      });
    }
  }

  previousWidth = width;
  previousHeight = height;
}

// Draw
function draw() {
  background(0);

  // Wait until image is loaded
  if (!imageReady) {
    return;
  }

  // Rebuild grid when canvas changes size
  if (
    width !== previousWidth ||
    height !== previousHeight
  ) {
    createParticles();
  }

  // Mouse fallback
  let targetTrackedX = constrain(mouseX / width, 0, 1);
  let targetTrackedY = constrain(mouseY / height, 0, 1);

  // Read camera tracking data when available
  if (
    typeof poster !== "undefined" &&
    poster.posNormal &&
    Number.isFinite(poster.posNormal.x) &&
    Number.isFinite(poster.posNormal.y)
  ) {
    targetTrackedX = constrain(
      poster.posNormal.x, 0, 1
    );

    targetTrackedY = constrain(
      poster.posNormal.y, 0, 1
    );
  }

  // Smooth tracking movement
  trackedX = lerp(trackedX, targetTrackedX, 0.08);
  trackedY = lerp(trackedY, targetTrackedY, 0.08);

  // Interaction position
  let interactionX = trackedX * width;
  let interactionY = height / 2;

  // Distance from poster
  let proximity = 1 - trackedY;

  if (reverseY) {
    proximity = trackedY;
  }

  // Dynamic interaction radius
  let interactionRadius = map(
    proximity, 0, 1,
    width * 0.15,
    width * 0.85
  );

  // Dynamic displacement force
  let maxForce = map(
    proximity, 0, 1,
    0, width * 0.4
  );

  // Draw particles
  for (let p of particles) {

    let d = dist(
      interactionX,
      interactionY,
      p.originX,
      p.originY
    );

    let targetX = p.originX;
    let targetY = p.originY;
    let targetDiameter = cellSize * 0.85;

    // Interaction
    if (d < interactionRadius) {

      let angle = atan2(
        p.originY - interactionY,
        p.originX - interactionX
      );

      let force = map(
        d, 0, interactionRadius,
        maxForce, 0
      );

      // Displace particles
      targetX += cos(angle) * force;
      targetY += sin(angle) * force;

      // Increase particle size
      targetDiameter += map(
        d, 0, interactionRadius,
        cellSize * 2 * proximity, 0
      );
    }

    // Smooth particle movement
    p.x = lerp(p.x, targetX, 0.08);
    p.y = lerp(p.y, targetY, 0.08);

    // Smooth particle scaling
    p.diameter = lerp(
      p.diameter,
      targetDiameter,
      0.08
    );

    // Draw grayscale particle
    fill(p.col);
    circle(p.x, p.y, p.diameter);
  }
}