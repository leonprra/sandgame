//console.logs
let consoleLogs = []; // Array to store console log messages
let logCounter = 0; 

// NEW: start flag
let gameStarted = false;
let gamePaused  = false;

//lilguys
let lilmen = [];
let squareSize = 30; // Size of the lilguy
let lilguy;
let bg;

//Monster
let monster;
let monsterX, monsterY;
let monsterSize = 100; // Size of the monster
let monsterDirection = 1; 
let monsterSpeed = 0.6;

//Gamescore
let gameScore = 0;
let game = "reset";
let endgame = false;
let font;

//Portal
let lastChangeTime;
let portalX, portalY;
let isVisible = false;
let changeInterval = 10000;

//Button
class HandButton {
  constructor(_name, _x, _y, _d, _time, _image, _image2) {
    this.name = _name;
    this.x = _x;
    this.y = _y;
    this.d = _d;
    this.time = _time;
    this.timestamp = 0;
    this.active = false;
    this.triggered = false;
    this.img = _image;
    this.img2 = _image2;
  }

  update(results) {
    var check = false;

    if (results) {
      if (results.multiHandLandmarks) {
        for (var hand of results.multiHandLandmarks) {
          for (var i = 0; i < hand.length; i++) {
            var p = remapHandPoint(hand[i]);
            var tx = p.x;
            var ty = p.y;
            if (dist(this.x, this.y, tx, ty) < this.d / 2) {
              check = true;
              if (!this.active) {
                this.active = true;
                this.timestamp = millis();
              } else {
                if (millis() - this.timestamp > this.time && !this.triggered) {
                  this.triggered = true;
                  return true;
                }
              }
            }
          }
        }
      }
    }

    if (!check) {
      this.active = false;
      // this.triggered = false;
    }
  }

  reset() {
    this.active = false;
    this.triggered = false;
  }

  display(_textColor, _fill, _stroke, _weight) {
    imageMode(CENTER);
    image(this.img, this.x, this.y, this.d, this.d);
    imageMode(CORNER);

    if (this.triggered) {
      imageMode(CENTER);
      image(this.img2, this.x, this.y, this.d, this.d);
      imageMode(CORNER);
    }
  }
}

//Sand physics

function make2DArray(cols, rows) {
  let arr = new Array(cols);
  for (let a = 0; a < arr.length; a++) {
    arr[a] = new Array(rows);
    // Fill the array with 0s
    for (let b = 0; b < arr[a].length; b++) {
      arr[a][b] = 0;
    }
  }
  return arr;
}

let grid;
let velocityGrid;

// How big is each square?
let w = 5;
let cols, rows;
let hueValue = 150;
let step = 0.3;

let gravity = 0.1;

// Check if a row is within the bounds
function withinCols(a) {
  return a >= 0 && a <= cols - 1;
}

// Check if a column is within the bounds
function withinRows(b) {
  return b >= 0 && b <= rows - 1;
}

// mediaPipe stuff
var mirror = true;

var videoElement = document.getElementById(`webcam`);
function onResults(results) {
  if (results.multiHandLandmarks && mirror) {
    results.multiHandLandmarks.forEach((h) => {
      h.forEach((pt) => {
        pt.x = pt.x * -1 + 1;
      });
    });
  }

  if (results.multiHandedness && mirror) {
    results.multiHandedness.forEach((h) => {
      h.label = h.label === "Left" ? "Right" : "Left";
    });
  }
  handResults = results;
}

// Camera parameters
var camera = new Camera(videoElement, {
  onFrame: async () => {
    await hands.send({
      image: videoElement,
    });
  },
  facingMode: "environment",
  width: 1280,
  height: 720,
});

// Hand tracking parameters
var handOptions = {
  maxNumHands: 4, // change max number of detected hands here
  modelComplexity: 1,
  minDetectionConfidence: 0.5, // hand detection confidence threshold
  minTrackingConfidence: 0.5,
};

var hands = new Hands({
  locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
  },
});

hands.setOptions(handOptions);
hands.onResults(onResults);
camera.start();
var handResults;
var webcam;

