/* New functions:
lerp(): calculates a value between two values based on a given amount (0–1). 
ceil(): rounds a number to the next largest integer
pwo(): raises a number to a given exponenet. Creates nonlinear growth (** raises a number to a given power, for example)
sqrt(): calculates square root of a number. Calculate the distance between each grid cell and the center of the whirlpool
*/

/*X-axis movement: 
const trackedX = poster.position.x;
OR
let targetMovement = map(constrain(trackedX, 0, width), 0, width, - width * 0.35, width * 0.35);
/Y-axis movment: 
let normalizedY = constrain(1- poster.posNormal.y, 0, 1);*/

let startX = [];
let startY = [];
let targetX = [];
let targetY = [];
let radius = [];

// Interaction variables
let num = 24;         // Number of invisible water drops
let merge = 0;        // Progress of merging (0–1)
let scaleAmount = 1;  // Growth of the drops
let movement = 0;     // Horizontal displacement
let whirl = 0;       // Transformation into a whirl

// Grid settings
let columns = 60;    
let spacing;         
let shapeScale = 1;  

// Fluid settings
let fluidSpeed = 0.0028; 
let whirlRadius = 220;   
let whirlSpeed = 10;     

// Edge settings
let fieldThreshold = 0.035; // Minimum influence needed to draw a shape
let edgeThreshold = 0.35;   // Transition between edge and liquid surface

function setup() {
  createPosterCanvas();
  pixelDensity(1);
  noStroke();
  rectMode(CENTER);

  // DISTRIBUTION OF LIQUID POOLS
  // Six predefined areas towards which the drops move.
  // Positions are relative to the width and height of the canvas.
  let poolX = [width * 0.15, width * 0.8, width * 0.35, width * 0.85, width * 0.1, width * 0.6];
  let poolY = [height * 0.15, height * 0.25, height * 0.43, height * 0.55, height * 0.78, height * 0.9];

  // Initialize individual drops with random positions using for loop
  for (let i = 0; i < num; i++) {
    startX[i] = random(40, width - 40);
    startY[i] = random(40, height - 40);

    // Modulo distributes the 24 drops among the 6 pools.
    let group = i % poolX.length;
    targetX[i] = poolX[group] + random(-120, 120);
    targetY[i] = poolY[group] + random(-100, 100);
    radius[i] = random(30, 65);
  }
}

