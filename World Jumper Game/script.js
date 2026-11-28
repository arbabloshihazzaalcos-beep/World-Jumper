// LABEL: JAVASCRIPT (script.js)
const GAME_W = 960;
const GAME_H = 480;
const WORLD_W = 3200;
const REVIVE_COST = 5;

const LEVELS = [
  {
    name: "Forest Land",
    skyTop: 0x4ea8de,
    skyBottom: 0xb8f2e6,
    sunColor: 0xfff3b0,
    portalColor: 0x00f5d4,
    particleTint: 0x74c69d,
    hillColor: 0x2d6a4f,
    soilColor: 0x6e3b1e,
    soilDark: 0x4a2511,
    grassColor: 0x2ecc71,
    grassLight: 0x80ed99
  },
  {
    name: "Lava Land",
    skyTop: 0x370617,
    skyBottom: 0xd00000,
    sunColor: 0xffba08,
    portalColor: 0xff9e00,
    particleTint: 0xff9e00,
    hillColor: 0x590d22,
    soilColor: 0x2b192d,
    soilDark: 0x170b18,
    grassColor: 0xff4d00,
    grassLight: 0xffbd00
  },
  {
    name: "Desert Land",
    skyTop: 0xf77f00,
    skyBottom: 0xfcefb4,
    sunColor: 0xffe66d,
    portalColor: 0x3a86ff,
    particleTint: 0xfcefb4,
    hillColor: 0xe09f3e,
    soilColor: 0xc68b59,
    soilDark: 0x8d5b34,
    grassColor: 0x8ac926,
    grassLight: 0xd8f3dc
  },
  {
    name: "Winter Land",
    skyTop: 0x1d3557,
    skyBottom: 0xa8dadc,
    sunColor: 0xf1faee,
    portalColor: 0x48cae4,
    particleTint: 0xffffff,
    hillColor: 0x72efdd,
    soilColor: 0x3d5a80,
    soilDark: 0x24374f,
    grassColor: 0xa8dadc,
    grassLight: 0xffffff
  },
  {
    name: "Candy Land",
    skyTop: 0xff85a1,
    skyBottom: 0xffe5ec,
    sunColor: 0xfff056,
    portalColor: 0xc77dff,
    particleTint: 0xffd166,
    hillColor: 0xff758f,
    soilColor: 0x9b5de5,
    soilDark: 0x6930c3,
    grassColor: 0xff70a6,
    grassLight: 0xffd6e0
  },
  {
    name: "Sky Citadel",
    skyTop: 0x277da1,
    skyBottom: 0x90be6d,
    sunColor: 0xf9c74f,
    portalColor: 0xf9844a,
    particleTint: 0xffffff,
    hillColor: 0x4d908e,
    soilColor: 0x7f5539,
    soilDark: 0x582f0e,
    grassColor: 0x52b788,
    grassLight: 0xb7e4c7
  },
  {
    name: "Toxic Swamp",
    skyTop: 0x1b4332,
    skyBottom: 0x95d5b2,
    sunColor: 0xd8f3dc,
    portalColor: 0xb5e48c,
    particleTint: 0x76c893,
    hillColor: 0x2d6a4f,
    soilColor: 0x3a2d27,
    soilDark: 0x211814,
    grassColor: 0x70e000,
    grassLight: 0xccff33
  },
  {
    name: "Cyber Neon",
    skyTop: 0x0b090a,
    skyBottom: 0x240046,
    sunColor: 0xff007f,
    portalColor: 0x00f5d4,
    particleTint: 0x00bbf9,
    hillColor: 0x3c096c,
    soilColor: 0x231942,
    soilDark: 0x120c24,
    grassColor: 0x00f5d4,
    grassLight: 0x9bf6ff
  }
];

const CUSTOM_STYLES = [
  { name: "Crimson Cap", hatColor: 0xe63946, outfitColor: 0x1d3557, hatStyle: "cap" },
  { name: "Emerald Ranger", hatColor: 0x2a9d8f, outfitColor: 0x264653, hatStyle: "hood" },
  { name: "Royal Wizard", hatColor: 0x7209b7, outfitColor: 0x3f37c9, hatStyle: "wizard" },
  { name: "Solar Champion", hatColor: 0xffb703, outfitColor: 0xd62828, hatStyle: "crown" },
  { name: "Cyber Visor", hatColor: 0x00bbf9, outfitColor: 0x10002b, hatStyle: "visor" }
];

let currentLevelIndex = 0;
let sharedScore = 0;
let sharedCoins = 0;
let sharedLives = 3;
let pendingReviveSpot = null;
let selectedStyleIndex = 0;

const SoundFX = {
  ctx: null,
  muted: false,
  lastStepTime: 0,
  stepToggle: false,

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },

  playStep(nowMs) {
    if (nowMs - this.lastStepTime < 210) return;
    this.lastStepTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stepToggle = !this.stepToggle;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    const startFreq = this.stepToggle ? 195 : 165;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.075);

    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.085);
  },

  playJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(560, t + 0.13);

    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.15);
  },

  playSkillSlash() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.16);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.18);
  },

  playDash() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.12);

    gain.gain.setValueAtTime(0.19, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.14);
  },

  playCoin() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(987.77, t);
    osc.frequency.setValueAtTime(1318.51, t + 0.065);

    gain.gain.setValueAtTime(0.19, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.23);
  },

  playHCoin() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [783.99, 987.77, 1318.51, 1567.98];
    notes.forEach((freq, idx) => {
      const t = ctx.currentTime + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.17);
    });
  },

  playChest() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [587.33, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      const t = ctx.currentTime + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "square";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.17);
    });
  },

  playStomp() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(540, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(130, t + 0.17);

    gain.gain.setValueAtTime(0.17, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.19);
  },

  playHurt() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(85, t + 0.25);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.27);
  },

  playRevive() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.15);
    });
  },

  playPortal() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.19);
    });
  },

  playVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.25);
    });
  }
};

function syncDOMHud() {
  const lvl = LEVELS[currentLevelIndex];
  const lName = document.getElementById("hud-land");
  const lNum = document.getElementById("hud-level");
  const cEl = document.getElementById("hud-coins");
  const scEl = document.getElementById("hud-score");
  const liEl = document.getElementById("hud-lives");

  if (lName) lName.textContent = `${currentLevelIndex + 1}. ${lvl.name}`;
  if (lNum) lNum.textContent = `${currentLevelIndex + 1} / ${LEVELS.length}`;
  if (cEl) cEl.textContent = sharedCoins;
  if (scEl) scEl.textContent = sharedScore;
  if (liEl) liEl.textContent = sharedLives;
}

