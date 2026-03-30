class WinScene extends Phaser.Scene {
  constructor() { super('WinScene'); }

  init(data) {
    this.guardsKilled = data.guardsKilled;
  }

  create() {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x020814).setOrigin(0);

    // Sparkle gems decoration
    for (let i = 0; i < 12; i++) {
      const gem = this.add.sprite(
        Phaser.Math.Between(40, width - 40),
        Phaser.Math.Between(40, height - 40),
        'gems'
      ).setScale(2).setAlpha(0.4);
      gem.play('gem-spin');
    }

    this.add.text(width / 2, 150, 'VAULT CRACKED!', {
      fontSize: '46px', fontFamily: 'monospace', color: '#f1c40f',
      stroke: '#000', strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(width / 2, 230, 'Mission Complete', {
      fontSize: '22px', fontFamily: 'monospace', color: '#2ecc71'
    }).setOrigin(0.5);

    this.add.text(width / 2, 300, `Total guards eliminated: ${this.guardsKilled}`, {
      fontSize: '18px', fontFamily: 'monospace', color: '#aaaaaa'
    }).setOrigin(0.5);

    const btn = this.add.text(width / 2, 400, '[ PLAY AGAIN ]', {
      fontSize: '24px', fontFamily: 'monospace', color: '#9b59b6',
      stroke: '#000', strokeThickness: 4
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setColor('#c39bd3'));
    btn.on('pointerout',  () => btn.setColor('#9b59b6'));
    btn.on('pointerdown', () => this.scene.start('MenuScene'));
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('MenuScene'));

    this.tweens.add({ targets: btn, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
  }
}
