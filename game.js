/**
 * Tank Battle - A classic arcade-style tank combat game.
 *
 * The game runs on a tile-based grid rendered on a canvas element.
 * The player controls a green tank, battling red enemy tanks across
 * multiple levels. Destroy brick walls, avoid enemy fire, and clear
 * each level to advance.
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 30;
const COLS = 26;
const ROWS = 20;
const CANVAS_WIDTH = COLS * TILE_SIZE;
const CANVAS_HEIGHT = ROWS * TILE_SIZE;

canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

// UI elements
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const levelEl = document.getElementById('level');
const enemiesEl = document.getElementById('enemies');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');
const startBtn = document.getElementById('startBtn');

// Tile types
const TILE = {
  EMPTY: 0,
  BRICK: 1,
  STEEL: 2,
  BASE: 3,
};

// Directions
const DIRECTION = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

// Game state
let gameState = 'menu'; // menu, playing, gameover
let score = 0;
let lives = 3;
let level = 1;
let maxLevels = 5;
let frameCount = 0;
let lastTime = 0;

let map = [];
let player = null;
let bullets = [];
let enemies = [];
let particles = [];
let spawnQueue = [];
let keys = {};

// Audio context for simple synthesized sound effects
const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = AudioContext ? new AudioContext() : null;

function playSound(type) {
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  if (type === 'shoot') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.1);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (type === 'hit') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.2);
  } else if (type === 'explosion') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, now);
    osc.frequency.exponentialRampToValueAtTime(20, now + 0.4);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    osc.start(now);
    osc.stop(now + 0.4);
  } else if (type === 'level') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(554, now + 0.1);
    osc.frequency.setValueAtTime(659, now + 0.2);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.4);
    osc.start(now);
    osc.stop(now + 0.4);
  }
}

// ------------------------------------------------------------------
// Level data
// ------------------------------------------------------------------

const LEVELS = [
  [
    '############################',
    '#............##............#',
    '#.S.###.S....##....S.###.S.#',
    '#...#.....S...S.....#......#',
    '#.S.#.S.###.####.S.#.S.###.#',
    '#............##............#',
    '######.S.....##.....S.######',
    '#S...#....S.......S....#...#',
    '#....#.##############.#....#',
    '#.S..#.#..............#..S.#',
    '#....#.#..............#....#',
    '#.S..#.#..............#..S.#',
    '#....#.##############.#....#',
    '#S...#....S.......S....#...#',
    '######.S.....##.....S.######',
    '#............##............#',
    '#.S.###.S.##.##.##.S.###.S.#',
    '#...#........##......#.....#',
    '#.S.###.S....##....S.###.S.#',
    '#............##............#',
    '############################',
  ],
  [
    '############################',
    '#..........................#',
    '#.S.####.S.####.S.####.S...#',
    '#...#......#..#......#.....#',
    '#.S.#.S...S#..#S...S.#.S...#',
    '#............##............#',
    '#.####.#####....#####.####.#',
    '#.#........#....#........#.#',
    '#.#.S....S.#.##.#.S....S.#.#',
    '#..........#....#..........#',
    '#..........#....#..........#',
    '#.#.S....S.#.##.#.S....S.#.#',
    '#.#........#....#........#.#',
    '#.####.#####....#####.####.#',
    '#............##............#',
    '#.S.#.S...S#..#S...S.#.S...#',
    '#...#......#..#......#.....#',
    '#.S.####.S.####.S.####.S...#',
    '#..........................#',
    '#..........................#',
    '############################',
  ],
  [
    '############################',
    '#..........................#',
    '#.S.S.S.S.S.S..S.S.S.S.S.S.#',
    '#..........................#',
    '#.S.###.S.###..###.S.###.S.#',
    '#...#.....#......#.....#...#',
    '#.S.#.S.S.#.S..S.#.S.S.#.S.#',
    '#...#.....#......#.....#...#',
    '#.S.###.S.###..###.S.###.S.#',
    '#..........................#',
    '#..........................#',
    '#.S.###.S.###..###.S.###.S.#',
    '#...#.....#......#.....#...#',
    '#.S.#.S.S.#.S..S.#.S.S.#.S.#',
    '#...#.....#......#.....#...#',
    '#.S.###.S.###..###.S.###.S.#',
    '#..........................#',
    '#.S.S.S.S.S.S..S.S.S.S.S.S.#',
    '#..........................#',
    '#..........................#',
    '############################',
  ],
  [
    '############################',
    '#..........................#',
    '#.S.#######.S..S.#######.S.#',
    '#....#...#........#...#....#',
    '#.S..#...#..S..S..#...#..S.#',
    '#....#...#........#...#....#',
    '#.S.#######.S..S.#######.S.#',
    '#..........................#',
    '#.S..S..S..S....S..S..S..S.#',
    '#..........................#',
    '#..........................#',
    '#.S..S..S..S....S..S..S..S.#',
    '#..........................#',
    '#.S.#######.S..S.#######.S.#',
    '#....#...#........#...#....#',
    '#.S..#...#..S..S..#...#..S.#',
    '#....#...#........#...#....#',
    '#.S.#######.S..S.#######.S.#',
    '#..........................#',
    '#..........................#',
    '############################',
  ],
  [
    '############################',
    '#..........#..#............#',
    '#.S.S.S.S..#..#..S.S.S.S.S.#',
    '#..........#..#............#',
    '#.S.#####..#..#..#####.S...#',
    '#...#...#........#...#.....#',
    '#.S.#...#.S.##.S.#...#.S...#',
    '#...#...#........#...#.....#',
    '#.S.#####..#..#..#####.S...#',
    '#..........#..#............#',
    '#..........#..#............#',
    '#.S.#####..#..#..#####.S...#',
    '#...#...#........#...#.....#',
    '#.S.#...#.S.##.S.#...#.S...#',
    '#...#...#........#...#.....#',
    '#.S.#####..#..#..#####.S...#',
    '#..........#..#............#',
    '#.S.S.S.S..#..#..S.S.S.S.S.#',
    '#..........#..#............#',
    '#..........................#',
    '############################',
  ],
];

// ------------------------------------------------------------------
// Utility functions
// ------------------------------------------------------------------

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function getTileAt(x, y) {
  const col = Math.floor(x / TILE_SIZE);
  const row = Math.floor(y / TILE_SIZE);
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return TILE.STEEL;
  return map[row][col];
}

function setTileAt(row, col, type) {
  if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
    map[row][col] = type;
  }
}

function gridToPixel(row, col) {
  return { x: col * TILE_SIZE, y: row * TILE_SIZE };
}

function getRandomEmptyPosition(padding = 2) {
  let attempts = 0;
  while (attempts < 200) {
    const col = Math.floor(Math.random() * (COLS - padding * 2)) + padding;
    const row = Math.floor(Math.random() * (ROWS - padding * 2)) + padding;
    if (map[row][col] === TILE.EMPTY) {
      const x = col * TILE_SIZE;
      const y = row * TILE_SIZE;
      // Ensure not too close to player spawn
      if (player && distance({ x, y }, player) < 240) {
        attempts++;
        continue;
      }
      return { x, y };
    }
    attempts++;
  }
  return null;
}

// ------------------------------------------------------------------
// Classes
// ------------------------------------------------------------------

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 6;
    this.vy = (Math.random() - 0.5) * 6;
    this.life = 1.0;
    this.decay = 0.02 + Math.random() * 0.03;
    this.color = color;
    this.size = 2 + Math.random() * 3;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life -= this.decay;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.life);
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Bullet {
  constructor(x, y, direction, owner) {
    this.x = x;
    this.y = y;
    this.width = 6;
    this.height = 6;
    this.direction = direction;
    this.speed = 7;
    this.owner = owner; // 'player' or 'enemy'
    this.active = true;
  }

  getBounds() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height / 2,
      width: this.width,
      height: this.height,
    };
  }

  update() {
    this.x += this.direction.x * this.speed;
    this.y += this.direction.y * this.speed;

    // Out of bounds
    if (
      this.x < 0 ||
      this.x > CANVAS_WIDTH ||
      this.y < 0 ||
      this.y > CANVAS_HEIGHT
    ) {
      this.active = false;
      return;
    }

    // Wall collision
    const col = Math.floor(this.x / TILE_SIZE);
    const row = Math.floor(this.y / TILE_SIZE);

    if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
      const tile = map[row][col];
      if (tile === TILE.BRICK) {
        map[row][col] = TILE.EMPTY;
        this.active = false;
        playSound('hit');
        createExplosion(col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE + TILE_SIZE / 2, '#d4a373', 6);
      } else if (tile === TILE.STEEL) {
        this.active = false;
        playSound('hit');
        createExplosion(this.x, this.y, '#aaa', 4);
      }
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = this.owner === 'player' ? '#f1faee' : '#ffcc00';
    ctx.shadowBlur = 6;
    ctx.shadowColor = this.owner === 'player' ? '#f1faee' : '#ffcc00';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Tank {
  constructor(x, y, color, isPlayer = false) {
    this.x = x;
    this.y = y;
    this.width = TILE_SIZE - 4;
    this.height = TILE_SIZE - 4;
    this.color = color;
    this.isPlayer = isPlayer;
    this.direction = DIRECTION.UP;
    this.speed = isPlayer ? 3 : 1.6;
    this.cooldown = 0;
    this.maxCooldown = isPlayer ? 20 : 70;
    this.active = true;
    this.invulnerable = 0;
  }

  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    };
  }

  getCenter() {
    return {
      x: this.x + this.width / 2,
      y: this.y + this.height / 2,
    };
  }

  canMove(dx, dy) {
    const next = {
      x: this.x + dx,
      y: this.y + dy,
      width: this.width,
      height: this.height,
    };

    // Canvas bounds
    if (
      next.x < 0 ||
      next.x + next.width > CANVAS_WIDTH ||
      next.y < 0 ||
      next.y + next.height > CANVAS_HEIGHT
    ) {
      return false;
    }

    // Wall tiles
    const corners = [
      { x: next.x, y: next.y },
      { x: next.x + next.width - 1, y: next.y },
      { x: next.x, y: next.y + next.height - 1 },
      { x: next.x + next.width - 1, y: next.y + next.height - 1 },
    ];

    for (const p of corners) {
      const tile = getTileAt(p.x, p.y);
      if (tile === TILE.BRICK || tile === TILE.STEEL) {
        return false;
      }
    }

    // Avoid collisions with other tanks
    const targets = this.isPlayer ? enemies : [player, ...enemies.filter(e => e !== this)];
    for (const other of targets) {
      if (other && other.active && rectsOverlap(next, other.getBounds())) {
        return false;
      }
    }

    return true;
  }

  move(direction) {
    this.direction = direction;
    const dx = direction.x * this.speed;
    const dy = direction.y * this.speed;
    if (this.canMove(dx, dy)) {
      this.x += dx;
      this.y += dy;
      // Snap to grid on axis-aligned movement to reduce jitter
      if (direction.x !== 0) {
        this.y = Math.round(this.y / 2) * 2;
      } else {
        this.x = Math.round(this.x / 2) * 2;
      }
    }
  }

  shoot() {
    if (this.cooldown > 0) return;
    const center = this.getCenter();
    const offset = TILE_SIZE / 2;
    const bx = center.x + this.direction.x * offset;
    const by = center.y + this.direction.y * offset;
    bullets.push(new Bullet(bx, by, this.direction, this.isPlayer ? 'player' : 'enemy'));
    this.cooldown = this.maxCooldown;
    playSound('shoot');
  }

  hit() {
    if (this.invulnerable > 0) return false;
    this.active = false;
    playSound('explosion');
    createExplosion(this.getCenter().x, this.getCenter().y, this.color, 20);
    return true;
  }

  update() {
    if (this.cooldown > 0) this.cooldown--;
    if (this.invulnerable > 0) this.invulnerable--;
  }

  draw(ctx) {
    if (!this.active) return;

    ctx.save();
    ctx.translate(this.x + this.width / 2, this.y + this.height / 2);

    // Direction rotation
    let angle = 0;
    if (this.direction === DIRECTION.DOWN) angle = Math.PI;
    else if (this.direction === DIRECTION.LEFT) angle = -Math.PI / 2;
    else if (this.direction === DIRECTION.RIGHT) angle = Math.PI / 2;
    ctx.rotate(angle);

    // Body
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);

    // Tread details
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-this.width / 2, -this.height / 2, 4, this.height);
    ctx.fillRect(this.width / 2 - 4, -this.height / 2, 4, this.height);

    // Turret
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    // Barrel
    ctx.fillStyle = '#111';
    ctx.fillRect(0, -3, this.width / 2 + 4, 6);

    // Player highlight
    if (this.isPlayer) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.strokeRect(-this.width / 2 + 2, -this.height / 2 + 2, this.width - 4, this.height - 4);
    }

    ctx.restore();
  }
}

class EnemyTank extends Tank {
  constructor(x, y) {
    super(x, y, '#e63946', false);
    this.aiTimer = 0;
    this.aiInterval = 30 + Math.floor(Math.random() * 60);
    this.moveTimer = 0;
    this.preferredDirection = DIRECTION.DOWN;
  }

  update() {
    super.update();
    if (!player || !player.active) return;

    this.aiTimer++;
    this.moveTimer++;

    // Periodically reconsider direction
    if (this.aiTimer >= this.aiInterval) {
      this.aiTimer = 0;
      this.aiInterval = 30 + Math.floor(Math.random() * 60);

      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);

      // Aim toward player if aligned, otherwise move closer
      if (adx < TILE_SIZE / 2 || ady < TILE_SIZE / 2) {
        if (adx < TILE_SIZE / 2) {
          this.preferredDirection = dy > 0 ? DIRECTION.DOWN : DIRECTION.UP;
        } else {
          this.preferredDirection = dx > 0 ? DIRECTION.RIGHT : DIRECTION.LEFT;
        }
      } else {
        if (adx > ady) {
          this.preferredDirection = dx > 0 ? DIRECTION.RIGHT : DIRECTION.LEFT;
        } else {
          this.preferredDirection = dy > 0 ? DIRECTION.DOWN : DIRECTION.UP;
        }
      }

      // Sometimes choose random direction to avoid getting stuck
      if (Math.random() < 0.25) {
        const dirs = [DIRECTION.UP, DIRECTION.DOWN, DIRECTION.LEFT, DIRECTION.RIGHT];
        this.preferredDirection = dirs[Math.floor(Math.random() * dirs.length)];
      }
    }

    // Move in preferred direction
    const prevX = this.x;
    const prevY = this.y;
    this.move(this.preferredDirection);

    // If stuck, try perpendicular directions
    if (this.x === prevX && this.y === prevY) {
      const dirs = [DIRECTION.UP, DIRECTION.DOWN, DIRECTION.LEFT, DIRECTION.RIGHT]
        .filter(d => d !== this.preferredDirection);
      for (const d of dirs) {
        if (this.canMove(d.x * this.speed, d.y * this.speed)) {
          this.move(d);
          break;
        }
      }
    }

    // Shoot if roughly aligned with player and cooldown ready
    if (this.cooldown <= 0) {
      const c = this.getCenter();
      const pc = player.getCenter();
      const alignedX = Math.abs(c.x - pc.x) < this.width / 2;
      const alignedY = Math.abs(c.y - pc.y) < this.height / 2;
      if ((alignedX && this.direction.y !== 0) || (alignedY && this.direction.x !== 0)) {
        if (Math.random() < 0.7) this.shoot();
      } else if (Math.random() < 0.02) {
        this.shoot();
      }
    }
  }
}

// ------------------------------------------------------------------
// Game systems
// ------------------------------------------------------------------

function createExplosion(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(x, y, color));
  }
}

function loadLevel(levelIndex) {
  const layout = LEVELS[(levelIndex - 1) % LEVELS.length];
  map = [];
  for (let row = 0; row < ROWS; row++) {
    const rowArr = [];
    for (let col = 0; col < COLS; col++) {
      const char = layout[row][col];
      if (char === '#') rowArr.push(TILE.BRICK);
      else if (char === 'S') rowArr.push(TILE.STEEL);
      else rowArr.push(TILE.EMPTY);
    }
    map.push(rowArr);
  }

  player = new Tank(
    Math.floor(COLS / 2) * TILE_SIZE,
    (ROWS - 2) * TILE_SIZE,
    '#2a9d8f',
    true
  );

  bullets = [];
  particles = [];
  enemies = [];
  spawnQueue = [];

  const enemyCount = 4 + levelIndex;
  for (let i = 0; i < enemyCount; i++) {
    spawnQueue.push(i);
  }

  updateStats();
}

function spawnEnemy() {
  if (spawnQueue.length === 0) return;

  // Pick spawn position along top rows, avoiding walls
  const spawnCols = [];
  for (let col = 2; col < COLS - 2; col++) {
    if (map[1][col] === TILE.EMPTY && map[2][col] === TILE.EMPTY) {
      spawnCols.push(col);
    }
  }

  if (spawnCols.length === 0) return;

  const col = spawnCols[Math.floor(Math.random() * spawnCols.length)];
  const pos = { x: col * TILE_SIZE, y: 1 * TILE_SIZE };

  // Don't spawn on top of existing tank
  const occupied = [player, ...enemies].some(t => t && t.active && distance(t.getCenter(), { x: pos.x + TILE_SIZE / 2, y: pos.y + TILE_SIZE / 2 }) < TILE_SIZE);
  if (occupied) return;

  spawnQueue.shift();
  enemies.push(new EnemyTank(pos.x, pos.y));
  updateStats();
}

function resetPlayer() {
  player.x = Math.floor(COLS / 2) * TILE_SIZE;
  player.y = (ROWS - 2) * TILE_SIZE;
  player.direction = DIRECTION.UP;
  player.active = true;
  player.invulnerable = 120;
}

function updateStats() {
  scoreEl.textContent = score;
  livesEl.textContent = lives;
  levelEl.textContent = level;
  enemiesEl.textContent = enemies.filter(e => e.active).length + spawnQueue.length;
}

function handleInput() {
  if (!player || !player.active) return;

  let moved = false;
  if (keys['ArrowUp'] || keys['w'] || keys['W']) {
    player.move(DIRECTION.UP);
    moved = true;
  } else if (keys['ArrowDown'] || keys['s'] || keys['S']) {
    player.move(DIRECTION.DOWN);
    moved = true;
  } else if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
    player.move(DIRECTION.LEFT);
    moved = true;
  } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
    player.move(DIRECTION.RIGHT);
    moved = true;
  }

  if (keys[' '] || keys['Spacebar']) {
    player.shoot();
  }
}

function updateGame() {
  if (gameState !== 'playing') return;

  frameCount++;

  handleInput();

  // Spawn enemies gradually
  if (frameCount % 120 === 0) {
    spawnEnemy();
  }

  // Update player
  if (player) {
    player.update();
  }

  // Update enemies
  enemies.forEach(enemy => enemy.update());

  // Update bullets
  bullets.forEach(bullet => bullet.update());

  // Bullet vs tank collisions
  bullets.forEach(bullet => {
    if (!bullet.active) return;

    if (bullet.owner === 'player') {
      for (const enemy of enemies) {
        if (enemy.active && rectsOverlap(bullet.getBounds(), enemy.getBounds())) {
          bullet.active = false;
          if (enemy.hit()) {
            score += 100;
          }
          break;
        }
      }
    } else {
      if (player && player.active && rectsOverlap(bullet.getBounds(), player.getBounds())) {
        bullet.active = false;
        if (player.hit()) {
          lives--;
          if (lives > 0) {
            resetPlayer();
          }
        }
      }
    }
  });

  // Remove inactive bullets
  bullets = bullets.filter(b => b.active);

  // Remove inactive enemies
  enemies = enemies.filter(e => e.active);

  // Update particles
  particles.forEach(p => p.update());
  particles = particles.filter(p => p.life > 0);

  // Check level completion
  if (enemies.length === 0 && spawnQueue.length === 0) {
    if (level < maxLevels) {
      level++;
      loadLevel(level);
      playSound('level');
    } else {
      endGame(true);
    }
  }

  // Check game over
  if (lives <= 0) {
    endGame(false);
  }

  updateStats();
}

function drawMap() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const tile = map[row][col];
      const x = col * TILE_SIZE;
      const y = row * TILE_SIZE;

      if (tile === TILE.BRICK) {
        ctx.fillStyle = '#d4a373';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#b07d4b';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.strokeStyle = '#a06c3a';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      } else if (tile === TILE.STEEL) {
        ctx.fillStyle = '#6c757d';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#adb5bd';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.strokeStyle = '#495057';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE);
        ctx.moveTo(x + TILE_SIZE, y);
        ctx.lineTo(x, y + TILE_SIZE);
        ctx.stroke();
      } else {
        // Checkerboard ground for visual texture
        ctx.fillStyle = (row + col) % 2 === 0 ? '#1a1a1a' : '#1f1f1f';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawMap();

  if (player && player.active) {
    player.draw(ctx);
  }

  enemies.forEach(enemy => enemy.draw(ctx));
  bullets.forEach(bullet => bullet.draw(ctx));
  particles.forEach(p => p.draw(ctx));
}

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const delta = timestamp - lastTime;

  if (delta >= 1000 / 60) {
    updateGame();
    draw();
    lastTime = timestamp;
  }

  requestAnimationFrame(gameLoop);
}

function startGame() {
  score = 0;
  lives = 3;
  level = 1;
  frameCount = 0;
  gameState = 'playing';
  overlay.classList.add('hidden');
  loadLevel(level);
  playSound('level');
}

function endGame(victory) {
  gameState = victory ? 'victory' : 'gameover';
  overlayTitle.textContent = victory ? 'VICTORY!' : 'GAME OVER';
  overlayTitle.style.color = victory ? '#2a9d8f' : '#e63946';
  overlayText.textContent = `Final Score: ${score} · Level Reached: ${level}`;
  startBtn.textContent = 'PLAY AGAIN';
  overlay.classList.remove('hidden');
}

// ------------------------------------------------------------------
// Event listeners
// ------------------------------------------------------------------

window.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
    e.preventDefault();
  }
});

window.addEventListener('keyup', e => {
  keys[e.key] = false;
});

startBtn.addEventListener('click', () => {
  startGame();
});

// Initial draw
loadLevel(1);
draw();

// Start loop
requestAnimationFrame(gameLoop);