class RealmsGameScene extends Phaser.Scene {
  constructor() {
    super("RealmsGameScene");
  }

  init(data) {
    if (data && typeof data.levelIndex === "number") {
      currentLevelIndex = data.levelIndex;
    }
    this.spawnFromRevive = data && data.reviveSpot ? data.reviveSpot : null;
  }

  create() {
    this.levelData = LEVELS[currentLevelIndex];
    this.difficultyScale = 1 + currentLevelIndex * 0.14;
    this.isLocked = false;
    this.isRevivePrompt = false;
    this.isGameOverState = false;
    this.portalCooldown = false;
    this.chestOpened = false;
    this.invincibleUntil = 0;
    this.dashUntil = 0;
    this.slashCooldownUntil = 0;
    this.dashCooldownUntil = 0;
    this.ladderOverlapCount = 0;
    this.lastSafePos = { x: 100, y: 340 };
    syncDOMHud();

    this.generateAllTextures();
    this.drawSkyAndBackdrop();
    this.buildEnvironment();
    this.buildLadders();
    this.buildCoins();
    this.buildMiddleHCoin();
    this.buildGems();
    this.buildSnails();
    this.buildSlimes();
    this.buildPortalAndSecretChest();
    this.buildPlayer();
    this.setupPhysicsAndEffects();
    this.setupUI();

    if (this.spawnFromRevive) {
      this.applyReviveEffect();
    }
  }