function displayHands(results) {
  if (!results) return;

  if (results.multiHandLandmarks) {
    for (var l = 0; l < results.multiHandLandmarks.length; l++) {
      var colorCode = color(`hsb(${(200 + 70 * l) % 360}, 100%, 100%)`);

      h = results.multiHandLandmarks[l];

      var minX = Math.min(...h.map((p) => p.x)) * width;
      var maxX = Math.max(...h.map((p) => p.x)) * width;
      var minY = Math.min(...h.map((p) => p.y)) * height;
      var maxY = Math.max(...h.map((p) => p.y)) * height;

      noFill();
      stroke(colorCode);
      strokeWeight(1);
      rect(minX, minY, maxX - minX, maxY - minY);

      for (var j = 0; j < 5; j++) {
        for (var i = 1; i < 4; i++) {
          var index = j * 4 + i;
          var pointA = remapHandPoint(h[index]);
          var pointB = remapHandPoint(h[index + 1]);
          line(pointA.x, pointA.y, pointB.x, pointB.y);
        }
      }

      line(
        remapHandPoint(h[0]).x,
        remapHandPoint(h[0]).y,
        remapHandPoint(h[1]).x,
        remapHandPoint(h[1]).y
      );

      beginShape();
      vertex(remapHandPoint(h[0]).x, remapHandPoint(h[0]).y);
      vertex(remapHandPoint(h[5]).x, remapHandPoint(h[5]).y);
      vertex(remapHandPoint(h[9]).x, remapHandPoint(h[9]).y);
      vertex(remapHandPoint(h[13]).x, remapHandPoint(h[13]).y);
      vertex(remapHandPoint(h[17]).x, remapHandPoint(h[17]).y);
      endShape(CLOSE);

      noStroke();
      fill(colorCode);

      for (var i = 0; i < h.length; i++) {
        var point = remapHandPoint(h[i]);
        circle(point.x, point.y, 5);
      }

      text(results.multiHandedness[l].label, minX, minY);
    }
  }
}

// maps points to the width and height of the canvas as a p5.Vector object
function remapHandPoint(pt) {
  if (pt.x && pt.y) {
    return createVector(pt.x * width, pt.y * height);
  }
  return undefined;
}

function remapAllHandLandmarks(hr) {
  if (hr) {
    if (hr.multiHandLandmarks.length > 0) {
      return hr.multiHandLandmarks.map((l) =>
        l.map((h) => ({
          pt: remapHandPoint(h),
          x: h.x * width,
          y: h.y * height,
          z: h.z,
        }))
      );
    }
    return [];
  }
  return undefined;
}

/////////////////////////
//
// p5.js portion
//
/////////////////////////

var shovelTool;
var sandParticle;
var shovelImage, sandBucketImage, shovelSelected, sandBucketSelected, portalGif2, win, R;

let pourSand1, pourSand2;
let shovel = false;
let sandBucket = false;

function preload() {
  portalGif = loadImage("portal.gif");
  portalGif2 = loadImage("portal2.gif");
  lilguy = loadImage("lilguy.gif");
  shovelImage = loadImage("Shovel.png");
  sandBucketImage = loadImage("SandBucket.png");
  shovelSelected = loadImage("Shovel.gif");
  sandBucketSelected = loadImage("SandBucket.gif");
  font = loadFont("PixeloidMono-d94EV.ttf");
  monster = loadImage("crab.gif");
  win = loadImage("win.gif");
  R = loadImage("R.gif");
  bg = loadImage("bg.png");

  shovelTool = new HandButton(
    "Shovel",
    580,
    50,
    80,
    100,
    shovelImage,
    shovelSelected
  );

  sandParticle = new HandButton(
    "Sand",
    60,
    50,
    70,
    100,
    sandBucketImage,
    sandBucketSelected
  );
}

function setup() {
  createCanvas(640, 360);
  cols = width / w;
  rows = height / w;
  grid = make2DArray(cols, rows);
  velocityGrid = make2DArray(cols, rows, 1);

  webcam = createCapture(VIDEO);
  webcam.hide();

  lastChangeTime = millis(); // Initialize the last change time
  spawnPortal(); //Spawn Portal
  
  monsterX = width / 2; //Monster starts at center
  monsterY = height-25
  
  setTimeout(resetGame, 7000);
}

function updateHueValue() {
  hueValue += step;
  if (hueValue >= 160 || hueValue <= 130) {
    step *= -1; // Reverse the step direction
  }
}

