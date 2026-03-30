class ExteriorScene extends Phaser.Scene {
  constructor() { super('ExteriorScene'); }

  create() {
    const W = 800, H = 576;
    const SCALE = 3;

    // ── Night background ──────────────────────────────────────────────────────
    this.add.rectangle(0, 0, W, H, 0x06060e).setOrigin(0);

    const g = this.add.graphics();
    // Stars
    for (let i = 0; i < 80; i++) {
      g.fillStyle(0xffffff, 0.3 + Math.random() * 0.7);
      g.fillRect(Math.random() * W, Math.random() * (H * 0.5), 1 + (Math.random() < 0.1 ? 1 : 0), 1);
    }

    // Ground
    const groundY = 190;
    g.fillStyle(0x111118);
    g.fillRect(0, groundY, W, H - groundY);
    g.lineStyle(1, 0x1f1f2f, 0.7);
    for (let x = 0; x < W; x += 24) g.lineBetween(x, groundY, x, H);
    for (let y = groundY; y < H; y += 24) g.lineBetween(0, y, W, y);
    g.lineStyle(1, 0x2a2a4a, 0.5);
    g.lineBetween(0, groundY, W, groundY);

    // Building facade
    const buildingH = 190;
    g.fillStyle(0x0e0e1e);
    g.fillRect(0, 0, W, buildingH);
    g.lineStyle(1, 0x191928, 0.6);
    for (let y = 16; y < buildingH; y += 16) g.lineBetween(0, y, W, y);
    for (let y = 24; y < buildingH; y += 16)
      for (let x = 0; x < W; x += 48) g.lineBetween(x, y, x + 24, y);
    g.lineStyle(2, 0x9b59b6, 0.8);
    g.lineBetween(0, buildingH - 2, W, buildingH - 2);
    for (let x = 0; x < W; x += 40) {
      g.fillStyle(0x6a1f9a, 0.8);
      g.fillRect(x, buildingH - 10, 20, 10);
    }

    // Windows
    const windowData = [
      [60,40],[160,40],[260,40],[360,40],[460,40],[560,40],[660,40],[740,40],
      [60,110],[160,110],[260,110],[460,110],[560,110],[660,110],[740,110],
    ];
    windowData.forEach(([wx, wy]) => {
      g.fillStyle(0x1a0030); g.fillRect(wx-18, wy-15, 36, 28);
      const lit = Math.random() > 0.3;
      g.fillStyle(lit ? 0xffee66 : 0x111122, lit ? 0.6 : 0.3);
      g.fillRect(wx-14, wy-11, 28, 20);
      if (lit) { g.lineStyle(1, 0xffee66, 0.4); g.strokeRect(wx-14, wy-11, 28, 20); }
    });

    // Building sign
    g.fillStyle(0x220000, 0.9); g.fillRect(280, 10, 240, 22);
    g.lineStyle(1, 0xff0000, 0.5); g.strokeRect(280, 10, 240, 22);
    this.add.text(400, 21, '⚠  SECURE FACILITY  ⚠', { fontSize: '10px', fontFamily: 'monospace', color: '#cc2200' }).setOrigin(0.5);

    // Door
    const doorX = W / 2, doorY = buildingH;
    const doorW = 44, doorH = 60;
    g.fillStyle(0x2c1400); g.fillRect(doorX - doorW/2, doorY - doorH, doorW, doorH);
    g.lineStyle(2, 0x8b4513, 0.8); g.strokeRect(doorX - doorW/2, doorY - doorH, doorW, doorH);
    g.fillStyle(0xd4aa00, 1); g.fillCircle(doorX + 10, doorY - doorH/2, 4);
    g.lineStyle(2, 0x9b59b6, 0.5); g.strokeRect(doorX - doorW/2 - 3, doorY - doorH - 3, doorW + 6, doorH + 3);

    // Player standing at door
    this.playerSprite = this.add.sprite(W / 2, doorY + 40, 'player');
    this.playerSprite.setScale(SCALE);
    try { this.playerSprite.play('player-up'); } catch(e) {}

    this.entering = false;

    this.cameras.main.fadeIn(400, 0, 0, 0);

    // Show weapon select immediately after fade-in
    this.time.delayedCall(500, () => this._showWeaponSelect());
  }

  _showWeaponSelect() {
    const W = 800, H = 576;
    const panW = 500, panH = 280;
    const panX = W / 2, panY = H / 2 + 30;

    // Darken background
    this.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setDepth(50);

    // Panel background
    const panel = this.add.graphics().setDepth(51);
    panel.fillStyle(0x080818, 1);
    panel.fillRect(panX - panW/2, panY - panH/2, panW, panH);
    panel.lineStyle(2, 0x9b59b6, 1);
    panel.strokeRect(panX - panW/2, panY - panH/2, panW, panH);

    this.add.text(panX, panY - panH/2 + 24, 'CHOOSE YOUR WEAPON', {
      fontSize: '18px', fontFamily: 'monospace', color: '#ccddee',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(52);

    const CARD_W = 190, CARD_H = 160;
    const leftCX  = panX - 120;
    const rightCX = panX + 120;
    const cardY   = panY + 20;

    // ── Sword card ────────────────────────────────────────────────────────
    const swordBg = this.add.rectangle(leftCX, cardY, CARD_W, CARD_H, 0x0e1a2e, 1)
      .setDepth(52).setInteractive({ useHandCursor: true });
    const swordOutline = this.add.graphics().setDepth(53);

    this.add.text(leftCX, cardY - 52, '⚔', { fontSize: '32px' }).setOrigin(0.5).setDepth(54);
    this.add.text(leftCX, cardY - 14, 'SWORD', {
      fontSize: '17px', fontFamily: 'monospace', color: '#e8c84e', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(54);
    this.add.text(leftCX, cardY + 14, 'Melee attack', {
      fontSize: '10px', fontFamily: 'monospace', color: '#8899aa',
    }).setOrigin(0.5).setDepth(54);
    this.add.text(leftCX, cardY + 32, 'Block bullets & strikes', {
      fontSize: '10px', fontFamily: 'monospace', color: '#8899aa',
    }).setOrigin(0.5).setDepth(54);
    this.add.text(leftCX, cardY + 50, 'Throw shurikens [E]', {
      fontSize: '10px', fontFamily: 'monospace', color: '#8899aa',
    }).setOrigin(0.5).setDepth(54);

    // ── Gun card ──────────────────────────────────────────────────────────
    const gunBg = this.add.rectangle(rightCX, cardY, CARD_W, CARD_H, 0x1a0e0e, 1)
      .setDepth(52).setInteractive({ useHandCursor: true });
    const gunOutline = this.add.graphics().setDepth(53);

    this.add.text(rightCX, cardY - 52, '🔫', { fontSize: '30px' }).setOrigin(0.5).setDepth(54);
    this.add.text(rightCX, cardY - 14, 'GUN', {
      fontSize: '17px', fontFamily: 'monospace', color: '#e87a4e', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(54);
    this.add.text(rightCX, cardY + 14, 'Rapid fire bullets', {
      fontSize: '10px', fontFamily: 'monospace', color: '#8899aa',
    }).setOrigin(0.5).setDepth(54);
    this.add.text(rightCX, cardY + 32, 'Cannot block attacks', {
      fontSize: '10px', fontFamily: 'monospace', color: '#8899aa',
    }).setOrigin(0.5).setDepth(54);
    this.add.text(rightCX, cardY + 50, 'Throw shurikens [E]', {
      fontSize: '10px', fontFamily: 'monospace', color: '#8899aa',
    }).setOrigin(0.5).setDepth(54);

    // Keyboard hint
    this.add.text(panX, panY + panH/2 - 16, '← → to switch   •   ENTER / tap card to confirm', {
      fontSize: '10px', fontFamily: 'monospace', color: '#556677',
    }).setOrigin(0.5).setDepth(52);

    // ── Selection state ───────────────────────────────────────────────────
    let selected = 'sword';

    const refresh = () => {
      swordBg.setFillStyle(selected === 'sword' ? 0x0e2a44 : 0x0e1a2e, 1);
      gunBg.setFillStyle(selected === 'gun'     ? 0x441a0e : 0x1a0e0e, 1);
      swordOutline.clear();
      gunOutline.clear();
      if (selected === 'sword') {
        swordOutline.lineStyle(3, 0xe8c84e, 1);
        swordOutline.strokeRect(leftCX - CARD_W/2, cardY - CARD_H/2, CARD_W, CARD_H);
      } else {
        gunOutline.lineStyle(3, 0xe87a4e, 1);
        gunOutline.strokeRect(rightCX - CARD_W/2, cardY - CARD_H/2, CARD_W, CARD_H);
      }
    };
    refresh();

    let confirmed = false;
    const confirm = () => {
      if (confirmed) return;
      confirmed = true;
      this._enterBuilding(selected);
    };

    swordBg.on('pointerdown', () => { selected = 'sword'; refresh(); this.time.delayedCall(120, confirm); });
    gunBg.on('pointerdown',   () => { selected = 'gun';   refresh(); this.time.delayedCall(120, confirm); });
    swordBg.on('pointerover', () => { if (selected !== 'sword') swordBg.setFillStyle(0x112233, 1); });
    swordBg.on('pointerout',  () => refresh());
    gunBg.on('pointerover',   () => { if (selected !== 'gun') gunBg.setFillStyle(0x221611, 1); });
    gunBg.on('pointerout',    () => refresh());

    this.input.keyboard.on('keydown-LEFT',  () => { selected = 'sword'; refresh(); });
    this.input.keyboard.on('keydown-RIGHT', () => { selected = 'gun';   refresh(); });
    this.input.keyboard.once('keydown-ENTER', confirm);
    this.input.keyboard.once('keydown-SPACE', confirm);
  }

  _enterBuilding(weapon) {
    if (this.entering) return;
    this.entering = true;
    try { sfx.slash(); } catch(e) {}
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.time.delayedCall(520, () => {
      this.scene.start('GameScene', {
        floor: 1, hp: 5,
        weapon,
        keyFloor: 3, // key drops from last guard on floor 3
        hasKey: false, guardsKilled: 0,
      });
    });
  }
}