  generateAllTextures() {
    LEVELS.forEach((lvl, idx) => {
      const key = `block_${idx}`;
      if (!this.textures.exists(key)) {
        const g = this.make.graphics({ x: 0, y: 0, add: false });

        g.fillStyle(lvl.soilColor, 1);
        g.fillRect(0, 0, 32, 32);

        g.fillStyle(lvl.soilDark, 1);
        g.fillRect(0, 23, 32, 9);
        g.fillStyle(lvl.soilDark, 0.75);
        g.fillRect(5, 15, 4, 3);
        g.fillRect(19, 18, 5, 3);
        g.fillRect(11, 26, 3, 2);

        g.fillStyle(lvl.grassColor, 1);
        g.fillRect(0, 0, 32, 10);
        g.fillStyle(lvl.grassLight, 0.9);
        g.fillRect(0, 0, 32, 4);
        g.fillStyle(lvl.grassColor, 1);
        g.fillRect(6, 9, 3, 3);
        g.fillRect(17, 9, 4, 4);
        g.fillRect(26, 9, 2, 3);

        g.lineStyle(1.2, 0x111111, 0.7);
        g.strokeRect(0, 0, 32, 32);
        g.generateTexture(key, 32, 32);
        g.destroy();
      }

      const treeKey = `tree_${idx}`;
      if (!this.textures.exists(treeKey)) {
        const t = this.make.graphics({ x: 0, y: 0, add: false });

        if (idx === 0) {
          t.fillStyle(0x5c3317, 1);
          t.fillRect(25, 48, 14, 48);
          t.fillStyle(0x2d6a4f, 1);
          t.fillCircle(32, 36, 22);
          t.fillCircle(18, 44, 16);
          t.fillCircle(46, 44, 16);
          t.fillStyle(0x52b788, 1);
          t.fillCircle(28, 30, 14);
        } else if (idx === 1) {
          t.fillStyle(0x23192d, 1);
          t.fillRect(26, 46, 12, 50);
          t.fillStyle(0x3a0ca3, 1);
          t.fillCircle(32, 34, 18);
          t.fillStyle(0xff5400, 1);
          t.fillCircle(26, 30, 8);
          t.fillCircle(40, 36, 6);
        } else if (idx === 2) {
          t.fillStyle(0x2a9d8f, 1);
          t.fillRoundedRect(25, 24, 14, 72, 6);
          t.fillRoundedRect(11, 40, 16, 10, 5);
          t.fillRoundedRect(11, 24, 9, 22, 4);
          t.fillRoundedRect(37, 46, 16, 10, 5);
          t.fillRoundedRect(44, 30, 9, 22, 4);
        } else if (idx === 3) {
          t.fillStyle(0x4a2c18, 1);
          t.fillRect(26, 68, 12, 28);
          t.fillStyle(0x1b4332, 1);
          t.fillTriangle(32, 10, 10, 44, 54, 44);
          t.fillTriangle(32, 28, 8, 68, 56, 68);
          t.fillStyle(0xffffff, 1);
          t.fillTriangle(32, 10, 21, 27, 43, 27);
        } else if (idx === 4) {
          t.fillStyle(0xffcad4, 1);
          t.fillRect(27, 50, 10, 46);
          t.fillStyle(0xff4d6d, 1);
          t.fillCircle(32, 32, 22);
          t.lineStyle(3, 0xffffff, 0.9);
          t.strokeCircle(32, 32, 13);
        } else if (idx === 5) {
          t.fillStyle(0x6c584c, 1);
          t.fillRect(27, 46, 10, 50);
          t.fillStyle(0x74c69d, 1);
          t.fillCircle(32, 32, 21);
          t.fillStyle(0xf9c74f, 1);
          t.fillCircle(32, 32, 8);
        } else if (idx === 6) {
          t.fillStyle(0x3a2d27, 1);
          t.fillRect(26, 46, 12, 50);
          t.fillStyle(0x52b788, 1);
          t.fillCircle(24, 36, 15);
          t.fillCircle(40, 36, 15);
          t.fillStyle(0x9ef01a, 1);
          t.fillCircle(32, 26, 14);
        } else {
          t.fillStyle(0x3c096c, 1);
          t.fillRect(27, 46, 10, 50);
          t.fillStyle(0xff007f, 1);
          t.fillCircle(32, 30, 18);
          t.lineStyle(2.5, 0x00f5d4, 0.95);
          t.strokeCircle(32, 30, 18);
        }

        t.generateTexture(treeKey, 64, 96);
        t.destroy();
      }
    });

    // Generate customized character textures
    CUSTOM_STYLES.forEach((st, idx) => {
      const pKey = `customPlayer_${idx}`;
      if (!this.textures.exists(pKey)) {
        const p = this.make.graphics({ x: 0, y: 0, add: false });

        // Outfit / Torso
        p.fillStyle(st.outfitColor, 1);
        p.fillRect(6, 20, 18, 12);

        // Head
        p.fillStyle(0xffcdb2, 1);
        p.fillRect(7, 9, 16, 11);

        // Eye
        p.fillStyle(0x111111, 1);
        p.fillRect(19, 11, 3, 4);

        // Hat / Headgear variants
        p.fillStyle(st.hatColor, 1);
        if (st.hatStyle === "cap") {
          p.fillRect(5, 1, 20, 9);
          p.fillRect(5, 6, 24, 4);
        } else if (st.hatStyle === "hood") {
          p.fillRoundedRect(4, 1, 22, 16, 6);
          p.fillStyle(0xffcdb2, 1);
          p.fillRect(9, 10, 14, 9);
          p.fillStyle(0x111111, 1);
          p.fillRect(19, 11, 3, 4);
        } else if (st.hatStyle === "wizard") {
          p.fillTriangle(15, -6, 3, 9, 27, 9);
          p.fillRect(3, 7, 24, 3);
        } else if (st.hatStyle === "crown") {
          p.fillRect(5, 2, 20, 7);
          p.fillTriangle(6, 2, 9, -4, 12, 2);
          p.fillTriangle(13, 2, 15, -5, 17, 2);
          p.fillTriangle(19, 2, 22, -4, 25, 2);
        } else if (st.hatStyle === "visor") {
          p.fillRect(5, 2, 20, 7);
          p.fillStyle(0x00f5d4, 1);
          p.fillRect(14, 10, 11, 4);
        }

        // Boots
        p.fillStyle(0x4a2511, 1);
        p.fillRect(5, 32, 8, 8);
        p.fillRect(17, 32, 8, 8);

        p.generateTexture(pKey, 30, 42);
        p.destroy();
      }
    });

    if (!this.textures.exists("ladderTex")) {
      const ld = this.make.graphics({ x: 0, y: 0, add: false });
      ld.fillStyle(0x8d5b34, 1);
      ld.fillRect(3, 0, 4, 32);
      ld.fillRect(21, 0, 4, 32);
      ld.fillStyle(0xd4a373, 1);
      ld.fillRect(5, 5, 18, 4);
      ld.fillRect(5, 16, 18, 4);
      ld.fillRect(5, 27, 18, 4);
      ld.generateTexture("ladderTex", 28, 32);
      ld.destroy();
    }

    if (!this.textures.exists("chestTex")) {
      const ch = this.make.graphics({ x: 0, y: 0, add: false });
      ch.fillStyle(0x7f4f24, 1);
      ch.fillRoundedRect(2, 4, 26, 18, 4);
      ch.fillStyle(0xb07d4f, 1);
      ch.fillRect(3, 5, 24, 7);
      ch.fillStyle(0xffd700, 1);
      ch.fillRect(2, 11, 26, 3);
      ch.fillRect(12, 9, 6, 7);
      ch.lineStyle(1.5, 0x2b1509, 0.9);
      ch.strokeRoundedRect(2, 4, 26, 18, 4);
      ch.generateTexture("chestTex", 30, 24);
      ch.destroy();
    }

    if (!this.textures.exists("snailTex")) {
      const s = this.make.graphics({ x: 0, y: 0, add: false });
      s.fillStyle(0xe0b084, 1);
      s.fillRoundedRect(2, 19, 36, 9, 4);
      s.fillCircle(32, 17, 6.5);
      s.lineStyle(2, 0x8d5b34);
      s.lineBetween(34, 12, 37, 5);
      s.fillStyle(0xffffff, 1);
      s.fillCircle(37, 4, 3.2);
      s.fillStyle(0x111111, 1);
      s.fillCircle(38, 4, 1.5);
      s.fillStyle(0xd35400, 1);
      s.fillCircle(16, 15, 11.5);
      s.lineStyle(2, 0xf5b041);
      s.strokeCircle(16, 15, 6);
      s.generateTexture("snailTex", 40, 30);
      s.destroy();
    }

    if (!this.textures.exists("slimeTex")) {
      const sl = this.make.graphics({ x: 0, y: 0, add: false });
      sl.fillStyle(0x38b000, 1);
      sl.fillEllipse(16, 15, 28, 20);
      sl.fillStyle(0x70e000, 0.75);
      sl.fillEllipse(12, 10, 10, 6);
      sl.fillStyle(0xffffff, 1);
      sl.fillCircle(11, 14, 3.5);
      sl.fillCircle(21, 14, 3.5);
      sl.fillStyle(0x111111, 1);
      sl.fillCircle(12, 14, 1.7);
      sl.fillCircle(22, 14, 1.7);
      sl.lineStyle(1.5, 0x004b23, 0.9);
      sl.strokeEllipse(16, 15, 28, 20);
      sl.generateTexture("slimeTex", 32, 26);
      sl.destroy();
    }

    if (!this.textures.exists("gemTex")) {
      const gm = this.make.graphics({ x: 0, y: 0, add: false });
      gm.fillStyle(0x4cc9f0, 1);
      gm.fillTriangle(11, 1, 21, 11, 11, 25);
      gm.fillStyle(0x4361ee, 0.85);
      gm.fillTriangle(11, 1, 1, 11, 11, 25);
      gm.fillStyle(0xffffff, 0.7);
      gm.fillTriangle(11, 3, 16, 11, 11, 13);
      gm.lineStyle(1.5, 0xffffff, 0.85);
      gm.strokeTriangle(11, 1, 21, 11, 11, 25);
      gm.strokeTriangle(11, 1, 1, 11, 11, 25);
      gm.generateTexture("gemTex", 22, 26);
      gm.destroy();
    }

    if (!this.textures.exists("coinTex")) {
      const c = this.make.graphics({ x: 0, y: 0, add: false });
      c.fillStyle(0xffd700, 1);
      c.fillCircle(10, 10, 9);
      c.lineStyle(2, 0xb8860b);
      c.strokeCircle(10, 10, 9);
      c.fillStyle(0xfff3b0, 1);
      c.fillCircle(7, 7, 3);
      c.generateTexture("coinTex", 20, 20);
      c.destroy();
    }

    if (!this.textures.exists("hCoinTex")) {
      const hc = this.make.graphics({ x: 0, y: 0, add: false });
      hc.fillStyle(0xffc300, 1);
      hc.fillCircle(14, 14, 12.5);
      hc.lineStyle(2.5, 0x9b5de5);
      hc.strokeCircle(14, 14, 12.5);
      hc.lineStyle(1.5, 0xfff3b0, 0.9);
      hc.strokeCircle(14, 14, 9.5);
      hc.fillStyle(0x3a0ca3, 1);
      hc.fillRect(9, 8, 3, 12);
      hc.fillRect(16, 8, 3, 12);
      hc.fillRect(9, 12.5, 10, 3);
      hc.generateTexture("hCoinTex", 28, 28);
      hc.destroy();
    }

    if (!this.textures.exists("shadowTex")) {
      const sh = this.make.graphics({ x: 0, y: 0, add: false });
      sh.fillStyle(0x000000, 0.35);
      sh.fillEllipse(18, 5, 36, 10);
      sh.generateTexture("shadowTex", 36, 10);
      sh.destroy();
    }

    if (!this.textures.exists("dotTex")) {
      const w = this.make.graphics({ x: 0, y: 0, add: false });
      w.fillStyle(0xffffff, 1);
      w.fillCircle(4, 4, 4);
      w.generateTexture("dotTex", 8, 8);
      w.destroy();
    }
  }

