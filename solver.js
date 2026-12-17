/* ============================================================
   Mind Quest — Dynamic In-Game Hint Pathfinder
   ============================================================ */
(function (global) {
  const MQ = (global.MQ = global.MQ || {});

  const DIRS = [
    { name: "R", dx: 1, dy: 0 },
    { name: "L", dx: -1, dy: 0 },
    { name: "D", dx: 0, dy: 1 },
    { name: "U", dx: 0, dy: -1 }
  ];

  /**
   * Computes a short visual hint path (array of {x, y}) from the current live state
   * toward either the Exit Portal, an uncollected Key, or an unactivated Disrupter Node.
   */
  function findHintPath(state, maxVisited = 6500) {
    const h = state.height;
    const w = state.width;

    function keyOf(s) {
      const cr = Array.from(s.crates.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([k, v]) => k + v)
        .join(";");
      const op = Array.from(s.openedDoors).sort().join(";");
      const br = Array.from(s.brokenGlass).sort().join(";");
      const pk = Array.from(s.pickedItems).sort().join(";");
      const tq = Array.from(s.triggeredNodes).sort().join(";");
      return `${s.px},${s.py}|${s.goldKeys},${s.rubyKeys}|${s.phaseFlipped ? 1 : 0}|${cr}|${op}|${br}|${pk}|${tq}`;
    }

    function platesPressed(crates) {
      if (state.plates.size === 0) return true;
      for (const pKey of state.plates) {
        if (!crates.has(pKey)) return false;
      }
      return true;
    }

    function isSolidPlayer(x, y, s, platesOk) {
      if (x < 0 || x >= w || y < 0 || y >= h) return true;
      const k = `${x},${y}`;
      const ch = state.baseGrid[y][x];
      if (ch === "#" || ch === "L" || ch === "A" || ch === "H") return true;
      if (s.brokenGlass.has(k)) return true;
      if (ch === "G" && !platesOk) return true;
      if (ch === "b" && !s.phaseFlipped) return true;
      if (ch === "r" && s.phaseFlipped) return true;
      if (ch === "D" && !s.openedDoors.has(k)) return s.goldKeys <= 0;
      if (ch === "d" && !s.openedDoors.has(k)) return s.rubyKeys <= 0;
      return false;
    }

    function isSolidCrate(x, y, s, crates, platesOk) {
      if (x < 0 || x >= w || y < 0 || y >= h) return true;
      const k = `${x},${y}`;
      const ch = state.baseGrid[y][x];
      if ("#LAESTHW12Q".includes(ch)) return true;
      if (s.brokenGlass.has(k)) return true;
      if (crates.has(k)) return true;
      if (ch === "G" && !platesOk) return true;
      if (ch === "b" && !s.phaseFlipped) return true;
      if (ch === "r" && s.phaseFlipped) return true;
      if ((ch === "D" || ch === "d") && !s.openedDoors.has(k)) return true;
      return false;
    }

    function isContinuousLaserHit(x, y, s, crates, platesOk) {
      for (const l of state.lasers) {
        if (l.interval) continue; // pulsing lasers are passable with timing
        const d = DIRS.find((dd) => dd.name === l.dir);
        let cx = l.x + d.dx;
        let cy = l.y + d.dy;
        while (cx >= 0 && cx < w && cy >= 0 && cy < h) {
          const k = `${cx},${cy}`;
          const ch = state.baseGrid[cy][cx];
          if (ch === "#" || ch === "L" || ch === "A") break;
          if (crates.get(k) === "M") break;
          if (ch === "G" && !platesOk) break;
          if (ch === "b" && !s.phaseFlipped) break;
          if (ch === "r" && s.phaseFlipped) break;
          if ((ch === "D" || ch === "d") && !s.openedDoors.has(k)) break;
          if (cx === x && cy === y) return true;
          cx += d.dx;
          cy += d.dy;
        }
      }
      return false;
    }

    const startSnap = {
      px: state.player.x,
      py: state.player.y,
      goldKeys: state.goldKeys,
      rubyKeys: state.rubyKeys,
      phaseFlipped: state.phaseFlipped,
      crates: new Map(state.crates),
      openedDoors: new Set(state.openedDoors),
      brokenGlass: new Set(state.brokenGlass),
      pickedItems: new Set(state.pickedItems),
      triggeredNodes: new Set(state.triggeredNodes)
    };

    const queue = [{ snap: startSnap, path: [] }];
    const visited = new Set([keyOf(startSnap)]);
    let bestPartialPath = null;

    while (queue.length > 0 && visited.size < maxVisited) {
      const { snap, path } = queue.shift();
      const pKey = `${snap.px},${snap.py}`;
      const chHere = state.baseGrid[snap.py][snap.px];

      const bossClear =
        state.disrupters.size === 0 || snap.triggeredNodes.size === state.disrupters.size;

      if (chHere === "E" && bossClear) {
        return path.slice(0, 10);
      }

      if (!bestPartialPath && (snap.pickedItems.size > startSnap.pickedItems.size || snap.triggeredNodes.size > startSnap.triggeredNodes.size)) {
        bestPartialPath = path;
      }

      for (const d of DIRS) {
        const nx = snap.px + d.dx;
        const ny = snap.py + d.dy;
        const pOk = platesPressed(snap.crates);
        if (isSolidPlayer(nx, ny, snap, pOk)) continue;

        const nextCrates = new Map(snap.crates);
        const nextOpened = new Set(snap.openedDoors);
        const nextBroken = new Set(snap.brokenGlass);
        const nextPicked = new Set(snap.pickedItems);
        const nextNodes = new Set(snap.triggeredNodes);
        let nextGold = snap.goldKeys;
        let nextRuby = snap.rubyKeys;
        let nextPhase = snap.phaseFlipped;

        if (state.baseGrid[snap.py][snap.px] === "X") {
          nextBroken.add(`${snap.px},${snap.py}`);
        }

        const nKey = `${nx},${ny}`;
        if (nextCrates.has(nKey)) {
          const kind = nextCrates.get(nKey);
          let cx = nx + d.dx;
          let cy = ny + d.dy;
          if (isSolidCrate(cx, cy, snap, nextCrates, pOk)) continue;
          nextCrates.delete(nKey);
          for (let step = 0; step < 15; step++) {
            const cCh = state.baseGrid[cy][cx];
            const cPlatesOk = platesPressed(nextCrates);
            if (cCh === "I") {
              if (!isSolidCrate(cx + d.dx, cy + d.dy, snap, nextCrates, cPlatesOk)) {
                cx += d.dx;
                cy += d.dy;
                continue;
              }
            } else if ("^v<>".includes(cCh)) {
              const cd = DIRS.find((dd) =>
                (cCh === "^" && dd.name === "U") ||
                (cCh === "v" && dd.name === "D") ||
                (cCh === "<" && dd.name === "L") ||
                (cCh === ">" && dd.name === "R")
              );
              if (cd && !isSolidCrate(cx + cd.dx, cy + cd.dy, snap, nextCrates, cPlatesOk)) {
                cx += cd.dx;
                cy += cd.dy;
                continue;
              }
            }
            break;
          }
          nextCrates.set(`${cx},${cy}`, kind);
        }

        const nCh = state.baseGrid[ny][nx];
        if (nCh === "D" && !nextOpened.has(nKey)) {
          nextGold--;
          nextOpened.add(nKey);
        } else if (nCh === "d" && !nextOpened.has(nKey)) {
          nextRuby--;
          nextOpened.add(nKey);
        }

        let curX = nx;
        let curY = ny;
        let dead = false;
        const tempSnap = {
          goldKeys: nextGold,
          rubyKeys: nextRuby,
          phaseFlipped: nextPhase,
          openedDoors: nextOpened,
          brokenGlass: nextBroken
        };

        for (let slide = 0; slide < 25; slide++) {
          const cKey = `${curX},${curY}`;
          const cCh = state.baseGrid[curY][curX];
          const origCh = state.origGrid[curY][curX];
          if (!nextPicked.has(cKey)) {
            if (origCh === "C") nextPicked.add(cKey);
            else if (origCh === "K") { nextPicked.add(cKey); nextGold++; }
            else if (origCh === "k") { nextPicked.add(cKey); nextRuby++; }
          }
          if (origCh === "Q") nextNodes.add(cKey);
          if (origCh === "W") nextPhase = !nextPhase;

          tempSnap.goldKeys = nextGold;
          tempSnap.rubyKeys = nextRuby;
          tempSnap.phaseFlipped = nextPhase;

          const nowPlatesOk = platesPressed(nextCrates);
          if (cCh === "S" || cCh === "H" || nextBroken.has(cKey) || isContinuousLaserHit(curX, curY, tempSnap, nextCrates, nowPlatesOk)) {
            dead = true;
            break;
          }

          if (cCh === "1" || cCh === "2") {
            const pair = state.warps[cCh];
            if (pair && pair.length === 2) {
              const other = pair[0].x === curX && pair[0].y === curY ? pair[1] : pair[0];
              curX = other.x;
              curY = other.y;
              const tCh = state.baseGrid[curY][curX];
              if (tCh !== "I" && !"^v<>".includes(tCh)) break;
              continue;
            }
          }

          if (cCh === "I") {
            const sx = curX + d.dx;
            const sy = curY + d.dy;
            if (!isSolidPlayer(sx, sy, tempSnap, nowPlatesOk) && !nextCrates.has(`${sx},${sy}`)) {
              curX = sx;
              curY = sy;
              const sKey = `${curX},${curY}`;
              const sCh = state.baseGrid[curY][curX];
              if (sCh === "D" && !nextOpened.has(sKey)) { nextGold--; nextOpened.add(sKey); }
              if (sCh === "d" && !nextOpened.has(sKey)) { nextRuby--; nextOpened.add(sKey); }
              continue;
            }
            break;
          }

          if ("^v<>".includes(cCh)) {
            const cd = DIRS.find((dd) =>
              (cCh === "^" && dd.name === "U") ||
              (cCh === "v" && dd.name === "D") ||
              (cCh === "<" && dd.name === "L") ||
              (cCh === ">" && dd.name === "R")
            );
            const sx = curX + cd.dx;
            const sy = curY + cd.dy;
            if (!isSolidPlayer(sx, sy, tempSnap, nowPlatesOk) && !nextCrates.has(`${sx},${sy}`)) {
              curX = sx;
              curY = sy;
              const sKey = `${curX},${curY}`;
              const sCh = state.baseGrid[curY][curX];
              if (sCh === "D" && !nextOpened.has(sKey)) { nextGold--; nextOpened.add(sKey); }
              if (sCh === "d" && !nextOpened.has(sKey)) { nextRuby--; nextOpened.add(sKey); }
              continue;
            }
            break;
          }
          break;
        }

        if (dead) continue;

        const nextSnap = {
          px: curX,
          py: curY,
          goldKeys: nextGold,
          rubyKeys: nextRuby,
          phaseFlipped: nextPhase,
          crates: nextCrates,
          openedDoors: nextOpened,
          brokenGlass: nextBroken,
          pickedItems: nextPicked,
          triggeredNodes: nextNodes
        };

        const k = keyOf(nextSnap);
        if (!visited.has(k)) {
          visited.add(k);
          queue.push({ snap: nextSnap, path: path.concat([{ x: curX, y: curY }]) });
        }
      }
    }

    return bestPartialPath ? bestPartialPath.slice(0, 10) : [];
  }

  MQ.solver = { findHintPath };
})(window);
