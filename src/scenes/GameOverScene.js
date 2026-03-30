class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOverScene'); }

  init(data) {
    this.floor = data.floor;
    this.guardsKilled = data.guardsKilled;
  }

  create() {
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x0a0005).setOrigin(0);

    this.add.text(width / 2, 170, 'YOU DIED', {
      fontSize: '56px', fontFamily: 'monospace', color: '#e74c3c',
      stroke: '#000', strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(width / 2, 270, `Reached: Floor ${this.floor} / 3`, {
      fontSize: '20px', fontFamily: 'monospace', color: '#aaaaaa'
    }).setOrigin(0.5);

    this.add.text(width / 2, 310, `Guards eliminated: ${this.guardsKilled}`, {
      fontSize: '20px', fontFamily: 'monospace', color: '#aaaaaa'
    }).setOrigin(0.5);

    const btn = this.add.text(width / 2, 400, '[ TRY AGAIN ]', {
      fontSize: '24px', fontFamily: 'monospace', color: '#9b59b6',
      stroke: '#000', strokeThickness: 4
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setColor('#c39bd3'));
    btn.on('pointerout',  () => btn.setColor('#9b59b6'));
    btn.on('pointerdown', () => this.restart());
    this.input.keyboard.once('keydown-ENTER', () => this.restart());
    this.input.keyboard.once('keydown-SPACE', () => this.restart());

    this.tweens.add({ targets: btn, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
  }

  restart() {
    this.scene.start('MenuScene');
  }
}