  drawSkyAndBackdrop() {
    const lvl = this.levelData;

    const bg = this.add.graphics().setScrollFactor(0);
    bg.fillGradientStyle(lvl.skyTop, lvl.skyTop, lvl.skyBottom, lvl.skyBottom, 1);
    bg.fillRect(0, 0, GAME_W, GAME_H);

    this.add.circle(830, 78, 38, lvl.sunColor, 0.92).setScrollFactor(0);
    this.add.circle(830, 78, 50, lvl.sunColor, 0.22).setScrollFactor(0);

    for (let i = 0; i < 10; i++) {
      this.add.ellipse(i * 360 + 140, 445, 340, 150, lvl.hillColor, 0.45)
        .setScrollFactor(0.25);
    }

    this.weatherDots = [];
    const dotCount = 30 + currentLevelIndex * 4;
    for (let i = 0; i < dotCount; i++) {
      const dot = this.add.image(
        Phaser.Math.Between(0, GAME_W),
        Phaser.Math.Between(0, GAME_H),
        "dotTex"
      )
        .setTint(lvl.particleTint)
        .setScale(Phaser.Math.FloatBetween(0.4, 0.9))
        .setAlpha(0.75)
        .setScrollFactor(0)
        .setDepth(1);
      dot.vy = Phaser.Math.FloatBetween(35, 95) * (0.9 + currentLevelIndex * 0.05);
      dot.vx = Phaser.Math.FloatBetween(-25, 25);
      this.weatherDots.push(dot);
    }
  }

  buildEnvironment() {
    this.platforms = this.physics.add.staticGroup();
    const blockKey = `block_${currentLevelIndex}`;
    const treeKey = `tree_${currentLevelIndex}`;

    const treeSpots = [150, 440, 820, 1220, 1620, 2040, 2440, 2760];
    treeSpots.forEach((tx, idx) => {
      const tree = this.add.image(tx, 372, treeKey)
        .setScale(0.9 + (idx % 3) * 0.15)
        .setDepth(1);
      this.tweens.add({
        targets: tree,
        angle: { from: -1.8, to: 1.8 },
        duration: 1800 + idx * 180,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });
    });

    const groundSections = [
      { x: 420, y: 448, w: 864, h: 64 },
      { x: 1220, y: 448, w: 576, h: 64 },
      { x: 1920, y: 448, w: 640, h: 64 },
      { x: 2760, y: 448, w: 832, h: 64 }
    ];
    groundSections.forEach((sec) => this.addTiledBlock(sec.x, sec.y, sec.w, sec.h, blockKey));

    const ledges = [
      { x: 310, y: 356, w: 128, h: 32 },
      { x: 520, y: 292, w: 128, h: 32 },
      { x: 890, y: 365, w: 96, h: 32 },
      { x: 1320, y: 348, w: 128, h: 32 },
      { x: 1555, y: 365, w: 96, h: 32 },
      { x: 1980, y: 342, w: 128, h: 32 },
      { x: 2290, y: 365, w: 96, h: 32 },
      { x: 2620, y: 320, w: 128, h: 32 }
    ];
    ledges.forEach((ldg) => this.addTiledBlock(ldg.x, ldg.y, ldg.w, ldg.h, blockKey));
  }

  buildLadders() {
    this.laddersGroup = this.physics.add.staticGroup();

    // Full-height climbable ladders aligned with ledges so climbing up & down works reliably
    const ladderColumns = [
      { x: 350, topY: 318, bottomY: 414 },
      { x: 560, topY: 254, bottomY: 414 },
      { x: 1360, topY: 310, bottomY: 414 },
      { x: 2020, topY: 304, bottomY: 414 },
      { x: 2660, topY: 282, bottomY: 414 }
    ];

    ladderColumns.forEach((col) => {
      for (let y = col.bottomY; y >= col.topY; y -= 32) {
        this.laddersGroup.create(col.x, y, "ladderTex").setDepth(2).refreshBody();
      }
    });
  }

  addTiledBlock(centerX, centerY, width, height, textureKey) {
    const startX = centerX - width / 2 + 16;
    const startY = centerY - height / 2 + 16;
    for (let x = startX; x < centerX + width / 2; x += 32) {
      for (let y = startY; y < centerY + height / 2; y += 32) {
        this.platforms.create(x, y, textureKey).setDepth(2).refreshBody();
      }
    }
  }

  buildCoins() {
    this.coinsGroup = this.physics.add.group({ allowGravity: false, immovable: true });

    const spots = [
      [1140, 388], [1180, 388], [1220, 388],
      [1270, 276], [1370, 276],
      [1420, 388], [1460, 388],
      [1555, 325], [1980, 302], [2290, 325], [2780, 390]
    ];

    spots.forEach(([cx, cy], idx) => {
      this.add.image(cx, cy + 16, "shadowTex").setScale(0.55).setDepth(2);
      const coin = this.coinsGroup.create(cx, cy, "coinTex").setDepth(4);
      this.tweens.add({
        targets: coin,
        y: cy - 7,
        scaleX: { from: 1, to: 0.45 },
        duration: 650 + (idx % 3) * 80,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });
    });
  }

  buildMiddleHCoin() {
    const hx = 1320;
    const hy = 264;

    this.add.image(hx, hy + 20, "shadowTex").setScale(0.75).setDepth(2);
    this.hCoin = this.physics.add.staticSprite(hx, hy, "hCoinTex").setDepth(5);
    this.hCoinCollected = false;

    this.tweens.add({
      targets: this.hCoin,
      y: hy - 8,
      scale: { from: 1, to: 1.12 },
      duration: 750,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut"
    });
  }

  buildGems() {
    this.gemsGroup = this.physics.add.group({ allowGravity: false, immovable: true });

    const gemSpots = [
      [310, 312],
      [520, 248],
      [1980, 298],
      [2620, 276]
    ];

    gemSpots.forEach(([gx, gy], idx) => {
      const gem = this.gemsGroup.create(gx, gy, "gemTex").setDepth(4);
      this.tweens.add({
        targets: gem,
        y: gy - 6,
        duration: 700 + idx * 90,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });
    });
  }

