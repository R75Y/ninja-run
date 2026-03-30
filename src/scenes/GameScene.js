// ─── constants ────────────────────────────────────────────────────────────────
const TILE  = 16;
const SCALE = 3;
const TS    = TILE * SCALE;   // 48px per tile on screen

const WALL_TILE  = 0;    // adjust if walls look wrong
const FLOOR_TILE = 54;   // adjust if floor looks wrong

const FLOOR_TINTS = { 1: 0xffffff, 2: 0x99bbff, 3: 0xff9999 };

// ─── map (30 cols × 20 rows) ──────────────────────────────────────────────────
//  Room A – Lobby       cols 1-9,   rows 1-6
//  Room B – Security    cols 11-18, rows 1-6
//  Room C – Break Room  cols 20-28, rows 1-6
//  Room D – Storage     cols 1-7,   rows 10-17
//  Room E – Guard Stn   cols 9-20,  rows 10-17
//  Room F – Vault       cols 22-28, rows 10-17
const MAP_COLS = 30;
const MAP_ROWS = 20;

function buildMap(floorNum) {
  const W = WALL_TILE, F = FLOOR_TILE;
  const m = Array.from({ length: MAP_ROWS }, () => Array(MAP_COLS).fill(W));

  function fill(c, r, w, h) {
    for (let row = r; row < r + h; row++)
      for (let col = c; col < c + w; col++)
        if (row >= 0 && row < MAP_ROWS && col >= 0 && col < MAP_COLS)
          m[row][col] = F;
  }

  // Top rooms
  fill(1,  1, 9, 6);   // A – Lobby
  fill(11, 1, 8, 6);   // B – Security
  fill(20, 1, 9, 6);   // C – Break Room

  // Top horizontal corridors (2 tiles wide for walkable hallways)
  fill(10, 2, 1, 4);   // A ↔ B
  fill(19, 2, 1, 4);   // B ↔ C

  // Bottom rooms
  fill(1,  10, 7, 8);  // D – Storage
  fill(9,  10, 12, 8); // E – Guard Station (wide)
  fill(22, 10, 7, 8);  // F – Vault

  // E ↔ F corridor: open floors 1-2, vault-locked on floor 3
  if (floorNum !== 3) fill(21, 12, 1, 4);

  // Vertical corridors top → bottom
  fill(4,  7, 2, 3);   // A ↔ D
  fill(14, 7, 2, 3);   // B ↔ E
  fill(25, 7, 2, 3);   // C ↔ F

  return m;
}

// ─── vault door tiles ─────────────────────────────────────────────────────────
const VAULT_DOOR_TILES = [
  { x: 21, y: 12 }, { x: 21, y: 13 },
  { x: 21, y: 14 }, { x: 21, y: 15 },
];

// ─── staircase tile ───────────────────────────────────────────────────────────
const STAIR = { x: 27, y: 15 };

// ─── key spawn pool ───────────────────────────────────────────────────────────
// Key spawns placed in corners / away from guard patrol lines so the
// key doesn't appear to drop from a guard when they die nearby.
const KEY_SPAWNS = [
  { x: 8,  y: 5  },   // Lobby      – far corner near plant
  { x: 11, y: 5  },   // Security   – left edge of room, off patrol line y=3
  { x: 28, y: 5  },   // Break Room – far right corner
  { x: 6,  y: 16 },   // Storage    – lower shelf area, off patrol line y=14
  { x: 9,  y: 17 },   // Guard Station – bottom-left corner, off patrol line y=14
];

// ─── room decoration data ─────────────────────────────────────────────────────
// Each entry: { type, x, y, w, h, color, label? }
// Drawn as pixel-art furniture – purely visual, no physics
const ROOM_DECORATIONS = {
  // Lobby
  A: [
    { type: 'rect',   x: 2,   y: 1.3, w: 6,   h: 0.6,  color: 0x2c1a4a, border: 0x9b59b6, label: 'RECEPTION' },
    { type: 'rect',   x: 1.3, y: 4,   w: 0.7, h: 0.7,  color: 0x1a3a1a, border: 0x2ecc71 },
    { type: 'rect',   x: 1.3, y: 5,   w: 0.7, h: 0.7,  color: 0x1a3a1a, border: 0x2ecc71 },
    { type: 'circle', x: 8.5, y: 1.5, r: 0.4, color: 0x1a3a1a, border: 0x27ae60 },
    { type: 'circle', x: 8.5, y: 5.5, r: 0.4, color: 0x1a3a1a, border: 0x27ae60 },
    { type: 'screen', x: 4,   y: 1.3, color: 0x0088ff },
    { type: 'screen', x: 5.5, y: 1.3, color: 0x0088ff },
  ],
  // Security
  B: [
    { type: 'rect',   x: 12.5, y: 1.3, w: 4, h: 0.7, color: 0x1a1a3a, border: 0x3498db, label: 'SECURITY DESK' },
    { type: 'screen', x: 13,   y: 1.3, color: 0x00ff44 },
    { type: 'screen', x: 14.5, y: 1.3, color: 0xff4400 },
    { type: 'screen', x: 16,   y: 1.3, color: 0x0088ff },
    { type: 'rect',   x: 11.3, y: 3,   w: 0.7, h: 2, color: 0x222222, border: 0x555555 },
    { type: 'rect',   x: 17.5, y: 3,   w: 0.7, h: 2, color: 0x222222, border: 0x555555 },
  ],
  // Break Room
  C: [
    { type: 'circle', x: 24.5, y: 3.5, r: 1.4, color: 0x1a1a2a, border: 0x555577 },
    { type: 'rect',   x: 23.7, y: 2.0, w: 0.8, h: 0.8, color: 0x2a2a3a, border: 0x7777aa },
    { type: 'rect',   x: 25.5, y: 2.0, w: 0.8, h: 0.8, color: 0x2a2a3a, border: 0x7777aa },
    { type: 'rect',   x: 23.7, y: 4.8, w: 0.8, h: 0.8, color: 0x2a2a3a, border: 0x7777aa },
    { type: 'rect',   x: 25.5, y: 4.8, w: 0.8, h: 0.8, color: 0x2a2a3a, border: 0x7777aa },
    { type: 'rect',   x: 22.3, y: 3.1, w: 0.8, h: 0.8, color: 0x2a2a3a, border: 0x7777aa },
    { type: 'rect',   x: 26.0, y: 3.1, w: 0.8, h: 0.8, color: 0x2a2a3a, border: 0x7777aa },
  ],
  // Storage
  D: [
    { type: 'shelf', x: 1.5, y: 11, w: 4.5 },
    { type: 'shelf', x: 1.5, y: 13, w: 4.5 },
    { type: 'shelf', x: 1.5, y: 15, w: 4.5 },
    { type: 'rect',  x: 1.3, y: 16.5, w: 0.9, h: 0.9, color: 0x3a2a1a, border: 0x8b6914 },
    { type: 'rect',  x: 2.4, y: 16.5, w: 0.9, h: 0.9, color: 0x3a2a1a, border: 0x8b6914 },
    { type: 'rect',  x: 3.5, y: 16.5, w: 0.9, h: 0.9, color: 0x3a2a1a, border: 0x8b6914 },
    { type: 'rect',  x: 5.5, y: 16.5, w: 0.9, h: 0.9, color: 0x3a2a1a, border: 0x8b6914 },
  ],
  // Guard Station
  E: [
    { type: 'rect',   x: 10,  y: 10.3, w: 5,  h: 0.7, color: 0x1a1a2a, border: 0xe74c3c, label: 'GUARD DESK' },
    { type: 'screen', x: 11,  y: 10.3, color: 0xff0000 },
    { type: 'screen', x: 13,  y: 10.3, color: 0xff4400 },
    { type: 'rect',   x: 9.3, y: 13,   w: 4,  h: 0.4, color: 0x222233, border: 0x445566 },
    { type: 'rect',   x: 15,  y: 13,   w: 4,  h: 0.4, color: 0x222233, border: 0x445566 },
    { type: 'rect',   x: 9.3, y: 15.5, w: 0.5, h: 2,  color: 0x222233, border: 0x334455 },
    { type: 'rect',   x: 19.5,y: 15.5, w: 0.5, h: 2,  color: 0x222233, border: 0x334455 },
  ],
  // Vault
  F: [
    { type: 'rect',   x: 22.3, y: 10.3, w: 6.5, h: 7.5, color: 0x0a0a14, border: 0xf1c40f, label: 'VAULT' },
    { type: 'circle', x: 25.5, y: 14,   r: 2,   color: 0x0f0f1a, border: 0xd4aa00 },
    { type: 'circle', x: 25.5, y: 14,   r: 1.2, color: 0x1a1a08, border: 0xf1c40f },
    { type: 'screen', x: 24,   y: 11,   color: 0xf1c40f },
    { type: 'screen', x: 26.5, y: 11,   color: 0xf1c40f },
  ],
};

// ─── guard configs ────────────────────────────────────────────────────────────
// visionCone: half-angle in degrees for guard sight cone
const GUARD_CONFIGS = {
  1: {
    hp: 1, speed: 55, visionRange: 100, visionCone: 55, alertSpread: false,
    guards: [
      { wx: [12, 17], wy: [3, 3] },
      { wx: [21, 27], wy: [3, 3] },
      { wx: [2,  5],  wy: [14,14] },
      { wx: [10, 18], wy: [14,14] },
    ]
  },
  2: {
    hp: 2, speed: 72, visionRange: 130, visionCone: 70, alertSpread: true,
    guards: [
      { wx: [12, 17], wy: [3, 3]  },
      { wx: [21, 27], wy: [3, 3],  hasGun: true },
      { wx: [2,  5],  wy: [11,16] },
      { wx: [10, 18], wy: [11,16], hasGun: true },
      // Corridor patrol — creates dangerous timing window with room guards
      { wx: [14, 14], wy: [7, 9]  },
      { wx: [25, 25], wy: [7, 9],  hasGun: true },
    ]
  },
  3: {
    hp: 3, speed: 112, visionRange: 160, visionCone: 88, alertSpread: true,
    guards: [
      { wx: [2,  7],  wy: [2, 5],   hasGun: true },
      { wx: [12, 14], wy: [2, 5]  },
      { wx: [15, 17], wy: [2, 5],   hasGun: true },
      { wx: [21, 27], wy: [2, 5]  },
      { wx: [2,  5],  wy: [11,16],  hasGun: true },
      { wx: [10, 18], wy: [11,16] },
      // Vault room guards (spec: vault guarded by 2)
      { wx: [23, 27], wy: [12,16],  hasGun: true },
      { wx: [23, 27], wy: [14,16] },
    ]
  }
};