function draw() {
  // NEW: gate everything behind gameStarted
  if (!gameStarted) {
    background(0);
    fill(255);
    textAlign(CENTER, CENTER);
    textFont(font);
    textSize(24);
    text("Sand Game!\nClick to start", width / 2, height / 2);
    return;
  }
  
  if (gamePaused) {
    // Optional: darken and show pause text
    fill(0, 150);
    rect(0, 0, width, height);

    fill(255);
    textAlign(CENTER, CENTER);
    textFont(font);
    textSize(24);
    text("Paused\nClick to resume", width / 2, height / 2);
    return;
  }

  background(0);

  var remappedHandLandmarks = remapAllHandLandmarks(handResults);
  
  // Camera
  push();
  if (mirror) {
    translate(width, 0);
    scale(-1, 1);
  }

  image(webcam, 0, 0, width, height);
  //filter(GRAY);
  pop();
  
  ////////////
  //
  // Portal
  //
  ////////////
  
  push();
  tint(255, 127);
  image(portalGif2, width - 60, height - 60, 50, 50);
  pop();

  // Calculate the elapsed time since the last position change
  let elapsedTime = millis() - lastChangeTime;

  // Check if it's time to change the ball's position
  if (elapsedTime > changeInterval) {
    lastChangeTime = millis(); // Update the last change time
    if (isVisible) {
      spawnPortal(); // Change the ball's position if it's visible
      spawnLilMen(); // Spawn a lil man when the portal changes
    }
  }

  // Draw the ball if it's visible
  push();
  if (isVisible) {
    tint(255, 127);
    image(portalGif, portalX, portalY, 50, 50);
  }
  pop();

  /////////////
  //
  // Hands
  //
  /////////////

  remappedHandLandmarks = remapAllHandLandmarks(handResults);

  // displayHands(handResults);

  if (shovelTool.update(handResults)) {
    console.log("Shovel Selected");
    shovel = true;
    sandBucket = false;
    sandParticle.triggered = false;
    consoleLogs.pop();
    consoleLogs.push("Shovel Selected");
  }
  shovelTool.display();

  if (sandParticle.update(handResults)) {
    console.log("Sand Selected");
    sandBucket = true;
    shovel = false;
    shovelTool.triggered = false;
    consoleLogs.pop();
    consoleLogs.push("Sand Selected");
  }
  sandParticle.display();
  
  var firstHand, secondHand;

  if (remappedHandLandmarks) {
    if (remappedHandLandmarks.length > 0) {
      firstHand = remappedHandLandmarks[0];
    }
    if (remappedHandLandmarks.length > 1) {
      secondHand = remappedHandLandmarks[1];
    }
  }

  if (firstHand) {
    var indexFinger = firstHand[8];
    var thumb = firstHand[4];
    var midX = (indexFinger.x + thumb.x) / 2;
    var midY = (indexFinger.y + thumb.y) / 2;
    var D = dist(indexFinger.x, indexFinger.y, thumb.x, thumb.y);
    let distance = dist(indexFinger.x, indexFinger.y, thumb.x, thumb.y);
    if (distance < 20) {
      pourSand1 = true;
    } else {
      pourSand1 = false;
    }
  }

  if (secondHand) {
    var indexFinger2 = secondHand[8];
    var thumb2 = secondHand[4];
    var midX2 = (indexFinger2.x + thumb2.x) / 2;
    var midY2 = (indexFinger2.y + thumb2.y) / 2;
    var D2 = dist(indexFinger2.x, indexFinger2.y, thumb2.x, thumb2.y);
    let distance = dist(indexFinger2.x, indexFinger2.y, thumb2.x, thumb2.y);
    if (distance < 20) {
      pourSand2 = true;
    } else {
      pourSand2 = false;
    }
  }

  //console.log(pourSand1, pourSand2);

  if (firstHand && pourSand1 && !shovel && sandBucket) {
    let mouseCol = floor(midX / w);
    let mouseRow = floor(midY / w);

    // Randomly add an area of sand particles
    let matrix = 5;
    let extent = floor(matrix / 2);
    for (let a = -extent; a <= extent; a++) {
      for (let b = -extent; b <= extent; b++) {
        if (random(1) < 0.75) {
          let col = mouseCol + a;
          let row = mouseRow + b;
          if (withinCols(col) && withinRows(row)) {
            grid[col][row] = hueValue;
            velocityGrid[col][row] = 1;
          }
        }
      }
    }
    updateHueValue();
  }

  if (secondHand && pourSand2 && !shovel && sandBucket) {
    let mouseCol = floor(midX2 / w);
    let mouseRow = floor(midY2 / w);

    // Randomly add an area of sand particles
    let matrix = 5;
    let extent = floor(matrix / 2);
    for (let a = -extent; a <= extent; a++) {
      for (let b = -extent; b <= extent; b++) {
        if (random(1) < 0.75) {
          let col = mouseCol + a;
          let row = mouseRow + b;
          if (withinCols(col) && withinRows(row)) {
            grid[col][row] = hueValue;
            velocityGrid[col][row] = 1;
          }
        }
      }
    }
    updateHueValue();
  }

  ///////////////////
  //
  //shovel!
  //
  ///////////////////

  if (firstHand && !pourSand1 && shovel && !sandBucket) {
    let mouseCol = floor(firstHand[8].x / w);
    let mouseRow = floor(firstHand[8].y / w);

    // Randomly add an area of sand particles
    let matrix = 5;
    let extent = floor(matrix / 2);
    for (let a = -extent; a <= extent; a++) {
      for (let b = -extent; b <= extent; b++) {
        if (random(1) < 0.75) {
          let col = mouseCol + a;
          let row = mouseRow + b;
          if (withinCols(col) && withinRows(row)) {
            grid[col][row] = 0;
            velocityGrid[col][row] = 0;
          }
        }
      }
    }
  }
  if (secondHand && !pourSand2 && shovel && !sandBucket) {
    let mouseCol = floor(midX2 / w);
    let mouseRow = floor(midY2 / w);

    // Randomly add an area of sand particles
    let matrix = 5;
    let extent = floor(matrix / 2);
    for (let a = -extent; a <= extent; a++) {
      for (let b = -extent; b <= extent; b++) {
        if (random(1) < 0.75) {
          let col = mouseCol + a;
          let row = mouseRow + b;
          if (withinCols(col) && withinRows(row)) {
            grid[col][row] = 0;
            velocityGrid[col][row] = 0;
          }
        }
      }
    }
  }

  // Create a 2D array for the next frame of animation
  let nextGrid = make2DArray(cols, rows);
  let nextVelocityGrid = make2DArray(cols, rows);

  // Check every cell
  for (let a = 0; a < cols; a++) {
    for (let b = 0; b < rows; b++) {
      // What is the state?
      let state = grid[a][b];
      let velocity = velocityGrid[a][b];
      let moved = false;
      if (state > 0) {
        let newPos = int(b + velocity);
        for (let y = newPos; y > b; y--) {
          let below = grid[a][y];
          let dir = 1;
          if (random(1) < 0.5) {
            dir *= -1;
          }
          let belowA = -1;
          let belowB = -1;
          if (withinCols(a + dir)) belowA = grid[a + dir][y];
          if (withinCols(a - dir)) belowB = grid[a - dir][y];

          if (below === 0) {
            nextGrid[a][y] = state;
            nextVelocityGrid[a][y] = velocity + gravity;
            moved = true;
            break;
          } else if (belowA === 0) {
            nextGrid[a + dir][y] = state;
            nextVelocityGrid[a + dir][y] = velocity + gravity;
            moved = true;
            break;
          } else if (belowB === 0) {
            nextGrid[a - dir][y] = state;
            nextVelocityGrid[a - dir][y] = velocity + gravity;
            moved = true;
            break;
          }
        }
      }

      if (state > 0 && !moved) {
        nextGrid[a][b] = grid[a][b];
        nextVelocityGrid[a][b] = velocityGrid[a][b] + gravity;
      }
    }
  }
  grid = nextGrid;
  velocityGrid = nextVelocityGrid;

  for (let a = 0; a < cols; a++) {
    for (let b = 0; b < rows; b++) {
      noStroke();
      if (grid[a][b] > 0) {
        fill(200, grid[a][b], 103);

        let x = a * w;
        let y = b * w;
        square(x, y, w);
      }
    }
  }
  for (let i = 0; i < lilmen.length; i++) {
    lilmen[i].update();
    lilmen[i].display();
  }
  
  lilmen = lilmen.filter((lm) => !lm.death);

  textFont(font);
  fill("white");
  textSize(40);
  stroke(0);
  strokeWeight(4);
  text(gameScore, width / 2.1, 70);

  ///////////
  //
  // Monster  
  // 
  ///////////
  
  moveMonster(); // Move the monster
  drawMonster(); // Draw monster
  
  displayLogs();
  
  if (game === 'win'){
    push();
    imageMode(CENTER);
    image(win,width/2,height/2,200,200);
    image(R,width/2,height/3,400,400);  
    pop();
  }
  
  if (game === 'reset'){
    push();
    fill(0,0,0,200);
    rect(0,0,width,height);
    imageMode(CENTER);
    image(bg,width/2,height/2,width,height);  
    pop();
  }
}