  buildSnails() {
    this.snails = this.physics.add.group();
    this.snailShadows = [];

    const baseSpeed = 75 + currentLevelIndex * 11;
    const spawns = [
      { x: 520, y: 390, minX: 220, maxX: 810, speed: baseSpeed },
      { x: 1120, y: 390, minX: 960, maxX: 1470, speed: baseSpeed + 10 },
      { x: 2050, y: 390, minX: 1640, maxX: 2200, speed: baseSpeed + 18 }
    ];

    // Add an extra patrol snail from Level 3 onward to ramp up difficulty
    if (currentLevelIndex >= 2) {
      spawns.push({ x: 2540, y: 390, minX: 2350, maxX: 2820, speed: baseSpeed + 22 });
    }

    spawns.forEach((sp, idx) => {
      const s = this.snails.create(sp.x, sp.y, "snailTex").setDepth(4);
      s.body.setSize(32, 24);
      s.minX = sp.minX;
      s.maxX = sp.maxX;
      s.patrolSpeed = sp.speed;
      s.setVelocityX(-sp.speed);
      s.setFlipX(true);

      this.tweens.add({
        targets: s,
        scaleY: { from: 1, to: 0.9 },
        duration: Math.max(190, 320 - currentLevelIndex * 15),
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });

      const sh = this.add.image(sp.x, 415, "shadowTex").setScale(1.05).setDepth(3);
      this.snailShadows.push({ shadow: sh, snail: s });
    });
  }

  buildSlimes() {
    this.slimes = this.physics.add.group();
    this.slimeShadows = [];

    const baseSpeed = 95 + currentLevelIndex * 12;
    const slimeSpawns = [
      { x: 680, y: 390, minX: 560, maxX: 820, speed: baseSpeed },
      { x: 1750, y: 390, minX: 1630, maxX: 2180, speed: baseSpeed + 12 },
      { x: 2520, y: 390, minX: 2370, maxX: 2800, speed: baseSpeed + 18 }
    ];

    // Add an extra bouncing slime from Level 5 onward
    if (currentLevelIndex >= 4) {
      slimeSpawns.push({ x: 1240, y: 390, minX: 1020, maxX: 1460, speed: baseSpeed + 24 });
    }

    slimeSpawns.forEach((sp) => {
      const sl = this.slimes.create(sp.x, sp.y, "slimeTex").setDepth(4);
      sl.body.setSize(24, 18);
      sl.minX = sp.minX;
      sl.maxX = sp.maxX;
      sl.patrolSpeed = sp.speed;
      sl.hopVelocity = -(240 + currentLevelIndex * 16);
      sl.setVelocityX(sp.speed);

      const sh = this.add.image(sp.x, 415, "shadowTex").setScale(0.85).setDepth(3);
      this.slimeShadows.push({ shadow: sh, slime: sl });
    });
  }