// ─────────────────────────────────────────────────────────────────────────────
class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  init(data) {
    this.currentFloor      = data.floor        || 1;
    this.playerHP          = data.hp           ?? 5;
    this.keyFloor          = data.keyFloor     ?? Phaser.Math.Between(1, 3);
    this.hasKey            = data.hasKey       || false;
    this.guardsKilled      = data.guardsKilled || 0;
    this.playerWeapon      = data.weapon       || 'sword';
    // Reset per-run flags so they don't persist across floor restarts
    this._advancing        = false;
    this._winning          = false;
    this.gameOverTriggered = false;
    this._stairIcon        = null;
    this._stunTimer        = 0;
  }

  create() {
    const cfg = GUARD_CONFIGS[this.currentFloor];

    // ── tilemap ───────────────────────────────────────────────────────────────
    const mapData = buildMap(this.currentFloor);
    const map = this.make.tilemap({ data: mapData, tileWidth: TILE, tileHeight: TILE });
    const tileset = map.addTilesetImage('tileset', 'tileset', TILE, TILE, 0, 0);
    this.layer = map.createLayer(0, tileset, 0, 0);
    this.layer.setScale(SCALE);
    this.layer.setCollision([WALL_TILE]);
    this.layer.setTint(FLOOR_TINTS[this.currentFloor]);

    const mapW = MAP_COLS * TS;
    const mapH = MAP_ROWS * TS;

    this.physics.world.setBounds(0, 0, mapW, mapH);
    this.cameras.main.setBounds(0, 0, mapW, mapH);

    // ── room decorations ──────────────────────────────────────────────────────
    this._drawBuildingOverlays();
    this._drawDecorations();
    this._drawRoomLabels();

    // ── player ────────────────────────────────────────────────────────────────
    this.player = this.physics.add.sprite(5 * TS, 3.5 * TS, 'player');
    this.player.setScale(SCALE).setDepth(10).setCollideWorldBounds(true);
    this.player.setBodySize(12, 12);
    this.player.play('player-idle');
    this.player.setAlpha(0);
    this.playerGfx = this.add.graphics().setDepth(10);

    this.playerFacing    = 'down';
    this.attackCooldown  = 0;
    this.hitCooldown     = 0;
    this.stepTimer       = 0;
    this.isBlocking      = false;
    this._slashTime      = 0;
    this._playerHitFlash = false;

    // ── shuriken texture (generated once, reused on floor restarts) ───────────
    if (!this.textures.exists('shuriken')) {
      const tg = this.make.graphics({ add: false });
      // 4-pointed spinning star
      const pts = 8, R = 10, r = 4, cx = 12, cy = 12;
      tg.fillStyle(0xdddddd, 1);
      tg.beginPath();
      for (let i = 0; i < pts; i++) {
        const ang = (i / pts) * Math.PI * 2 - Math.PI / 2;
        const rad = i % 2 === 0 ? R : r;
        if (i === 0) tg.moveTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
        else         tg.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
      }
      tg.closePath();
      tg.fillPath();
      tg.fillStyle(0xaaaaaa, 1);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 - Math.PI / 4;
        const ax = cx + Math.cos(ang) * R * 0.6,        ay = cy + Math.sin(ang) * R * 0.6;
        const bx = cx + Math.cos(ang + 0.4) * r * 1.2, by = cy + Math.sin(ang + 0.4) * r * 1.2;
        tg.beginPath();
        tg.moveTo(cx, cy);
        tg.lineTo(ax, ay);
        tg.lineTo(bx, by);
        tg.closePath();
        tg.fillPath();
      }
      tg.fillStyle(0x333333, 1);
      tg.fillCircle(cx, cy, 2.5);
      tg.lineStyle(1, 0xffffff, 0.5);
      tg.strokeCircle(cx, cy, 9);
      tg.generateTexture('shuriken', 24, 24);
      tg.destroy();
    }

    // ── sword (drawn via graphics so orientation is 100% explicit) ───────────
    this.sword = this.add.graphics().setDepth(11);

    // ── block shield gfx ──────────────────────────────────────────────────────
    this.shieldGfx = this.add.graphics().setDepth(13);

    // ── colliders ─────────────────────────────────────────────────────────────
    this.physics.add.collider(this.player, this.layer);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    // ── guards ────────────────────────────────────────────────────────────────
    this.guards     = [];
    this.guardGroup = this.physics.add.group();
    cfg.guards.forEach(gd => this._spawnGuard(gd, cfg));
    this.physics.add.collider(this.guardGroup, this.layer);
    this.physics.add.collider(this.guardGroup, this.guardGroup);

    // ── throwable shurikens ───────────────────────────────────────────────────
    this.shurikenAmmo    = 5;
    this.shurikenCooldown = 0;
    this.shurikenGroup  = this.physics.add.group();
    this.physics.add.overlap(this.shurikenGroup, this.guardGroup,
      (shuriken, guard) => {
        if (!shuriken.active || guard.state === 'dead') return;
        shuriken.destroy();
        this._hitGuard(guard);
      }, null, this);

    // ── bullets ───────────────────────────────────────────────────────────────
    if (!this.textures.exists('bullet')) {
      const bg = this.make.graphics({ add: false });
      bg.fillStyle(0xffdd00, 1);
      bg.fillEllipse(6, 3, 12, 6);
      bg.fillStyle(0xffffff, 0.7);
      bg.fillEllipse(8, 3, 5, 3);
      bg.generateTexture('bullet', 12, 6);
      bg.destroy();
    }
    // Separate groups: player bullets only hit guards, guard bullets only hit player
    this.playerBullets = this.physics.add.group();
    this.guardBullets  = this.physics.add.group();

    this.physics.add.overlap(this.playerBullets, this.guardGroup, (bullet, guard) => {
      if (!bullet.active || guard.state === 'dead') return;
      bullet.destroy();
      this._hitGuard(guard);
    }, null, this);

    // Guard bullet hits are checked manually in update() to avoid
    // Phaser's physics separation logic pushing the player on overlap.

    // ── key pickup ────────────────────────────────────────────────────────────
    // Key drops from the last guard killed on floor 3 (see _killGuard)
    this.keySprite = null;

    // ── staircase / vault ─────────────────────────────────────────────────────
    this.stairLocked   = true;
    this.vaultUnlocked = false;
    this.stairGfx = this.add.graphics().setDepth(7);
    this._drawStair();
    if (this.currentFloor === 3) this._buildVaultDoor();

    // ── inputs ────────────────────────────────────────────────────────────────
    this.keys = this.input.keyboard.addKeys({
      up:       Phaser.Input.Keyboard.KeyCodes.W,
      down:     Phaser.Input.Keyboard.KeyCodes.S,
      left:     Phaser.Input.Keyboard.KeyCodes.A,
      right:    Phaser.Input.Keyboard.KeyCodes.D,
      upArr:    Phaser.Input.Keyboard.KeyCodes.UP,
      downArr:  Phaser.Input.Keyboard.KeyCodes.DOWN,
      leftArr:  Phaser.Input.Keyboard.KeyCodes.LEFT,
      rightArr: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      attack:   Phaser.Input.Keyboard.KeyCodes.SPACE,
      block:    Phaser.Input.Keyboard.KeyCodes.SHIFT,
      throwKey: Phaser.Input.Keyboard.KeyCodes.E,
    });
    this.input.on('pointerdown', (ptr) => {
      if (ptr.y > this.scale.height - 140) return;
      if (this.playerWeapon === 'gun') this._doShoot(); else this._doAttack();
    });

    // ── UI overlay ────────────────────────────────────────────────────────────
    this.scene.launch('UIScene', {
      floor: this.currentFloor, hp: this.playerHP,
      totalGuards: this.guards.length, hasKey: this.hasKey,
    });
    this.uiScene = this.scene.get('UIScene');

    // ── floor entry flash ─────────────────────────────────────────────────────
    const NAMES = ['', 'LOBBY — Floor 1', 'SECURITY — Floor 2', 'EXECUTIVE — Floor 3'];
    const COLORS = ['', '#aaffaa', '#aaaaff', '#ffaaaa'];
    const lbl = this.add.text(400, 280, NAMES[this.currentFloor], {
      fontSize: '34px', fontFamily: 'monospace',
      color: COLORS[this.currentFloor], stroke: '#000', strokeThickness: 5,
    }).setScrollFactor(0).setDepth(100).setOrigin(0.5);
    this.tweens.add({ targets: lbl, alpha: 0, delay: 2000, duration: 700, onComplete: () => lbl.destroy() });

    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  // ─── building overlays: floor colors, carpet, door frames ────────────────
  _drawBuildingOverlays() {
    const g = this.add.graphics().setDepth(2);
    const T = TS;

    // Room floor tints – richer, more saturated colours per room
    const rooms = [
      { x:1, y:1, w:9, h:6, col:0x2d1455, a:0.50 },   // A Lobby – deep violet carpet
      { x:11,y:1, w:8, h:6, col:0x0a1f3d, a:0.48 },   // B Security – deep navy tile
      { x:20,y:1, w:9, h:6, col:0x0a2d0a, a:0.44 },   // C Break Room – deep green tile
      { x:1, y:10,w:7, h:8, col:0x2a1800, a:0.48 },   // D Storage – warm brown concrete
      { x:9, y:10,w:12,h:8, col:0x200000, a:0.52 },   // E Guard Station – dark crimson
      { x:22,y:10,w:7, h:8,
        col: this.currentFloor === 3 ? 0x050408 : 0x0a1a10,
        a:   this.currentFloor === 3 ? 0.68     : 0.42 },  // F Vault (fl3) / Records (fl1-2)
    ];
    rooms.forEach(r => {
      g.fillStyle(r.col, r.a);
      g.fillRect(r.x * T, r.y * T, r.w * T, r.h * T);
    });

    // Lobby: broad central carpet with decorative border
    g.fillStyle(0x5a0a0a, 0.55);
    g.fillRect(2*T, 1.5*T, 7*T, 5*T);
    g.lineStyle(3, 0xcc2222, 0.7);
    g.strokeRect(2*T, 1.5*T, 7*T, 5*T);
    g.lineStyle(1.5, 0xff5555, 0.4);
    g.strokeRect(2.3*T, 1.8*T, 6.4*T, 4.4*T);

    // Security: checkerboard floor hint (brighter)
    for (let cx=11; cx<19; cx++) for (let cy=1; cy<7; cy++) {
      if ((cx+cy)%2===0) { g.fillStyle(0xaabbdd, 0.08); g.fillRect(cx*T, cy*T, T, T); }
    }

    // Break Room: warm tiled pattern
    for (let cx=20; cx<29; cx++) for (let cy=1; cy<7; cy++) {
      if ((cx+cy)%2===0) { g.fillStyle(0xaaddaa, 0.07); g.fillRect(cx*T, cy*T, T, T); }
    }

    // Guard Station: warning stripes on floor (brighter)
    for (let i=0; i<8; i++) {
      g.fillStyle(i%2===0 ? 0xffcc00 : 0x000000, 0.20);
      g.fillRect((9+i*1.5)*T, 17*T, 1.5*T, 0.75*T);
    }
    // Guard Station: additional alert lines near entrance
    g.lineStyle(2, 0xff4400, 0.25);
    for (let row=11; row<18; row++) g.lineBetween(9*T, row*T+T*0.5, 9*T+T*0.4, row*T+T*0.5);

    // Corridor floors – subtle highlight to make navigation clear
    g.fillStyle(0x334455, 0.35);
    g.fillRect(10*T, 2*T, T, 4*T);   // A↔B horizontal
    g.fillRect(19*T, 2*T, T, 4*T);   // B↔C horizontal
    g.fillStyle(0x332244, 0.30);
    g.fillRect(4*T, 7*T, 2*T, 3*T);  // A↔D vertical
    g.fillRect(14*T, 7*T, 2*T, 3*T); // B↔E vertical
    g.fillRect(25*T, 7*T, 2*T, 3*T); // C↔F vertical

    // ── door frames at corridor mouths ─────────────────────────────────────
    const doorCol = 0xf1c40f;
    const doorFrame = (cx, cy, horiz) => {
      g.lineStyle(3, doorCol, 0.90);
      if (horiz) {
        // vertical door frame (horizontal passage)
        g.lineBetween(cx*T, cy*T,     cx*T,     cy*T + T);
        g.lineBetween(cx*T + T, cy*T, cx*T + T, cy*T + T);
        g.lineStyle(1.5, doorCol, 0.5);
        g.lineBetween(cx*T, cy*T,     cx*T + T, cy*T);
        g.lineBetween(cx*T, cy*T + T, cx*T + T, cy*T + T);
      } else {
        // horizontal door frame (vertical passage)
        g.lineBetween(cx*T,     cy*T, cx*T + T,     cy*T);
        g.lineBetween(cx*T,     cy*T + T, cx*T + T, cy*T + T);
        g.lineStyle(1.5, doorCol, 0.5);
        g.lineBetween(cx*T, cy*T,     cx*T, cy*T + T);
        g.lineBetween(cx*T + T, cy*T, cx*T + T, cy*T + T);
      }
    };

    // Horizontal corridor door frames
    doorFrame(10, 2, true);   // A↔B top
    doorFrame(10, 4, true);   // A↔B bottom
    doorFrame(19, 2, true);   // B↔C top
    doorFrame(19, 4, true);   // B↔C bottom

    // Vertical corridor door frames
    doorFrame(4,  7,  false);  // A↔D top
    doorFrame(4,  9,  false);  // A↔D bottom
    doorFrame(14, 7,  false);  // B↔E top
    doorFrame(14, 9,  false);  // B↔E bottom
    doorFrame(25, 7,  false);  // C↔F top
    doorFrame(25, 9,  false);  // C↔F bottom

    // ── hallway center line markings ───────────────────────────────────────
    g.lineStyle(2, 0xffffff, 0.12);
    // Horizontal halls
    g.lineBetween(10*T+T/2, 2*T, 10*T+T/2, 6*T);
    g.lineBetween(19*T+T/2, 2*T, 19*T+T/2, 6*T);
    // Vertical halls
    g.lineBetween(4*T+T, 7*T, 4*T+T, 10*T);
    g.lineBetween(14*T+T, 7*T, 14*T+T, 10*T);
    g.lineBetween(25*T+T, 7*T, 25*T+T, 10*T);

    // ── wall trim (baseboard) along all room edges ─────────────────────────
    g.lineStyle(2.5, 0x6655aa, 0.6);
    rooms.forEach(r => g.strokeRect(r.x*T, r.y*T, r.w*T, r.h*T));
    // Bright inner highlight on top/left edges for depth illusion
    g.lineStyle(1, 0xaaaacc, 0.25);
    rooms.forEach(r => {
      g.lineBetween(r.x*T, r.y*T, (r.x+r.w)*T, r.y*T);
      g.lineBetween(r.x*T, r.y*T, r.x*T, (r.y+r.h)*T);
    });
  }

  // ─── furniture & room decorations ────────────────────────────────────────
  _drawDecorations() {
    const g = this.add.graphics().setDepth(6);
    const T = TS;

    // ── helpers ──────────────────────────────────────────────────────────────
    const desk = (x, y, w, h, col = 0x1e0a3a, border = 0x9b59b6) => {
      g.fillStyle(0x000000, 0.3);  g.fillRect(x+3, y+3, w, h);
      g.fillStyle(col, 0.95);      g.fillRect(x, y, w, h);
      g.fillStyle(0xffffff, 0.1);  g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h);
      g.lineStyle(1.5, border, 0.9); g.strokeRect(x, y, w, h);
    };

    const chair = (x, y, col = 0x1a0a2a) => {
      g.fillStyle(col, 0.9);    g.fillRect(x-8, y-8, 16, 16);
      g.lineStyle(1, 0x555577, 0.7); g.strokeRect(x-8, y-8, 16, 16);
      g.fillStyle(col, 0.85);   g.fillRect(x-8, y-14, 16, 7);
      g.lineStyle(1, 0x555577, 0.6); g.strokeRect(x-8, y-14, 16, 7);
      g.fillStyle(0xffffff, 0.06); g.fillRect(x-7, y-13, 14, 2);
    };

    const plant = (x, y) => {
      g.fillStyle(0x5a3510, 0.9); g.fillRect(x-7, y+4, 14, 11);
      g.lineStyle(1, 0x8b6914, 0.7); g.strokeRect(x-7, y+4, 14, 11);
      g.fillStyle(0x0d3d0d, 0.9); g.fillCircle(x, y-4, 13);
      g.fillStyle(0x1a5c1a, 0.8); g.fillCircle(x-5, y-9, 9);
      g.fillStyle(0x1a5c1a, 0.8); g.fillCircle(x+5, y-8, 8);
      g.fillStyle(0x27ae60, 0.4); g.fillCircle(x-2, y-6, 5);
    };

    const monitor = (x, y, scr = 0x0088ff) => {
      g.fillStyle(0x111111, 0.9); g.fillRect(x-13, y-9, 26, 22);
      g.lineStyle(1, 0x444444, 0.8); g.strokeRect(x-13, y-9, 26, 22);
      g.fillStyle(scr, 0.7);      g.fillRect(x-11, y-7, 22, 17);
      g.lineStyle(1, scr, 0.25);
      for (let i=0;i<3;i++) g.lineBetween(x-11, y-3+i*5, x+11, y-3+i*5);
      g.fillStyle(0x333333, 0.8); g.fillRect(x-3, y+13, 6, 5);
      g.fillRect(x-7, y+17, 14, 3);
    };

    const locker = (x, y, col = 0x1a2a3a) => {
      g.fillStyle(col, 0.9);      g.fillRect(x-9, y-20, 18, 40);
      g.lineStyle(1.5, 0x2a3a4a, 0.85); g.strokeRect(x-9, y-20, 18, 40);
      g.lineStyle(1, 0x2a3a4a, 0.5);
      g.lineBetween(x, y-20, x, y+20);
      g.lineBetween(x-9, y, x+9, y);
      g.fillStyle(0x888888, 0.8);
      g.fillRect(x-4, y-8, 3, 5); g.fillRect(x+1, y-8, 3, 5);
    };

    const shelf = (x, y, w, items = [0xcc2222,0x2244cc,0x22aa44,0xaaaa22,0xaa44aa]) => {
      g.fillStyle(0x000000, 0.2); g.fillRect(x+2, y+2, w, 13);
      g.fillStyle(0x3a2210, 0.95); g.fillRect(x, y, w, 13);
      g.lineStyle(1.5, 0x8b6914, 0.9); g.strokeRect(x, y, w, 13);
      const iw = Math.floor(w / items.length);
      items.forEach((c, i) => {
        const ih = 10 + (i % 3) * 5;
        g.fillStyle(c, 0.85); g.fillRect(x + i*iw + 2, y-ih, iw-4, ih);
        g.lineStyle(0.5, 0x000000, 0.4); g.strokeRect(x + i*iw+2, y-ih, iw-4, ih);
      });
    };

    const barrel = (x, y, col = 0x2a1a0a) => {
      g.fillStyle(col, 0.9);      g.fillEllipse(x, y, 26, 22);
      g.lineStyle(2, 0x8b6914, 0.85); g.strokeEllipse(x, y, 26, 22);
      g.lineStyle(1.5, 0x5a4a2a, 0.6);
      g.lineBetween(x-11, y-3, x+11, y-3);
      g.lineBetween(x-12, y+3, x+12, y+3);
      g.fillStyle(0x8b6914, 0.3); g.fillEllipse(x, y-4, 18, 8);
    };

    const crate = (x, y, s = 24, col = 0x3a2a10) => {
      g.fillStyle(0x000000, 0.25); g.fillRect(x-s/2+3, y-s/2+3, s, s);
      g.fillStyle(col, 0.9);      g.fillRect(x-s/2, y-s/2, s, s);
      g.lineStyle(2, 0x8b6914, 0.85); g.strokeRect(x-s/2, y-s/2, s, s);
      g.lineStyle(1.5, 0x8b6914, 0.4);
      g.lineBetween(x-s/2, y-s/2, x+s/2, y+s/2);
      g.lineBetween(x+s/2, y-s/2, x-s/2, y+s/2);
    };

    const vending = (x, y) => {
      g.fillStyle(0x0a0a1a, 0.95); g.fillRect(x-18, y-36, 36, 72);
      g.lineStyle(2, 0x3344cc, 0.9); g.strokeRect(x-18, y-36, 36, 72);
      const vc = [0xff3333,0x3366ff,0x33cc33,0xffcc00,0xff66ff,0x33cccc];
      for (let r=0;r<3;r++) for (let c=0;c<2;c++) {
        g.fillStyle(vc[r*2+c], 0.8); g.fillRect(x-14+c*16, y-28+r*18, 13, 14);
        g.lineStyle(0.5, 0xffffff, 0.2); g.strokeRect(x-14+c*16, y-28+r*18, 13, 14);
      }
      g.fillStyle(0x00ff44, 0.55); g.fillRect(x-13, y+24, 26, 10);
      g.fillStyle(0x111111, 0.9); g.fillRect(x-9, y+36, 18, 4);
    };

    const weaponRack = (x, y) => {
      g.fillStyle(0x111111, 0.9); g.fillRect(x-6, y-32, 12, 64);
      g.lineStyle(1, 0x333333, 0.8); g.strokeRect(x-6, y-32, 12, 64);
      for (let i=0;i<5;i++) {
        const wy = y - 24 + i * 11;
        g.lineStyle(2, 0x555566, 0.9);
        g.lineBetween(x, wy, x, wy+8);
        g.lineStyle(1.5, 0x777788, 0.7);
        g.lineBetween(x-5, wy+6, x+5, wy+6);
        g.fillStyle(0x5a4a3a, 0.8); g.fillRect(x-4, wy+7, 8, 3);
      }
    };

    const light = (x, y, r = 16, col = 0xffffaa) => {
      g.fillStyle(col, 0.25); g.fillCircle(x, y, r);
      g.lineStyle(1, col, 0.5); g.strokeCircle(x, y, r);
      g.fillStyle(col, 0.6); g.fillCircle(x, y, 5);
    };

    const chest = (x, y) => {
      g.fillStyle(0x000000, 0.25); g.fillRect(x-15, y-8, 30, 22);
      g.fillStyle(0x3a2a10, 0.95); g.fillRect(x-14, y-9, 28, 21);
      g.fillStyle(0x5a4a20, 0.8); g.fillRect(x-14, y-9, 28, 10);
      g.lineStyle(2, 0xd4aa00, 0.9); g.strokeRect(x-14, y-9, 28, 21);
      g.lineStyle(1, 0xd4aa00, 0.5); g.lineBetween(x-14, y+1, x+14, y+1);
      g.fillStyle(0xd4aa00, 0.9); g.fillRect(x-4, y-5, 8, 7);
      g.fillStyle(0x111111, 0.8); g.fillRect(x-2, y-3, 4, 3);
    };

    // ── ROOM A – LOBBY ────────────────────────────────────────────────────────
    // Entry mat – wider and more prominent
    g.fillStyle(0x880000, 0.80); g.fillRect(1.1*T, 3.3*T, 1.1*T, 1.4*T);
    g.lineStyle(2, 0xff3333, 0.85); g.strokeRect(1.1*T, 3.3*T, 1.1*T, 1.4*T);
    g.lineStyle(1, 0xff6666, 0.5);
    g.lineBetween(1.1*T, 3.85*T, 2.2*T, 3.85*T);
    g.lineBetween(1.55*T, 3.3*T, 1.55*T, 4.7*T);

    // Reception desk (L-shape)
    desk(2.5*T, 1.5*T, 5.5*T, 0.85*T, 0x280f4a, 0xb06aff);
    desk(2.5*T, 1.5*T, 0.85*T, 2.2*T, 0x280f4a, 0xb06aff);
    this.add.text(5.3*T, 1.62*T, 'RECEPTION', {fontSize:'7px', fontFamily:'monospace', color:'#b06aff'}).setOrigin(0.5).setDepth(7);

    // Monitors on desk (brighter)
    monitor(3.8*T, 1.8*T, 0x00aaff);
    monitor(5.3*T, 1.8*T, 0x00ddff);
    monitor(6.8*T, 1.8*T, 0x6677ff);

    // Waiting area chairs
    [4*T,4.8*T,5.6*T].forEach(cy => chair(1.8*T, cy, 0x3a1a5a));
    [1.8*T,2.7*T,3.6*T].forEach(cx => chair(cx, 5.6*T, 0x3a1a5a));

    // Small table in waiting area
    desk(3.5*T, 4.8*T, 1.2*T, 0.7*T, 0x181830, 0x5566aa);
    g.fillStyle(0x4a4a7a, 0.7); g.fillRect(3.7*T, 4.9*T, 0.4*T, 0.15*T);

    // Plants in corners (extra plant near entry)
    plant(1.5*T, 1.8*T); plant(8.6*T, 1.6*T); plant(8.6*T, 5.8*T); plant(1.5*T, 5.8*T);

    // Overhead lights (brighter, more spread)
    [2.5*T, 4.5*T, 6.5*T, 8.5*T].forEach(lx => light(lx, 1.35*T, 20, 0xddccff));

    // Illumination pools on floor
    [2.5*T, 4.5*T, 6.5*T].forEach(lx => {
      g.fillStyle(0xddccff, 0.06); g.fillCircle(lx, 3*T, T*1.2);
    });

    // Sign on wall (brighter and larger)
    g.fillStyle(0x330044, 0.9); g.fillRect(3.2*T, 0.75*T, 4.6*T, 0.5*T);
    g.lineStyle(1.5, 0xb06aff, 0.85); g.strokeRect(3.2*T, 0.75*T, 4.6*T, 0.5*T);
    this.add.text(5.5*T, T, 'AUTHORISED PERSONNEL ONLY', {fontSize:'6px', fontFamily:'monospace', color:'#cc88ff'}).setOrigin(0.5).setDepth(7);

    // ── ROOM B – SECURITY ─────────────────────────────────────────────────────
    // Long desk
    desk(11.5*T, 1.5*T, 6*T, 0.85*T, 0x0a1525, 0x3498db);
    this.add.text(14.5*T, 1.62*T, 'SECURITY DESK', {fontSize:'7px', fontFamily:'monospace', color:'#3498db'}).setOrigin(0.5).setDepth(7);

    // Monitors (different alert colors)
    monitor(12.2*T, 1.8*T, 0x00ff44);
    monitor(13.7*T, 1.8*T, 0xff4400);
    monitor(15.2*T, 1.8*T, 0x0099ff);
    monitor(16.7*T, 1.8*T, 0xff0000);

    // Chair behind desk
    chair(14.5*T, 2.9*T, 0x0a1525);

    // Filing cabinets row
    [3.2*T, 4.2*T, 5.2*T].forEach(dy => locker(11.5*T, dy, 0x1a2a3a));

    // Alarm panel
    desk(17.5*T, 3*T, 0.85*T, 2*T, 0x1a0000, 0xff0000);
    this.add.text(17.93*T, 3.1*T, 'ALARM', {fontSize:'5px', fontFamily:'monospace', color:'#ff0000'}).setOrigin(0.5).setDepth(7);
    [[0xff0000,3.5],[0x00ff00,3.9],[0xffff00,4.3]].forEach(([c,y]) => {
      g.fillStyle(c, 0.8); g.fillCircle(17.93*T, y*T, 7);
      g.lineStyle(1, c, 0.5); g.strokeCircle(17.93*T, y*T, 7);
    });

    // Camera monitor (wall-mounted)
    desk(17.3*T, 1.3*T, 1.2*T, 0.9*T, 0x0a0a1a, 0x2255aa);
    monitor(17.9*T, 1.7*T, 0x004488);
    this.add.text(17.9*T, 1.25*T, 'CAM', {fontSize:'5px', fontFamily:'monospace', color:'#2255aa'}).setOrigin(0.5).setDepth(7);

    // Overhead lights
    [12.5*T, 15.5*T].forEach(lx => light(lx, 1.3*T, 14, 0xaaccff));

    // ── ROOM C – BREAK ROOM ───────────────────────────────────────────────────
    // Round table
    g.fillStyle(0x0a0a1a, 0.85); g.fillCircle(24.5*T, 3.5*T, 1.5*T);
    g.lineStyle(2.5, 0x445566, 0.9); g.strokeCircle(24.5*T, 3.5*T, 1.5*T);
    g.fillStyle(0x1a1a2a, 0.7); g.fillCircle(24.5*T, 3.5*T, 1.25*T);
    // Table legs
    [[0.5,0.5],[0.5,-0.5],[-0.5,0.5],[-0.5,-0.5]].forEach(([dx,dy]) => {
      g.fillStyle(0x333344, 0.8); g.fillCircle(24.5*T+dx*0.9*T, 3.5*T+dy*0.9*T, 4);
    });

    // Chairs around table (6)
    for (let i=0;i<6;i++) {
      const a = (i/6)*Math.PI*2 - Math.PI/2;
      chair(24.5*T + Math.cos(a)*2*T, 3.5*T + Math.sin(a)*2*T, 0x1a2233);
    }

    // Coffee cups on table
    [[24*T,3.2*T,0xaa6622],[25*T,3.7*T,0x884411],[24.7*T,3.1*T,0xaa8844]].forEach(([cx,cy,c]) => {
      g.fillStyle(c, 0.7); g.fillCircle(cx, cy, 5);
      g.lineStyle(1, 0xffffff, 0.2); g.strokeCircle(cx, cy, 5);
    });

    // Vending machine
    vending(28.5*T, 3.5*T);

    // Coffee station
    desk(20.2*T, 1.5*T, 1.6*T, 0.8*T, 0x2a1a0a, 0x8b6914);
    g.fillStyle(0x1a1a1a, 0.9); g.fillRect(20.3*T, 1.55*T, 0.55*T, 0.55*T);
    g.fillStyle(0x3a2000, 0.95); g.fillCircle(20.55*T, 2*T, 8);
    g.fillStyle(0x110800, 0.9); g.fillCircle(20.55*T, 2*T, 5);
    this.add.text(21.15*T, 1.65*T, 'COFFEE', {fontSize:'5px', fontFamily:'monospace', color:'#8b6914'}).setOrigin(0.5).setDepth(7);

    // Microwave
    desk(20.2*T, 2.5*T, 1.2*T, 0.7*T, 0x111111, 0x444444);
    g.fillStyle(0x333333, 0.9); g.fillRect(20.3*T, 2.6*T, 0.7*T, 0.5*T);
    g.lineStyle(1, 0x00ff00, 0.6); g.strokeRect(20.3*T, 2.6*T, 0.7*T, 0.5*T);

    // Fridge
    desk(20.2*T, 3.5*T, 1.2*T, 2*T, 0x0a0a1a, 0x2a2a4a);
    g.lineStyle(1, 0x333355, 0.5); g.lineBetween(20.2*T, 4.5*T, 21.4*T, 4.5*T);
    g.fillStyle(0x777788, 0.7); g.fillRect(20.8*T, 3.6*T, 0.2*T, 0.8*T);
    g.fillRect(20.8*T, 4.6*T, 0.2*T, 0.8*T);

    // Trash can
    g.fillStyle(0x111111, 0.85); g.fillRect(28.3*T, 5.5*T, 0.55*T, 0.65*T);
    g.lineStyle(1, 0x333333, 0.8); g.strokeRect(28.3*T, 5.5*T, 0.55*T, 0.65*T);
    g.fillStyle(0x222222, 0.9); g.fillRect(28.25*T, 5.45*T, 0.65*T, 0.12*T);

    // Overhead lights
    [22*T, 25.5*T, 28*T].forEach(lx => light(lx, 1.3*T, 14, 0xffeecc));

    // ── ROOM D – STORAGE ─────────────────────────────────────────────────────
    const shelfPalettes = [
      [0xcc2222,0x2244cc,0x22aa44,0xaaaa22,0xaa44aa,0x44aaaa],
      [0x3a8b8b,0x8b4a1a,0x2233bb,0x888888,0x4a8b1a,0xcc6622],
      [0x8b1a4a,0x1a8b8b,0x8b6a1a,0x3a1a8b,0x8b3a3a,0x228844],
      [0x6644aa,0xaa4466,0x44aa66,0xaa9922,0x2266aa,0xaa6644],
    ];
    for (let row=0;row<4;row++)
      shelf(1.5*T, (11.4+row*1.6)*T, 5*T, shelfPalettes[row]);

    // Crate stacks
    crate(6.5*T, 11.5*T, 26); crate(6.5*T, 12.4*T, 24); crate(6*T, 13.3*T, 22);

    // Barrel cluster
    barrel(6.5*T, 14.3*T); barrel(6.5*T, 15.4*T); barrel(5.9*T, 14.85*T, 0x1a2a0a);

    // Pallet on floor
    g.fillStyle(0x3a2a10, 0.6); g.fillRect(1.4*T, 16*T, 4.5*T, 0.5*T);
    g.lineStyle(1, 0x8b6914, 0.5);
    [0,1.1,2.2,3.3,4.4].forEach(x => g.lineBetween(1.4*T+x*T*0.9, 16*T, 1.4*T+x*T*0.9, 16.5*T));

    // More small boxes on pallet
    [[2,16.1],[3.2,16.1],[4,16.1]].forEach(([cx,cy]) => {
      g.fillStyle(0x5a4a2a, 0.9); g.fillRect(cx*T-9, cy*T-8, 18, 16);
      g.lineStyle(1, 0x8b6914, 0.7); g.strokeRect(cx*T-9, cy*T-8, 18, 16);
    });

    // "STORAGE" sign
    desk(1.3*T, 9.5*T, 5*T, 0.4*T, 0x1a0a00, 0x8b6914);
    this.add.text(3.8*T, 9.7*T, '[ STORAGE ]', {fontSize:'7px', fontFamily:'monospace', color:'#8b6914'}).setOrigin(0.5).setDepth(7);

    light(4*T, 9.4*T, 14, 0xffddaa);

    // ── ROOM E – GUARD STATION ────────────────────────────────────────────────
    // Central desk
    desk(10.5*T, 10.5*T, 6*T, 0.9*T, 0x1a0808, 0xe74c3c);
    this.add.text(13.5*T, 10.62*T, '[ GUARD STATION ]', {fontSize:'7px', fontFamily:'monospace', color:'#e74c3c'}).setOrigin(0.5).setDepth(7);
    monitor(11.3*T, 10.8*T, 0xff0000);
    monitor(13.0*T, 10.8*T, 0xff6600);
    monitor(14.7*T, 10.8*T, 0xffaa00);
    monitor(16.2*T, 10.8*T, 0xff0066);
    chair(13.5*T, 11.9*T, 0x1a0808);

    // Weapon rack (left wall)
    weaponRack(9.4*T, 14*T);
    this.add.text(9.4*T, 17*T, 'WEAPONS', {fontSize:'5px', fontFamily:'monospace', color:'#555566'}).setOrigin(0.5).setDepth(7);

    // Lockers row (right)
    [19.5*T, 20*T, 20.5*T].forEach(lx => locker(lx, 13*T, 0x1a2233));
    this.add.text(20*T, 14.5*T, 'LOCKERS', {fontSize:'5px', fontFamily:'monospace', color:'#334455'}).setOrigin(0.5).setDepth(7);

    // Sandbag barriers
    [[10.5,14.3,2.5],[14.5,14.3,2.5],[10.5,16,2],[15,16,2.5]].forEach(([bx,by,bw]) => {
      g.fillStyle(0x4a3a2a, 0.85); g.fillRect(bx*T, by*T, bw*T, 0.45*T);
      g.lineStyle(1.5, 0x7a6a4a, 0.8); g.strokeRect(bx*T, by*T, bw*T, 0.45*T);
      // Bag texture
      const n = Math.floor(bw*3);
      for (let i=0;i<n;i++) {
        g.lineStyle(0.5, 0x6a5a3a, 0.4);
        g.lineBetween((bx+i*bw/n)*T, by*T, (bx+i*bw/n)*T, (by+0.45)*T);
      }
    });

    // Bulletin board
    desk(17.5*T, 15*T, 2*T, 2.5*T, 0x2a1a00, 0x8b6914);
    [[0xcc2222,15.3,1.2],[0x2244cc,16,0.8],[0x22aa44,15.6,2.3],[0xcccc22,15.2,2]].forEach(([c,py,px]) => {
      g.fillStyle(c, 0.8); g.fillRect((17.5+px)*T, py*T, 0.4*T, 0.55*T);
    });
    this.add.text(18.5*T, 15.1*T, 'BOARD', {fontSize:'5px', fontFamily:'monospace', color:'#8b6914'}).setOrigin(0.5).setDepth(7);

    [11.5*T, 16.5*T].forEach(lx => light(lx, 9.4*T, 16, 0xffaaaa));

    // ── ATMOSPHERIC IMPROVEMENTS ─────────────────────────────────────────────
    const floorGlow = (x, y, col, r = 1.6) => {
      g.fillStyle(col, 0.11); g.fillCircle(x * T, y * T, r * T);
    };

    // Soft floor glow pools beneath each light
    [2.5, 4.5, 6.5, 8.5].forEach(x => floorGlow(x, 3.5, 0xcc99ff)); // Lobby
    [12.5, 15.5].forEach(x => floorGlow(x, 3.5, 0x88aaff, 1.4));    // Security
    [22, 25.5, 28].forEach(x => floorGlow(x, 3.5, 0xffddaa, 1.4));  // Break Room
    floorGlow(4, 13.5, 0xffaa55, 1.3);                               // Storage
    [11.5, 16.5].forEach(x => floorGlow(x, 14, 0xff4444, 1.5));     // Guard Station

    // Neon floor-level wall strips (bottom edge of each top room)
    g.lineStyle(2, 0xaa44ff, 0.45); g.lineBetween(1*T, 6.9*T, 9.9*T, 6.9*T);   // Lobby
    g.lineStyle(2, 0x2255ff, 0.40); g.lineBetween(11*T, 6.9*T, 18.9*T, 6.9*T); // Security
    g.lineStyle(2, 0xff9900, 0.40); g.lineBetween(20*T, 6.9*T, 28.9*T, 6.9*T); // Break Room
    // Red alert strip at base of Guard Station
    g.lineStyle(3, 0xff2200, 0.50); g.lineBetween(9*T, 17.85*T, 20.9*T, 17.85*T);

    // ── LOBBY: torii gate silhouette on right wall ────────────────────────────
    g.fillStyle(0x330000, 0.40); g.fillRect(8.1*T, 1.1*T, 1.4*T, 1.9*T);
    g.lineStyle(1.5, 0xcc2222, 0.55); g.strokeRect(8.1*T, 1.1*T, 1.4*T, 1.9*T);
    const trx = 8.8*T;
    g.lineStyle(3, 0xcc2222, 0.70);
    g.lineBetween(trx - 0.55*T, 1.25*T, trx + 0.55*T, 1.25*T); // lintel
    g.lineBetween(trx - 0.45*T, 1.38*T, trx + 0.45*T, 1.38*T); // beam
    g.lineBetween(trx - 0.42*T, 1.25*T, trx - 0.42*T, 2.95*T); // left pillar
    g.lineBetween(trx + 0.42*T, 1.25*T, trx + 0.42*T, 2.95*T); // right pillar
    // Decorative kanji-style strokes in lobby bottom-left corner
    g.lineStyle(2, 0x9933ff, 0.35);
    g.lineBetween(1.2*T, 4.2*T, 1.2*T, 5.8*T);
    g.lineBetween(1.2*T, 4.2*T, 1.7*T, 4.2*T);
    g.lineBetween(1.2*T, 5*T, 1.6*T, 5*T);

    // ── SECURITY: CCTV cameras ────────────────────────────────────────────────
    const cam = (x, y, flip = 1) => {
      g.fillStyle(0x111111, 0.9); g.fillRect(x*T-5, y*T-5, 10, 8);
      g.fillStyle(0x222222, 0.95); g.fillRect(x*T, y*T-3, 13*flip, 6);
      g.lineStyle(1, 0x444444, 0.8); g.strokeRect(x*T, y*T-3, 13*flip, 6);
      g.fillStyle(0x003388, 0.9); g.fillCircle(x*T+12*flip, y*T, 3);
      g.fillStyle(0x0055ff, 0.7); g.fillCircle(x*T+12*flip, y*T, 1.5);
      g.fillStyle(0xff0000, 1);   g.fillCircle(x*T+6*flip,  y*T-5, 2);
    };
    cam(11.1, 1.3,  1);  cam(18.8, 1.3, -1);  // Security room
    cam(9.1,  10.4, 1);  cam(20.8, 10.4,-1);  // Guard Station

    // ── BREAK ROOM: wall clock ────────────────────────────────────────────────
    const ckx = 28.5*T, cky = 1.5*T;
    g.fillStyle(0x1a1a2a, 0.9); g.fillCircle(ckx, cky, 0.6*T);
    g.lineStyle(2, 0x4455cc, 0.85); g.strokeCircle(ckx, cky, 0.6*T);
    for (let h = 0; h < 12; h++) {
      const ha = (h / 12) * Math.PI * 2 - Math.PI / 2;
      g.fillStyle(h % 3 === 0 ? 0xffffff : 0x888899, 0.75);
      g.fillCircle(ckx + Math.cos(ha)*0.5*T, cky + Math.sin(ha)*0.5*T, h%3===0?2.5:1.5);
    }
    g.lineStyle(2.5, 0xffffff, 0.9);
    g.lineBetween(ckx, cky, ckx-0.32*T, cky-0.28*T); // hour hand
    g.lineBetween(ckx, cky, ckx+0.28*T, cky-0.36*T); // minute hand
    g.fillStyle(0xffffff, 1); g.fillCircle(ckx, cky, 2.5);

    // ── STORAGE: hazard floor stripes near entry ──────────────────────────────
    for (let i = 0; i < 4; i++) {
      g.fillStyle(i % 2 === 0 ? 0xffcc00 : 0x111111, 0.22);
      g.fillRect((1 + i * 1.5)*T, 9.5*T, 1.5*T, 0.5*T);
    }
    // Industrial pipes on Storage back wall
    g.lineStyle(4, 0x3a3a4a, 0.7);  g.lineBetween(1*T, 10.3*T, 7.9*T, 10.3*T);
    g.lineStyle(4, 0x2a3a2a, 0.7);  g.lineBetween(1*T, 10.7*T, 7.9*T, 10.7*T);
    g.lineStyle(2, 0x5a5a6a, 0.4);
    [2, 3.5, 5, 6.5].forEach(px => g.lineBetween(px*T, 10.3*T, px*T, 10.7*T));

    // ── GUARD STATION: diagonal red hazard lines on side walls ───────────────
    for (let i = 0; i < 5; i++) {
      g.lineStyle(2, i%2===0 ? 0xff0000 : 0x220000, 0.35);
      g.lineBetween(9*T,    (10.6+i*1.3)*T, 9.5*T,  (11.2+i*1.3)*T);
      g.lineBetween(20.5*T, (10.6+i*1.3)*T, 20.9*T, (11.2+i*1.3)*T);
    }
    // Ninja scroll / mission board on bottom Guard Station wall
    g.fillStyle(0x1a1000, 0.85); g.fillRect(12*T, 16.5*T, 4*T, 1.2*T);
    g.lineStyle(1.5, 0xaa8833, 0.7); g.strokeRect(12*T, 16.5*T, 4*T, 1.2*T);
    g.lineStyle(1, 0xaa8833, 0.4);
    [16.8, 17.1, 17.4].forEach(y => g.lineBetween(12.2*T, y*T, 15.8*T, y*T));
    this.add.text(14*T, 16.62*T, 'MISSION BRIEFING', {fontSize:'5px', fontFamily:'monospace', color:'#cc9933'}).setOrigin(0.5).setDepth(7);

    if (this.currentFloor === 3) {
      // ── ROOM F – VAULT (floor 3 only) ───────────────────────────────────────
      // Dark atmosphere
      g.fillStyle(0x000000, 0.45); g.fillRect(22.2*T, 10.2*T, 6.6*T, 7.6*T);

      // Spotlights pointing at vault
      [[22.5*T,10.6*T],[28.5*T,10.6*T]].forEach(([sx,sy]) => {
        for (let a=-0.25;a<=0.25;a+=0.08) {
          const dx=25.5*T-sx, dy=14*T-sy, len=Math.hypot(dx,dy);
          g.lineStyle(1, 0xffff88, 0.06);
          g.lineBetween(sx, sy, sx+(dx/len+a*0.3)*len*0.88, sy+(dy/len)*len*0.88);
        }
      });

      // Vault safe outer ring
      g.fillStyle(0x050508, 1);   g.fillCircle(25.5*T, 14*T, 2.3*T);
      g.lineStyle(5, 0xb8860b, 0.9); g.strokeCircle(25.5*T, 14*T, 2.3*T);
      g.lineStyle(2, 0xffd700, 0.7); g.strokeCircle(25.5*T, 14*T, 2.0*T);
      g.lineStyle(1, 0xd4aa00, 0.4); g.strokeCircle(25.5*T, 14*T, 1.6*T);

      // Vault spokes
      for (let i=0;i<8;i++) {
        const a=(i/8)*Math.PI*2;
        g.lineStyle(2.5, 0xd4aa00, 0.75);
        g.lineBetween(25.5*T+Math.cos(a)*0.4*T, 14*T+Math.sin(a)*0.4*T,
                      25.5*T+Math.cos(a)*1.9*T, 14*T+Math.sin(a)*1.9*T);
      }

      // Center hub & handle
      g.fillStyle(0xd4aa00, 0.9); g.fillCircle(25.5*T, 14*T, 0.38*T);
      g.lineStyle(2, 0xffd700, 1); g.strokeCircle(25.5*T, 14*T, 0.38*T);
      g.fillStyle(0x1a1a00, 0.9); g.fillCircle(25.5*T, 14*T, 0.22*T);

      // Vault number display
      desk(24.5*T, 10.5*T, 2*T, 0.55*T, 0x0a0a00, 0xd4aa00);
      this.add.text(25.5*T, 10.62*T, '■■ VAULT ■■', {fontSize:'7px', fontFamily:'monospace', color:'#d4aa00'}).setOrigin(0.5).setDepth(7);

      // Gold coin piles
      const goldPile = (x, y) => {
        for (let i=0;i<10;i++) {
          const px=x+(Math.random()-0.5)*22, py=y+(Math.random()-0.5)*14, r=5+Math.random()*4;
          g.fillStyle(0xd4aa00, 0.8); g.fillCircle(px, py, r);
          g.lineStyle(0.5, 0xffd700, 0.5); g.strokeCircle(px, py, r);
        }
      };
      goldPile(23.2*T, 16.6*T); goldPile(27.8*T, 16.6*T); goldPile(25.5*T, 16.8*T);

      // Treasure chests
      chest(23.3*T, 12.8*T); chest(27.7*T, 12.8*T);

      // Security keypad next to vault door entry
      desk(22.3*T, 11.8*T, 0.7*T, 0.9*T, 0x050510, 0x00ff44);
      for (let r=0;r<3;r++) for (let c=0;c<2;c++) {
        g.fillStyle(0x00cc22, 0.7);
        g.fillRect((22.35+c*0.28)*T, (11.88+r*0.24)*T, 0.2*T, 0.18*T);
      }
      this.add.text(22.65*T, 12.72*T, 'PIN', {fontSize:'5px', fontFamily:'monospace', color:'#00ff44'}).setOrigin(0.5).setDepth(7);

      // Wall-mounted light strips
      g.lineStyle(3, 0xffcc00, 0.35);
      g.lineBetween(22.2*T, 10.3*T, 28.8*T, 10.3*T);
      g.lineStyle(3, 0xffcc00, 0.2);
      g.lineBetween(22.2*T, 17.7*T, 28.8*T, 17.7*T);

    } else {
      // ── ROOM F – RECORDS / SERVER ROOM (floors 1-2) ─────────────────────────
      // Server rack row
      for (let i=0;i<4;i++) {
        const rx = (22.4 + i*1.55)*T;
        locker(rx, 13.5*T, 0x0a1a18);
        g.fillStyle(0x00ff88, 0.55); g.fillRect(rx-7, 12.5*T, 4, 3);
        g.fillStyle(0xff4422, 0.55); g.fillRect(rx-1, 12.5*T, 4, 3);
      }
      // Desk with monitors
      desk(22.4*T, 10.5*T, 5.5*T, 0.7*T, 0x0a1a10, 0x22cc88);
      monitor(23.5*T, 10.8*T, 0x00ff44);
      monitor(25.5*T, 10.8*T, 0x22cc88);
      monitor(27.5*T, 10.8*T, 0x00aaff);
      this.add.text(25.5*T, 10.62*T, 'RECORDS', {fontSize:'7px', fontFamily:'monospace', color:'#22cc88'}).setOrigin(0.5).setDepth(7);
      // Filing cabinets
      locker(22.6*T, 16*T, 0x111a14); locker(24*T, 16*T, 0x111a14);
      locker(27*T, 16*T, 0x111a14); locker(28.4*T, 16*T, 0x111a14);
      // Overhead lights
      [23.5*T, 25.5*T, 27.5*T].forEach(lx => light(lx, 10.35*T, 18, 0xaaffcc));
    }
  }

  // ─── room name labels on wall tops ────────────────────────────────────────
  _drawRoomLabels() {
    const rooms = [
      { name: 'LOBBY',         col: 5,    row: 0.55 },
      { name: 'SECURITY',      col: 14.5, row: 0.55 },
      { name: 'BREAK ROOM',    col: 24,   row: 0.55 },
      { name: 'STORAGE',       col: 4,    row: 9.55 },
      { name: 'GUARD STATION', col: 14.5, row: 9.55 },
      { name: this.currentFloor === 3 ? 'VAULT' : 'RECORDS', col: 25.5, row: 9.55 },
    ];
    rooms.forEach(r => {
      this.add.text(r.col * TS, r.row * TS, r.name, {
        fontSize: '9px', fontFamily: 'monospace', color: '#667788',
        stroke: '#000', strokeThickness: 2,
      }).setOrigin(0.5, 0).setDepth(6);
    });
  }

  // ─── spawn guard ──────────────────────────────────────────────────────────
  _spawnGuard(gd, cfg) {
    const gx = gd.wx[0] * TS + TS / 2;
    const gy = gd.wy[0] * TS + TS / 2;
    const guard = this.physics.add.sprite(gx, gy, 'guard-front');
    guard.setScale(SCALE).setDepth(9).setBodySize(16, 14);
    guard.setAlpha(0);  // hidden — drawn by drawGfx instead

    guard.hp          = cfg.hp;
    guard.maxHp       = cfg.hp;
    guard.speed       = cfg.speed;
    guard.vRange      = cfg.visionRange;
    guard.vCone       = cfg.visionCone * (Math.PI / 180); // half-angle in radians
    guard.state       = 'patrol';
    guard.alertTimer  = 0;
    guard.attackTimer = 1400;  // delay before first attack
    guard.facing      = 'down';
    guard.floor       = this.currentFloor;
    guard.hasGun      = gd.hasGun || false;
    guard.gunCooldown = 800;   // delay before first shot
    guard.laserGfx    = this.add.graphics().setDepth(8);
    guard.wp = [
      { x: gd.wx[0] * TS + TS / 2, y: gd.wy[0] * TS + TS / 2 },
      { x: gd.wx[1] * TS + TS / 2, y: gd.wy[1] * TS + TS / 2 },
    ];
    guard.wpIdx = 0;

    guard.drawGfx = this.add.graphics().setDepth(9);
    guard.hpBar = this.add.graphics().setDepth(20);
    this._drawHpBar(guard);

    guard.alertBubble = this.add.text(0, 0, '!', {
      fontSize: '20px', fontFamily: 'monospace', color: '#e74c3c', stroke: '#000', strokeThickness: 3,
    }).setDepth(21).setVisible(false);

    this.guardGroup.add(guard);
    this.guards.push(guard);
  }

  // ─── vault door ───────────────────────────────────────────────────────────
  _buildVaultDoor() {
    this.vaultDoorGfx = this.add.graphics().setDepth(15);
    this._drawVaultDoor(true);
    this.vaultLabel = this.add.text(
      21 * TS + TS / 2, 11 * TS,
      '🔒', { fontSize: '28px' }
    ).setDepth(16).setOrigin(0.5);
  }

  _drawVaultDoor(locked) {
    this.vaultDoorGfx.clear();
    const color = locked ? 0xff3300 : 0x00ff88;
    VAULT_DOOR_TILES.forEach(t => {
      this.vaultDoorGfx.fillStyle(color, locked ? 0.65 : 0.25);
      this.vaultDoorGfx.fillRect(t.x * TS, t.y * TS, TS, TS);
      this.vaultDoorGfx.lineStyle(2, color, 1);
      this.vaultDoorGfx.strokeRect(t.x * TS, t.y * TS, TS, TS);
    });
  }

  _openVaultDoor() {
    VAULT_DOOR_TILES.forEach(t => {
      this.layer.putTileAt(FLOOR_TILE, t.x, t.y);
      const tile = this.layer.getTileAt(t.x, t.y);
      if (tile) tile.setCollision(false);
    });
    this._drawVaultDoor(false);
    if (this.vaultLabel) this.vaultLabel.setText('🔓');
    sfx.vaultOpen();
    this.vaultUnlocked = true;

    const txt = this.add.text(400, 250, 'VAULT OPEN!\nEnter to WIN!', {
      fontSize: '22px', fontFamily: 'monospace',
      color: '#f1c40f', stroke: '#000', strokeThickness: 4, align: 'center',
    }).setScrollFactor(0).setDepth(100).setOrigin(0.5);
    this.tweens.add({ targets: txt, alpha: 0, delay: 2500, duration: 600, onComplete: () => txt.destroy() });
  }

  // ─── stair visual ─────────────────────────────────────────────────────────
  _drawStair() {
    this.stairGfx.clear();
    const sx = STAIR.x * TS, sy = STAIR.y * TS;
    const color = this.stairLocked ? 0x555566 : 0x00ff88;
    this.stairGfx.fillStyle(color, this.stairLocked ? 0.3 : 0.6);
    this.stairGfx.fillRect(sx, sy, TS, TS);
    this.stairGfx.lineStyle(2, color, 1);
    this.stairGfx.strokeRect(sx, sy, TS, TS);
    if (!this._stairIcon) {
      this._stairIcon = this.add.text(sx + TS / 2, sy + TS / 2,
        this.stairLocked ? '🔒' : (this.currentFloor < 3 ? '▲' : '🏆'),
        { fontSize: '18px' }
      ).setDepth(8).setOrigin(0.5);
    } else {
      this._stairIcon.setText(this.stairLocked ? '🔒' : (this.currentFloor < 3 ? '▲' : '🏆'));
    }
  }

  // ─── HP bar ───────────────────────────────────────────────────────────────
  _drawHpBar(guard) {
    const bw = TS * 0.85, bh = 5;
    const bx = guard.x - bw / 2, by = guard.y - guard.displayHeight / 2 - 9;
    guard.hpBar.clear();
    guard.hpBar.fillStyle(0x111111, 0.85);
    guard.hpBar.fillRect(bx, by, bw, bh);
    const pct = guard.hp / guard.maxHp;
    guard.hpBar.fillStyle(pct > 0.6 ? 0x2ecc71 : pct > 0.3 ? 0xf39c12 : 0xe74c3c, 1);
    guard.hpBar.fillRect(bx, by, bw * pct, bh);
  }

  // ─── guard pixel-art drawing ──────────────────────────────────────────────
  _drawGuardGfx(guard) {
    const g = guard.drawGfx;
    g.clear();
    if (guard.state === 'dead') return;

    const x = guard.x, y = guard.y;
    const alert = guard.state === 'chase';

    // Armor palette per floor
    const PALETTES = {
      1: { body: 0x1f5c1a, plate: 0x2ecc71, helm: 0x143d11 },
      2: { body: 0x1a2e6a, plate: 0x3498db, helm: 0x0d1c45 },
      3: { body: 0x6a1a1a, plate: 0xe74c3c, helm: 0x450d0d },
    };
    const pal = PALETTES[guard.floor] || PALETTES[1];

    // Drop shadow
    g.fillStyle(0x000000, 0.18);
    g.fillEllipse(x + 2, y + 22, 26, 10);

    // Legs
    g.fillStyle(0x1e1e2e, 1);
    g.fillRect(x - 7, y + 4, 6, 14);
    g.fillRect(x + 1, y + 4, 6, 14);
    // Boots
    g.fillStyle(0x111111, 1);
    g.fillRect(x - 8, y + 14, 8, 5);
    g.fillRect(x, y + 14, 8, 5);

    // Body armor
    g.fillStyle(pal.body, 1);
    g.fillRect(x - 10, y - 10, 20, 15);
    // Center chest plate
    g.fillStyle(pal.plate, 0.65);
    g.fillRect(x - 5, y - 8, 10, 11);
    g.lineStyle(1.5, pal.plate, 0.9);
    g.strokeRect(x - 10, y - 10, 20, 15);
    // Shoulder pads
    g.fillStyle(pal.body, 1);
    g.fillRect(x - 13, y - 9, 5, 8);
    g.fillRect(x + 8, y - 9, 5, 8);
    g.lineStyle(1, pal.plate, 0.5);
    g.strokeRect(x - 13, y - 9, 5, 8);
    g.strokeRect(x + 8, y - 9, 5, 8);

    // Belt
    g.fillStyle(0x333333, 1);
    g.fillRect(x - 10, y + 4, 20, 3);
    g.fillStyle(0xd4aa00, 0.8);
    g.fillRect(x - 3, y + 4, 6, 3);

    // Neck
    g.fillStyle(0x2a1e1e, 1);
    g.fillRect(x - 3, y - 14, 6, 5);

    // Helmet
    g.fillStyle(pal.helm, 1);
    g.fillRect(x - 8, y - 28, 16, 16);
    g.lineStyle(1.5, pal.body, 0.8);
    g.strokeRect(x - 8, y - 28, 16, 16);
    // Helmet brim
    g.fillStyle(pal.body, 1);
    g.fillRect(x - 9, y - 14, 18, 3);
    // Visor
    const visor = alert ? 0xff3300 : 0x44aaff;
    g.fillStyle(visor, 0.55);
    g.fillRect(x - 5, y - 24, 10, 6);
    g.lineStyle(1, visor, 0.9);
    g.strokeRect(x - 5, y - 24, 10, 6);
    // Visor glow line
    g.lineStyle(1, visor, 0.4);
    g.lineBetween(x - 5, y - 21, x + 5, y - 21);

    // Weapon
    const f = guard.facing;
    if (guard.hasGun) {
        // ── gun ──────────────────────────────────────────────────────────────
        const isAiming = guard.state === 'chase';
        const gunCol = isAiming ? 0xaaaaaa : 0x666677;
        if (f === 'right') {
            // Stock
            g.fillStyle(0x5a3a1a, 1); g.fillRect(x + 8, y - 3, 5, 6);
            // Body
            g.fillStyle(gunCol, 1); g.fillRect(x + 12, y - 2, 12, 5);
            // Barrel
            g.fillStyle(0x333344, 1); g.fillRect(x + 23, y - 1, 8, 3);
            // Scope
            g.fillStyle(0x222233, 1); g.fillRect(x + 14, y - 5, 7, 3);
            // Grip
            g.fillStyle(0x5a3a1a, 1); g.fillRect(x + 14, y + 3, 4, 5);
        } else if (f === 'left') {
            g.fillStyle(0x5a3a1a, 1); g.fillRect(x - 13, y - 3, 5, 6);
            g.fillStyle(gunCol, 1); g.fillRect(x - 24, y - 2, 12, 5);
            g.fillStyle(0x333344, 1); g.fillRect(x - 31, y - 1, 8, 3);
            g.fillStyle(0x222233, 1); g.fillRect(x - 21, y - 5, 7, 3);
            g.fillStyle(0x5a3a1a, 1); g.fillRect(x - 18, y + 3, 4, 5);
        } else if (f === 'down') {
            g.fillStyle(0x5a3a1a, 1); g.fillRect(x + 9, y - 4, 5, 5);
            g.fillStyle(gunCol, 1); g.fillRect(x + 10, y, 5, 12);
            g.fillStyle(0x333344, 1); g.fillRect(x + 11, y + 11, 3, 8);
            g.fillStyle(0x222233, 1); g.fillRect(x + 6, y + 2, 3, 7);
            g.fillStyle(0x5a3a1a, 1); g.fillRect(x + 10, y + 6, 5, 4);
        } else { // up
            g.fillStyle(0x5a3a1a, 1); g.fillRect(x + 9, y, 5, 5);
            g.fillStyle(gunCol, 1); g.fillRect(x + 10, y - 16, 5, 12);
            g.fillStyle(0x333344, 1); g.fillRect(x + 11, y - 23, 3, 8);
            g.fillStyle(0x222233, 1); g.fillRect(x + 6, y - 13, 3, 7);
            g.fillStyle(0x5a3a1a, 1); g.fillRect(x + 10, y - 12, 5, 4);
        }
    } else {
        // ── baton ─────────────────────────────────────────────────────────
        g.lineStyle(3, 0x777788, 0.9);
        if (f === 'right')      { g.lineBetween(x + 9,  y,     x + 22, y);     g.fillStyle(0x555566, 1); g.fillRect(x + 20, y - 4, 6, 7); }
        else if (f === 'left')  { g.lineBetween(x - 9,  y,     x - 22, y);     g.fillStyle(0x555566, 1); g.fillRect(x - 26, y - 4, 6, 7); }
        else if (f === 'down')  { g.lineBetween(x + 10, y + 4, x + 10, y + 20); g.fillStyle(0x555566, 1); g.fillRect(x + 7,  y + 17, 6, 6); }
        else                    { g.lineBetween(x + 10, y - 4, x + 10, y - 22); g.fillStyle(0x555566, 1); g.fillRect(x + 7,  y - 27, 6, 6); }
    }
  }

  // ─── collect key ──────────────────────────────────────────────────────────
  _collectKey(player, keySprite) {
    keySprite.destroy();
    this.keySprite = null;
    if (this.keyLabel) { this.keyLabel.destroy(); this.keyLabel = null; }
    this.hasKey = true;
    this.uiScene.setHasKey(true);
    sfx.keyPickup();

    const pop = this.add.text(player.x, player.y - 40, 'KEY FOUND!', {
      fontSize: '18px', fontFamily: 'monospace', color: '#f1c40f', stroke: '#000', strokeThickness: 4,
    }).setDepth(55).setOrigin(0.5);
    this.tweens.add({ targets: pop, y: pop.y - 50, alpha: 0, duration: 1600, onComplete: () => pop.destroy() });

    if (this.currentFloor === 3 && !this.stairLocked) this._openVaultDoor();
  }

  // ─── player pixel-art drawing ────────────────────────────────────────────
  _drawPlayerGfx() {
    const g = this.playerGfx;
    g.clear();
    if (!this.player?.active) return;
    const x = this.player.x, y = this.player.y;
    const f = this.playerFacing;

    // ── shadow ──
    g.fillStyle(0x000000, 0.22);
    g.fillEllipse(x + 2, y + 22, 26, 9);

    // ── legs ──
    g.fillStyle(0x0b0b1e, 1);
    g.fillRect(x - 7, y + 4, 6, 14);
    g.fillRect(x + 1, y + 4, 6, 14);
    // shin wraps
    g.fillStyle(0xccccbb, 1);
    g.fillRect(x - 7, y + 13, 6, 2);
    g.fillRect(x + 1, y + 13, 6, 2);
    // boots/feet
    g.fillStyle(0x1a1a1a, 1);
    const bOff = f === 'right' ? 3 : f === 'left' ? -3 : 0;
    g.fillRect(x - 8 + bOff, y + 15, 8, 5);
    g.fillRect(x + bOff, y + 15, 8, 5);

    // ── body (gi) ──
    g.fillStyle(0x0b0b1e, 1);
    g.fillRect(x - 10, y - 14, 20, 19);
    g.lineStyle(1, 0x1c1c36, 1);
    g.lineBetween(x - 2, y - 14, x - 2, y + 4);
    g.lineBetween(x + 2, y - 14, x + 2, y + 4);
    g.lineStyle(1, 0x2a2a50, 0.5);
    g.lineBetween(x - 9, y - 10, x - 9, y + 2);

    // ── red obi (belt) ──
    g.fillStyle(0xbb1111, 1);
    g.fillRect(x - 10, y + 2, 20, 4);
    g.fillStyle(0xff3333, 0.45);
    g.fillRect(x - 3, y + 2, 6, 4);

    // ── arms ──
    g.fillStyle(0x0b0b1e, 1);
    if (f === 'right') {
        g.fillRect(x - 14, y - 12, 5, 12);
        g.fillRect(x + 9, y - 10, 5, 10);
    } else if (f === 'left') {
        g.fillRect(x - 14, y - 10, 5, 10);
        g.fillRect(x + 9, y - 12, 5, 12);
    } else {
        g.fillRect(x - 14, y - 12, 5, 13);
        g.fillRect(x + 9, y - 12, 5, 13);
    }
    // wrist wraps
    g.fillStyle(0xccccbb, 1);
    g.fillRect(x - 15, y - 1, 7, 2);
    g.fillRect(x + 8, y - 1, 7, 2);

    // ── neck ──
    g.fillStyle(0x181828, 1);
    g.fillRect(x - 3, y - 18, 6, 5);

    // ── head / mask ──
    g.fillStyle(0x0b0b1e, 1);
    g.fillRect(x - 8, y - 32, 16, 16);
    // subtle edge highlight
    g.lineStyle(1, 0x1e1e3c, 1);
    g.strokeRect(x - 8, y - 32, 16, 16);

    // ── red headband ──
    g.fillStyle(0xbb1111, 1);
    g.fillRect(x - 9, y - 25, 18, 4);
    g.lineStyle(1, 0xff4444, 0.6);
    g.strokeRect(x - 9, y - 25, 18, 4);
    // headband tails
    g.fillStyle(0xbb1111, 1);
    if (f === 'right') { g.fillRect(x + 7, y - 24, 4, 9); }
    else if (f === 'left') { g.fillRect(x - 11, y - 24, 4, 9); }
    else { g.fillRect(x + 7, y - 24, 3, 7); }

    // ── eyes (glowing slit) ──
    if (f !== 'up') {
        g.fillStyle(0xffffff, 0.95);
        if (f === 'right')  { g.fillRect(x + 1, y - 22, 5, 3); }
        else if (f === 'left') { g.fillRect(x - 6, y - 22, 5, 3); }
        else { g.fillRect(x - 5, y - 22, 4, 3); g.fillRect(x + 1, y - 22, 4, 3); }
        // inner glow
        g.fillStyle(0x88ddff, 0.75);
        if (f === 'right')  { g.fillRect(x + 2, y - 22, 3, 2); }
        else if (f === 'left') { g.fillRect(x - 5, y - 22, 3, 2); }
        else { g.fillRect(x - 4, y - 22, 2, 2); g.fillRect(x + 2, y - 22, 2, 2); }
    }
    // back view – shuriken pouch
    if (f === 'up') {
        g.fillStyle(0x1a1a2e, 1);
        g.fillRect(x - 6, y - 6, 5, 8);
        g.fillRect(x + 1, y - 6, 5, 8);
        g.fillStyle(0x888899, 0.7);
        g.fillRect(x - 5, y - 5, 3, 4);
        g.fillRect(x + 2, y - 5, 3, 4);
    }

    // ── tint overlays ──
    if (this._playerHitFlash) {
        g.fillStyle(0xff2222, 0.45);
        g.fillRect(x - 14, y - 32, 32, 55);
    } else if (this.isBlocking) {
        g.fillStyle(0x4488ff, 0.30);
        g.fillRect(x - 14, y - 32, 32, 55);
    }
  }

  // ─── throw shuriken ───────────────────────────────────────────────────────
  _throwShuriken() {
    if (this.shurikenCooldown > 0 || this.shurikenAmmo <= 0 || this.isBlocking) return;
    this.shurikenCooldown = 500;
    this.shurikenAmmo--;
    if (this.uiScene?.setShurikens)    this.uiScene.setShurikens(this.shurikenAmmo);
    if (this.uiScene?.setShurikenReady) this.uiScene.setShurikenReady(false);

    const DIR = { down:[0,1], up:[0,-1], left:[-1,0], right:[1,0] };
    const [dx, dy] = DIR[this.playerFacing] || [1, 0];

    // Use group.create() so Phaser owns the body inside the group properly
    const s = this.shurikenGroup.create(
      this.player.x + dx * 24,
      this.player.y + dy * 24,
      'shuriken'
    );
    s.setDepth(12).setScale(2.2);
    s.body.setAllowGravity(false);
    s.setVelocity(dx * 460, dy * 460);

    // Auto-destroy after 1.4 s if nothing is hit
    this.time.delayedCall(1400, () => { if (s?.active) s.destroy(); });

    sfx.slash();
  }

  // ─── player gun shoot ─────────────────────────────────────────────────────
  _doShoot() {
    if (this.attackCooldown > 0) return;
    this.attackCooldown = 280;
    sfx.slash();

    const DIR = { down:[0,1], up:[0,-1], left:[-1,0], right:[1,0] };
    const [dx, dy] = DIR[this.playerFacing] || [1, 0];

    const b = this.playerBullets.create(
      this.player.x + dx * 22,
      this.player.y + dy * 22,
      'bullet'
    );
    b.setDepth(12).setScale(2.4);
    b.body.setAllowGravity(false);
    b.setVelocity(dx * 520, dy * 520);
    b.setAngle(Math.atan2(dy, dx) * 180 / Math.PI);
    b.setTint(0x88ffcc);

    // Muzzle flash
    const flash = this.add.graphics().setDepth(25);
    flash.fillStyle(0x44ffaa, 0.9);
    flash.fillCircle(this.player.x + dx * 24, this.player.y + dy * 24, 7);
    this.tweens.add({ targets: flash, alpha: 0, duration: 100, onComplete: () => flash.destroy() });

    this.time.delayedCall(1600, () => { if (b?.active) b.destroy(); });
  }

  // ─── fire bullet (gun guards) ─────────────────────────────────────────────
  _fireBullet(guard) {
    const dx = this.player.x - guard.x, dy = this.player.y - guard.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist, ny = dy / dist;

    const b = this.guardBullets.create(guard.x + nx * 22, guard.y + ny * 22, 'bullet');
    b.setDepth(12).setScale(2);
    b.body.setAllowGravity(false);
    b.setVelocity(nx * 400, ny * 400);
    b.setAngle(Math.atan2(ny, nx) * 180 / Math.PI);

    // Muzzle flash
    const flash = this.add.graphics().setDepth(25);
    flash.fillStyle(0xffaa00, 0.85);
    flash.fillCircle(guard.x + nx * 22, guard.y + ny * 22, 9);
    flash.fillStyle(0xffffff, 0.6);
    flash.fillCircle(guard.x + nx * 22, guard.y + ny * 22, 4);
    this.tweens.add({ targets: flash, alpha: 0, duration: 120, onComplete: () => flash.destroy() });

    this.time.delayedCall(1800, () => { if (b?.active) b.destroy(); });
  }

  // ─── attack ───────────────────────────────────────────────────────────────
  _doAttack() {
    if (this.attackCooldown > 0 || this.isBlocking) return;
    this.attackCooldown = 420;
    sfx.slash();

    this.player.play('player-attack', true)
      .once('animationcomplete', () => this.player.play(`player-${this.playerFacing}`, true));

    // ── slash animation ────────────────────────────────────────────────────
    this._slashTime = 260;   // consumed in update()

    const DIR = { down: [0,1], up: [0,-1], left: [-1,0], right: [1,0] };
    const [dx, dy] = DIR[this.playerFacing];

    // Arc parameters: centred on player, sweeping 90° around the facing direction
    const facingRad = Math.atan2(dy, dx);
    const halfSwing = Math.PI * 0.42;   // ~75°
    const a0 = facingRad - halfSwing;
    const a1 = facingRad + halfSwing;
    const px = this.player.x, py = this.player.y;

    const slashGfx = this.add.graphics().setDepth(29);
    // Outer glow arc
    slashGfx.lineStyle(7, 0x88ddff, 0.55);
    slashGfx.beginPath();
    slashGfx.arc(px, py, TS * 1.15, a0, a1, false);
    slashGfx.strokePath();
    // Main white arc
    slashGfx.lineStyle(4, 0xffffff, 0.95);
    slashGfx.beginPath();
    slashGfx.arc(px, py, TS * 0.95, a0, a1, false);
    slashGfx.strokePath();
    // Inner sharp accent
    slashGfx.lineStyle(2, 0xaaeeff, 0.8);
    slashGfx.beginPath();
    slashGfx.arc(px, py, TS * 0.75, a0, a1, false);
    slashGfx.strokePath();

    this.tweens.add({
      targets: slashGfx, alpha: 0, duration: 240, ease: 'Quad.In',
      onComplete: () => slashGfx.destroy(),
    });
    // ──────────────────────────────────────────────────────────────────────

    const RANGE = TS * 1.5;
    this.guards.forEach(g => {
      if (g.state === 'dead') return;
      const gx = g.x - this.player.x, gy = g.y - this.player.y;
      const dist = Math.hypot(gx, gy);
      if (dist > RANGE) return;
      if ((gx / dist) * dx + (gy / dist) * dy < 0.25) return;
      this._hitGuard(g);
    });

    const hx = this.player.x + dx * TS * 0.9, hy = this.player.y + dy * TS * 0.9;
    const fx = this.add.sprite(hx, hy, 'hit').setScale(SCALE).setDepth(30);
    fx.play('hit-effect');
    fx.once('animationcomplete', () => fx.destroy());
  }

  _hitGuard(guard) {
    guard.hp--;
    this._drawHpBar(guard);
    this.tweens.add({
      targets: guard, duration: 80, yoyo: true,
      onStart:    () => guard.setTint(0xff2222),
      onComplete: () => guard.clearTint(),
    });
    if (guard.hp <= 0) this._killGuard(guard);
    else { guard.state = 'chase'; this._alertNearby(guard); }
  }

  _killGuard(guard) {
    guard.state = 'dead';
    guard.setVelocity(0, 0);
    if (guard.body) guard.body.enable = false;
    guard.drawGfx.destroy();
    if (guard.laserGfx) guard.laserGfx.destroy();
    guard.hpBar.destroy();
    guard.alertBubble.destroy();
    this.guardsKilled++;
    sfx.guardDeath();

    const fx = this.add.sprite(guard.x, guard.y, 'enemy-death').setScale(SCALE).setDepth(25);
    fx.play('enemy-death');
    fx.once('animationcomplete', () => { fx.destroy(); guard.destroy(); });

    const alive = this.guards.filter(g => g.state !== 'dead').length;
    this.uiScene.setGuardsLeft(alive);

    // Drop key from last guard on floor 3
    if (alive === 0 && this.currentFloor === 3 && !this.hasKey) {
      const kx = guard.x, ky = guard.y;
      // Key icon as text — no spritesheet dependency
      this.keySprite = this.add.text(kx, ky, '🗝', { fontSize: '28px' })
        .setDepth(20).setOrigin(0.5);
      this.keyLabel = this.add.text(kx, ky - 28, 'KEY', {
        fontSize: '11px', fontFamily: 'monospace', color: '#f1c40f',
        stroke: '#000', strokeThickness: 3,
      }).setDepth(20).setOrigin(0.5);
      this.tweens.add({ targets: [this.keySprite, this.keyLabel], y: '-=8', duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // Pickup is checked manually in update()
    }

    if (alive === 0) this._onFloorCleared();
  }

  _alertNearby(src) {
    if (!GUARD_CONFIGS[this.currentFloor].alertSpread) return;
    this.guards.forEach(g => {
      if (g === src || g.state === 'dead' || g.state === 'chase') return;
      if (Phaser.Math.Distance.Between(src.x, src.y, g.x, g.y) < 210) {
        g.state = 'chase'; g.alertTimer = 3000; g.alertBubble.setVisible(true); sfx.alert();
      }
    });
  }

  _onFloorCleared() {
    this.stairLocked = false;
    this._drawStair();
    sfx.floorCleared();
    if (this.currentFloor === 3 && this.hasKey) this._openVaultDoor();

    const msg = this.currentFloor < 3
      ? 'FLOOR CLEARED!\nHead to the green staircase ▲'
      : this.hasKey ? 'FLOOR CLEARED!\nVault is OPEN — enter to WIN!'
                    : 'FLOOR CLEARED!\nFind the KEY then enter the VAULT!';

    const txt = this.add.text(400, 260, msg, {
      fontSize: '22px', fontFamily: 'monospace',
      color: '#00ff88', stroke: '#000', strokeThickness: 4, align: 'center',
    }).setScrollFactor(0).setDepth(100).setOrigin(0.5);
    this.tweens.add({ targets: txt, alpha: 0, delay: 2800, duration: 600, onComplete: () => txt.destroy() });
  }

  // ─── BLOCK mechanic ───────────────────────────────────────────────────────
  _updateBlock(blockDown) {
    if (blockDown && !this.isBlocking) {
      this.isBlocking = true;
      this.uiScene.setBlocking(true);
      // Sword fades while blocking
      this.sword.setAlpha(0.25);
    } else if (!blockDown && this.isBlocking) {
      this.isBlocking = false;
      this.shieldGfx.clear();
      this.sword.setAlpha(1);
      this.uiScene.setBlocking(false);
    }

    if (this.isBlocking) this._drawShield();
  }

  _drawShield() {
    this.shieldGfx.clear();
    const DIR = { down: [0,1], up: [0,-1], left: [-1,0], right: [1,0] };
    const [dx, dy] = DIR[this.playerFacing];
    const angle = Math.atan2(dy, dx);
    const cx = this.player.x + dx * 22, cy = this.player.y + dy * 22;

    // Outer glow
    this.shieldGfx.lineStyle(6, 0x2266ff, 0.25);
    this.shieldGfx.beginPath();
    this.shieldGfx.arc(cx, cy, 36, angle - 1.8, angle + 1.8);
    this.shieldGfx.strokePath();

    // Main shield arc
    this.shieldGfx.lineStyle(3, 0x44aaff, 0.9);
    this.shieldGfx.beginPath();
    this.shieldGfx.arc(cx, cy, 28, angle - 1.6, angle + 1.6);
    this.shieldGfx.strokePath();

    // Inner bright line
    this.shieldGfx.lineStyle(1.5, 0xaaddff, 0.8);
    this.shieldGfx.beginPath();
    this.shieldGfx.arc(cx, cy, 22, angle - 1.3, angle + 1.3);
    this.shieldGfx.strokePath();
  }

  _tryBlockHit(guard) {
    // Returns true if the block absorbed the hit
    if (!this.isBlocking) return false;
    const DIR = { down: [0,1], up: [0,-1], left: [-1,0], right: [1,0] };
    const [px, py] = DIR[this.playerFacing];
    const gx = guard.x - this.player.x, gy = guard.y - this.player.y;
    const dist = Math.hypot(gx, gy);
    const dot = (gx / dist) * px + (gy / dist) * py;
    if (dot > 0.4) {
      // Block success — visual flash
      this.shieldGfx.fillStyle(0x4488ff, 0.5);
      this.shieldGfx.fillCircle(this.player.x, this.player.y, 40);
      this.time.delayedCall(80, () => { if (this.isBlocking) this._drawShield(); });
      sfx.hit();
      // Push guard back and give player breathing room
      const bx = guard.x - this.player.x, by = guard.y - this.player.y;
      const bd = Math.hypot(bx, by);
      guard.setVelocity((bx / bd) * 280, (by / bd) * 280);
      guard.attackTimer = 1000;
      this.time.delayedCall(200, () => { if (guard.active) guard.setVelocity(0, 0); });
      this.hitCooldown = 500;
      return true;
    }
    return false;
  }

  // ─── update ───────────────────────────────────────────────────────────────
  update(time, delta) {
    if (!this.player.active || this.gameOverTriggered) return;

    this._drawPlayerGfx();

    if (this.attackCooldown  > 0) this.attackCooldown  -= delta;
    if (this.hitCooldown     > 0) this.hitCooldown     -= delta;
    if (this._slashTime      > 0) this._slashTime      -= delta;
    if (this._stunTimer      > 0) this._stunTimer      -= delta;
    if (this.shurikenCooldown > 0) {
      this.shurikenCooldown -= delta;
      if (this.shurikenCooldown <= 0) {
        this.shurikenCooldown = 0;
        if (this.uiScene?.setShurikenReady) this.uiScene.setShurikenReady(this.shurikenAmmo > 0);
      }
    }

    const isGun = this.playerWeapon === 'gun';
    const blockDown = !isGun && (this.keys.block.isDown || (this.uiScene?.blockPressed));
    this._updateBlock(blockDown);
    this._movePlayer(delta);
    this._positionSword();
    this.guards.forEach(g => this._updateGuard(g, delta));
    this._checkStair();
    if (this.currentFloor === 3) this._checkVaultEntry();

    const doAttack = Phaser.Input.Keyboard.JustDown(this.keys.attack);
    if (doAttack) { if (isGun) this._doShoot(); else this._doAttack(); }

    // Mobile joystick
    const ui = this.uiScene;
    if (ui?.joystick && (ui.joystick.x !== 0 || ui.joystick.y !== 0)) {
      const j = ui.joystick;
      const spd = this.isBlocking ? 52 : 130;
      this.player.setVelocity(j.x * spd, j.y * spd);
    }
    if (ui?.attackPressed) { ui.attackPressed = false; if (isGun) this._doShoot(); else this._doAttack(); }
    if (ui?.throwPressed)  { ui.throwPressed  = false; this._throwShuriken(); }

    // E key throw
    if (Phaser.Input.Keyboard.JustDown(this.keys.throwKey)) this._throwShuriken();

    // Spin shurikens and cull any that hit a wall tile
    this.shurikenGroup.getChildren().forEach(s => {
      if (!s.active) return;
      s.setAngle(s.angle + 14);
      const tile = this.layer.getTileAtWorldXY(s.x, s.y);
      if (!tile || tile.index === WALL_TILE) s.destroy();
    });

    // Manual key pickup check
    if (this.keySprite && !this.hasKey) {
      const kdist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.keySprite.x, this.keySprite.y);
      if (kdist < 40) this._collectKey(this.player, this.keySprite);
    }

    // Manual guard bullet hit detection (avoids Phaser physics separation stun)
    this.guardBullets?.getChildren().forEach(b => {
      if (!b.active) return;
      const dist = Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y);
      if (dist > 16) return;
      b.destroy();
      if (this.isBlocking && this.hitCooldown <= 0) {
        const bx = b.x - this.player.x, by = b.y - this.player.y;
        const bd = Math.hypot(bx, by) || 1;
        const DIR = { down:[0,1], up:[0,-1], left:[-1,0], right:[1,0] };
        const [fx, fy] = DIR[this.playerFacing] ?? [0, 1];
        if ((bx / bd) * fx + (by / bd) * fy > 0.3) {
          this.shieldGfx.fillStyle(0x4488ff, 0.5);
          this.shieldGfx.fillCircle(this.player.x, this.player.y, 40);
          this.time.delayedCall(80, () => { if (this.isBlocking) this._drawShield(); });
          sfx.hit();
          this.hitCooldown = 400;
          return;
        }
      }
      if (this.hitCooldown > 0) return;
      this.playerHP--;
      this.hitCooldown = 700;
      this.uiScene.setHP(this.playerHP);
      this._playerHitFlash = true;
      this.time.delayedCall(220, () => { this._playerHitFlash = false; });
      sfx.playerHit();
      if (this.playerHP <= 0) this._triggerGameOver();
    });

    // Cull bullets that hit walls
    const cullBullet = b => {
      if (!b.active) return;
      const tile = this.layer.getTileAtWorldXY(b.x, b.y);
      if (!tile || tile.index === WALL_TILE) b.destroy();
    };
    this.playerBullets?.getChildren().forEach(cullBullet);
    this.guardBullets?.getChildren().forEach(cullBullet);
  }

  _movePlayer(delta) {
    const spd = this.isBlocking ? 52 : 130;
    const k = this.keys;
    let vx = 0, vy = 0;

    if (k.left.isDown  || k.leftArr.isDown)  vx = -spd;
    if (k.right.isDown || k.rightArr.isDown) vx =  spd;
    if (k.up.isDown    || k.upArr.isDown)    vy = -spd;
    if (k.down.isDown  || k.downArr.isDown)  vy =  spd;

    if (vx !== 0 && vy !== 0) { vx *= 0.707; vy *= 0.707; }
    this.player.setVelocity(vx, vy);

    if (vx !== 0 || vy !== 0) {
      if (Math.abs(vy) >= Math.abs(vx)) this.playerFacing = vy > 0 ? 'down' : 'up';
      else                              this.playerFacing = vx > 0 ? 'right' : 'left';
      const anim = `player-${this.playerFacing}`;
      if (!this.isBlocking && this.player.anims.currentAnim?.key !== anim)
        this.player.play(anim, true);
      this.player.setFlipX(this.playerFacing === 'right');
      this.stepTimer -= delta;
      if (this.stepTimer <= 0) { this.stepTimer = 300; sfx.step(); }
    } else {
      if (!this.isBlocking && this.player.anims.currentAnim?.key !== 'player-idle')
        this.player.play('player-idle', true);
    }
  }

  _drawPlayerGun(g) {
    const DIRS = { right:[1,0], down:[0,1], left:[-1,0], up:[0,-1] };
    const [dx, dy] = DIRS[this.playerFacing] ?? [1, 0];
    const px = -dy, py = dx;
    const hx = this.player.x + dx * 8 + px * 9;
    const hy = this.player.y + dy * 8 + py * 9 + 8;
    const firing = this.attackCooldown > 240;

    // Stock
    g.fillStyle(0x5a3a1a, 1);
    g.fillRect(hx - dx*6 - px*3, hy - dy*6 - py*3, 6 + Math.abs(dx)*2, 6 + Math.abs(dy)*2);
    // Body
    g.fillStyle(firing ? 0xdddddd : 0x888899, 1);
    g.fillRect(hx - px*2 - dx*2, hy - py*2 - dy*2, 10 + Math.abs(dx)*4, 5 + Math.abs(dy)*4);
    // Barrel
    g.fillStyle(0x333344, 1);
    g.fillRect(hx + dx*8, hy + dy*8, 10 + Math.abs(dx)*4, 3 + Math.abs(dy)*3);
    // Muzzle glow when firing
    if (firing) {
      g.fillStyle(0x44ffaa, 0.7);
      g.fillCircle(hx + dx * 22, hy + dy * 22, 5);
    }
  }

  _positionSword() {
    const g = this.sword;
    g.clear();

    if (this.playerWeapon === 'gun') { this._drawPlayerGun(g); return; }

    // Facing direction unit vector
    const DIRS = { right:[1,0], down:[0,1], left:[-1,0], up:[0,-1] };
    const [dx, dy] = DIRS[this.playerFacing] ?? [1, 0];

    // Perpendicular vector (for guard cross-piece)
    const px = -dy, py = dx;

    // Hand anchor: always at body/arm height, on the side matching facing.
    // player.x/y is the sprite visual centre (not head, not feet).
    const handX = this.player.x + dx * 10 + px * 8;
    const handY = this.player.y + dy * 10 + py * 8 + 10; // +10 keeps it at torso, never head

    // During slash: extend outward
    let extend = 0;
    if (this._slashTime > 0) extend = (this._slashTime / 260) * 14;

    const bladeLen  = 26 + extend;
    const guardHalf = 7;
    const handleLen = 12;

    // Tip of blade (pointing toward enemy)
    const tipX = handX + dx * bladeLen;
    const tipY = handY + dy * bladeLen;

    // Butt of handle (pointing toward player body)
    const buttX = handX - dx * handleLen;
    const buttY = handY - dy * handleLen;

    // ── handle ───────────────────────────────────────────────────────────────
    g.lineStyle(5, 0x7a3a10, 1);
    g.lineBetween(buttX, buttY, handX, handY);
    // wrap grip
    g.lineStyle(2, 0xc88040, 0.7);
    for (let i = 1; i <= 3; i++) {
      const f = i / 4;
      const gx = buttX + (handX - buttX) * f;
      const gy = buttY + (handY - buttY) * f;
      g.lineBetween(gx - px*3, gy - py*3, gx + px*3, gy + py*3);
    }

    // ── guard ────────────────────────────────────────────────────────────────
    g.lineStyle(4, 0xd4aa00, 1);
    g.lineBetween(handX - px * guardHalf, handY - py * guardHalf,
                  handX + px * guardHalf, handY + py * guardHalf);

    // ── blade ────────────────────────────────────────────────────────────────
    // Base of blade (just past guard)
    const baseX = handX + dx * 3, baseY = handY + dy * 3;
    // Slight taper: draw two lines slightly offset
    g.lineStyle(3, 0xcccccc, 1);
    g.lineBetween(baseX + px, baseY + py, tipX + px * 0.3, tipY + py * 0.3);
    g.lineBetween(baseX - px, baseY - py, tipX - px * 0.3, tipY - py * 0.3);
    // Centre fuller (lighter stripe)
    g.lineStyle(1.5, 0xffffff, 0.7);
    g.lineBetween(baseX, baseY, tipX - dx * 4, tipY - dy * 4);
  }

  // ─── guard AI ─────────────────────────────────────────────────────────────
  _updateGuard(guard, delta) {
    if (guard.state === 'dead') return;

    const distToPlayer = Phaser.Math.Distance.Between(guard.x, guard.y, this.player.x, this.player.y);
    // Cone vision: guard must be facing within vCone radians of player direction
    const FACING_VEC = { down:[0,1], up:[0,-1], left:[-1,0], right:[1,0] };
    const [fvx, fvy] = FACING_VEC[guard.facing] ?? [0, 1];
    const pdx = this.player.x - guard.x, pdy = this.player.y - guard.y;
    const pdist = Math.hypot(pdx, pdy) || 1;
    const dot = fvx * (pdx / pdist) + fvy * (pdy / pdist); // cos of angle
    const inCone = guard.state === 'chase' || dot >= Math.cos(guard.vCone);
    const canSee = distToPlayer < guard.vRange && inCone && this._lineOfSight(guard, this.player);

    if (canSee && guard.state === 'patrol') {
      guard.state = 'chase'; guard.alertTimer = 2500;
      guard.alertBubble.setVisible(true); sfx.alert();
      this._alertNearby(guard);
    }

    if (guard.state === 'chase') {
      if (canSee) guard.alertTimer = 2500;
      else {
        guard.alertTimer -= delta;
        if (guard.alertTimer <= 0) { guard.state = 'patrol'; guard.alertBubble.setVisible(false); }
      }
    }

    if (guard.state === 'patrol') {
      const wp = guard.wp[guard.wpIdx];
      const dx = wp.x - guard.x, dy = wp.y - guard.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) {
        guard.wpIdx = (guard.wpIdx + 1) % guard.wp.length;
        guard.setVelocity(0, 0);
      } else {
        guard.setVelocity((dx/dist)*guard.speed, (dy/dist)*guard.speed);
        this._setGuardFacing(guard, dx, dy);
      }
    } else if (guard.state === 'chase') {
      const dx = this.player.x - guard.x, dy = this.player.y - guard.y;
      const dist = Math.hypot(dx, dy);

      if (guard.hasGun) {
        // Gun guards handled inside the gun block below (sets velocity there)
        this._setGuardFacing(guard, dx, dy);
      } else {
        // Melee chase
        guard.setVelocity((dx/dist)*guard.speed*1.3, (dy/dist)*guard.speed*1.3);
        this._setGuardFacing(guard, dx, dy);

        if (dist < TS * 0.75) {
          guard.attackTimer -= delta;
          if (guard.attackTimer <= 0 && this.hitCooldown <= 0) {
            guard.attackTimer = 900;
            if (!this._tryBlockHit(guard)) {
              this.playerHP--;
              this.hitCooldown = 750;
              this.uiScene.setHP(this.playerHP);
              this._playerHitFlash = true;
              this.time.delayedCall(200, () => { this._playerHitFlash = false; });
              sfx.playerHit();
              if (this.playerHP <= 0) this._triggerGameOver();
            }
          }
        }
      }

      // ── gun guard logic (laser + shooting) ───────────────────────────────
      if (guard.hasGun) {
        const lg = guard.laserGfx;
        lg.clear();
        const canShoot = canSee && dist < guard.vRange;
        if (canShoot) {
          guard.setVelocity(0, 0);
          const nx2 = dx / dist, ny2 = dy / dist;
          const muzzleX = guard.x + nx2 * 24, muzzleY = guard.y + ny2 * 24;
          const aboutToFire = guard.gunCooldown < 280;
          const laserAlpha = aboutToFire ? 0.95 : 0.5;
          const laserWidth = aboutToFire ? 3 : 1.5;
          const laserColor = aboutToFire ? 0xff2200 : 0xff6600;
          lg.lineStyle(laserWidth + 5, laserColor, laserAlpha * 0.2);
          lg.lineBetween(muzzleX, muzzleY, this.player.x, this.player.y);
          lg.lineStyle(laserWidth, laserColor, laserAlpha);
          lg.lineBetween(muzzleX, muzzleY, this.player.x, this.player.y);
          lg.fillStyle(laserColor, laserAlpha * 0.8);
          lg.fillCircle(this.player.x, this.player.y, aboutToFire ? 7 : 4);
          guard.gunCooldown -= delta;
          if (guard.gunCooldown <= 0) {
            guard.gunCooldown = 1600;
            this._fireBullet(guard);
          }
        } else {
          // No LOS – keep moving
          guard.setVelocity((dx / dist) * guard.speed * 1.1, (dy / dist) * guard.speed * 1.1);
          if (guard.gunCooldown < 500) guard.gunCooldown = 500;
        }
      }
    }

    this._drawGuardGfx(guard);
    this._drawHpBar(guard);
    guard.alertBubble.setPosition(guard.x - 7, guard.y - guard.displayHeight / 2 - 22);
  }

  _setGuardFacing(guard, dx, dy) {
    guard.facing = Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 'down' : 'up') : (dx > 0 ? 'right' : 'left');
    const anim = `guard-walk-${guard.facing}`;
    if (guard.anims.currentAnim?.key !== anim) guard.play(anim, true);
    guard.setFlipX(guard.facing === 'right');
  }

  _lineOfSight(from, to) {
    for (let t = 0.1; t <= 0.9; t += 0.1) {
      const sx = from.x + (to.x - from.x) * t, sy = from.y + (to.y - from.y) * t;
      const tile = this.layer.getTileAtWorldXY(sx, sy);
      if (!tile || tile.index === WALL_TILE) return false;
    }
    return true;
  }

  // ─── stair / vault checks ─────────────────────────────────────────────────
  _checkStair() {
    if (this.stairLocked || this.currentFloor === 3) return;
    const cx = STAIR.x * TS + TS / 2, cy = STAIR.y * TS + TS / 2;
    if (Phaser.Math.Distance.Between(this.player.x, this.player.y, cx, cy) < TS * 0.7)
      this._advanceFloor();
  }

  _advanceFloor() {
    if (this._advancing) return;
    this._advancing = true;
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.time.delayedCall(520, () => {
      this.scene.stop('UIScene');
      this.scene.start('GameScene', {
        floor: this.currentFloor + 1, hp: this.playerHP,
        weapon: this.playerWeapon,
        keyFloor: this.keyFloor, hasKey: this.hasKey, guardsKilled: this.guardsKilled,
      });
    });
  }

  _checkVaultEntry() {
    if (!this.vaultUnlocked) return;
    const tx = Math.floor(this.player.x / TS), ty = Math.floor(this.player.y / TS);
    if (tx >= 22 && tx <= 28 && ty >= 10 && ty <= 17) this._triggerWin();
  }

  _triggerWin() {
    if (this._winning) return;
    this._winning = true;
    // "Vault Unlocked!" popup before fade
    const pop = this.add.text(400, 240, '🏆  VAULT UNLOCKED!', {
      fontSize: '28px', fontFamily: 'monospace',
      color: '#f1c40f', stroke: '#000', strokeThickness: 5,
    }).setScrollFactor(0).setDepth(200).setOrigin(0.5);
    this.tweens.add({ targets: pop, scaleX: 1.15, scaleY: 1.15, duration: 200, yoyo: true, repeat: 1 });
    sfx.vaultOpen();
    this.cameras.main.fadeOut(700, 255, 220, 0);
    this.time.delayedCall(720, () => {
      this.scene.stop('UIScene');
      this.scene.start('WinScene', { guardsKilled: this.guardsKilled });
    });
  }

  _triggerGameOver() {
    if (this.gameOverTriggered) return;
    this.gameOverTriggered = true;
    this.player.setVelocity(0, 0);
    this.scene.stop('UIScene');
    this.scene.start('GameOverScene', { floor: this.currentFloor, guardsKilled: this.guardsKilled });
  }
}
