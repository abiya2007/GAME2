/* ============================================================
   Mind Quest — UI Controller, Screens, Modals & Controls
   ============================================================ */
(function (global) {
  const MQ = (global.MQ = global.MQ || {});

  class UIController {
    constructor() {
      this.currentLevelId = 1;
      this.activeChapterFilter = "all";
      this.bannerTimer = null;

      this.screens = {
        home: document.getElementById("screen-home"),
        levels: document.getElementById("screen-levels"),
        instructions: document.getElementById("screen-instructions"),
        settings: document.getElementById("screen-settings"),
        achievements: document.getElementById("screen-achievements"),
        game: document.getElementById("screen-game"),
        exit: document.getElementById("screen-exit")
      };

      this.modals = {
        pause: document.getElementById("modal-pause"),
        win: document.getElementById("modal-win"),
        gameover: document.getElementById("modal-gameover"),
        victory: document.getElementById("modal-victory")
      };

      this.engine = new MQ.GameEngine(
        document.getElementById("game-canvas"),
        document.getElementById("canvas-stage"),
        {
          onHUD: (s) => this.updateHUD(s),
          onWin: (res) => this.handleLevelWin(res),
          onGameOver: (reason) => this.handleGameOver(reason),
          onBossUpdate: (left, total) => this.updateBossHUD(left, total)
        }
      );

      this.injectMindAnchorButton();
      this.bindEvents();
      this.applySettingsToAudioAndUI();
      this.refreshHomeStats();
      this.startAmbientBackground();
    }

    injectMindAnchorButton() {
      const hudRight = document.querySelector(".hud-right");
      if (!hudRight || document.getElementById("btn-mind")) return;
      const btn = document.createElement("button");
      btn.id = "btn-mind";
      btn.className = "hud-btn";
      btn.title = "Drop/Recall Mind Anchor (Space)";
      btn.innerHTML = '🧠<span id="btn-mind-label">Anchor (3)</span>';
      btn.style.background = "rgba(56, 189, 248, 0.18)";
      btn.style.borderColor = "rgba(56, 189, 248, 0.45)";
      hudRight.prepend(btn);

      // Also add quick Mind button beside touch D-pad for mobile
      const touchWrap = document.getElementById("touch-controls");
      if (touchWrap && !document.getElementById("btn-mind-touch")) {
        const tBtn = document.createElement("button");
        tBtn.id = "btn-mind-touch";
        tBtn.className = "dpad-btn";
        tBtn.style.width = "74px";
        tBtn.style.height = "62px";
        tBtn.style.marginLeft = "18px";
        tBtn.style.alignSelf = "center";
        tBtn.style.background = "rgba(56, 189, 248, 0.22)";
        tBtn.style.borderColor = "rgba(56, 189, 248, 0.55)";
        tBtn.style.fontSize = "0.8rem";
        tBtn.style.fontWeight = "800";
        tBtn.innerHTML = "🧠<br>Mind";
        touchWrap.appendChild(tBtn);
        tBtn.addEventListener("click", () => this.engine.toggleMindAnchor());
      }
    }

    showScreen(name) {
      MQ.audio.sfx("ui");
      Object.values(this.screens).forEach((el) => el.classList.remove("active"));
      if (this.screens[name]) this.screens[name].classList.add("active");

      if (name !== "game") {
        this.engine.stopLoop();
      }
      if (name === "home") this.refreshHomeStats();
      if (name === "levels") this.renderLevelSelect();
      if (name === "achievements") this.renderAchievements();
      if (name === "exit") this.refreshExitStats();
    }

    closeAllModals() {
      Object.values(this.modals).forEach((m) => m.classList.add("hidden"));
    }

    startLevel(levelId) {
      if (!MQ.storage.isLevelUnlocked(levelId)) return;
      this.currentLevelId = levelId;
      this.closeAllModals();
      this.showScreen("game");
      this.updateDpadVisibility();

      // Defer resize slightly so screen-game layout is computed
      requestAnimationFrame(() => {
        this.engine.loadLevel(levelId);
        const lvl = MQ.getLevel(levelId);
        const bossHud = document.getElementById("boss-hud");
        if (lvl.isBoss) {
          bossHud.classList.remove("hidden");
          this.updateBossHUD(3, 3);
        } else {
          bossHud.classList.add("hidden");
        }

        if (lvl.tutorial) {
          this.showBanner("📘", lvl.tutorial, 9000);
        } else if (levelId === 3) {
          this.showBanner(
            "🧠",
            "Unique Power: Press SPACE (or 🧠 Anchor) to drop a Mind Anchor! Press again to Recall back or slow nearby Sentinels!",
            9500
          );
        } else if (lvl.timeLimit) {
          this.showBanner("⏱️", `Timed Challenge! Complete within ${lvl.timeLimit}s!`, 5000);
        } else {
          this.hideBanner();
        }
      });
    }

    showBanner(icon, text, autoHideMs = 6000) {
      const banner = document.getElementById("game-banner");
      document.getElementById("game-banner-icon").textContent = icon;
      document.getElementById("game-banner-text").textContent = text;
      banner.classList.remove("hidden");
      if (this.bannerTimer) clearTimeout(this.bannerTimer);
      if (autoHideMs > 0) {
        this.bannerTimer = setTimeout(() => this.hideBanner(), autoHideMs);
      }
    }

    hideBanner() {
      document.getElementById("game-banner").classList.add("hidden");
    }

    updateBossHUD(left, total) {
      const pct = Math.max(0, Math.round((left / total) * 100));
      document.getElementById("boss-hp-fill").style.width = pct + "%";
      document.getElementById("boss-phase-text").textContent =
        left > 0 ? `${left} Shield${left > 1 ? "s" : ""} Remaining` : "SHIELD SHATTERED — Enter Portal!";
    }

    updateHUD(s) {
      const ch = MQ.getChapter(s.level.chapter);
      document.getElementById("hud-chapter").textContent = `Ch ${ch.id} • ${ch.name}`;
      document.getElementById("hud-level-name").textContent = `Lv ${s.level.id}: ${s.level.name}`;

      document.getElementById("hud-hearts").textContent =
        "❤️".repeat(Math.max(0, s.hearts)) + "🖤".repeat(Math.max(0, 3 - s.hearts));
      document.getElementById("hud-coins").textContent = `${s.coinsCollected}/${s.totalCoins}`;

      const keysWrap = document.getElementById("hud-keys-wrap");
      if (s.goldKeys > 0 || s.rubyKeys > 0) {
        keysWrap.style.display = "flex";
        const parts = [];
        if (s.goldKeys > 0) parts.push(`🔑${s.goldKeys}`);
        if (s.rubyKeys > 0) parts.push(`❤️‍🔥${s.rubyKeys}`);
        document.getElementById("hud-keys").textContent = parts.join(" ");
      } else {
        keysWrap.style.display = "none";
      }

      const timerEl = document.getElementById("hud-timer");
      const timerStat = timerEl.parentElement;
      if (s.level.timeLimit) {
        const rem = Math.max(0, Math.ceil(s.level.timeLimit - s.elapsed));
        timerEl.textContent = formatTime(rem);
        if (rem <= 10) timerStat.classList.add("danger-pulse");
        else timerStat.classList.remove("danger-pulse");
      } else {
        timerEl.textContent = formatTime(Math.floor(s.elapsed));
        timerStat.classList.remove("danger-pulse");
      }

      document.getElementById("hud-score").textContent =
        s.flowCombo > 1 ? `${s.score} (x${s.flowCombo})` : `${s.score}`;

      const mindLabel = document.getElementById("btn-mind-label");
      const mindBtn = document.getElementById("btn-mind");
      if (mindLabel && mindBtn) {
        if (s.anchor) {
          mindLabel.textContent = "Recall!";
          mindBtn.style.background = "rgba(192, 132, 252, 0.35)";
        } else {
          mindLabel.textContent = `Anchor (${s.mindEnergy})`;
          mindBtn.style.background = "rgba(56, 189, 248, 0.18)";
        }
      }
    }

    handleLevelWin(res) {
      const { newlyUnlocked } = MQ.storage.recordLevelWin(
        res.levelId,
        res.stars,
        res.finalScore,
        res.clearTime,
        res.coinsEarned
      );

      const newAchs = MQ.achievements.evaluate(res);
      this.showAchievementToasts(newAchs);

      if (res.levelId === 50) {
        document.getElementById("vic-levels").textContent = `${MQ.storage.getCompletedCount()} / 50`;
        document.getElementById("vic-stars").textContent = `${MQ.storage.getTotalStars()} / 150`;
        document.getElementById("vic-coins").textContent = MQ.storage.state.totalCoins;
        document.getElementById("vic-score").textContent = MQ.storage.state.totalScore;
        this.modals.victory.classList.remove("hidden");
        return;
      }

      document.getElementById("win-stars").textContent =
        "⭐".repeat(res.stars) + "☆".repeat(3 - res.stars);
      document.getElementById("win-title").textContent = `Level ${res.levelId} Complete!`;
      document.getElementById("win-subtitle").textContent =
        res.stars === 3
          ? "Flawless Mastery! All coins & Par Time!"
          : `Par Time: ${formatTime(res.parTime)} • Collect all coins & beat Par for 3★`;
      document.getElementById("win-time").textContent = formatTime(res.clearTime);
      document.getElementById("win-coins").textContent = `${res.coinsCollected} / ${res.totalCoins}`;
      document.getElementById("win-speed").textContent = `+${res.speedBonus}`;
      document.getElementById("win-score").textContent = res.finalScore;

      const unlockEl = document.getElementById("win-unlock-note");
      if (newlyUnlocked) {
        const nextLvl = MQ.getLevel(newlyUnlocked);
        unlockEl.textContent = `🔓 Unlocked Level ${newlyUnlocked}: ${nextLvl.name}!`;
        unlockEl.classList.remove("hidden");
      } else {
        unlockEl.classList.add("hidden");
      }

      this.modals.win.classList.remove("hidden");
    }

    handleGameOver(reason) {
      document.getElementById("gameover-reason").textContent = reason || "Try again!";
      this.modals.gameover.classList.remove("hidden");
    }

    showAchievementToasts(list) {
      if (!list || list.length === 0) return;
      const toast = document.getElementById("ach-toast");
      list.forEach((ach, idx) => {
        setTimeout(() => {
          document.getElementById("ach-toast-icon").textContent = ach.icon;
          document.getElementById("ach-toast-title").textContent = ach.title;
          document.getElementById("ach-toast-reward").textContent = `+${ach.reward} 🪙`;
          toast.classList.remove("hidden");
          MQ.audio.sfx("key");
          setTimeout(() => toast.classList.add("hidden"), 3400);
        }, idx * 3600);
      });
    }

    refreshHomeStats() {
      const s = MQ.storage.state;
      const done = MQ.storage.getCompletedCount();
      const stars = MQ.storage.getTotalStars();
      document.getElementById("home-progress").textContent = `${done} / 50`;
      document.getElementById("home-stars").textContent = `${stars} / 150`;
      document.getElementById("home-coins").textContent = s.totalCoins;
      document.getElementById("home-score").textContent = s.totalScore;
      document.getElementById("btn-play-label").textContent =
        done >= 50 ? "Play Level 50 (Boss)" : `Play Level ${s.unlockedUpTo}`;
    }

    refreshExitStats() {
      document.getElementById("exit-levels").textContent = `${MQ.storage.getCompletedCount()} / 50`;
      document.getElementById("exit-score").textContent = MQ.storage.state.totalScore;
    }

    renderLevelSelect() {
      const s = MQ.storage.state;
      const done = MQ.storage.getCompletedCount();
      const stars = MQ.storage.getTotalStars();
      const pct = Math.round((done / 50) * 100);

      document.getElementById("levels-stars").textContent = `${stars}/150`;
      document.getElementById("levels-coins").textContent = s.totalCoins;
      document.getElementById("levels-progress-pct").textContent = `${pct}% (${done} / 50)`;
      document.getElementById("levels-progress-fill").style.width = `${pct}%`;

      // Filter chips
      const filterBar = document.getElementById("chapter-filter-bar");
      filterBar.innerHTML = "";
      const allChip = document.createElement("button");
      allChip.className = `chapter-chip ${this.activeChapterFilter === "all" ? "active" : ""}`;
      allChip.textContent = "All 50 Levels";
      allChip.onclick = () => {
        this.activeChapterFilter = "all";
        this.renderLevelSelect();
      };
      filterBar.appendChild(allChip);

      MQ.CHAPTERS.forEach((ch) => {
        const chip = document.createElement("button");
        chip.className = `chapter-chip ${this.activeChapterFilter === ch.id ? "active" : ""}`;
        chip.textContent = `Ch ${ch.id} (${ch.range})`;
        chip.onclick = () => {
          this.activeChapterFilter = ch.id;
          this.renderLevelSelect();
        };
        filterBar.appendChild(chip);
      });

      const container = document.getElementById("levels-container");
      container.innerHTML = "";

      const chaptersToShow =
        this.activeChapterFilter === "all"
          ? MQ.CHAPTERS
          : MQ.CHAPTERS.filter((c) => c.id === this.activeChapterFilter);

      chaptersToShow.forEach((ch) => {
        const sec = document.createElement("div");
        sec.className = "chapter-section";
        sec.innerHTML = `
          <div class="chapter-head">
            <div class="chapter-title-wrap">
              <span class="chapter-badge">${ch.range}</span>
              <div>
                <div class="chapter-title">${ch.name}</div>
                <div style="font-size:0.78rem;color:#9fb0db;">Mechanic: ${ch.mechanic}</div>
              </div>
            </div>
            <span class="chapter-diff ${ch.diffClass}">${ch.difficulty}</span>
          </div>
          <div class="levels-grid"></div>
        `;
        const grid = sec.querySelector(".levels-grid");
        const chLevels = MQ.LEVELS.filter((l) => l.chapter === ch.id);
        chLevels.forEach((lvl) => {
          const unlocked = MQ.storage.isLevelUnlocked(lvl.id);
          const rec = MQ.storage.getLevelRecord(lvl.id);
          const isNext = lvl.id === s.unlockedUpTo && !rec;

          const card = document.createElement("button");
          card.className = [
            "level-card",
            unlocked ? "" : "locked",
            rec ? "completed" : "",
            isNext ? "current-next" : "",
            lvl.isBoss ? "boss-card" : ""
          ].join(" ");
          card.disabled = !unlocked;

          const starsStr = rec
            ? "⭐".repeat(rec.stars) + "☆".repeat(3 - rec.stars)
            : unlocked
            ? "☆☆☆"
            : "🔒";
          const badge = rec ? "✅" : lvl.isBoss ? "👑" : lvl.timeLimit ? "⏱️" : "";

          card.innerHTML = `
            <span class="lc-badge">${badge}</span>
            <div class="lc-num">${lvl.id}</div>
            <div class="lc-name" title="${lvl.name}">${lvl.name}</div>
            <div class="lc-stars">${starsStr}</div>
          `;
          if (unlocked) {
            card.onclick = () => this.startLevel(lvl.id);
          }
          grid.appendChild(card);
        });
        container.appendChild(sec);
      });
    }

    renderAchievements() {
      const unlocked = MQ.storage.state.achievements;
      document.getElementById("ach-summary").textContent =
        `${unlocked.length} / ${MQ.achievements.list.length} Unlocked`;
      document.getElementById("ach-coins").textContent = MQ.storage.state.totalCoins;

      const grid = document.getElementById("achievements-grid");
      grid.innerHTML = "";
      MQ.achievements.list.forEach((ach) => {
        const isDone = unlocked.includes(ach.id);
        const card = document.createElement("div");
        card.className = `ach-card ${isDone ? "unlocked" : ""}`;
        card.innerHTML = `
          <div class="ach-icon">${isDone ? ach.icon : "🔒"}</div>
          <div>
            <div class="ach-title">${ach.title}</div>
            <div class="ach-desc">${ach.desc}</div>
            <div class="ach-reward">${isDone ? "Claimed" : "Reward"}: +${ach.reward} 🪙</div>
          </div>
        `;
        grid.appendChild(card);
      });
    }

    applySettingsToAudioAndUI() {
      const st = MQ.storage.state.settings;
      MQ.audio.setMusicEnabled(st.music);
      MQ.audio.setSfxEnabled(st.sfx);

      document.getElementById("set-music").checked = st.music;
      document.getElementById("set-sfx").checked = st.sfx;
      document.getElementById("set-dpad").value = st.dpad;
      document.getElementById("set-particles").checked = st.particles;
      this.updateQuickMuteIcon();
      this.updateDpadVisibility();
    }

    updateQuickMuteIcon() {
      const st = MQ.storage.state.settings;
      document.getElementById("btn-mute-quick").textContent = st.music || st.sfx ? "🔊" : "🔇";
    }

    updateDpadVisibility() {
      const mode = MQ.storage.state.settings.dpad;
      const touchEl = document.getElementById("touch-controls");
      const isTouch = "ontouchstart" in global || navigator.maxTouchPoints > 0 || global.innerWidth <= 820;
      const show = mode === "always" || (mode === "auto" && isTouch);
      touchEl.classList.toggle("hidden", !show);
      this.engine.resize();
    }

    bindEvents() {
      // Home navigation
      document.getElementById("btn-play").onclick = () => {
        const nextId = Math.min(50, MQ.storage.state.unlockedUpTo);
        this.startLevel(nextId);
      };
      document.getElementById("btn-levels").onclick = () => this.showScreen("levels");
      document.getElementById("btn-achievements").onclick = () => this.showScreen("achievements");
      document.getElementById("btn-instructions").onclick = () => this.showScreen("instructions");
      document.getElementById("btn-settings").onclick = () => this.showScreen("settings");
      document.getElementById("btn-exit").onclick = () => {
        this.showScreen("exit");
        try {
          global.close();
        } catch (e) {}
      };
      document.getElementById("btn-return-home").onclick = () => this.showScreen("home");

      document.querySelectorAll(".btn-back").forEach((b) => {
        b.onclick = () => this.showScreen(b.dataset.nav || "home");
      });

      // Settings controls
      document.getElementById("set-music").onchange = (e) => {
        MQ.storage.state.settings.music = e.target.checked;
        MQ.storage.save();
        this.applySettingsToAudioAndUI();
      };
      document.getElementById("set-sfx").onchange = (e) => {
        MQ.storage.state.settings.sfx = e.target.checked;
        MQ.storage.save();
        this.applySettingsToAudioAndUI();
      };
      document.getElementById("set-dpad").onchange = (e) => {
        MQ.storage.state.settings.dpad = e.target.value;
        MQ.storage.save();
        this.updateDpadVisibility();
      };
      document.getElementById("set-particles").onchange = (e) => {
        MQ.storage.state.settings.particles = e.target.checked;
        MQ.storage.save();
      };
      document.getElementById("btn-reset-save").onclick = () => {
        if (global.confirm("Reset all unlocked levels, stars, coins, and achievements?")) {
          MQ.storage.reset();
          this.refreshHomeStats();
          MQ.audio.sfx("ui");
          alert("Progress has been reset.");
        }
      };

      // HUD Buttons
      document.getElementById("btn-pause").onclick = () => this.togglePause();
      document.getElementById("btn-undo").onclick = () => this.engine.undo();
      document.getElementById("btn-restart").onclick = () => this.startLevel(this.currentLevelId);
      document.getElementById("btn-hint").onclick = () => {
        const tip = this.engine.showHint();
        if (tip) this.showBanner("💡", tip, 7000);
      };
      document.getElementById("btn-mute-quick").onclick = () => {
        const st = MQ.storage.state.settings;
        const nextVal = !(st.music || st.sfx);
        st.music = nextVal;
        st.sfx = nextVal;
        MQ.storage.save();
        this.applySettingsToAudioAndUI();
      };
      document.getElementById("game-banner-close").onclick = () => this.hideBanner();

      const mindBtn = document.getElementById("btn-mind");
      if (mindBtn) mindBtn.onclick = () => this.engine.toggleMindAnchor();

      // Modals
      document.getElementById("btn-resume").onclick = () => this.togglePause(false);
      document.getElementById("btn-pause-restart").onclick = () => this.startLevel(this.currentLevelId);
      document.getElementById("btn-pause-levels").onclick = () => {
        this.closeAllModals();
        this.showScreen("levels");
      };
      document.getElementById("btn-pause-home").onclick = () => {
        this.closeAllModals();
        this.showScreen("home");
      };

      document.getElementById("btn-next-level").onclick = () => {
        this.startLevel(Math.min(50, this.currentLevelId + 1));
      };
      document.getElementById("btn-win-replay").onclick = () => this.startLevel(this.currentLevelId);
      document.getElementById("btn-win-levels").onclick = () => {
        this.closeAllModals();
        this.showScreen("levels");
      };

      document.getElementById("btn-retry").onclick = () => this.startLevel(this.currentLevelId);
      document.getElementById("btn-go-levels").onclick = () => {
        this.closeAllModals();
        this.showScreen("levels");
      };
      document.getElementById("btn-go-home").onclick = () => {
        this.closeAllModals();
        this.showScreen("home");
      };

      document.getElementById("btn-vic-levels").onclick = () => {
        this.closeAllModals();
        this.showScreen("levels");
      };
      document.getElementById("btn-vic-home").onclick = () => {
        this.closeAllModals();
        this.showScreen("home");
      };

      // Keyboard Controls
      global.addEventListener("keydown", (e) => {
        if (!this.screens.game.classList.contains("active")) return;
        const key = e.key.toLowerCase();
        if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
          e.preventDefault();
        }
        if (key === "arrowup" || key === "w") this.engine.requestMove("U");
        else if (key === "arrowdown" || key === "s") this.engine.requestMove("D");
        else if (key === "arrowleft" || key === "a") this.engine.requestMove("L");
        else if (key === "arrowright" || key === "d") this.engine.requestMove("R");
        else if (key === " ") this.engine.toggleMindAnchor();
        else if (key === "z") this.engine.undo();
        else if (key === "r") this.startLevel(this.currentLevelId);
        else if (key === "h") {
          const tip = this.engine.showHint();
          if (tip) this.showBanner("💡", tip, 7000);
        } else if (key === "escape" || key === "p") {
          this.togglePause();
        }
      });

      // Touch D-Pad
      document.querySelectorAll(".dpad-btn[data-dir]").forEach((btn) => {
        const send = (ev) => {
          ev.preventDefault();
          this.engine.requestMove(btn.dataset.dir);
        };
        btn.addEventListener("touchstart", send, { passive: false });
        btn.addEventListener("mousedown", send);
      });

      // Touch Swipe on Canvas
      const canvas = document.getElementById("game-canvas");
      let touchStart = null;
      canvas.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length === 1) {
            touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          }
        },
        { passive: true }
      );
      canvas.addEventListener(
        "touchend",
        (e) => {
          if (!touchStart || e.changedTouches.length === 0) return;
          const dx = e.changedTouches[0].clientX - touchStart.x;
          const dy = e.changedTouches[0].clientY - touchStart.y;
          touchStart = null;
          if (Math.hypot(dx, dy) < 22) return;
          if (Math.abs(dx) > Math.abs(dy)) {
            this.engine.requestMove(dx > 0 ? "R" : "L");
          } else {
            this.engine.requestMove(dy > 0 ? "D" : "U");
          }
        },
        { passive: true }
      );

      // Resize handling
      global.addEventListener("resize", () => {
        if (this.screens.game.classList.contains("active")) {
          this.updateDpadVisibility();
          this.engine.resize();
        }
      });
    }

    togglePause(forceVal) {
      if (this.engine.finished) return;
      const next = forceVal !== undefined ? forceVal : this.modals.pause.classList.contains("hidden");
      this.engine.setPaused(next);
      if (next) {
        const lvl = MQ.getLevel(this.currentLevelId);
        document.getElementById("pause-level-label").textContent = `Level ${lvl.id}: ${lvl.name}`;
        this.modals.pause.classList.remove("hidden");
      } else {
        this.modals.pause.classList.add("hidden");
      }
    }

    startAmbientBackground() {
      const bg = document.getElementById("bg-canvas");
      const ctx = bg.getContext("2d");
      let nodes = [];

      const resizeBg = () => {
        bg.width = global.innerWidth;
        bg.height = global.innerHeight;
        const count = Math.min(45, Math.floor((bg.width * bg.height) / 28000));
        nodes = Array.from({ length: count }, () => ({
          x: Math.random() * bg.width,
          y: Math.random() * bg.height,
          vx: (Math.random() - 0.5) * 22,
          vy: (Math.random() - 0.5) * 22,
          r: 1.5 + Math.random() * 2.5
        }));
      };
      resizeBg();
      global.addEventListener("resize", resizeBg);

      let last = performance.now();
      const loop = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        ctx.clearRect(0, 0, bg.width, bg.height);

        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx * dt;
          n.y += n.vy * dt;
          if (n.x < 0 || n.x > bg.width) n.vx *= -1;
          if (n.y < 0 || n.y > bg.height) n.vy *= -1;

          for (let j = i + 1; j < nodes.length; j++) {
            const m = nodes[j];
            const dist = Math.hypot(n.x - m.x, n.y - m.y);
            if (dist < 140) {
              ctx.strokeStyle = `rgba(99, 102, 241, ${(1 - dist / 140) * 0.22})`;
              ctx.beginPath();
              ctx.moveTo(n.x, n.y);
              ctx.lineTo(m.x, m.y);
              ctx.stroke();
            }
          }

          ctx.fillStyle = "rgba(125, 211, 252, 0.55)";
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fill();
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  global.addEventListener("DOMContentLoaded", () => {
    MQ.ui = new UIController();
  });
})(window);