  buildPortalAndSecretChest() {
    const px = 2960;
    const py = 355;
    const chestX = 2960;
    const chestY = 404;
    const color = this.levelData.portalColor;

    this.add.image(chestX, chestY + 11, "shadowTex").setScale(0.85).setDepth(2);
    this.secretChest = this.physics.add.staticSprite(chestX, chestY, "chestTex").setDepth(4);
    this.chestLabel = this.add.text(chestX, chestY - 22, "SECRET", {
      fontSize: "10px",
      fontFamily: "Arial",
      fontStyle: "bold",
      color: "#ffd700",
      stroke: "#000000",
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(6);

    this.portalGlow = this.add.circle(px, py, 34, color, 0.25).setDepth(3);
    this.portalRing = this.add.ellipse(px, py, 36, 68).setStrokeStyle(4, color, 1).setDepth(5);
    this.portalCore = this.add.ellipse(px, py, 20, 48, 0xffffff, 0.35).setDepth(4);

    this.tweens.add({
      targets: [this.portalRing, this.portalCore],
      scaleX: { from: 0.85, to: 1.15 },
      scaleY: { from: 1.05, to: 0.92 },
      duration: 750,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut"
    });

    this.tweens.add({
      targets: this.portalGlow,
      scale: { from: 0.9, to: 1.25 },
      alpha: { from: 0.18, to: 0.38 },
      duration: 900,
      yoyo: true,
      repeat: -1
    });

    this.portalZone = this.add.zone(px, py - 8, 42, 56);
    this.physics.add.existing(this.portalZone, true);
  }

  buildPlayer() {
    const startX = this.spawnFromRevive ? this.spawnFromRevive.x : 100;
    const startY = this.spawnFromRevive ? this.spawnFromRevive.y : 340;
    const texKey = `customPlayer_${selectedStyleIndex}`;

    this.playerShadow = this.add.image(startX, 415, "shadowTex").setScale(0.9).setDepth(3);
    this.player = this.physics.add.sprite(startX, startY, texKey).setDepth(5);
    this.player.body.setSize(22, 36);
  }

  cycleCharacterStyle() {
    selectedStyleIndex = (selectedStyleIndex + 1) % CUSTOM_STYLES.length;
    const st = CUSTOM_STYLES[selectedStyleIndex];
    if (this.player && this.player.active) {
      this.player.setTexture(`customPlayer_${selectedStyleIndex}`);
      this.burstEffect(this.player.x, this.player.y - 6, st.hatColor, 12);
    }
    if (this.styleToast) {
      this.styleToast.setText(`Look: ${st.name} [K]`);
      this.styleToast.setAlpha(1);
      this.tweens.killTweensOf(this.styleToast);
      this.tweens.add({
        targets: this.styleToast,
        alpha: 0,
        delay: 1100,
        duration: 400
      });
    }
  }

  applyReviveEffect() {
    SoundFX.playRevive();
    this.invincibleUntil = this.time.now + 1800;
    this.burstEffect(this.player.x, this.player.y, 0x00f5d4, 18);

    this.tweens.add({
      targets: this.player,
      alpha: { from: 0.35, to: 1 },
      duration: 130,
      repeat: 10,
      yoyo: true,
      onComplete: () => {
        if (this.player && this.player.active) {
          this.player.setAlpha(1);
        }
      }
    });
  }

  setupPhysicsAndEffects() {
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.snails, this.platforms);
    this.physics.add.collider(this.slimes, this.platforms);

    this.physics.add.overlap(this.player, this.laddersGroup, () => {
      this.ladderOverlapCount += 1;
    }, null, this);

    this.physics.add.overlap(this.player, this.coinsGroup, this.collectCoin, null, this);
    this.physics.add.overlap(this.player, this.hCoin, this.collectHCoin, null, this);
    this.physics.add.overlap(this.player, this.gemsGroup, this.collectGem, null, this);
    this.physics.add.overlap(this.player, this.secretChest, this.openSecretChest, null, this);
    this.physics.add.overlap(this.player, this.snails, this.handleEnemyHit, null, this);
    this.physics.add.overlap(this.player, this.slimes, this.handleEnemyHit, null, this);
    this.physics.add.overlap(this.player, this.portalZone, this.enterPortal, null, this);

    this.cameras.main.setBounds(0, 0, WORLD_W, GAME_H);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.fadeIn(400, 0, 0, 0);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys("W,A,S,D,SPACE,R,E,C,M,K,F,SHIFT,X,J");
  }

  setupUI() {
    const st = CUSTOM_STYLES[selectedStyleIndex];
    this.bannerText = this.add.text(
      GAME_W / 2,
      64,
      `${this.levelData.name.toUpperCase()}  (DIFFICULTY ${currentLevelIndex + 1}x)`,
      {
        fontSize: "23px",
        fontFamily: "Arial",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 5
      }
    ).setOrigin(0.5).setScrollFactor(0).setDepth(20);

    this.skillHudText = this.add.text(
      18,
      18,
      `[F] Shockwave: READY   |   [X] Dash: READY   |   [K] Style: ${st.name}`,
      {
        fontSize: "13px",
        fontFamily: "Arial",
        fontStyle: "bold",
        color: "#fff3b0",
        stroke: "#000000",
        strokeThickness: 3
      }
    ).setScrollFactor(0).setDepth(22);

    this.styleToast = this.add.text(GAME_W / 2, 98, "", {
      fontSize: "15px",
      fontFamily: "Arial",
      fontStyle: "bold",
      color: "#4cc9f0",
      stroke: "#000000",
      strokeThickness: 4
    }).setOrigin(0.5).setScrollFactor(0).setDepth(22).setAlpha(0);

    this.tweens.add({
      targets: this.bannerText,
      alpha: { from: 1, to: 0 },
      delay: 1600,
      duration: 700
    });

    this.overlayBox = this.add.rectangle(GAME_W / 2, GAME_H / 2, 740, 210, 0x090d16, 0.86)
      .setScrollFactor(0)
      .setDepth(28)
      .setVisible(false);

    this.medalGraphics = this.add.graphics().setScrollFactor(0).setDepth(29).setVisible(false);

    this.statusTitle = this.add.text(GAME_W / 2, GAME_H / 2 - 42, "", {
      fontSize: "34px",
      fontFamily: "Arial",
      fontStyle: "bold",
      color: "#ffffff",
      stroke: "#000000",
      strokeThickness: 6
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30);

    this.statusSub = this.add.text(GAME_W / 2, GAME_H / 2 + 28, "", {
      fontSize: "17px",
      fontFamily: "Arial",
      color: "#f5c518",
      stroke: "#000000",
      strokeThickness: 4,
      align: "center"
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30);
  }

  drawVictoryMedal() {
    if (!this.medalGraphics) return;
    this.medalGraphics.clear();
    const cx = GAME_W / 2 - 260;
    const cy = GAME_H / 2 - 6;

    // Ribbon tails
    this.medalGraphics.fillStyle(0xe63946, 1);
    this.medalGraphics.fillTriangle(cx - 14, cy - 28, cx - 2, cy - 10, cx - 20, cy - 6);
    this.medalGraphics.fillStyle(0x0096c7, 1);
    this.medalGraphics.fillTriangle(cx + 14, cy - 28, cx + 2, cy - 10, cx + 20, cy - 6);

    // Gold Medal Disc
    this.medalGraphics.fillStyle(0xffd700, 1);
    this.medalGraphics.fillCircle(cx, cy + 8, 24);
    this.medalGraphics.lineStyle(3, 0xfff3b0, 1);
    this.medalGraphics.strokeCircle(cx, cy + 8, 19);
    this.medalGraphics.lineStyle(2.5, 0xb8860b, 1);
    this.medalGraphics.strokeCircle(cx, cy + 8, 24);

    // Star emblem inside medal
    this.medalGraphics.fillStyle(0xffffff, 1);
    this.medalGraphics.fillCircle(cx, cy + 8, 7);
    this.medalGraphics.setVisible(true);
  }

  useShockwaveSkill(time) {
    if (time < this.slashCooldownUntil || this.isLocked) return;
    this.slashCooldownUntil = time + 1400;
    SoundFX.playSkillSlash();

    const dir = this.player.flipX ? -1 : 1;
    const waveX = this.player.x + dir * 48;
    const waveY = this.player.y;

    const arc = this.add.ellipse(waveX, waveY, 64, 48, 0x4cc9f0, 0.45)
      .setStrokeStyle(3, 0xffffff, 0.95)
      .setDepth(14);
    arc.scaleX = dir;

    this.tweens.add({
      targets: arc,
      scaleX: arc.scaleX * 1.45,
      scaleY: 1.3,
      alpha: 0,
      duration: 240,
      onComplete: () => arc.destroy()
    });

    const hitBox = new Phaser.Geom.Rectangle(waveX - 44, waveY - 34, 88, 68);
    let defeatedAny = false;

    [this.snails, this.slimes].forEach((group) => {
      group.children.iterate((enemy) => {
        if (!enemy || !enemy.active) return;
        if (Phaser.Geom.Intersects.RectangleToRectangle(hitBox, enemy.getBounds())) {
          enemy.disableBody(true, true);
          sharedScore += 200;
          defeatedAny = true;
          this.burstEffect(enemy.x, enemy.y, 0x4cc9f0, 14);
        }
      });
    });

    if (defeatedAny) {
      syncDOMHud();
      this.cameras.main.shake(100, 0.005);
    }
  }

  useDashSkill(time) {
    if (time < this.dashCooldownUntil || this.isLocked) return;
    this.dashCooldownUntil = time + 1600;
    this.dashUntil = time + 220;
    this.invincibleUntil = Math.max(this.invincibleUntil, time + 260);
    SoundFX.playDash();

    const dir = this.player.flipX ? -1 : 1;
    this.player.setVelocityX(dir * 540);
    this.player.setVelocityY(-60);
    this.burstEffect(this.player.x, this.player.y, 0xffbe0b, 12);
  }

  openSecretChest() {
    if (this.chestOpened || !this.secretChest || !this.secretChest.active) return;
    this.chestOpened = true;
    this.secretChest.setTint(0xffe66d);
    if (this.chestLabel) {
      this.chestLabel.setText("OPENED");
      this.chestLabel.setColor("#70e000");
    }

    sharedCoins += 3;
    sharedScore += 250;
    syncDOMHud();
    SoundFX.playChest();
    this.burstEffect(this.secretChest.x, this.secretChest.y - 8, 0xffd700, 18);
  }

  burstEffect(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const p = this.add.image(x, y, "dotTex")
        .setTint(color)
        .setScale(0.75)
        .setDepth(15);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.FloatBetween(25, 75);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.1,
        duration: 420,
        onComplete: () => p.destroy()
      });
    }
  }