function displayLogs() {
  // Display console log messages on the canvas
  push();
  textSize(16);
  stroke(0);
  strokeWeight(2);
  for (let i = 0; i < consoleLogs.length; i++) {
    text(consoleLogs[i], 300, 40 + i * 30);
  }
  pop();
}

function spawnLilMen() {
  lilmen.push(new lilman(portalX, portalY));
}

class lilman {
  constructor(x, y) {
    this.death = false;
    this.x = x;
    this.y = y;
    this.speedX = random(0.6, 1); // Horizontal speed
    this.speedY = 0.2; // Vertical speed
    this.direction = random([-1, 1]); // Random initial direction (-1 or 1)
  }

  update() {
    this.x += this.speedX * this.direction; // Move horizontally
    this.y += this.speedY; // Move vertically

    // Check if square reaches the edges
    if (this.x + squareSize >= width || this.x <= 0) {
      this.direction *= -1; // Reverse direction horizontally
    }

    // Check if the square hits the floor
    if (this.y + squareSize > height) {
      this.y = height - squareSize; // Prevent the square from going below the floor
    }

    // Check for collisions with sand particles
    let col = floor((this.x + squareSize / 2) / w);
    let row = floor((this.y + squareSize / 2) / w);

    if (withinCols(col) && withinRows(row) && grid[col][row] > 0) {
      // Square has collided with a sand particle, adjust vertical speed for climbing
      this.speedY = -1; // Change the climbing speed (adjust as needed)
    } else {
      this.speedY = 2; // Gravity-like effect when not climbing (adjust as needed)
    }
    if (this.x >= width - 60) {
      this.death = true;
      lilguyEntersPortal(); //counter goes up
    }
    if (dist(this.x, this.y, monsterX, monsterY) < 80) {
      this.death = true;
      lilguyDies(); //counter goes down
    }
  }

