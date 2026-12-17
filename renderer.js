/* ============================================================
   Mind Quest — High-DPI 2D Canvas Renderer & Particle FX
   ============================================================ */
(function (global) {
  const MQ = (global.MQ = global.MQ || {});

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.tileSize = 48;
      this.particles = [];
      this.popups = [];
      this.trailMap = new Map(); // "x,y" -> intensity 0..1
      this.shakeTime = 0;
      this.shakeStrength = 0;
    }

    resize(gridW, gridH, stageEl) {
      const rect = stageEl.getBoundingClientRect();
      const maxW = Math.max(240, rect.width - 12);
      const maxH = Math.max(220, rect.height - 12);
      const tile = Math.floor(Math.min(maxW / gridW, maxH / gridH, 62));
      this.tileSize = Math.max(22, tile);

      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const pxW = gridW * this.tileSize;
      const pxH = gridH * this.tileSize;

      this.canvas.style.width = pxW + "px";
      this.canvas.style.height = pxH + "px";
      this.canvas.width = Math.round(pxW * dpr);
      this.canvas.height = Math.round(pxH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    clearFX() {
      this.particles = [];
      this.popups = [];
      this.trailMap.clear();
      this.shakeTime = 0;
    }

    addTrail(x, y) {
      this.trailMap.set(`${x},${y}`, 1.0);
    }

    shake(duration = 0.25, strength = 6) {
      this.shakeTime = duration;
      this.shakeStrength = strength;
    }

    spawnBurst(gridX, gridY, color, count = 12, speed = 90) {
      if (!MQ.storage.state.settings.particles) return;
      const cx = (gridX + 0.5) * this.tileSize;
      const cy = (gridY + 0.5) * this.tileSize;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = speed * (0.4 + Math.random() * 0.8);
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 2.5 + Math.random() * 3,
          color
        });
      }
    }

    spawnPopup(gridX, gridY, text, color = "#fde047") {
      this.popups.push({
        x: (gridX + 0.5) * this.tileSize,
        y: (gridY + 0.25) * this.tileSize,
        text,
        color,
        life: 0.95,
        maxLife: 0.95
      });
    }

    updateFX(dt) {
      for (const [k, v] of this.trailMap.entries()) {
        const nv = v - dt * 0.75;
        if (nv <= 0) this.trailMap.delete(k);
        else this.trailMap.set(k, nv);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= dt * 28;
        pop.life -= dt;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
    }

    render(state, timeSec) {
      const ctx = this.ctx;
      const ts = this.tileSize;
      const w = state.width;
      const h = state.height;
      const theme = MQ.getChapter(state.level.chapter).theme;

      ctx.save();
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, w * ts, h * ts);

      if (this.shakeTime > 0) {
        const sx = (Math.random() - 0.5) * this.shakeStrength * 2;
        const sy = (Math.random() - 0.5) * this.shakeStrength * 2;
        ctx.translate(sx, sy);
      }

      const platesOk = state.areAllPlatesPressed();

      // 1. Floor & Static Tiles
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const ch = state.baseGrid[y][x];
          const px = x * ts;
          const py = y * ts;
          const key = `${x},${y}`;

          // Base floor tile
          if (ch !== "#") {
            ctx.fillStyle = (x + y) % 2 === 0 ? theme.floor : theme.floorAlt;
            ctx.fillRect(px, py, ts, ts);

            // Neural step trail glow
            const trail = this.trailMap.get(key);
            if (trail) {
              ctx.fillStyle = hexToRgba(theme.accent, trail * 0.24);
              ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
            }

            ctx.strokeStyle = "rgba(255,255,255,0.035)";
            ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
          }

          if (ch === "#") {
            this.drawWall(ctx, px, py, ts, theme);
          } else if (ch === "I") {
            this.drawIce(ctx, px, py, ts, timeSec);
          } else if (ch === "X") {
            if (state.brokenGlass.has(key)) this.drawPit(ctx, px, py, ts);
            else this.drawCracked(ctx, px, py, ts);
          } else if (ch === "H") {
            this.drawPit(ctx, px, py, ts);
          } else if ("^v<>".includes(ch)) {
            this.drawConveyor(ctx, px, py, ts, ch, timeSec);
          } else if (ch === "O") {
            this.drawPlate(ctx, px, py, ts, state.crates.has(key) || (state.anchor && state.anchor.x === x && state.anchor.y === y));
          } else if (ch === "G") {
            this.drawEnergyGate(ctx, px, py, ts, platesOk, timeSec);
          } else if (ch === "W") {
            this.drawSwitch(ctx, px, py, ts, state.phaseFlipped, timeSec);
          } else if (ch === "b") {
            this.drawPhaseGate(ctx, px, py, ts, "#38bdf8", !state.phaseFlipped);
          } else if (ch === "r") {
            this.drawPhaseGate(ctx, px, py, ts, "#fb7185", state.phaseFlipped);
          } else if (ch === "D" && !state.openedDoors.has(key)) {
            this.drawDoor(ctx, px, py, ts, "#fbbf24", "#78350f");
          } else if (ch === "d" && !state.openedDoors.has(key)) {
            this.drawDoor(ctx, px, py, ts, "#f43f5e", "#881337");
          } else if (ch === "1" || ch === "2") {
            this.drawWarp(ctx, px, py, ts, ch, timeSec);
          } else if (ch === "S") {
            this.drawSpikes(ctx, px, py, ts, 1.0);
          } else if (ch === "T") {
            const phase = state.getTimedSpikeState();
            if (phase === "active") this.drawSpikes(ctx, px, py, ts, 1.0);
            else if (phase === "warn") this.drawSpikes(ctx, px, py, ts, 0.45, true);
            else this.drawSpikes(ctx, px, py, ts, 0.12);
          } else if (ch === "L") {
            this.drawLaserEmitter(ctx, px, py, ts, x, y, state.lasers);
          } else if (ch === "Q") {
            this.drawDisrupter(ctx, px, py, ts, state.triggeredNodes.has(key), timeSec);
          } else if (ch === "E") {
            const locked = state.disrupters.size > 0 && state.triggeredNodes.size < state.disrupters.size;
            this.drawExit(ctx, px, py, ts, locked, timeSec);
          }
        }
      }

      // 2. Circuit / Puzzle Connection Filaments (unique visual clarity!)
      this.drawCircuitLinks(ctx, state, ts, timeSec);

      // 3. Collectibles (Coins, Keys)
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const key = `${x},${y}`;
          if (state.pickedItems.has(key)) continue;
          const orig = state.origGrid[y][x];
          if (orig === "C") this.drawCoin(ctx, x * ts, y * ts, ts, timeSec + x * 0.4);
          else if (orig === "K") this.drawKey(ctx, x * ts, y * ts, ts, "#fbbf24", timeSec);
          else if (orig === "k") this.drawKey(ctx, x * ts, y * ts, ts, "#fb7185", timeSec);
        }
      }

      // 4. Crates & Shield Blocks
      for (const [k, kind] of state.crates.entries()) {
        const [cx, cy] = k.split(",").map(Number);
        let drawX = cx;
        let drawY = cy;
        if (state.crateAnim && state.crateAnim.key === k) {
          const t = state.crateAnim.t;
          drawX = lerp(state.crateAnim.fromX, cx, t);
          drawY = lerp(state.crateAnim.fromY, cy, t);
        }
        if (kind === "M") this.drawShieldBlock(ctx, drawX * ts, drawY * ts, ts);
        else this.drawCrate(ctx, drawX * ts, drawY * ts, ts);
      }

      // 5. Laser Beams
      this.drawLasers(ctx, state, ts, timeSec, platesOk);

      // 6. Boss Core & Expanding Shockwaves (Level 50)
      if (state.boss) {
        this.drawBoss(ctx, state, ts, timeSec);
      }

      // 7. Hint Path Overlay
      if (state.hintPath && state.hintPath.length > 0 && state.hintTimer > 0) {
        this.drawHintPath(ctx, state.hintPath, ts, timeSec);
      }

      // 8. Mind Anchor Hologram & Psychic Tether
      if (state.anchor) {
        this.drawMindAnchor(ctx, state, ts, timeSec);
      }

      // 9. Patrol Sentinels
      for (const p of state.patrols) {
        this.drawPatrol(ctx, p, ts, timeSec);
      }

      // 10. Player Character (Nova)
      this.drawPlayer(ctx, state, ts, timeSec);

      // 11. Particles & Floating Score Popups
      this.drawParticlesAndPopups(ctx);

      ctx.restore();
    }

    drawWall(ctx, px, py, ts, theme) {
      ctx.fillStyle = theme.wall;
      ctx.fillRect(px, py, ts, ts);
      ctx.fillStyle = theme.wallTop;
      ctx.fillRect(px + 2, py + 2, ts - 4, ts * 0.28);
      ctx.strokeStyle = "rgba(0,0,0,0.28)";
      ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
    }

    drawIce(ctx, px, py, ts, timeSec) {
      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(px, py, ts, ts);
      const grad = ctx.createLinearGradient(px, py, px + ts, py + ts);
      grad.addColorStop(0, "rgba(125, 211, 252, 0.58)");
      grad.addColorStop(0.5, "rgba(56, 189, 248, 0.35)");
      grad.addColorStop(1, "rgba(186, 230, 253, 0.62)");
      ctx.fillStyle = grad;
      ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);

      // Specular glint lines
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + ts * 0.2, py + ts * 0.35);
      ctx.lineTo(px + ts * 0.45, py + ts * 0.15);
      ctx.moveTo(px + ts * 0.55, py + ts * 0.8);
      ctx.lineTo(px + ts * 0.82, py + ts * 0.58);
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    drawCracked(ctx, px, py, ts) {
      ctx.fillStyle = "rgba(167, 139, 250, 0.22)";
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      ctx.strokeStyle = "rgba(221, 214, 254, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);
      ctx.beginPath();
      ctx.moveTo(px + ts * 0.2, py + ts * 0.2);
      ctx.lineTo(px + ts * 0.52, py + ts * 0.48);
      ctx.lineTo(px + ts * 0.36, py + ts * 0.8);
      ctx.moveTo(px + ts * 0.52, py + ts * 0.48);
      ctx.lineTo(px + ts * 0.82, py + ts * 0.32);
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    drawPit(ctx, px, py, ts) {
      ctx.fillStyle = "#04060f";
      ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);
      ctx.strokeStyle = "rgba(251, 113, 133, 0.35)";
      ctx.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
    }

    drawConveyor(ctx, px, py, ts, dir, timeSec) {
      ctx.fillStyle = "#2b251c";
      ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
      ctx.save();
      ctx.translate(px + ts / 2, py + ts / 2);
      const rot = dir === "R" || dir === ">" ? 0 : dir === "D" || dir === "v" ? Math.PI / 2 : dir === "L" || dir === "<" ? Math.PI : -Math.PI / 2;
      ctx.rotate(rot);
      const offset = ((timeSec * 28) % (ts * 0.45)) - ts * 0.22;
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 2.5;
      for (let i = -1; i <= 1; i++) {
        const ox = i * ts * 0.3 + offset;
        if (Math.abs(ox) > ts * 0.35) continue;
        ctx.beginPath();
        ctx.moveTo(ox - ts * 0.1, -ts * 0.18);
        ctx.lineTo(ox + ts * 0.08, 0);
        ctx.lineTo(ox - ts * 0.1, ts * 0.18);
        ctx.stroke();
      }
      ctx.restore();
      ctx.lineWidth = 1;
    }

    drawPlate(ctx, px, py, ts, pressed) {
      const cx = px + ts / 2;
      const cy = py + ts / 2;
      ctx.fillStyle = pressed ? "rgba(52, 211, 153, 0.28)" : "rgba(56, 189, 248, 0.18)";
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pressed ? "#34d399" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    drawEnergyGate(ctx, px, py, ts, open, timeSec) {
      if (open) {
        ctx.strokeStyle = "rgba(52, 211, 153, 0.4)";
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(px + 4, py + 4, ts - 8, ts - 8);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = "rgba(16, 185, 129, 0.24)";
        ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(px + 4, py + 4, ts - 8, ts - 8);
        // Energy bars
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6);
        ctx.strokeStyle = `rgba(110, 231, 183, ${0.4 + pulse * 0.5})`;
        ctx.beginPath();
        ctx.moveTo(px + 6, py + ts * 0.35);
        ctx.lineTo(px + ts - 6, py + ts * 0.35);
        ctx.moveTo(px + 6, py + ts * 0.65);
        ctx.lineTo(px + ts - 6, py + ts * 0.65);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
    }

    drawSwitch(ctx, px, py, ts, flipped, timeSec) {
      const cx = px + ts / 2;
      const cy = py + ts / 2;
      const col = flipped ? "#fb7185" : "#38bdf8";
      ctx.fillStyle = hexToRgba(col, 0.22);
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.36, 0, Math.PI * 2);
      ctx.fill();
      // Diamond crystal
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ts * 0.24);
      ctx.lineTo(cx + ts * 0.2, cy);
      ctx.lineTo(cx, cy + ts * 0.24);
      ctx.lineTo(cx - ts * 0.2, cy);
      ctx.closePath();
      ctx.fill();
    }

    drawPhaseGate(ctx, px, py, ts, color, closed) {
      if (!closed) {
        ctx.strokeStyle = hexToRgba(color, 0.35);
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(px + 5, py + 5, ts - 10, ts - 10);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = hexToRgba(color, 0.3);
        ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(px + 4, py + 4, ts - 8, ts - 8);
        ctx.beginPath();
        ctx.moveTo(px + 6, py + 6);
        ctx.lineTo(px + ts - 6, py + ts - 6);
        ctx.moveTo(px + ts - 6, py + 6);
        ctx.lineTo(px + 6, py + ts - 6);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
    }

    drawDoor(ctx, px, py, ts, mainCol, darkCol) {
      ctx.fillStyle = darkCol;
      roundRect(ctx, px + 3, py + 3, ts - 6, ts - 6, 7);
      ctx.fill();
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Keyhole
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.arc(px + ts / 2, py + ts * 0.43, ts * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px + ts / 2 - ts * 0.05, py + ts * 0.46, ts * 0.1, ts * 0.22);
      ctx.lineWidth = 1;
    }

    drawWarp(ctx, px, py, ts, label, timeSec) {
      const cx = px + ts / 2;
      const cy = py + ts / 2;
      const col = label === "1" ? "#a855f7" : "#14b8a6";
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(timeSec * 2.2);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, ts * 0.34, 0, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, ts * 0.22, Math.PI, Math.PI * 2.4);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#fff";
      ctx.font = `bold ${Math.round(ts * 0.32)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx, cy + 1);
      ctx.lineWidth = 1;
    }

    drawSpikes(ctx, px, py, ts, intensity, warn = false) {
      const col = warn ? "#fbbf24" : `rgba(244, 63, 94, ${intensity})`;
      ctx.fillStyle = col;
      const pad = ts * 0.16;
      const size = (ts - pad * 2) / 2;
      for (let ry = 0; ry < 2; ry++) {
        for (let rx = 0; rx < 2; rx++) {
          const sx = px + pad + rx * size + size / 2;
          const sy = py + pad + ry * size + size / 2;
          const r = size * 0.38 * (0.35 + 0.65 * intensity);
          ctx.beginPath();
          ctx.moveTo(sx, sy - r);
          ctx.lineTo(sx + r, sy + r);
          ctx.lineTo(sx - r, sy + r);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    drawLaserEmitter(ctx, px, py, ts, gx, gy, lasers) {
      ctx.fillStyle = "#334155";
      roundRect(ctx, px + 3, py + 3, ts - 6, ts - 6, 6);
      ctx.fill();
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.arc(px + ts / 2, py + ts / 2, ts * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1;
    }

    drawDisrupter(ctx, px, py, ts, triggered, timeSec) {
      const cx = px + ts / 2;
      const cy = py + ts / 2;
      ctx.fillStyle = triggered ? "rgba(52, 211, 153, 0.25)" : "rgba(251, 191, 36, 0.25)";
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = triggered ? "#34d399" : "#fbbf24";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = `${Math.round(ts * 0.48)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(triggered ? "✓" : "⚡", cx, cy + 1);
      ctx.lineWidth = 1;
    }

    drawExit(ctx, px, py, ts, locked, timeSec) {
      const cx = px + ts / 2;
      const cy = py + ts / 2;
      if (locked) {
        ctx.fillStyle = "rgba(100, 116, 139, 0.25)";
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `${Math.round(ts * 0.42)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🔒", cx, cy + 1);
        return;
      }
      const pulse = 0.85 + 0.15 * Math.sin(timeSec * 5);
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, ts * 0.44 * pulse);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.45, "#38bdf8");
      grad.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.46, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-timeSec * 2.5);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, ts * 0.3, 0, Math.PI * 1.3);
      ctx.stroke();
      ctx.restore();
      ctx.lineWidth = 1;
    }

    drawCoin(ctx, px, py, ts, phase) {
      const cx = px + ts / 2;
      const cy = py + ts / 2 + Math.sin(phase * 3.5) * 2.2;
      const rx = Math.max(0.28, Math.abs(Math.cos(phase * 2.8))) * ts * 0.22;
      const ry = ts * 0.22;
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    drawKey(ctx, px, py, ts, color, timeSec) {
      const cx = px + ts / 2;
      const cy = py + ts / 2 + Math.sin(timeSec * 4) * 2;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(cx - ts * 0.12, cy, ts * 0.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + ts * 0.24, cy);
      ctx.lineTo(cx + ts * 0.24, cy + ts * 0.12);
      ctx.moveTo(cx + ts * 0.14, cy);
      ctx.lineTo(cx + ts * 0.14, cy + ts * 0.1);
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    drawCrate(ctx, px, py, ts) {
      const pad = 4;
      ctx.fillStyle = "#b45309";
      roundRect(ctx, px + pad, py + pad, ts - pad * 2, ts - pad * 2, 7);
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px + pad + 4, py + pad + 4);
      ctx.lineTo(px + ts - pad - 4, py + ts - pad - 4);
      ctx.moveTo(px + ts - pad - 4, py + pad + 4);
      ctx.lineTo(px + pad + 4, py + ts - pad - 4);
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    drawShieldBlock(ctx, px, py, ts) {
      const pad = 3.5;
      const grad = ctx.createLinearGradient(px, py, px + ts, py + ts);
      grad.addColorStop(0, "#e2e8f0");
      grad.addColorStop(1, "#64748b");
      ctx.fillStyle = grad;
      roundRect(ctx, px + pad, py + pad, ts - pad * 2, ts - pad * 2, 8);
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Shield emblem
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(px + ts / 2, py + ts / 2, ts * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1;
    }

    drawCircuitLinks(ctx, state, ts, timeSec) {
      ctx.save();
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.lineDashOffset = -timeSec * 18;
      // Plates -> Energy Gates
      if (state.plates.size > 0 && state.gates.size > 0) {
        ctx.strokeStyle = state.areAllPlatesPressed()
          ? "rgba(52, 211, 153, 0.35)"
          : "rgba(56, 189, 248, 0.22)";
        for (const pk of state.plates) {
          const [px1, py1] = pk.split(",").map(Number);
          for (const gk of state.gates) {
            const [gx, gy] = gk.split(",").map(Number);
            ctx.beginPath();
            ctx.moveTo((px1 + 0.5) * ts, (py1 + 0.5) * ts);
            ctx.lineTo((gx + 0.5) * ts, (gy + 0.5) * ts);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    drawLasers(ctx, state, ts, timeSec, platesOk) {
      const activeBeams = state.getActiveLaserCells(timeSec, platesOk);
      if (activeBeams.length === 0) return;

      ctx.save();
      for (const seg of activeBeams) {
        const x1 = (seg.x1 + 0.5) * ts;
        const y1 = (seg.y1 + 0.5) * ts;
        const x2 = (seg.x2 + 0.5) * ts;
        const y2 = (seg.y2 + 0.5) * ts;

        ctx.strokeStyle = "rgba(244, 63, 94, 0.45)";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = "#fff1f2";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawBoss(ctx, state, ts, timeSec) {
      const b = state.boss;
      const cx = b.cx * ts;
      const cy = b.cy * ts;
      const shields = b.maxShields - state.triggeredNodes.size;

      // Telegraphed Shockwave Ring
      if (b.waveRadius > 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(251, 113, 133, 0.85)";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx, cy, b.waveRadius * ts, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Boss Body (3x3 center)
      const pulse = 1 + 0.06 * Math.sin(timeSec * 5);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);

      const grad = ctx.createRadialGradient(0, 0, ts * 0.2, 0, 0, ts * 1.4);
      grad.addColorStop(0, shields > 0 ? "#f43f5e" : "#34d399");
      grad.addColorStop(0.6, "#581c87");
      grad.addColorStop(1, "#0f172a");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, ts * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // Rotating shield rings (1 per remaining shield!)
      for (let i = 0; i < shields; i++) {
        ctx.save();
        ctx.rotate(timeSec * (1.2 + i * 0.6) * (i % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 3;
        ctx.setLineDash([ts * 0.5, ts * 0.25]);
        ctx.beginPath();
        ctx.arc(0, 0, ts * (1.38 + i * 0.14), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Glowing Boss Eyes
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(-ts * 0.32, -ts * 0.12, ts * 0.16, 0, Math.PI * 2);
      ctx.arc(ts * 0.32, -ts * 0.12, ts * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#090d16";
      ctx.beginPath();
      ctx.arc(-ts * 0.3, -ts * 0.12, ts * 0.08, 0, Math.PI * 2);
      ctx.arc(ts * 0.34, -ts * 0.12, ts * 0.08, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawHintPath(ctx, path, ts, timeSec) {
      ctx.save();
      const alpha = 0.55 + 0.35 * Math.sin(timeSec * 6);
      ctx.strokeStyle = `rgba(251, 191, 36, ${alpha})`;
      ctx.fillStyle = `rgba(251, 191, 36, ${alpha})`;
      ctx.lineWidth = 3;
      for (let i = 0; i < path.length; i++) {
        const step = path[i];
        const cx = (step.x + 0.5) * ts;
        const cy = (step.y + 0.5) * ts;
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawMindAnchor(ctx, state, ts, timeSec) {
      const a = state.anchor;
      const ax = (a.x + 0.5) * ts;
      const ay = (a.y + 0.5) * ts;
      const px = (state.player.renderX + 0.5) * ts;
      const py = (state.player.renderY + 0.5) * ts;

      ctx.save();
      // Chrono-Calm Aura (2.2 tile radius slows sentinels!)
      ctx.fillStyle = "rgba(56, 189, 248, 0.09)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(ax, ay, ts * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Psychic Tether line from Anchor to Player
      ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
      ctx.lineWidth = 2;
      ctx.lineDashOffset = -timeSec * 36;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);

      // Holographic Mind Echo
      const bob = Math.sin(timeSec * 5) * 2.5;
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(ax, ay + bob, ts * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f0abfc";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    drawPatrol(ctx, p, ts, timeSec) {
      const cx = (p.x + 0.5) * ts;
      const cy = (p.y + 0.5) * ts;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(timeSec * 3);
      ctx.fillStyle = p.slowed ? "#38bdf8" : "#f43f5e";
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? ts * 0.36 : ts * 0.22;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(0, 0, ts * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawPlayer(ctx, state, ts, timeSec) {
      const p = state.player;
      if (state.invulnTimer > 0 && Math.floor(timeSec * 14) % 2 === 0) return;

      const cx = (p.renderX + 0.5) * ts;
      const cy = (p.renderY + 0.5) * ts + Math.sin(timeSec * 6) * 1.5;

      ctx.save();
      // Flow Streak glow aura
      if (state.flowCombo > 1) {
        ctx.fillStyle = "rgba(251, 191, 36, 0.22)";
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft shadow
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath();
      ctx.ellipse(cx, (p.renderY + 0.85) * ts, ts * 0.26, ts * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Nova body
      const grad = ctx.createRadialGradient(cx - ts * 0.1, cy - ts * 0.1, 2, cx, cy, ts * 0.36);
      grad.addColorStop(0, "#7dd3fc");
      grad.addColorStop(0.6, "#6366f1");
      grad.addColorStop(1, "#4338ca");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, ts * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Expressive Eyes looking in facing direction
      const lookX = p.dirX * ts * 0.06;
      const lookY = p.dirY * ts * 0.05;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(cx - ts * 0.1 + lookX, cy - ts * 0.04 + lookY, ts * 0.075, 0, Math.PI * 2);
      ctx.arc(cx + ts * 0.1 + lookX, cy - ts * 0.04 + lookY, ts * 0.075, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(cx - ts * 0.09 + lookX * 1.3, cy - ts * 0.04 + lookY * 1.3, ts * 0.04, 0, Math.PI * 2);
      ctx.arc(cx + ts * 0.11 + lookX * 1.3, cy - ts * 0.04 + lookY * 1.3, ts * 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawParticlesAndPopups(ctx) {
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const pop of this.popups) {
        ctx.globalAlpha = Math.min(1, pop.life / 0.35);
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#090d16";
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace("#", "");
    const n = parseInt(clean, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  MQ.Renderer = Renderer;
})(window);