  collectCoin(player, coin) {
    coin.disableBody(true, true);
    sharedCoins += 1;
    sharedScore += 50;
    syncDOMHud();
    SoundFX.playCoin();
    this.burstEffect(coin.x, coin.y, 0xffd700, 8);
  }

  collectHCoin() {
    if (this.hCoinCollected || !this.hCoin || !this.hCoin.active) return;
    this.hCoinCollected = true;
    this.hCoin.disableBody(true, true);

    sharedCoins += 2;
    sharedScore += 150;
    this.lastSafePos = { x: this.hCoin.x, y: this.hCoin.y + 42 };
    syncDOMHud();
    SoundFX.playHCoin();
    this.burstEffect(this.hCoin.x, this.hCoin.y, 0xffc300, 16);
  }

  collectGem(player, gem) {
    gem.disableBody(true, true);
    sharedScore += 100;
    syncDOMHud();
    SoundFX.playCoin();
    this.burstEffect(gem.x, gem.y, 0x4cc9f0, 12);
  }

  handleEnemyHit(player, enemy) {
    if (!enemy || !enemy.active || this.isLocked) return;

    // Dash strike defeats enemies on contact
    if (this.time.now < this.dashUntil) {
      enemy.disableBody(true, true);
      sharedScore += 200;
      syncDOMHud();
      SoundFX.playStomp();
      this.burstEffect(enemy.x, enemy.y, 0xffbe0b, 14);
      return;
    }

    if (this.time.now < this.invincibleUntil) return;

    if (player.body.velocity.y > 0 && player.y < enemy.y - 6) {
      enemy.disableBody(true, true);
      player.setVelocityY(-360);
      sharedScore += 200;
      syncDOMHud();
      SoundFX.playStomp();
      this.cameras.main.shake(110, 0.005);
      this.burstEffect(enemy.x, enemy.y, 0x70e000, 12);
    } else {
      this.playerHurt(false);
    }
  }

  computeDefeatSpot(fellIntoPit) {
    if (fellIntoPit) {
      const safeX = Phaser.Math.Clamp(this.lastSafePos.x, 80, WORLD_W - 120);
      const safeY = Phaser.Math.Clamp(this.lastSafePos.y - 16, 120, 390);
      return { x: safeX, y: safeY };
    }

    const spotX = Phaser.Math.Clamp(this.player.x, 80, WORLD_W - 120);
    const spotY = Phaser.Math.Clamp(this.player.y - 12, 120, 390);
    return { x: spotX, y: spotY };
  }

  playerHurt(fellIntoPit = false) {
    if (this.isLocked || this.time.now < this.invincibleUntil) return;

    SoundFX.playHurt();
    const defeatSpot = this.computeDefeatSpot(fellIntoPit);
    pendingReviveSpot = defeatSpot;

    sharedLives -= 1;
    if (sharedLives < 0) sharedLives = 0;
    syncDOMHud();

    this.cameras.main.shake(220, 0.012);
    this.burstEffect(this.player.x, this.player.y, 0xff4757, 14);

    this.isLocked = true;
    this.physics.pause();
    this.player.setTint(0xff4757);
    this.overlayBox.setVisible(true);

    const canAffordRevive = sharedCoins >= REVIVE_COST;

    if (sharedLives > 0) {
      this.isRevivePrompt = true;
      this.isGameOverState = false;
      this.statusTitle.setText("YOU WERE DEFEATED!");
      if (canAffordRevive) {
        this.statusSub.setText(
          `Press [E] to REVIVE right here (-${REVIVE_COST} Coins)  |  Press [C] to restart level`
        );
      } else {
        this.statusSub.setText(
          `Not enough coins to revive (${REVIVE_COST} coins needed)  |  Press [C] to restart level`
        );
      }
    } else {
      this.isGameOverState = true;
      this.isRevivePrompt = canAffordRevive;
      this.statusTitle.setText("GAME OVER");
      if (canAffordRevive) {
        this.statusSub.setText(
          `Press [E] to REVIVE right here (-${REVIVE_COST} Coins)  |  Press [R] to restart from Map 1`
        );
      } else {
        this.statusSub.setText("Press [R] to restart from Map 1");
      }
    }
  }

  triggerReviveAtSpot() {
    if (sharedCoins < REVIVE_COST || !pendingReviveSpot) return;

    sharedCoins -= REVIVE_COST;
    if (sharedLives <= 0) {
      sharedLives = 1;
    }
    syncDOMHud();

    const spot = { x: pendingReviveSpot.x, y: pendingReviveSpot.y };
    pendingReviveSpot = null;

    this.scene.restart({
      levelIndex: currentLevelIndex,
      reviveSpot: spot
    });
  }

  enterPortal() {
    if (this.portalCooldown || this.isLocked) return;
    this.portalCooldown = true;
    this.isLocked = true;
    pendingReviveSpot = null;
    this.player.setVelocity(0, 0);
    this.player.body.enable = false;

    SoundFX.playPortal();
    sharedScore += 300 + currentLevelIndex * 50;
    syncDOMHud();
    this.burstEffect(this.portalZone.x, this.portalZone.y, this.levelData.portalColor, 18);

    this.tweens.add({
      targets: this.player,
      x: this.portalZone.x,
      y: this.portalZone.y,
      scale: 0.1,
      angle: 360,
      duration: 500,
      onComplete: () => {
        if (currentLevelIndex + 1 < LEVELS.length) {
          this.cameras.main.fadeOut(350, 0, 0, 0);
          this.cameras.main.once("camerafadeoutcomplete", () => {
            this.scene.restart({ levelIndex: currentLevelIndex + 1 });
          });
        } else {
          SoundFX.playVictory();
          this.overlayBox.setVisible(true);
          this.drawVictoryMedal();
          const rank =
            sharedScore >= 3500 ? "GRAND CHAMPION MEDAL" :
            sharedScore >= 2000 ? "MASTER EXPLORER MEDAL" : "REALM HERO MEDAL";
          this.statusTitle.setPosition(GAME_W / 2 + 24, GAME_H / 2 - 45);
          this.statusSub.setPosition(GAME_W / 2 + 24, GAME_H / 2 + 24);
          this.statusTitle.setText(`${rank}!`);
          this.statusSub.setText(
            `All ${LEVELS.length} Realms Cleared!  |  Score: ${sharedScore}  |  Coins: ${sharedCoins}\nPress [R] to play again`
          );
        }
      }
    });
  }

