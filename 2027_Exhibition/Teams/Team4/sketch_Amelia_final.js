// Reactive Signs 2026 — write your poster here.
// Amelia's poster variant FINALLY
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

/* function setup() {
  createPosterCanvas();
}

function draw() {
  background(0, 50);

  // Follow the tracked x position across the canvas.
  const x = poster.position.x;

  // Diameter grows and shrinks with the tracked y position.
  const d = map(poster.posNormal.y, 0, 1, poster.vw * 4, poster.vw * 40);

  fill(255);
  noStroke();
  circle(x, height / 2, d);
} */

// ARRAYS [CLASS]
// Each array stores one property of the 24 invisible water drops.
// The same index [i] refers to the same drop in every array.

let startX = [];
let startY = [];
let targetX = [];
let targetY = [];
let radius = [];
let phase = [];
let orbitRadius = [];
let orbitSpeed = [];

// VARIABLES [CLASS]
// Store values that control the interaction and animation.

let num = 24;        // Number of invisible water drops
let merge = 0;       // How strongly the drops merge (0–1)
let scaleAmount = 1; // Growth of the drops
let movement = 0;    // Horizontal movement
let whirl = 0.25;       // Strength of the whirlpool (0–1)

// Grid settings
let columns = 65;    // Number of vertical grid columns
let spacing;         // Distance between grid cells
let shapeScale = 5;  // Size of geometric shapes relative to the grid

// Fluid settings
let fluidSpeed = 0.0028; // Speed of organic movement
let whirlRadius = 220;   // Radius of the whirlpool
let whirlSpeed = 10;    // Rotation speed of the whirlpool

// Edge settings
// Thresholds determine where the liquid becomes visible.

let fieldThreshold = 0.035;
let edgeThreshold = 0.35;


// SETUP [CLASS]
// Runs once at the beginning.

function setup() {

  // Camera framework [GIVEN TEMPLATE]
  // Creates the canvas required by the poster installation.
  createPosterCanvas();

  // Pixel density [NEW]
  // Uses one rendering pixel per logical pixel to improve performance.
  pixelDensity(1);

  noStroke();

  // [CLASS] Draws squares from their center instead of their corner.
  rectMode(CENTER);

  // ARRAYS [CLASS]
  // Six predefined locations where the liquid drops will gather.
  // Multiplying by width and height makes the positions relative
  // to the canvas dimensions.

  let poolX = [
    width * 0.15, width * 0.8,
    width * 0.35, width * 0.85,
    width * 0.1, width * 0.6
  ];

  let poolY = [
    height * 0.15, height * 0.25,
    height * 0.43, height * 0.55,
    height * 0.78, height * 0.9
  ];

  // FOR LOOP + RANDOM + ARRAYS [CLASS]
  // Creates the initial properties of all 24 invisible drops.
  // Each iteration creates the properties of one drop.

  for (let i = 0; i < num; i++) {

    // Random initial positions across the canvas.
    startX[i] = random(40, width - 40);
    startY[i] = random(40, height - 40);

    // MODULO [CLASS]
    // Repeats the numbers 0–5 to distribute 24 drops
    // among the six predefined liquid pools.
    let group = i % poolX.length;

    // Target positions for when the drops merge.
    // Random offsets prevent them from gathering at identical positions.
    targetX[i] = poolX[group] + random(-120, 120);
    targetY[i] = poolY[group] + random(-100, 100);

    // Each drop receives a different initial size.
    radius[i] = random(30, 65);

    // ORBITAL MOVEMENT [NEW COMBINATION]
    // TWO_PI represents a complete rotation (360 degrees).
    // Each drop starts at a different angle, distance and speed.

    phase[i] = random(TWO_PI);
    orbitRadius[i] = random(40, 100);
    orbitSpeed[i] = random(1.5, 3);
  }
}


// DRAW [CLASS]
// Repeats continuously to create the animation.