function draw() {
  background(8);
  noStroke();
  rectMode(CENTER);

  // Responsive grid
  spacing = width / columns;
  let rows = ceil(height / spacing); 
  shapeScale = spacing / 12; 
  let time = frameCount * fluidSpeed; 
 
  // Camera tracking
  const trackedX = width - poster.position.x; //changes in X-axis with camera setting
  let normalizedY = constrain(1- poster.posNormal.y, 0, 1); //direction of y-axis (1- for whirl at the front)

  // Horizontal movement
  let targetMovement = map(constrain(trackedX, 0, width), 0, width, - width * 0.35, width * 0.35); //change direction X-axis, map(constrain(trackedX, 0, width), 0, width, width * 0.35, - width * 0.35)
  movement = lerp(movement, targetMovement, 0.035); //lerp() gradually approaches the target value, preventing abrupt movements when tracking position changes

  // Growth of individual drops
  let growth = pow(normalizedY, 2); //pow() influences the growth, slowly at first and faster towards the end, the lower the number the more exponantial is the growth
  let targetScale = map(growth, 0, 1, 0.5, 2.8);
  scaleAmount = lerp(scaleAmount, targetScale, 0.035); 

  // Merging of drops
  let targetMerge = map(normalizedY, 0.65, 0.75, 0, 1); 
  merge = lerp(merge, constrain(targetMerge, 0, 1), 0.025);

  // Transition into whirlpool
  let targetWhirl = map(normalizedY, 0.75, 0.85, 0, 1); // threshold for the whirl
  whirl = lerp(whirl, constrain(targetWhirl, 0, 1), 0.025);
 
  // Whirlpool center
  let whirlX = width / 2 + movement * 0.5 + sin(time * 2) * 45 * whirl; // sin() and cos() add a small autonomous movement.
  let whirlY = height * 0.5 + cos(time * 1.5) * 65 * whirl;

  //Store positions fo the drops in arrays for the grid calculations
  let currentX = [];
  let currentY = [];

  // Movement of individual drops
  for (let i = 0; i < num; i++) {
    let driftX = map(noise(startX[i] * 0.003, startY[i] * 0.003, time), 0, 1, -140, 140); //reduce autonomous movement (noise)
    let driftY = map(noise(startX[i] * 0.003 + 500, startY[i] * 0.003, time), 0, 1, -160, 160);
    let freeX = lerp(startX[i], targetX[i], merge) + movement + driftX;      
    let freeY = lerp(startY[i], targetY[i], merge) + driftY;

    // Whirlpool rotation
    let progress = i / (num - 1); //distibutes the drops from the center to the outside
    let angle = progress * TWO_PI * 1.8 + time * whirlSpeed + noise(i * 0.25, time) * 1.2;
    let spiralRadius = map(progress, 0, 1, 20, whirlRadius);
    spiralRadius += map(noise(i * 0.3, time * 0.8), 0, 1, -30, 30);

    let spiralX = whirlX + cos(angle) * spiralRadius;
    let spiralY = whirlY + sin(angle) * spiralRadius * 1.15;
    currentX[i] = lerp(freeX, spiralX, whirl);
    currentY[i] = lerp(freeY, spiralY, whirl);
  }

//Scale of liquid drops -> whirl screen fills out faster
let localScale = lerp(scaleAmount, 2.8, whirl); 

/*code lines from previous code(delete in final version):  
let mergeScale = lerp(1, 0.8, merge);
let localScale = lerp(scaleAmount * mergeScale, scaleAmount * 0.85, whirl);*/ 

  // Regular grid
  for (let col = 0; col < columns; col++) {
    for (let row = 0; row < rows; row++) {

      // Calculate center of each grid cell
      let x = col * spacing + spacing / 2;
      let y = row * spacing + spacing / 2;

      let field = 0;

      // Distance from whirlpool center
      let centerDX = x - whirlX;
      let centerDY = y - whirlY;

      let centerDistance = sqrt(centerDX ** 2 + centerDY ** 2); // Pythagorean theorem calculates the direct distance.
      let centerAngle = atan2(centerDY, centerDX); //atan2() calculates the direction from the center to the cell

      // Organic liquid deformation
      let waveX = x + map(noise(x * 0.006, y * 0.006, time), 0, 1, -28, 28);
      let waveY = y + map(noise(x * 0.006 + 500, y * 0.006, time), 0, 1, -24, 24);

      waveX += sin(y * 0.02 + time * 3.1) * 8;
      waveY += cos(x * 0.02 + time * 2.6) * 6;

      // Whirlpool distortion
      let twist = map(constrain(centerDistance, 0, 300), 0, 300, 2.2, 0) * whirl;
      let twistedX = whirlX + cos(centerAngle + twist) * centerDistance; //sine and cosine waves create flowing deformation
      let twistedY = whirlY + sin(centerAngle + twist) * centerDistance;

      waveX = lerp(waveX, twistedX, whirl * 0.82);
      waveY = lerp(waveY, twistedY, whirl * 0.82);

      // Liquid field
      for (let i = 0; i < num; i++) {
        let dx = waveX - currentX[i];
        let dy = waveY - currentY[i];
        let r = radius[i] * localScale;
        let influence = r ** 2 / (dx * dx + dy * dy + 1); //adding 1 prevents devision by 0
        field += influence ** 2;
      }

      // Darker whirlpool center
      let holeFade = constrain(map(centerDistance, 24, 70, 0, 1), 0, 1);
      field = lerp(field, field * holeFade, whirl * 0.92);

      if (field > fieldThreshold) {
        // Animated light and shadow
        let texture = noise(waveX * 0.01, waveY * 0.01, time * 0.4);
        let light = map(texture, 0.25, 0.75, 0, 1);

        // Contour reflections
        let reflection = constrain(1 - abs(field - 1.1) / 0.5, 0, 1);
        light += reflection * 0.2;

        // Bright whirlpool center
        let centerGlow = constrain(map(centerDistance, 0, 260, 0.35, 0), 0, 0.35); //influence glow in the center
        light += centerGlow * whirl;

        // Spiral highlights
        let armSignal = sin(centerAngle * 3 - centerDistance * 0.045 - time * whirlSpeed * 0.9 + noise(waveX * 0.008, waveY * 0.008, time) * 8); //influence the "curliness" of the whirl
        let armMask = map(armSignal, -1, 1, 0, 1);
        let armZone = constrain(map(centerDistance, 45, whirlRadius * 1.8, 1, 0), 0, 1) * whirl;

        light += map(armMask, 0, 1, -0.35, 0.25) * armZone; //contrast within whirl
        light = constrain(light, 0, 1);

        // Shape sizes
        let size = map(light, 0, 1, 4, 12.5);
        size += noise(col * 0.24, row * 0.24) * 0.8;
        size *= shapeScale;

        let sizeFade = constrain(map(field, edgeThreshold, 0.5, 0.8, 1), 0.8, 1);
        size *= sizeFade;

        // Shapes remain aligned to the grid
        let px = x;
        let py = y;
        
        // Distribution of geometric shapes
        let shapeSelection = ((sin(col * 127.1 + row * 311.7) * 43758.5453 % 1 + 1) % 1);

        // Outer gradient
        if (field < edgeThreshold) {
          let edge = map(field, fieldThreshold, edgeThreshold, 0, 1);
          edge = pow(constrain(edge, 0, 1), 0.75);
          let edgeSize = map(edge, 0, 1, 0, 5) * shapeScale;
          let edgeGray = map(edge, 0, 1, 8, 145);
          let blackAmount = constrain(
            map(edge, 0, 0.5, 1, 0), 0, 1);

          if (edge < 0.5 && shapeSelection < blackAmount) {
            fill(8);
            circle(px, py, edgeSize);

          } else {
            fill(edgeGray);
            circle(px, py, edgeSize);
          }

        // Brightest circles
        } else if (light > 0.85) {
          fill(255);
          circle(px, py, size * 1.05);

        // White circles
        } else if (light > 0.51) {
          let brightness = constrain(
            map(light, 0.48, 0.85, 210, 250), 210, 250);
          fill(brightness);
          circle(px, py, size);

        // Gray squares with black dots
        } else if (light > 0.48) {
          fill(190);
          square(px, py, size * 0.95);
          fill(8);
          circle(px, py, size * 0.55);

        // Gray midtones
        } else if (light > 0.28) {
          let gray = map(light, 0.28, 0.48, 140, 190);

          if (shapeSelection < 0.35) {
            fill(gray);
            square(px, py, size * 0.95);
            let hole = map(light, 0.28, 0.48, 0.65, 0);
            fill(8);
            circle(px, py, size * hole);

          } else {
            fill(gray);
            circle(px, py, size * 0.85);
          }

        // Gray circles
        } else if (light > 0.16) {
          let gray = map(light, 0.16, 0.28, 100, 140);
          fill(gray);
          circle(px, py, size * 0.85);

        // Dark gray circles
        } else {
          fill(map(light, 0, 0.16, 65, 100));
          circle(px, py, size * 0.85);
        }
      }
    }
  }
}