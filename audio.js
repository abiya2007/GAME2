/* ============================================================
   Mind Quest — Procedural Web Audio Engine (Music & SFX)
   ============================================================ */
(function (global) {
  const MQ = (global.MQ = global.MQ || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.musicEnabled = true;
      this.sfxEnabled = true;
      this.musicTimer = null;
      this.stepIndex = 0;
      this.bossMode = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = !!enabled;
      if (this.musicEnabled) {
        this.startMusic(this.bossMode);
      } else {
        this.stopMusic();
      }
    }

    setSfxEnabled(enabled) {
      this.sfxEnabled = !!enabled;
    }

    playTone(freq, duration, type = "sine", volume = 0.12, slideTo = null, delay = 0) {
      if (!this.sfxEnabled && !this._isMusicCall) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    startMusic(bossMode = false) {
      this.bossMode = bossMode;
      if (!this.musicEnabled) return;
      this.init();
      this.stopMusic();

      // Gentle cheerful pentatonic / adventure motif (or tense boss pulse)
      const adventureNotes = [
        261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0,
        246.94, 293.66, 392.0, 493.88, 392.0, 329.63, 261.63, 329.63
      ];
      const bossNotes = [
        146.83, 146.83, 220.0, 174.61, 146.83, 233.08, 220.0, 164.81,
        130.81, 130.81, 196.0, 164.81, 146.83, 261.63, 220.0, 196.0
      ];

      const intervalMs = bossMode ? 240 : 320;
      this.musicTimer = setInterval(() => {
        if (!this.musicEnabled || !this.ctx || this.ctx.state !== "running") return;
        const notes = this.bossMode ? bossNotes : adventureNotes;
        const freq = notes[this.stepIndex % notes.length];
        this._isMusicCall = true;
        this.playTone(
          freq,
          this.bossMode ? 0.19 : 0.28,
          this.bossMode ? "triangle" : "sine",
          this.bossMode ? 0.045 : 0.032
        );
        if (this.stepIndex % 4 === 0) {
          this.playTone(freq * 0.5, 0.36, "triangle", 0.024);
        }
        this._isMusicCall = false;
        this.stepIndex++;
      }, intervalMs);
    }

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    sfx(name) {
      if (!this.sfxEnabled) return;
      switch (name) {
        case "ui":
          this.playTone(540, 0.07, "sine", 0.07, 680);
          break;
        case "step":
          this.playTone(210, 0.045, "triangle", 0.035, 160);
          break;
        case "coin":
          this.playTone(880, 0.09, "sine", 0.11, null, 0);
          this.playTone(1318.5, 0.15, "sine", 0.11, null, 0.06);
          break;
        case "key":
          this.playTone(659.25, 0.09, "triangle", 0.1, null, 0);
          this.playTone(987.77, 0.11, "triangle", 0.1, null, 0.07);
          this.playTone(1318.5, 0.18, "sine", 0.11, null, 0.14);
          break;
        case "door":
          this.playTone(300, 0.12, "square", 0.07, 520);
          this.playTone(520, 0.16, "triangle", 0.09, 780, 0.08);
          break;
        case "push":
          this.playTone(140, 0.08, "triangle", 0.08, 110);
          break;
        case "plate":
          this.playTone(440, 0.1, "sine", 0.09, 660);
          break;
        case "warp":
          this.playTone(360, 0.18, "sine", 0.09, 960);
          break;
        case "switch":
          this.playTone(520, 0.08, "square", 0.05, 720);
          break;
        case "crack":
          this.playTone(280, 0.08, "sawtooth", 0.05, 120);
          break;
        case "hit":
          this.playTone(190, 0.18, "sawtooth", 0.11, 70);
          this.playTone(130, 0.22, "square", 0.08, 60, 0.06);
          break;
        case "bossHit":
          this.playTone(440, 0.15, "sawtooth", 0.12, 180);
          this.playTone(660, 0.25, "triangle", 0.12, 880, 0.1);
          break;
        case "hint":
          this.playTone(660, 0.1, "sine", 0.08, null, 0);
          this.playTone(880, 0.16, "sine", 0.08, null, 0.08);
          break;
        case "win":
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.playTone(f, 0.18, "triangle", 0.1, null, i * 0.08);
          });
          break;
        case "victory":
          [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
            this.playTone(f, 0.26, "triangle", 0.12, null, i * 0.09);
          });
          break;
      }
    }
  }

  MQ.audio = new SoundEngine();
})(window);