  display() {
    if (this.direction === 1) {
      image(lilguy, this.x, this.y, squareSize, squareSize);
    } else {
      push();
      translate(this.x + squareSize, this.y);
      scale(-1, 1);
      image(lilguy, 0, 0, squareSize, squareSize);
      pop();
    }
  }
}

function spawnPortal() {
  // Generate random coordinates for the Portal
  portalX = 30;
  portalY = random(height - 200, height - 100);
  isVisible = true; // Make the Portal visible when changing position
}

function lilguyEntersPortal() {
  gameScore = gameScore + 1;
  if (gameScore >= 1) {
    //adjust how many points you need to win
    game = "win";
    endgame = true;
  }
}

function lilguyDies() {
  gameScore = gameScore - 1;
  //play death sound
}

function moveMonster() {
  // Move the monster based on direction and speed
  monsterX += monsterDirection * monsterSpeed;
  // Reverse direction if the monster reaches the edges of the canvas
  if (monsterX + monsterSize / 2 >= width || monsterX - monsterSize / 2 <= 0) {
    monsterDirection *= -1;
    monsterY = monsterY - random(2,5);
  }
}

function drawMonster() {
  push();
  imageMode(CENTER);
  fill(255, 0, 0); // Red color for the square
  image(monster,monsterX, monsterY-10, monsterSize, monsterSize);
  pop();
}

function keyPressed() {
  game = "";
  if (endgame === true && key === "r") {
    reset();
  }
}

function reset() {
  game = "";
  gameScore = 0;
  endgame = false;
  grid = make2DArray(cols, rows);
  velocityGrid = make2DArray(cols, rows, 1);
}

function resetGame(){
  game = "";
}

// UPDATED: first click starts game, later clicks use fullscreen as before
function mousePressed() {
  if (!gameStarted) {
    gameStarted = true;
    gamePaused  = false;
    return;
  }
  gamePaused = !gamePaused;
}
