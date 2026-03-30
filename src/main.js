const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 576,
  pixelArt: true,
  backgroundColor: '#07070f',
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false }
  },
  scene: [PreloadScene, MenuScene, ExteriorScene, GameScene, UIScene, GameOverScene, WinScene]
};

window.game = new Phaser.Game(config);
