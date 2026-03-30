class PreloadScene extends Phaser.Scene {
  constructor() { super('PreloadScene'); }

  preload() {
    // --- loading bar ---
    const bar = this.add.rectangle(400, 300, 4, 30, 0x9b59b6);
    this.load.on('progress', v => bar.width = 4 + v * 392);

    // tileset (16×16 tiles, 18 cols × 11 rows)
    this.load.image('tileset', 'assets/tileset.png');

    // player spritesheet: 128×96, frame 32×32 (4 cols × 3 rows)
    this.load.spritesheet('player', 'assets/player.png', { frameWidth: 32, frameHeight: 32 });

    // guard spritesheets: 80×16, frame 20×16 (4 frames each direction)
    this.load.spritesheet('guard-front', 'assets/guard-front.png', { frameWidth: 20, frameHeight: 16 });
    this.load.spritesheet('guard-back',  'assets/guard-back.png',  { frameWidth: 20, frameHeight: 16 });
    this.load.spritesheet('guard-side',  'assets/guard-side.png',  { frameWidth: 20, frameHeight: 16 });

    // effects
    this.load.spritesheet('enemy-death', 'assets/enemy-death.png', { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('hit',         'assets/hit.png',         { frameWidth: 31, frameHeight: 32 });

    // items
    this.load.image('dagger', 'assets/dagger.png');
    // gems: use 16×16 frames from the gems spritesheet
    this.load.spritesheet('gems', 'assets/gems.png', { frameWidth: 16, frameHeight: 16 });
  }

  create() {
    // --- player animations (Guy spritesheet: row0=down, row1=left, row2=right) ---
    this.anims.create({ key: 'player-down',  frames: this.anims.generateFrameNumbers('player', { start: 0,  end: 3  }), frameRate: 8, repeat: -1 });
    this.anims.create({ key: 'player-left',  frames: this.anims.generateFrameNumbers('player', { start: 4,  end: 7  }), frameRate: 8, repeat: -1 });
    this.anims.create({ key: 'player-right', frames: this.anims.generateFrameNumbers('player', { start: 8,  end: 11 }), frameRate: 8, repeat: -1 });
    this.anims.create({ key: 'player-up',    frames: this.anims.generateFrameNumbers('player', { start: 0,  end: 3  }), frameRate: 8, repeat: -1 }); // mirror down
    this.anims.create({ key: 'player-idle',  frames: [{ key: 'player', frame: 1 }], frameRate: 1, repeat: -1 });
    this.anims.create({ key: 'player-attack',frames: this.anims.generateFrameNumbers('player', { start: 0,  end: 3  }), frameRate: 16, repeat: 0 });

    // --- guard animations ---
    this.anims.create({ key: 'guard-walk-down',  frames: this.anims.generateFrameNumbers('guard-front', { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    this.anims.create({ key: 'guard-walk-up',    frames: this.anims.generateFrameNumbers('guard-back',  { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    this.anims.create({ key: 'guard-walk-left',  frames: this.anims.generateFrameNumbers('guard-side',  { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    this.anims.create({ key: 'guard-walk-right', frames: this.anims.generateFrameNumbers('guard-side',  { start: 0, end: 3 }), frameRate: 6, repeat: -1 });

    // --- effect animations ---
    this.anims.create({ key: 'enemy-death', frames: this.anims.generateFrameNumbers('enemy-death', { start: 0, end: 7 }), frameRate: 12, repeat: 0 });
    this.anims.create({ key: 'hit-effect',  frames: this.anims.generateFrameNumbers('hit',         { start: 0, end: 2 }), frameRate: 14, repeat: 0 });

    // --- gem animation (first 8 frames of row 0) ---
    this.anims.create({ key: 'gem-spin', frames: this.anims.generateFrameNumbers('gems', { start: 1, end: 6 }), frameRate: 8, repeat: -1 });

    this.scene.start('MenuScene');
  }
}
