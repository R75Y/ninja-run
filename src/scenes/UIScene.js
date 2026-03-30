class UIScene extends Phaser.Scene {
  constructor() { super({ key: 'UIScene' }); }

  init(data) {
    this.floor        = data.floor;
    this.hp           = data.hp;
    this.guardsLeft   = data.totalGuards;
    this.hasKey       = data.hasKey;
    this.joystick     = { x: 0, y: 0 };
    this.attackPressed = false;
    this.blockPressed  = false;
  }

  create() {
    const W = this.scale.width, H = this.scale.height;

    // ── HUD strip ─────────────────────────────────────────────────────────────
    this.add.rectangle(0, 0, W, 40, 0x000000, 0.78).setOrigin(0);

    // Hearts
    this.hearts = [];
    for (let i = 0; i < 5; i++)
      this.hearts.push(this.add.text(10 + i * 23, 8, '♥', {
        fontSize: '19px', fontFamily: 'monospace', color: '#e74c3c'
      }));

    // Floor label
    this.add.text(W / 2, 10, `FLOOR  ${this.floor} / 3`, {
      fontSize: '14px', fontFamily: 'monospace', color: '#9b59b6'
    }).setOrigin(0.5, 0);

    // Guard count
    this.guardTxt = this.add.text(W - 10, 10, '', {
      fontSize: '14px', fontFamily: 'monospace', color: '#e67e22'
    }).setOrigin(1, 0);
    this.setGuardsLeft(this.guardsLeft);

    // Key icon
    this.keyTxt = this.add.text(W - 135, 10, '🗝 KEY', {
      fontSize: '14px', fontFamily: 'monospace',
      color: this.hasKey ? '#f1c40f' : '#2c2c44'
    }).setOrigin(0, 0);

    // Shuriken ammo
    this.shurikenTxt = this.add.text(W - 220, 10, '✦ 5', {
      fontSize: '14px', fontFamily: 'monospace', color: '#aaaacc',
    }).setOrigin(0, 0);
    this.add.text(W - 195, 24, '[E] THROW', {
      fontSize: '7px', fontFamily: 'monospace', color: '#556677',
    }).setOrigin(0, 0);

    // BLOCKING indicator
    this.blockTxt = this.add.text(W / 2, 44, '🛡  BLOCKING', {
      fontSize: '14px', fontFamily: 'monospace', color: '#44aaff',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5, 0).setVisible(false);

    // ── Mobile controls ───────────────────────────────────────────────────────
    this._buildMobileControls(W, H);
  }

  _buildMobileControls(W, H) {
    const BASE_R = 50, THUMB_R = 24, BTN_R = 42;

    // Joystick
    const jcx = 85, jcy = H - 80;
    const jBase = this.add.graphics();
    jBase.fillStyle(0x222244, 0.5);
    jBase.fillCircle(jcx, jcy, BASE_R);
    jBase.lineStyle(2, 0x6644aa, 0.7);
    jBase.strokeCircle(jcx, jcy, BASE_R);

    this.jThumb = this.add.graphics();
    this._drawThumb(jcx, jcy, THUMB_R);

    // Attack button (⚔)
    const acx = W - 140, acy = H - 80;
    const atkGfx = this.add.graphics();
    atkGfx.fillStyle(0x440022, 0.5);
    atkGfx.fillCircle(acx, acy, BTN_R);
    atkGfx.lineStyle(2, 0xff3355, 0.8);
    atkGfx.strokeCircle(acx, acy, BTN_R);
    this.add.text(acx, acy, '⚔', { fontSize: '24px' }).setOrigin(0.5);

    // Block button (🛡)
    const bcx = W - 60, bcy = H - 80;
    const blkGfx = this.add.graphics();
    blkGfx.fillStyle(0x002244, 0.5);
    blkGfx.fillCircle(bcx, bcy, BTN_R * 0.85);
    blkGfx.lineStyle(2, 0x4488ff, 0.8);
    blkGfx.strokeCircle(bcx, bcy, BTN_R * 0.85);
    this.add.text(bcx, bcy, '🛡', { fontSize: '20px' }).setOrigin(0.5);
    this._blkGfx = blkGfx;
    this._bcx = bcx; this._bcy = bcy; this._btkR = BTN_R;

    // Labels
    this.add.text(acx, acy + BTN_R + 4, 'ATTACK', {
      fontSize: '8px', fontFamily: 'monospace', color: '#ff5577'
    }).setOrigin(0.5, 0);
    this.add.text(bcx, bcy + BTN_R + 4, 'BLOCK', {
      fontSize: '8px', fontFamily: 'monospace', color: '#4488ff'
    }).setOrigin(0.5, 0);

    // Throw button (shuriken)
    const tcx = W / 2, tcy = H - 80;
    this._throwGfx = this.add.graphics();
    this._throwGfx.fillStyle(0x222233, 0.5);
    this._throwGfx.fillCircle(tcx, tcy, BTN_R * 0.75);
    this._throwGfx.lineStyle(2, 0x8888cc, 0.8);
    this._throwGfx.strokeCircle(tcx, tcy, BTN_R * 0.75);
    this._throwIcon = this.add.text(tcx, tcy, '✦', { fontSize: '22px', color: '#aaaacc' }).setOrigin(0.5);
    this._throwLabel = this.add.text(tcx, tcy + BTN_R + 4, 'THROW', {
      fontSize: '8px', fontFamily: 'monospace', color: '#8888cc'
    }).setOrigin(0.5, 0);
    // cooldown overlay text
    this._throwCdTxt = this.add.text(tcx, tcy, '', {
      fontSize: '10px', fontFamily: 'monospace', color: '#ff4444',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(10);
    // store for pointer hit-test
    this._tcx = tcx; this._tcy = tcy;

    this.add.text(jcx, jcy + BASE_R + 4, 'MOVE', {
      fontSize: '8px', fontFamily: 'monospace', color: '#9966ff'
    }).setOrigin(0.5, 0);

    // ── Pointer events ────────────────────────────────────────────────────────
    let jPtrID = null;
    let bPtrID = null;

    this.input.on('pointerdown', (ptr) => {
      const da = Phaser.Math.Distance.Between(ptr.x, ptr.y, acx, acy);
      if (da <= BTN_R + 8) {
        this.attackPressed = true;
        this.tweens.add({ targets: atkGfx, alpha: 0.2, duration: 80, yoyo: true });
        return;
      }

      const db = Phaser.Math.Distance.Between(ptr.x, ptr.y, bcx, bcy);
      if (db <= BTN_R + 8 && bPtrID === null) {
        bPtrID = ptr.id;
        this.blockPressed = true;
        return;
      }

      const dt = Phaser.Math.Distance.Between(ptr.x, ptr.y, this._tcx, this._tcy);
      if (dt <= BTN_R + 8) {
        this.throwPressed = true;
        this.tweens.add({ targets: this._throwGfx, alpha: 0.2, duration: 80, yoyo: true });
        return;
      }

      const dj = Phaser.Math.Distance.Between(ptr.x, ptr.y, jcx, jcy);
      if (dj <= BASE_R + 20 && jPtrID === null) {
        jPtrID = ptr.id;
        this._updateJoystick(ptr.x, ptr.y, jcx, jcy, BASE_R, THUMB_R);
      }
    });

    this.input.on('pointermove', (ptr) => {
      if (ptr.id === jPtrID)
        this._updateJoystick(ptr.x, ptr.y, jcx, jcy, BASE_R, THUMB_R);
    });

    this.input.on('pointerup', (ptr) => {
      if (ptr.id === jPtrID) {
        jPtrID = null;
        this.joystick.x = 0; this.joystick.y = 0;
        this._drawThumb(jcx, jcy, THUMB_R);
      }
      if (ptr.id === bPtrID) {
        bPtrID = null;
        this.blockPressed = false;
      }
    });
  }

  _updateJoystick(px, py, jcx, jcy, baseR, thumbR) {
    const dx = px - jcx, dy = py - jcy;
    const dist = Math.hypot(dx, dy);
    const clamp = Math.min(dist, baseR);
    const nx = dist > 0 ? dx / dist : 0, ny = dist > 0 ? dy / dist : 0;
    this.joystick.x = nx * (clamp / baseR);
    this.joystick.y = ny * (clamp / baseR);
    this._drawThumb(jcx + nx * clamp, jcy + ny * clamp, thumbR);
  }

  _drawThumb(tx, ty, r) {
    this.jThumb.clear();
    this.jThumb.fillStyle(0x9966ff, 0.75);
    this.jThumb.fillCircle(tx, ty, r);
    this.jThumb.lineStyle(2, 0xcc99ff, 0.8);
    this.jThumb.strokeCircle(tx, ty, r);
  }

  // ── public setters ────────────────────────────────────────────────────────
  setHP(hp) {
    this.hp = hp;
    this.hearts.forEach((h, i) => h.setColor(i < hp ? '#e74c3c' : '#2c2c44'));
  }

  setGuardsLeft(n) {
    this.guardsLeft = n;
    this.guardTxt.setText(`GUARDS: ${n}`);
    this.guardTxt.setColor(n === 0 ? '#2ecc71' : '#e67e22');
  }

  setHasKey(val) {
    this.hasKey = val;
    this.keyTxt.setColor(val ? '#f1c40f' : '#2c2c44');
    if (val) this.tweens.add({ targets: this.keyTxt, scaleX: 1.4, scaleY: 1.4, duration: 180, yoyo: true, repeat: 2 });
  }

  setBlocking(val) {
    this.blockTxt.setVisible(val);
  }

  setShurikens(n) {
    if (this.shurikenTxt) {
      this.shurikenTxt.setText(`✦ ${n}`);
      this.shurikenTxt.setColor(n > 0 ? '#aaaacc' : '#444455');
    }
  }

  setShurikenReady(ready) {
    if (!this._throwGfx) return;
    if (ready) {
      // bright / ready state
      this._throwGfx.setAlpha(1);
      this._throwIcon.setColor('#aaaacc').setText('✦');
      this._throwCdTxt.setText('');
    } else {
      // dimmed / on cooldown
      this._throwGfx.setAlpha(0.35);
      this._throwIcon.setColor('#555566').setText('✦');
      this._throwCdTxt.setText('CDN');
    }
  }
}