function draw() {
  background(8);
  noStroke();
  rectMode(CENTER);

  // RESPONSIVE GRID [COMBINATION]
  // Divides the canvas width into 70 equally sized cells.
  // The height determines how many rows are necessary.

  spacing = width / columns;

  // ceil() [NEW / SIMPLE]
  // Rounds a number upwards to ensure enough rows.
  let rows = ceil(height / spacing);

  // Adjusts the geometric shapes to the size of the grid cells.
  // 12 pixels is the spacing of our original design.
  shapeScale = spacing / 12;

  // ANIMATION [CLASS / COMBINATION]
  // frameCount increases by one every frame.
  // Multiplying by a small number creates a slowly increasing time value.
  let time = frameCount * fluidSpeed;


  // CAMERA TRACKING [GIVEN TEMPLATE]
  // Replaces mouseX and mouseY with the viewer's tracked position.

  const trackedX = poster.position.x;

  // constrain() [PRACTICED BEFORE]
  // Prevents the normalized camera value from going outside 0–1.
  // This value controls growth, merging and whirlpool formation.
  let normalizedY = constrain(poster.posNormal.y, 0, 1);


  // HORIZONTAL MOVEMENT [COMBINATION]
  // map() converts the horizontal camera position into a movement value.
  // Left side = negative movement.
  // Right side = positive movement.

  let targetMovement = map(constrain(trackedX, 0, width),
    0, width, -width * 0.35, width * 0.35);

  // lerp() [NEW]
  // Linear interpolation: gradually approaches a target value.
  // 0.035 means moving 3.5% of the remaining distance each frame.
  // This prevents sudden jumps in the interaction.

  movement = lerp(movement, targetMovement, 0.035);


  // GROWTH OF INDIVIDUAL DROPS [COMBINATION]

  // pow() [NEW]
  // Raises the camera value to the power of 2.8.
  // Creates nonlinear growth: slow at first, faster towards the end.
  let growth = pow(normalizedY, 2.8);

  // map() converts the growth value into a size multiplier.
  // Drops range from half their original size to 2.8 times their size.
  let targetScale = map(growth, 0, 1, 0.5, 2.8);

  // Smoothly approaches the desired size.
  scaleAmount = lerp(scaleAmount, targetScale, 0.035);


  // MERGING OF DROPS [COMBINATION]
  // Merging begins at camera value 0.65 and finishes at 0.8.
  // constrain() keeps the merging strength between 0 and 1.
  // lerp() makes the transition gradual.

  let targetMerge = map(normalizedY, 0.5, 0.7, 0, 1); //Tropfen flieesen zusammen bei 45% beginnt, 0.6 vollstä
  merge = lerp(merge, constrain(targetMerge, 0, 1), 0.025);
 

  // TRANSITION INTO WHIRLPOOL [COMBINATION]
  // The whirlpool begins forming after the drops have merged.
  // Its strength increases between camera values 0.8 and 1.

  let targetWhirl = map(normalizedY, 0.7, 0.8, 0, 1); //bestimmen wo der Whirl beginnt (bei 60% anfangen, bei 75% vollständig)
  whirl = lerp(whirl, constrain(targetWhirl, 0, 1), 0.025);


  // WHIRLPOOL CENTER [NEW COMBINATION]
  // sin() and cos() produce smooth, repeating movements.
  // They allow the whirlpool center to move organically on its own.
  // Horizontal camera movement also influences its position.

  let whirlX = width / 2 + movement * 0.5
             + sin(time * 2) * 45 * whirl;

  let whirlY = height * 0.5
             + cos(time * 1.5) * 65 * whirl;


  // ARRAYS [CLASS]
  // Temporary arrays recreated every frame.
  // Store the current positions of the invisible water drops.
  // whiteShapes stores the highlights to draw them last.

  let currentX = [];
  let currentY = [];
  let whiteShapes = [];


  // MOVEMENT OF INDIVIDUAL DROPS
  // The loop calculates a new position for every invisible drop.

  for (let i = 0; i < num; i++) {

    // PERLIN NOISE [NEW]
    // Unlike random(), noise() produces smoothly connected values.
    // This creates organic movement rather than chaotic jumping.
    // Time makes the noise values gradually change.

    let driftX = map(noise(startX[i] * 0.003,
      startY[i] * 0.003, time), 0, 1, -140, 140);

    let driftY = map(noise(startX[i] * 0.003 + 500,
      startY[i] * 0.003, time), 0, 1, -160, 160);

    // The offset of 500 produces different noise for X and Y.


    // ORBITAL MOVEMENT [NEW COMBINATION]
    // Calculates a continuously changing angle for each drop.
    // Different phases and speeds create independent movements.

    let orbitAngle = time * orbitSpeed[i] + phase[i];
    let orbitAmount = lerp(0.7, 1, merge);

    // TRIGONOMETRY [NEW COMBINATION]
    // cos() calculates the horizontal position on a circular path.
    // sin() calculates the vertical position on a circular path.

    let orbitX = cos(orbitAngle) * orbitRadius[i] * orbitAmount;
    let orbitY = sin(orbitAngle) * orbitRadius[i] * orbitAmount;


    // COMBINING MOVEMENTS [COMBINATION]
    // lerp() interpolates between the starting and target positions.
    // Camera movement, noise and orbital movement are added together.
    // This produces the free-flowing movement of the drops.

    let freeX = lerp(startX[i], targetX[i], merge)
              + movement + driftX + orbitX;

    let freeY = lerp(startY[i], targetY[i], merge)
              + driftY + orbitY;


    // WHIRLPOOL ROTATION [NEW]
    // Dividing the index by num - 1 creates a value between 0 and 1.
    // Each drop receives a different position along the spiral.

    let progress = i / (num - 1);

    // Angle determines the position around the spiral.
    // Time rotates the spiral, while noise adds irregularity.

    let angle = progress * TWO_PI * 2.8
              + time * whirlSpeed
              + noise(i * 0.25, time) * 1.2;

    // The radius increases along the spiral.
    // Inner drops have a smaller radius than outer drops.

    let spiralRadius = map(progress, 0, 1, 20, whirlRadius);

    spiralRadius += map(noise(i * 0.3, time * 0.8),
      0, 1, -30, 30);

    // Converts the angle and radius into X and Y coordinates.
    // Multiplying Y by 1.15 slightly stretches the spiral vertically.

    let spiralX = whirlX + cos(angle) * spiralRadius;
    let spiralY = whirlY + sin(angle) * spiralRadius * 1.15;

    // TRANSITION [COMBINATION]
    // Each drop gradually moves from its independent position
    // towards its assigned position in the whirlpool.
    // The result is stored in the current position arrays.

    currentX[i] = lerp(freeX, spiralX, whirl);
    currentY[i] = lerp(freeY, spiralY, whirl);
  }


  // SCALE OF LIQUID DROPS [COMBINATION]
  // Slightly reduces drop sizes during merging and whirlpool formation.
  // Prevents the liquid from becoming excessively large.

  let mergeScale = lerp(1, 0.8, merge);

  let localScale = lerp(scaleAmount * mergeScale,
    scaleAmount * 0.85, whirl);


  // NESTED FOR LOOPS / GRID [CLASS]
  // The outer loop creates the columns.
  // The inner loop creates the rows.
  // Together they visit every individual cell of the grid.

  for (let col = 0; col < columns; col++) {
    for (let row = 0; row < rows; row++) {

      // Converts column and row indexes into pixel coordinates.
      // Adding half the spacing places shapes in the cell center.

      let x = col * spacing + spacing / 2;
      let y = row * spacing + spacing / 2;

      // Liquid influence starts at zero for each grid cell.
      let field = 0;


      // DISTANCE FROM WHIRLPOOL CENTER [NEW COMBINATION]
      // Calculates the horizontal and vertical difference
      // between the grid cell and the whirlpool center.

      let centerDX = x - whirlX;
      let centerDY = y - whirlY;

      // Pythagorean theorem: a² + b² = c².
      // ** 2 means squared.
      // sqrt() calculates the square root.
      // Similar in purpose to dist(), which we practiced before.

      let centerDistance = sqrt(centerDX ** 2 + centerDY ** 2);

      // atan2() [NEW COMBINATION]
      // Calculates the angle of the grid cell relative to the center.
      // Necessary for the rotating spiral distortion.

      let centerAngle = atan2(centerDY, centerDX); //responsible for glitch in whirl, change let armSignal


      // ORGANIC LIQUID DEFORMATION [NEW]
      // Noise creates imaginary, slightly displaced coordinates.
      // The visible grid itself does not move.
      // Only the coordinates used to calculate the liquid change.

      let waveX = x + map(noise(x * 0.006,
        y * 0.006, time), 0, 1, -28, 28);

      let waveY = y + map(noise(x * 0.006 + 500,
        y * 0.006, time), 0, 1, -24, 24);

      // Adds smooth wave movements using sin() and cos().

      waveX += sin(y * 0.02 + time * 3.1) * 8;
      waveY += cos(x * 0.02 + time * 2.6) * 6;


      // WHIRLPOOL DISTORTION [NEW]
      // Grid cells close to the center receive a stronger rotation.
      // Cells further away receive less or no rotation.

      let twist = map(constrain(centerDistance, 0, 300),
        0, 300, 2.2, 0) * whirl;

      // Calculates imaginary rotated coordinates.

      let twistedX = whirlX + cos(centerAngle + twist) * centerDistance;
      let twistedY = whirlY + sin(centerAngle + twist) * centerDistance;

      // Gradually blends the organic wave into the spiral distortion.

      waveX = lerp(waveX, twistedX, whirl * 0.82);
      waveY = lerp(waveY, twistedY, whirl * 0.82);


      // LIQUID FIELD / METABALLS [NEW – ADVANCED]
      // This is the main mechanic behind the liquid appearance.
      // For every grid cell, we check the influence of all 24 drops.
      // Nearby drops have a strong influence.
      // Distant drops have a weak influence.
      // Their influences are added together so that drops can merge.

      for (let i = 0; i < num; i++) {

        // Distance between the imaginary grid position and a drop.

        let dx = waveX - currentX[i];
        let dy = waveY - currentY[i];

        // Current radius of the invisible drop.

        let r = radius[i] * localScale;

        // INVERSE-SQUARE INFLUENCE [NEW – ADVANCED]
        // A larger radius creates a stronger influence.
        // A greater distance creates a weaker influence.
        // Adding 1 prevents division by zero.

        let influence = r ** 2 / (dx * dx + dy * dy + 1);

        // += adds the influence of this drop to the total.
        // Squaring makes the influence decrease faster with distance.

        field += influence ** 2;
      }


      // DARKER WHIRLPOOL CENTER [COMBINATION]
      // Reduces the liquid influence near the center.
      // Creates the impression of a hole in the whirlpool.

      let holeFade = constrain(
        map(centerDistance, 28, 90, 0, 1), 0, 1);

      field = lerp(field, field * holeFade, whirl * 0.92);


      // IF STATEMENT [CLASS]
      // Shapes are only drawn if the liquid influence is strong enough.
      // Otherwise, the grid cell remains empty and black.

      if (field > fieldThreshold) {


        // ANIMATED LIGHT AND SHADOW [NEW COMBINATION]
        // Noise generates smooth areas of different brightness.
        // map() converts the noise value into a light intensity.

        let texture = noise(
          waveX * 0.01, waveY * 0.01, time * 0.4);

        let light = map(texture, 0.25, 0.75, 0, 1);


        // CONTOUR REFLECTIONS [NEW COMBINATION]
        // abs() returns the absolute value of a number.
        // Creates highlights where the field is close to 1.1.
        // This produces reflective contours resembling water.

        let reflection = constrain(
          1 - abs(field - 1.1) / 0.5, 0, 1);

        light += reflection * 0.2;


        // BRIGHT WHIRLPOOL CENTER [COMBINATION]
        // Adds more light near the center of the whirlpool.
        // The glow becomes weaker with increasing distance.

        let centerGlow = constrain(map(centerDistance,
          0, 260, 0.35, 0), 0, 0.35);

        light += centerGlow * whirl;


        // SPIRAL HIGHLIGHTS [NEW – ADVANCED]
        // Combines angle, distance and time inside sin().
        // Creates rotating bands of light and shadow.
        // These bands make the spiral more visible.

        let armSignal = sin(centerAngle * 3 //difuse the glitch of the whirl by using integer
          - centerDistance * 0.05
          - time * whirlSpeed *1);

        // Converts the sine wave from -1...1 into 0...1.

        let armMask = map(armSignal, -1, 1, 0, 1);

        // Restricts the spiral highlights to the whirlpool area.

        let armZone = constrain(map(centerDistance,
          45, whirlRadius * 1.8, 1, 0), 0, 1) * whirl;

        // Adds or subtracts brightness along the spiral.

        light += map(armMask, 0, 1, -0.45, 0.28) * armZone; //change to see bigger contrast in the whirl, control black and white space

        // Keeps the final brightness between 0 and 1.

        light = constrain(light, 0, 1);


        // SHAPE SIZES [COMBINATION]
        // map() connects brightness to the size of each shape.
        // Darker areas contain smaller shapes.
        // Brighter areas contain larger shapes.

        let size = map(light, 0, 1, 4, 12.5);

        // Adds slight, stable differences between neighboring shapes.
        // This noise does not use time, so it does not flicker.

        size += noise(col * 0.24, row * 0.24) * 0.8;

        // Adjusts shape size to the responsive grid.

        size *= shapeScale;

        // Reduces shape size near the liquid boundary.

        let sizeFade = constrain(map(field,
          edgeThreshold, 0.5, 0.8, 1), 0.8, 1);

        size *= sizeFade;


        // GRID PLACEMENT [CLASS]
        // The visible shapes stay exactly at their grid positions.
        // The distorted wave coordinates are only used for calculations.

        let px = x;
        let py = y;


        // SHAPE SELECTION [NEW]
        // Produces stable values based on the grid coordinates.
        // Determines which grid cells contain different geometric shapes.

        let selection = noise(col * 1.44, row * 1.44);

        // Pseudo-random calculation [NEW – ADVANCED]
        // Creates a seemingly random value between 0 and 1.
        // Unlike random(), the result stays identical for each cell.
        // This prevents shapes from randomly flickering every frame.

        let shapeSelection = ((sin(col * 127.1 + row * 311.7)
          * 50000 % 1 + 1) % 1);


        // IF / ELSE IF / ELSE [CLASS]
        // The following conditions determine which shape is drawn.
        // Every visible grid cell belongs to one visual category.
        // The field determines the outer edge.
        // The light value determines the inner geometric shapes.


        // OUTER GRADIENT

        if (field < edgeThreshold) {

          // Converts the liquid influence into an edge intensity.

          let edge = map(field, fieldThreshold, edgeThreshold, 0, 1);

          // Nonlinear transition for a softer edge.

          edge = pow(constrain(edge, 0, 1), 0.75);

          // Connects edge intensity to shape size and brightness.

          let edgeSize = map(edge, 0, 1, 0, 5) * shapeScale;
          let edgeGray = map(edge, 0, 1, 8, 145);

          // More black circles near the outermost edge.

          let blackAmount = constrain(
            map(edge, 0, 0.5, 1, 0), 0, 1);

          // LOGICAL OPERATOR && [CLASS]
          // Both conditions must be true.

          if (edge < 0.5 && shapeSelection < blackAmount) {

            // Black circles blend into the background.

            fill(8);
            circle(px, py, edgeSize);

          } else if (edge > 0.65 && selection > 0.55) {

            // Gray ring: a gray circle with a black circle on top.

            fill(edgeGray);
            circle(px, py, edgeSize);

            fill(8);
            circle(px, py, edgeSize * 0.5);

          } else {

            // Solid gray circles.

            fill(edgeGray);
            circle(px, py, edgeSize);
          }


        // BRIGHTEST OVERLAPPING CIRCLES

        } else if (light > 0.85) {

          // OBJECTS [NEW]
          // An object groups several related properties together.
          // Here: position, size and brightness of a white circle.
          //
          // push() [PRACTICED BEFORE]
          // Adds this object to the whiteShapes array.
          // White circles are stored instead of being drawn immediately.

          whiteShapes.push({
            x: px,
            y: py,
            size: size * 1.05,
            brightness: 255
          });


        // WHITE CIRCLES

        } else if (light > 0.51) {

          // Converts the light value into a grayscale brightness.

          let brightness = constrain(
            map(light, 0.48, 0.85, 210, 250), 210, 250);

          // Stores the circle to draw it later as a highlight.

          whiteShapes.push({
            x: px,
            y: py,
            size: size,
            brightness: brightness
          });


        // ADDITIONAL GRAY SQUARES WITH BLACK DOTS

        } else if (light > 0.48) {

          // Replaces a narrow range of white circles with gray squares.
          // The black circle is drawn over the square.

          fill(190);
          square(px, py, size * 0.95);

          fill(8);
          circle(px, py, size * 0.55);


        // GRAY MIDTONES

        } else if (light > 0.28) {

          // Brightness gradually increases with the light intensity.

          let gray = map(light, 0.28, 0.48, 140, 190);

          // Approximately 35% of these cells become squares.
          // The remaining cells become solid gray circles.

          if (shapeSelection < 0.35) {

            fill(gray);
            square(px, py, size * 0.95);

            // The black cutout becomes smaller as brightness increases.

            let hole = map(light, 0.28, 0.48, 0.65, 0);

            fill(8);
            circle(px, py, size * hole);

          } else {

            fill(gray);
            circle(px, py, size * 0.85);
          }


        // GRAY RINGS

        } else if (light > 0.16) {

          // Two circles on top of each other create a ring.
          // The inner black circle represents the cutout.

          let gray = map(light, 0.16, 0.28, 100, 140);
          let hole = map(light, 0.16, 0.28, 0, 0.53);

          fill(gray);
          circle(px, py, size * 0.85);

          fill(8);
          circle(px, py, size * hole);


        // DARK GRAY CIRCLES

        } else {

          // The darkest visible areas contain small solid circles.

          fill(map(light, 0, 0.16, 65, 100));
          circle(px, py, size * 0.85);
        }
      }
    }
  }

  // DRAWING ORDER / LAYERING [CLASS CONCEPT]
  // Shapes drawn later appear on top of earlier shapes.
  // This is why the white highlights are stored in a separate array.

  // FOR...OF LOOP [NEW]
  // Goes through every object inside the whiteShapes array.
  // s represents the current shape.
  // Dot notation (s.x, s.size) accesses its stored properties.

  for (let s of whiteShapes) {
    fill(s.brightness);
    circle(s.x, s.y, s.size);
  }
}
