class MenuScene extends Phaser.Scene {
  constructor() { super('MenuScene'); }

  create() {
    const W = this.scale.width, H = this.scale.height;

    this.add.rectangle(0, 0, W, H, 0x07070f).setOrigin(0);

    // Grid ambiance
    const g = this.add.graphics();
    g.lineStyle(1, 0x111133, 0.5);
    for (let x = 0; x < W; x += 32) g.lineBetween(x, 0, x, H);
    for (let y = 0; y < H; y += 32) g.lineBetween(0, y, W, y);

    // Title
    this.add.text(W / 2, 140, 'NINJA RUN', {
      fontSize: '54px', fontFamily: 'monospace', color: '#9b59b6',
      stroke: '#000', strokeThickness: 7,
    }).setOrigin(0.5);

    this.add.text(W / 2, 210, 'INFILTRATE  ·  ELIMINATE  ·  ESCAPE', {
      fontSize: '13px', fontFamily: 'monospace', color: '#556677',
    }).setOrigin(0.5);

    // Spinning gem
    const gem = this.add.sprite(W / 2, 295, 'gems').setScale(5);
    gem.play('gem-spin');

    // Start button
    const btn = this.add.text(W / 2, 385, '[  PRESS ENTER TO START  ]', {
      fontSize: '21px', fontFamily: 'monospace', color: '#e74c3c',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: btn, alpha: 0.15, duration: 600, yoyo: true, repeat: -1 });
    btn.on('pointerdown', () => this._start());

    // Controls
    this.add.text(W / 2, 456, 'WASD / Arrows = Move   •   SPACE or Click = Attack', {
      fontSize: '11px', fontFamily: 'monospace', color: '#445566',
    }).setOrigin(0.5);
    this.add.text(W / 2, 474, 'Kill all guards to unlock stairs  •  Find KEY → reach VAULT on Floor 3', {
      fontSize: '11px', fontFamily: 'monospace', color: '#445566',
    }).setOrigin(0.5);
    this.add.text(W / 2, 495, 'Choose your weapon when you enter the building', {
      fontSize: '11px', fontFamily: 'monospace', color: '#9b59b6',
    }).setOrigin(0.5);

    // Floor difficulty badges
    const badges = [
      { x: 200, color: '#2ecc71', text: 'Floor 1\nEASY' },
      { x: 400, color: '#3498db', text: 'Floor 2\nMEDIUM' },
      { x: 600, color: '#e74c3c', text: 'Floor 3\nHARD' },
    ];
    badges.forEach(b => {
      this.add.rectangle(b.x, 536, 120, 44, 0x111122, 0.8).setOrigin(0.5);
      this.add.text(b.x, 536, b.text, {
        fontSize: '11px', fontFamily: 'monospace', color: b.color, align: 'center',
      }).setOrigin(0.5);
    });

    this.input.keyboard.once('keydown-ENTER', () => this._start());
    this.input.keyboard.once('keydown-SPACE', () => this._start());
    this.input.once('pointerdown', () => this._start());
  }

  _start() {
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.time.delayedCall(420, () => this.scene.start('ExteriorScene'));
  }
}