  update(time, delta) {
    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) {
      SoundFX.toggleMute();
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.K) && !this.isLocked) {
      this.cycleCharacterStyle();
    }

    if (this.weatherDots) {
      const dt = (delta || 16.6) / 1000;
      this.weatherDots.forEach((dot) => {
        dot.y += dot.vy * dt;
        dot.x += dot.vx * dt;
        if (dot.y > GAME_H + 10) {
          dot.y = -10;
          dot.x = Phaser.Math.Between(0, GAME_W);
        }
        if (dot.x < -10) dot.x = GAME_W + 10;
        if (dot.x > GAME_W + 10) dot.x = -10;
      });
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.R)) {
      sharedScore = 0;
      sharedCoins = 0;
      sharedLives = 3;
      pendingReviveSpot = null;
      this.scene.restart({ levelIndex: 0 });
      return;
    }

    if (this.isLocked) {
      if ((this.isRevivePrompt || this.isGameOverState) && Phaser.Input.Keyboard.JustDown(this.keys.E)) {
        if (sharedCoins >= REVIVE_COST) {
          this.triggerReviveAtSpot();
          return;
        }
      }

      if (this.isRevivePrompt && !this.isGameOverState && Phaser.Input.Keyboard.JustDown(this.keys.C)) {
        pendingReviveSpot = null;
        this.scene.restart({ levelIndex: currentLevelIndex });
        return;
      }
      return;
    }

    // Update skill cooldown HUD
    const slashReady = time >= this.slashCooldownUntil;
    const dashReady = time >= this.dashCooldownUntil;
    const st = CUSTOM_STYLES[selectedStyleIndex];
    if (this.skillHudText) {
      const slashLabel = slashReady
        ? "READY"
        : `${Math.ceil((this.slashCooldownUntil - time) / 100) / 10}s`;
      const dashLabel = dashReady
        ? "READY"
        : `${Math.ceil((this.dashCooldownUntil - time) / 100) / 10}s`;
      this.skillHudText.setText(
        `[F] Shockwave: ${slashLabel}   |   [X] Dash: ${dashLabel}   |   [K] Look: ${st.name}`
      );
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.F) || Phaser.Input.Keyboard.JustDown(this.keys.SHIFT)) {
      this.useShockwaveSkill(time);
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.X) || Phaser.Input.Keyboard.JustDown(this.keys.J)) {
      this.useDashSkill(time);
    }

    if (this.player.body.touching.down && this.player.y < 430) {
      this.lastSafePos.x = this.player.x;
      this.lastSafePos.y = this.player.y;
    }

    const onLadder = this.ladderOverlapCount > 0;
    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const upHeld = this.cursors.up.isDown || this.keys.W.isDown;
    const downHeld = this.cursors.down.isDown || this.keys.S.isDown;
    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.W) ||
      Phaser.Input.Keyboard.JustDown(this.keys.SPACE);

    if (time >= this.dashUntil) {
      if (left) {
        this.player.setVelocityX(-250);
        this.player.setFlipX(true);
      } else if (right) {
        this.player.setVelocityX(250);
        this.player.setFlipX(false);
      } else {
        this.player.setVelocityX(0);
      }
    }

    // Climb ladders smoothly up and down when overlapping a ladder
    if (onLadder && (upHeld || downHeld)) {
      this.player.body.setAllowGravity(false);
      if (upHeld) {
        this.player.setVelocityY(-195);
      } else if (downHeld) {
        this.player.setVelocityY(195);
      }
      SoundFX.playStep(time);
    } else if (onLadder && !this.player.body.touching.down && time >= this.dashUntil) {
      // Hover gently on ladder when releasing vertical keys mid-climb
      this.player.body.setAllowGravity(false);
      this.player.setVelocityY(0);
    } else {
      this.player.body.setAllowGravity(true);
    }

    const isMovingOnGround = this.player.body.touching.down && Math.abs(this.player.body.velocity.x) > 10;
    if (isMovingOnGround) {
      this.player.scaleY = 1 + Math.sin(time * 0.025) * 0.08;
      if (time - SoundFX.lastStepTime >= 210) {
        this.burstEffect(this.player.x, this.player.y + 19, 0xffffff, 2);
      }
      SoundFX.playStep(time);
    } else {
      this.player.scaleY = 1;
    }

    if (jumpPressed && (this.player.body.touching.down || onLadder)) {
      this.player.body.setAllowGravity(true);
      this.player.setVelocityY(-515);
      SoundFX.playJump();
      this.burstEffect(this.player.x, this.player.y + 18, 0xffffff, 5);
    }

    this.ladderOverlapCount = 0;

    if (this.playerShadow) {
      this.playerShadow.x = this.player.x;
      this.playerShadow.y = Math.min(416, this.player.y + 24);
      const dist = Math.max(0, 416 - this.player.y);
      this.playerShadow.setScale(Math.max(0.35, 0.95 - dist / 450));
    }

    this.snails.children.iterate((s) => {
      if (!s || !s.active) return;
      if (s.x <= s.minX) {
        s.x = s.minX;
        s.setVelocityX(s.patrolSpeed);
        s.setFlipX(false);
      } else if (s.x >= s.maxX) {
        s.x = s.maxX;
        s.setVelocityX(-s.patrolSpeed);
        s.setFlipX(true);
      }
    });

    this.snailShadows.forEach((item) => {
      if (!item.snail.active) {
        item.shadow.setVisible(false);
      } else {
        item.shadow.x = item.snail.x;
        item.shadow.y = item.snail.y + 15;
      }
    });

    this.slimes.children.iterate((sl) => {
      if (!sl || !sl.active) return;
      if (sl.x <= sl.minX) {
        sl.x = sl.minX;
        sl.setVelocityX(sl.patrolSpeed);
      } else if (sl.x >= sl.maxX) {
        sl.x = sl.maxX;
        sl.setVelocityX(-sl.patrolSpeed);
      }
      if (sl.body.touching.down) {
        sl.setVelocityY(sl.hopVelocity || -240);
      }
    });

    this.slimeShadows.forEach((item) => {
      if (!item.slime.active) {
        item.shadow.setVisible(false);
      } else {
        item.shadow.x = item.slime.x;
        item.shadow.y = Math.min(416, item.slime.y + 14);
      }
    });

    if (this.player.y > GAME_H + 55) {
      this.playerHurt(true);
    }
  }
}

const config = {
  type: Phaser.AUTO,
  width: GAME_W,
  height: GAME_H,
  parent: "phaser-container",
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 860 },
      debug: false
    }
  },
  scene: RealmsGameScene
};

new Phaser.Game(config);