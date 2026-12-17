/* ============================================================
   Mind Quest — Core Game Engine & Mechanics
   ============================================================ */
(function (global) {
  const MQ = (global.MQ = global.MQ || {});

  const DIR_MAP = {
    U: { dx: 0, dy: -1 },
    D: { dx: 0, dy: 1 },
    L: { dx: -1, dy: 0 },
    R: { dx: 1, dy: 0 }
  };

  class GameEngine {
    constructor(canvas, stageEl, callbacks) {
      this.canvas = canvas;
      this.stageEl = stageEl;
      this.cb = callbacks || {};
      this.renderer = new MQ.Renderer(canvas);

      this.running = false;
      this.paused = false;
      this.finished = false;
      this.rafId = null;
      this.lastTs = 0;
      this.bufferedDir = null;

      this.state = null;
    }

    loadLevel(levelId) {
      const level = MQ.getLevel(levelId);
      const h = level.map.length;
      const w = level.map[0].length;

      const origGrid = level.map.map((row) => row.split(""));
      const baseGrid = origGrid.map((row) =>
        row.map((ch) => ("PCKkBM".includes(ch) ? "." : ch))
      );

      let startPos = { x: 1, y: 1 };
      let totalCoins = 0;
      const crates = new Map();
      const plates = new Set();
      const gates = new Set();
      const disrupters = new Set();
      const warps = { "1": [], "2": [] };
      const bossCells = [];

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const ch = origGrid[y][x];
          const k = `${x},${y}`;
          if (ch === "P") startPos = { x, y };
          else if (ch === "C") totalCoins++;
          else if (ch === "B" || ch === "M") crates.set(k, ch);
          else if (ch === "O") plates.add(k);
          else if (ch === "G") gates.add(k);
          else if (ch === "Q") disrupters.add(k);
          else if (ch === "1" || ch === "2") warps[ch].push({ x, y });
          else if (ch === "A") bossCells.push({ x, y });
        }
      }

      const patrols = (level.patrols || []).map((p) => ({
        path: p.path,
        speed: p.speed || 2.0,
        segIndex: 0,
        segT: 0,
        dir: 1,
        x: p.path[0][0],
        y: p.path[0][1],
        slowed: false
      }));

      let boss = null;
      if (level.isBoss && bossCells.length > 0) {
        const avgX = bossCells.reduce((s, c) => s + c.x + 0.5, 0) / bossCells.length;
        const avgY = bossCells.reduce((s, c) => s + c.y + 0.5, 0) / bossCells.length;
        boss = {
          cx: avgX,
          cy: avgY,
          maxShields: disrupters.size,
          waveTimer: 2.5,
          waveRadius: 0,
          waveHitThisPulse: false
        };
      }

      this.state = {
        level,
        width: w,
        height: h,
        origGrid,
        baseGrid,
        startPos,
        player: {
          x: startPos.x,
          y: startPos.y,
          fromX: startPos.x,
          fromY: startPos.y,
          renderX: startPos.x,
          renderY: startPos.y,
          animT: 1,
          dirX: 1,
          dirY: 0,
          safeX: startPos.x,
          safeY: startPos.y
        },
        crates,
        crateAnim: null,
        plates,
        gates,
        disrupters,
        warps,
        lasers: level.lasers || [],
        patrols,
        boss,
        goldKeys: 0,
        rubyKeys: 0,
        openedDoors: new Set(),
        brokenGlass: new Set(),
        pickedItems: new Set(),
        triggeredNodes: new Set(),
        phaseFlipped: false,
        totalCoins,
        coinsCollected: 0,
        hearts: 3,
        score: 0,
        flowCombo: 1,
        comboTimer: 0,
        mindEnergy: 3,
        anchor: null,
        elapsed: 0,
        invulnTimer: 0,
        slideCooldown: 0,
        hintPath: [],
        hintTimer: 0,
        undoStack: [],

        areAllPlatesPressed: () => {
          if (plates.size === 0) return true;
          for (const pk of plates) {
            const heldByCrate = this.state.crates.has(pk);
            const heldByAnchor =
              this.state.anchor && `${this.state.anchor.x},${this.state.anchor.y}` === pk;
            if (!heldByCrate && !heldByAnchor) return false;
          }
          return true;
        },

        getTimedSpikeState: () => {
          const cycle = this.state.elapsed % 2.4;
          if (cycle < 1.2) return "safe";
          if (cycle < 1.7) return "warn";
          return "active";
        },

        getActiveLaserCells: (timeSec, platesOk) => {
          const segments = [];
          for (const l of this.state.lasers) {
            if (l.interval) {
              const phase = timeSec % l.interval;
              if (phase > l.interval * 0.65) continue; // Off window!
            }
            const d = DIR_MAP[l.dir];
            let cx = l.x + d.dx;
            let cy = l.y + d.dy;
            let endX = l.x;
            let endY = l.y;
            const cells = [];

            while (cx >= 0 && cx < w && cy >= 0 && cy < h) {
              const k = `${cx},${cy}`;
              const ch = baseGrid[cy][cx];
              if (ch === "#" || ch === "L" || ch === "A") break;
              if (this.state.crates.get(k) === "M") break;
              if (ch === "G" && !platesOk) break;
              if (ch === "b" && !this.state.phaseFlipped) break;
              if (ch === "r" && this.state.phaseFlipped) break;
              if ((ch === "D" || ch === "d") && !this.state.openedDoors.has(k)) break;

              cells.push({ x: cx, y: cy });
              endX = cx;
              endY = cy;
              cx += d.dx;
              cy += d.dy;
            }
            if (cells.length > 0) {
              segments.push({
                x1: l.x + d.dx * 0.35,
                y1: l.y + d.dy * 0.35,
                x2: endX + d.dx * 0.45,
                y2: endY + d.dy * 0.45,
                cells
              });
            }
          }
          return segments;
        }
      };

      this.renderer.clearFX();
      this.renderer.resize(w, h, this.stageEl);
      this.paused = false;
      this.finished = false;
      this.bufferedDir = null;

      MQ.audio.startMusic(!!level.isBoss);
      this.notifyHUD();
      this.startLoop();
    }

    startLoop() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.running = true;
      this.lastTs = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        const dt = Math.min(0.05, (now - this.lastTs) / 1000);
        this.lastTs = now;
        if (!this.paused && !this.finished) {
          this.update(dt);
        }
        if (this.state) {
          this.renderer.render(this.state, this.state.elapsed);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      MQ.audio.stopMusic();
    }

    setPaused(val) {
      this.paused = val;
    }

    resize() {
      if (this.state) {
        this.renderer.resize(this.state.width, this.state.height, this.stageEl);
      }
    }

    snapshotUndo() {
      const s = this.state;
      s.undoStack.push({
        px: s.player.x,
        py: s.player.y,
        safeX: s.player.safeX,
        safeY: s.player.safeY,
        goldKeys: s.goldKeys,
        rubyKeys: s.rubyKeys,
        phaseFlipped: s.phaseFlipped,
        crates: new Map(s.crates),
        openedDoors: new Set(s.openedDoors),
        brokenGlass: new Set(s.brokenGlass),
        pickedItems: new Set(s.pickedItems),
        triggeredNodes: new Set(s.triggeredNodes),
        coinsCollected: s.coinsCollected,
        score: s.score,
        anchor: s.anchor ? { ...s.anchor } : null,
        mindEnergy: s.mindEnergy
      });
      if (s.undoStack.length > 40) s.undoStack.shift();
    }

    undo() {
      const s = this.state;
      if (!s || this.paused || this.finished || s.undoStack.length === 0) return false;
      const snap = s.undoStack.pop();
      s.player.x = snap.px;
      s.player.y = snap.py;
      s.player.fromX = snap.px;
      s.player.fromY = snap.py;
      s.player.renderX = snap.px;
      s.player.renderY = snap.py;
      s.player.animT = 1;
      s.player.safeX = snap.safeX;
      s.player.safeY = snap.safeY;
      s.goldKeys = snap.goldKeys;
      s.rubyKeys = snap.rubyKeys;
      s.phaseFlipped = snap.phaseFlipped;
      s.crates = snap.crates;
      s.openedDoors = snap.openedDoors;
      s.brokenGlass = snap.brokenGlass;
      s.pickedItems = snap.pickedItems;
      s.triggeredNodes = snap.triggeredNodes;
      s.coinsCollected = snap.coinsCollected;
      s.score = snap.score;
      s.anchor = snap.anchor;
      s.mindEnergy = snap.mindEnergy;
      MQ.audio.sfx("ui");
      this.notifyHUD();
      return true;
    }

    toggleMindAnchor() {
      const s = this.state;
      if (!s || this.paused || this.finished || s.player.animT < 1) return;

      if (!s.anchor) {
        if (s.mindEnergy <= 0) {
          this.renderer.spawnPopup(s.player.x, s.player.y, "No Mind Energy!", "#fb7185");
          MQ.audio.sfx("hit");
          return;
        }
        this.snapshotUndo();
        s.mindEnergy--;
        s.anchor = { x: s.player.x, y: s.player.y };
        this.renderer.spawnBurst(s.player.x, s.player.y, "#38bdf8", 16, 85);
        this.renderer.spawnPopup(s.player.x, s.player.y, "ANCHOR SET!", "#7dd3fc");
        MQ.audio.sfx("warp");
      } else {
        // Recall to Anchor!
        this.snapshotUndo();
        const ax = s.anchor.x;
        const ay = s.anchor.y;
        this.renderer.spawnBurst(s.player.x, s.player.y, "#c084fc", 14, 90);
        s.player.x = ax;
        s.player.y = ay;
        s.player.fromX = ax;
        s.player.fromY = ay;
        s.player.renderX = ax;
        s.player.renderY = ay;
        s.player.safeX = ax;
        s.player.safeY = ay;
        s.anchor = null;
        this.renderer.spawnBurst(ax, ay, "#38bdf8", 18, 100);
        this.renderer.spawnPopup(ax, ay, "MIND RECALL!", "#f0abfc");
        MQ.audio.sfx("warp");
      }
      this.notifyHUD();
    }

    showHint() {
      const s = this.state;
      if (!s) return "";
      const path = MQ.solver.findHintPath(s);
      s.hintPath = path;
      s.hintTimer = 5.5;
      MQ.audio.sfx("hint");
      MQ.storage.state.hintsUsed++;
      MQ.storage.save();
      return s.level.hint;
    }

    requestMove(dirName) {
      if (!this.state || this.paused || this.finished) return;
      if (this.state.player.animT < 1) {
        this.bufferedDir = dirName;
        return;
      }
      this.tryMove(dirName);
    }

    isSolidPlayer(x, y) {
      const s = this.state;
      if (x < 0 || x >= s.width || y < 0 || y >= s.height) return true;
      const k = `${x},${y}`;
      const ch = s.baseGrid[y][x];
      if (ch === "#" || ch === "L" || ch === "A") return true;
      if (s.brokenGlass.has(k)) return false; // You can step into pit & take damage
      if (ch === "G" && !s.areAllPlatesPressed()) return true;
      if (ch === "b" && !s.phaseFlipped) return true;
      if (ch === "r" && s.phaseFlipped) return true;
      if (ch === "D" && !s.openedDoors.has(k)) return s.goldKeys <= 0;
      if (ch === "d" && !s.openedDoors.has(k)) return s.rubyKeys <= 0;
      return false;
    }

    isSolidCrate(x, y) {
      const s = this.state;
      if (x < 0 || x >= s.width || y < 0 || y >= s.height) return true;
      const k = `${x},${y}`;
      const ch = s.baseGrid[y][x];
      if ("#LAESTHW12Q".includes(ch)) return true;
      if (s.brokenGlass.has(k)) return true;
      if (s.crates.has(k)) return true;
      if (ch === "G" && !s.areAllPlatesPressed()) return true;
      if (ch === "b" && !s.phaseFlipped) return true;
      if (ch === "r" && s.phaseFlipped) return true;
      if ((ch === "D" || ch === "d") && !s.openedDoors.has(k)) return true;
      return false;
    }

    tryMove(dirName, isForcedSlide = false) {
      const s = this.state;
      const d = DIR_MAP[dirName];
      if (!d) return false;

      const nx = s.player.x + d.dx;
      const ny = s.player.y + d.dy;

      s.player.dirX = d.dx;
      s.player.dirY = d.dy;

      if (this.isSolidPlayer(nx, ny)) return false;

      const nKey = `${nx},${ny}`;
      // Check crate push
      if (s.crates.has(nKey)) {
        if (isForcedSlide) return false;
        const cx = nx + d.dx;
        const cy = ny + d.dy;
        if (this.isSolidCrate(cx, cy)) return false;

        this.snapshotUndo();
        const kind = s.crates.get(nKey);
        s.crates.delete(nKey);

        // Slide crate across ice or conveyor
        let fx = cx;
        let fy = cy;
        for (let step = 0; step < 12; step++) {
          const cCh = s.baseGrid[fy][fx];
          if (cCh === "I" && !this.isSolidCrate(fx + d.dx, fy + d.dy)) {
            fx += d.dx;
            fy += d.dy;
          } else if ("^v<>".includes(cCh)) {
            const cDir = cCh === "^" ? "U" : cCh === "v" ? "D" : cCh === "<" ? "L" : "R";
            const cd = DIR_MAP[cDir];
            if (!this.isSolidCrate(fx + cd.dx, fy + cd.dy)) {
              fx += cd.dx;
              fy += cd.dy;
            } else break;
          } else break;
        }
        const fKey = `${fx},${fy}`;
        s.crates.set(fKey, kind);
        s.crateAnim = { key: fKey, fromX: nx, fromY: ny, t: 0 };
        MQ.audio.sfx(s.plates.has(fKey) ? "plate" : "push");
        if (s.plates.has(fKey)) {
          this.renderer.spawnBurst(fx, fy, "#34d399", 10, 70);
          this.renderer.spawnPopup(fx, fy, "GATE LINKED!", "#6ee7b7");
        }
      } else if (!isForcedSlide) {
        this.snapshotUndo();
      }

      // Leaving cracked glass?
      const prevKey = `${s.player.x},${s.player.y}`;
      if (s.baseGrid[s.player.y][s.player.x] === "X") {
        s.brokenGlass.add(prevKey);
        MQ.audio.sfx("crack");
        this.renderer.spawnBurst(s.player.x, s.player.y, "#c4b5fd", 8, 60);
      }

      // Unlock Door?
      const nCh = s.baseGrid[ny][nx];
      if (nCh === "D" && !s.openedDoors.has(nKey)) {
        s.goldKeys--;
        s.openedDoors.add(nKey);
        s.score += 75;
        MQ.audio.sfx("door");
        this.renderer.spawnBurst(nx, ny, "#fbbf24", 14, 90);
        this.renderer.spawnPopup(nx, ny, "UNLOCKED!", "#fde047");
      } else if (nCh === "d" && !s.openedDoors.has(nKey)) {
        s.rubyKeys--;
        s.openedDoors.add(nKey);
        s.score += 100;
        MQ.audio.sfx("door");
        this.renderer.spawnBurst(nx, ny, "#fb7185", 14, 90);
        this.renderer.spawnPopup(nx, ny, "RUBY OPEN!", "#fda4af");
      }

      // Move player
      s.player.fromX = s.player.x;
      s.player.fromY = s.player.y;
      s.player.x = nx;
      s.player.y = ny;
      s.player.animT = 0;
      s.player.lastMoveDir = dirName;
      this.renderer.addTrail(nx, ny);
      if (!isForcedSlide) MQ.audio.sfx("step");

      this.onEnterTile(nx, ny);
      this.notifyHUD();
      return true;
    }

    onEnterTile(x, y) {
      const s = this.state;
      const key = `${x},${y}`;
      const orig = s.origGrid[y][x];
      const base = s.baseGrid[y][x];

      // Safe tile bookmark (not cracked, not hazard, not ice/conveyor)
      if (!"SXTH I^v<>".includes(base)) {
        s.player.safeX = x;
        s.player.safeY = y;
      }

      // Collectibles
      if (!s.pickedItems.has(key)) {
        if (orig === "C") {
          s.pickedItems.add(key);
          s.coinsCollected++;
          s.comboTimer = 3.5;
          const pts = Math.round(50 * s.flowCombo);
          s.score += pts;
          s.flowCombo = Math.min(3.0, +(s.flowCombo + 0.5).toFixed(1));
          if (s.mindEnergy < 3) s.mindEnergy++;
          MQ.audio.sfx("coin");
          this.renderer.spawnBurst(x, y, "#fbbf24", 10, 75);
          this.renderer.spawnPopup(x, y, `+${pts}`, "#fde047");
        } else if (orig === "K") {
          s.pickedItems.add(key);
          s.goldKeys++;
          s.score += 60;
          MQ.audio.sfx("key");
          this.renderer.spawnBurst(x, y, "#fbbf24", 14, 85);
          this.renderer.spawnPopup(x, y, "GOLD KEY!", "#fde047");
        } else if (orig === "k") {
          s.pickedItems.add(key);
          s.rubyKeys++;
          s.score += 80;
          MQ.audio.sfx("key");
          this.renderer.spawnBurst(x, y, "#fb7185", 14, 85);
          this.renderer.spawnPopup(x, y, "RUBY KEY!", "#fda4af");
        }
      }

      // Crystal Phase Switch
      if (base === "W") {
        s.phaseFlipped = !s.phaseFlipped;
        MQ.audio.sfx("switch");
        this.renderer.spawnBurst(x, y, s.phaseFlipped ? "#fb7185" : "#38bdf8", 12, 80);
        this.renderer.spawnPopup(x, y, s.phaseFlipped ? "RED OPEN" : "BLUE OPEN", "#e0f2fe");
      }

      // Boss Shield Disrupter Node
      if (base === "Q" && !s.triggeredNodes.has(key)) {
        s.triggeredNodes.add(key);
        s.score += 250;
        MQ.audio.sfx("bossHit");
        this.renderer.shake(0.35, 8);
        this.renderer.spawnBurst(x, y, "#34d399", 22, 120);
        const left = s.disrupters.size - s.triggeredNodes.size;
        this.renderer.spawnPopup(
          x,
          y,
          left > 0 ? `SHIELD DOWN! (${left} LEFT)` : "CORE EXPOSED!",
          "#34d399"
        );
        if (this.cb.onBossUpdate) this.cb.onBossUpdate(left, s.disrupters.size);
      }

      // Warp Portal
      if (base === "1" || base === "2") {
        const pair = s.warps[base];
        if (pair && pair.length === 2) {
          const other = pair[0].x === x && pair[0].y === y ? pair[1] : pair[0];
          this.renderer.spawnBurst(x, y, "#c084fc", 12, 80);
          s.player.x = other.x;
          s.player.y = other.y;
          s.player.fromX = other.x;
          s.player.fromY = other.y;
          s.player.renderX = other.x;
          s.player.renderY = other.y;
          s.player.animT = 1;
          s.player.safeX = other.x;
          s.player.safeY = other.y;
          MQ.audio.sfx("warp");
          this.renderer.spawnBurst(other.x, other.y, "#38bdf8", 14, 90);
          // Collect anything on warp destination
          const oKey = `${other.x},${other.y}`;
          if (!s.pickedItems.has(oKey) && s.origGrid[other.y][other.x] === "C") {
            s.pickedItems.add(oKey);
            s.coinsCollected++;
            s.score += 50;
          }
          return;
        }
      }

      // Exit Portal Check
      if (base === "E") {
        if (s.disrupters.size === 0 || s.triggeredNodes.size >= s.disrupters.size) {
          this.handleWin();
        } else {
          this.renderer.spawnPopup(x, y, "BREAK ALL 3 SHIELDS!", "#fb7185");
        }
      }
    }

    damagePlayer(reason) {
      const s = this.state;
      if (s.invulnTimer > 0 || this.finished) return;

      s.hearts--;
      s.flowCombo = 1;
      MQ.audio.sfx("hit");
      this.renderer.shake(0.3, 8);
      this.renderer.spawnBurst(s.player.x, s.player.y, "#fb7185", 18, 100);

      if (s.hearts <= 0) {
        this.finished = true;
        this.notifyHUD();
        if (this.cb.onGameOver) this.cb.onGameOver(reason);
        return;
      }

      // Return to last safe spot (or start) with brief invulnerability
      const rx = s.brokenGlass.has(`${s.player.safeX},${s.player.safeY}`) ? s.startPos.x : s.player.safeX;
      const ry = s.brokenGlass.has(`${s.player.safeX},${s.player.safeY}`) ? s.startPos.y : s.player.safeY;
      s.player.x = rx;
      s.player.y = ry;
      s.player.fromX = rx;
      s.player.fromY = ry;
      s.player.renderX = rx;
      s.player.renderY = ry;
      s.player.animT = 1;
      s.player.lastMoveDir = null;
      this.bufferedDir = null;
      s.invulnTimer = 1.4;
      this.renderer.spawnPopup(rx, ry, "-1 HEART", "#fb7185");
      this.notifyHUD();
    }

    hasLineOfSightToBoss(px, py) {
      const s = this.state;
      if (!s.boss) return false;
      const steps = 18;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const gx = Math.floor(s.boss.cx + (px + 0.5 - s.boss.cx) * t);
        const gy = Math.floor(s.boss.cy + (py + 0.5 - s.boss.cy) * t);
        if (gx >= 0 && gx < s.width && gy >= 0 && gy < s.height) {
          if (s.baseGrid[gy][gx] === "#") return false;
        }
      }
      return true;
    }

    update(dt) {
      const s = this.state;
      s.elapsed += dt;
      if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
      if (s.hintTimer > 0) s.hintTimer = Math.max(0, s.hintTimer - dt);
      if (s.comboTimer > 0) {
        s.comboTimer -= dt;
        if (s.comboTimer <= 0) s.flowCombo = 1;
      }

      // Countdown Timer check
      if (s.level.timeLimit) {
        const remaining = s.level.timeLimit - s.elapsed;
        if (remaining <= 0) {
          this.finished = true;
          MQ.audio.sfx("hit");
          if (this.cb.onGameOver) this.cb.onGameOver("Time's up! Try a faster route!");
          return;
        }
      }

      // Player step interpolation
      if (s.player.animT < 1) {
        s.player.animT = Math.min(1, s.player.animT + dt / 0.105);
        const t = s.player.animT;
        s.player.renderX = s.player.fromX + (s.player.x - s.player.fromX) * t;
        s.player.renderY = s.player.fromY + (s.player.y - s.player.fromY) * t;
      } else {
        s.player.renderX = s.player.x;
        s.player.renderY = s.player.y;

        // Ice & Conveyor continuous sliding
        const here = s.baseGrid[s.player.y][s.player.x];
        let slid = false;
        if (here === "I" && s.player.lastMoveDir) {
          slid = this.tryMove(s.player.lastMoveDir, true);
          if (!slid) s.player.lastMoveDir = null;
        } else if ("^v<>".includes(here)) {
          const cDir = here === "^" ? "U" : here === "v" ? "D" : here === "<" ? "L" : "R";
          slid = this.tryMove(cDir, true);
        }
        if (!slid && this.bufferedDir) {
          const bd = this.bufferedDir;
          this.bufferedDir = null;
          this.tryMove(bd);
        }
      }

      // Crate step interpolation
      if (s.crateAnim) {
        s.crateAnim.t = Math.min(1, s.crateAnim.t + dt / 0.11);
        if (s.crateAnim.t >= 1) s.crateAnim = null;
      }

      // Update Patrol Sentinels (slowed 50% near Mind Anchor!)
      for (const p of s.patrols) {
        if (p.path.length < 2) continue;
        p.slowed = false;
        if (s.anchor) {
          const distAnchor = Math.hypot(p.x - s.anchor.x, p.y - s.anchor.y);
          if (distAnchor <= 2.3) p.slowed = true;
        }
        const spd = p.slowed ? p.speed * 0.45 : p.speed;
        const a = p.path[p.segIndex];
        const b = p.path[p.segIndex + p.dir];
        const segLen = Math.max(0.01, Math.hypot(b[0] - a[0], b[1] - a[1]));
        p.segT += (spd * dt) / segLen;
        if (p.segT >= 1) {
          p.segT = 0;
          p.segIndex += p.dir;
          if (p.segIndex >= p.path.length - 1 || p.segIndex <= 0) {
            p.dir *= -1;
          }
        }
        const ca = p.path[p.segIndex];
        const cb = p.path[p.segIndex + p.dir] || ca;
        p.x = ca[0] + (cb[0] - ca[0]) * p.segT;
        p.y = ca[1] + (cb[1] - ca[1]) * p.segT;

        if (Math.hypot(p.x - s.player.renderX, p.y - s.player.renderY) < 0.58) {
          this.damagePlayer("Caught by a Patrol Sentinel!");
        }
      }

      // Update Level 50 Boss Shockwave
      if (s.boss) {
        const shieldsLeft = s.boss.maxShields - s.triggeredNodes.size;
        if (shieldsLeft > 0) {
          if (s.boss.waveRadius > 0) {
            s.boss.waveRadius += dt * 3.8;
            const pDist = Math.hypot(s.player.renderX + 0.5 - s.boss.cx, s.player.renderY + 0.5 - s.boss.cy);
            if (
              !s.boss.waveHitThisPulse &&
              Math.abs(pDist - s.boss.waveRadius) < 0.36 &&
              this.hasLineOfSightToBoss(s.player.renderX, s.player.renderY)
            ) {
              s.boss.waveHitThisPulse = true;
              this.damagePlayer("Hit by The Mind Core's Shockwave! Take cover behind walls or use Mind Recall!");
            }
            if (s.boss.waveRadius > 9.0) {
              s.boss.waveRadius = 0;
              s.boss.waveTimer = 2.6 + shieldsLeft * 0.45;
            }
          } else {
            s.boss.waveTimer -= dt;
            if (s.boss.waveTimer <= 0) {
              s.boss.waveRadius = 1.4;
              s.boss.waveHitThisPulse = false;
            }
          }
        } else {
          s.boss.waveRadius = 0;
        }
      }

      // Tile & Laser Hazard Check at player position
      const px = s.player.x;
      const py = s.player.y;
      const pKey = `${px},${py}`;
      const baseHere = s.baseGrid[py][px];
      if (baseHere === "S" || baseHere === "H" || s.brokenGlass.has(pKey)) {
        this.damagePlayer(baseHere === "S" ? "Stepped on sharp Spikes!" : "Fell into a Chasm!");
      } else if (baseHere === "T" && s.getTimedSpikeState() === "active") {
        this.damagePlayer("Pierced by Timed Spikes!");
      } else {
        const beams = s.getActiveLaserCells(s.elapsed, s.areAllPlatesPressed());
        for (const seg of beams) {
          if (seg.cells.some((c) => c.x === px && c.y === py)) {
            this.damagePlayer("Zapped by a Laser Beam!");
            break;
          }
        }
      }

      this.renderer.updateFX(dt);
      this.notifyHUD();
    }

    handleWin() {
      if (this.finished) return;
      this.finished = true;
      const s = this.state;
      const clearTime = Math.round(s.elapsed);
      const beatPar = clearTime <= s.level.parTime;
      const allCoins = s.coinsCollected >= s.totalCoins;

      let stars = 1;
      if (beatPar && allCoins) stars = 3;
      else if (beatPar || allCoins) stars = 2;

      const baseClear = 200 + s.level.id * 15;
      const speedBonus = beatPar ? Math.max(25, (s.level.parTime - clearTime) * 15) : 0;
      const heartBonus = s.hearts * 50;
      const finalScore = s.score + baseClear + speedBonus + heartBonus;
      const coinsEarned = s.coinsCollected + stars * 5 + (beatPar ? 5 : 0);

      this.renderer.spawnBurst(s.player.x, s.player.y, "#34d399", 26, 130);

      if (s.level.id === 50) MQ.audio.sfx("victory");
      else MQ.audio.sfx("win");

      if (this.cb.onWin) {
        this.cb.onWin({
          levelId: s.level.id,
          stars,
          clearTime,
          parTime: s.level.parTime,
          coinsCollected: s.coinsCollected,
          totalCoins: s.totalCoins,
          speedBonus,
          finalScore,
          coinsEarned,
          heartsLeft: s.hearts,
          isBoss: !!s.level.isBoss
        });
      }
    }

    notifyHUD() {
      if (this.cb.onHUD && this.state) {
        this.cb.onHUD(this.state);
      }
    }
  }

  MQ.GameEngine = GameEngine;
})(window);
