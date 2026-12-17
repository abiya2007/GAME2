/* ============================================================
   Mind Quest: The 50-Level Challenge — All 50 Levels & Chapters
   ============================================================ */
(function (global) {
  const MQ = (global.MQ = global.MQ || {});

  const CHAPTERS = [
    {
      id: 1,
      name: "Starlight Meadows",
      range: "Lv 1–5",
      difficulty: "Very Easy",
      diffClass: "diff-tutorial",
      mechanic: "Movement, Coins & Exit Portals",
      theme: { floor: "#1b294b", floorAlt: "#203057", wall: "#334b7d", wallTop: "#4d6eb3", accent: "#38bdf8", bg: "#0d152b" }
    },
    {
      id: 2,
      name: "Golden Vaults",
      range: "Lv 6–10",
      difficulty: "Very Easy",
      diffClass: "diff-tutorial",
      mechanic: "Keys & Locked Doors",
      theme: { floor: "#282247", floorAlt: "#302954", wall: "#52417d", wallTop: "#755eb0", accent: "#fbbf24", bg: "#141029" }
    },
    {
      id: 3,
      name: "Clockwork Chambers",
      range: "Lv 11–15",
      difficulty: "Easy",
      diffClass: "diff-easy",
      mechanic: "Pushable Crates & Pressure Plates",
      theme: { floor: "#1a2f38", floorAlt: "#203945", wall: "#355d6e", wallTop: "#4d859c", accent: "#34d399", bg: "#0b1a21" }
    },
    {
      id: 4,
      name: "Sentinel Ruins",
      range: "Lv 16–20",
      difficulty: "Easy",
      diffClass: "diff-easy",
      mechanic: "Spikes & Patrol Sentinels",
      theme: { floor: "#2e2030", floorAlt: "#38263a", wall: "#613e59", wallTop: "#87567c", accent: "#fb7185", bg: "#180e1a" }
    },
    {
      id: 5,
      name: "Frost & Rift Caverns",
      range: "Lv 21–25",
      difficulty: "Medium",
      diffClass: "diff-medium",
      mechanic: "Slippery Ice & Warp Portals",
      theme: { floor: "#142c47", floorAlt: "#193657", wall: "#2b5582", wallTop: "#427ab5", accent: "#7dd3fc", bg: "#081729" }
    },
    {
      id: 6,
      name: "Shattered Sanctum",
      range: "Lv 26–30",
      difficulty: "Medium",
      diffClass: "diff-medium",
      mechanic: "Cracked Floors & Phase Switches",
      theme: { floor: "#241e42", floorAlt: "#2c2452", wall: "#4f3e87", wallTop: "#7159bd", accent: "#c084fc", bg: "#120d26" }
    },
    {
      id: 7,
      name: "Chrono Factory",
      range: "Lv 31–35",
      difficulty: "Hard",
      diffClass: "diff-hard",
      mechanic: "Conveyor Belts & Countdown Timers",
      theme: { floor: "#2b2419", floorAlt: "#362d1f", wall: "#695434", wallTop: "#947649", accent: "#fb923c", bg: "#17120b" }
    },
    {
      id: 8,
      name: "Prism Citadel",
      range: "Lv 36–40",
      difficulty: "Hard",
      diffClass: "diff-hard",
      mechanic: "Laser Beams & Shield Blocks",
      theme: { floor: "#1b203d", floorAlt: "#22284d", wall: "#3e4885", wallTop: "#5c6ac2", accent: "#f472b6", bg: "#0c0f21" }
    },
    {
      id: 9,
      name: "Astral Gauntlet",
      range: "Lv 41–45",
      difficulty: "Expert",
      diffClass: "diff-expert",
      mechanic: "Expert Multi-Mechanic Trials",
      theme: { floor: "#182e2b", floorAlt: "#1e3a36", wall: "#32665f", wallTop: "#499187", accent: "#2dd4bf", bg: "#091715" }
    },
    {
      id: 10,
      name: "Obsidian Citadel & Mind Core",
      range: "Lv 46–50",
      difficulty: "Expert / Boss",
      diffClass: "diff-boss",
      mechanic: "Grand Finale & Level 50 Boss",
      theme: { floor: "#291426", floorAlt: "#331930", wall: "#632854", wallTop: "#8f3a79", accent: "#f43f5e", bg: "#140712" }
    }
  ];

  // =========================================================================
  // ALL 50 PLAYABLE LEVELS
  // =========================================================================
  const LEVELS = [
    // ---------- CHAPTER 1: STARLIGHT MEADOWS (Lv 1-5) — Very Easy Tutorials ----------
    {
      id: 1, chapter: 1, name: "First Steps", parTime: 14,
      tutorial: "Welcome! Use Arrow Keys, WASD, or the D-Pad to collect Coins and reach the Glowing Portal!",
      hint: "Head right, grab all three golden coins, and step into the swirling cyan portal.",
      map: [
        "#######",
        "#P.C.E#",
        "#.###.#",
        "#C...C#",
        "#######"
      ]
    },
    {
      id: 2, chapter: 1, name: "Winding Path", parTime: 18,
      hint: "Follow the winding corridor and loop up the middle alcove for the middle coin.",
      map: [
        "#########",
        "#P..#C..#",
        "###.#.#.#",
        "#C..C.#E#",
        "#########"
      ]
    },
    {
      id: 3, chapter: 1, name: "Four Corners", parTime: 22,
      hint: "Grab the top-left and bottom-left coins before heading to the east side.",
      map: [
        "#########",
        "#C..#..C#",
        "#.#.#.#.#",
        "#..P#E..#",
        "#.#.#.#.#",
        "#C.....C#",
        "#########"
      ]
    },
    {
      id: 4, chapter: 1, name: "Spiral Garden", parTime: 24,
      hint: "Spiral outward from the center—collect the outer coins along the edge!",
      map: [
        "#########",
        "#C.....C#",
        "#.#####.#",
        "#.#P.C#.#",
        "#.#.###.#",
        "#...C..E#",
        "#########"
      ]
    },
    {
      id: 5, chapter: 1, name: "Meadow Maze", parTime: 28,
      hint: "Take the lower passage first to sweep the bottom coins, then climb right to the exit.",
      map: [
        "###########",
        "#P.#...C..#",
        "#..#.###.##",
        "#.C#.#...C#",
        "#.##.#.##.#",
        "#C.....#E.#",
        "###########"
      ]
    },

    // ---------- CHAPTER 2: GOLDEN VAULTS (Lv 6-10) — Keys & Doors ----------
    {
      id: 6, chapter: 2, name: "The Golden Key", parTime: 18,
      tutorial: "New Mechanic: Keys & Doors! Pick up a Gold Key to unlock a Gold Door.",
      hint: "Head down to pick up the Gold Key, then unlock the Gold Door on the right.",
      map: [
        "#########",
        "#P..#..E#",
        "#.#.#D###",
        "#K..C...#",
        "#########"
      ]
    },
    {
      id: 7, chapter: 2, name: "Double Vault", parTime: 26,
      hint: "Both keys can be collected before unlocking the two doors blocking the eastern chamber.",
      map: [
        "###########",
        "#P.C#K...C#",
        "#.#.#.###.#",
        "#K..D.D..E#",
        "###.###.###",
        "#C..C.....#",
        "###########"
      ]
    },
    {
      id: 8, chapter: 2, name: "Ruby & Gold", parTime: 30,
      tutorial: "Ruby Keys unlock Ruby Doors! Match each key color to its door.",
      hint: "Grab the Gold Key top-left to unlock the center Gold Door, reach the Ruby Key, then open the Ruby Door.",
      map: [
        "###########",
        "#K.C#..k.C#",
        "#.#.#.###.#",
        "#P..D...dE#",
        "#.#.###.#.#",
        "#C..C...C.#",
        "###########"
      ]
    },
    {
      id: 9, chapter: 2, name: "Keychain Quest", parTime: 34,
      hint: "Loop clockwise around the outer ring to pick up keys in order: Gold -> Ruby -> Exit!",
      map: [
        "###########",
        "#P..D.k..C#",
        "#.###.###.#",
        "#K..#E#..d#",
        "#.#.#.#.#.#",
        "#C..C...C.#",
        "###########"
      ]
    },
    {
      id: 10, chapter: 2, name: "Treasury Finale", parTime: 38,
      hint: "Unlock the lower Gold Door first for the Ruby Key, then backtrack up to the Ruby Door.",
      map: [
        "#############",
        "#P..#C..#..E#",
        "#.#.#.#.#.#d#",
        "#K.C..D..k..#",
        "#.###.#.###.#",
        "#C....#....C#",
        "#############"
      ]
    },

    // ---------- CHAPTER 3: CLOCKWORK CHAMBERS (Lv 11-15) — Crates & Pressure Plates ----------
    {
      id: 11, chapter: 3, name: "Heavy Lifting", parTime: 22,
      tutorial: "New Mechanic: Push Crates onto glowing Pressure Plates to open Energy Gates!",
      hint: "Push the crate right onto the glowing plate so the Energy Gate opens.",
      map: [
        "#########",
        "#P.B.O.G#",
        "#...C..E#",
        "#########"
      ]
    },
    {
      id: 12, chapter: 3, name: "Two Switches", parTime: 30,
      hint: "Push the top crate straight right onto the top plate, then go around the bottom crate to push it right too.",
      map: [
        "###########",
        "#P..B..O#.#",
        "#.......G.#",
        "#..B...O#E#",
        "#.C.....C.#",
        "###########"
      ]
    },
    {
      id: 13, chapter: 3, name: "Crate & Key", parTime: 35,
      hint: "Push the crate onto the plate first to open the gate to the Gold Key, then unlock the Exit Door.",
      map: [
        "###########",
        "#P..B..O#K#",
        "#..###..G.#",
        "#C..D..E#C#",
        "###########"
      ]
    },
    {
      id: 14, chapter: 3, name: "Corner Pocket", parTime: 38,
      hint: "Don't push crates against walls! Walk behind the upper crate to nudge it down and left onto the plate.",
      map: [
        "###########",
        "#P..C.#.C.#",
        "#..B..#...#",
        "#.O...G..E#",
        "#..B..#...#",
        "#C.O..#.C.#",
        "###########"
      ]
    },
    {
      id: 15, chapter: 3, name: "Clockwork Vault", parTime: 44,
      hint: "Clear the center lane by pushing one crate up and one down onto the two plates.",
      map: [
        "#############",
        "#...O.#.C..E#",
        "#.#B..#.###d#",
        "#P....G..k..#",
        "#.#B..#...C.#",
        "#...O.#.....#",
        "#############"
      ]
    },

    // ---------- CHAPTER 4: SENTINEL RUINS (Lv 16-20) — Spikes & Patrol Sentinels ----------
    {
      id: 16, chapter: 4, name: "Spike Alley", parTime: 24,
      tutorial: "New Mechanic: Spikes & Sentinels! Avoid red spikes and wait for rhythmic spikes to retract.",
      hint: "Step carefully around static spikes and cross timed spikes when they turn dim.",
      map: [
        "###########",
        "#P.C.S.C.E#",
        "#..T...T..#",
        "#..S.C.S..#",
        "###########"
      ]
    },
    {
      id: 17, chapter: 4, name: "First Patrol", parTime: 28,
      hint: "Wait in the side alcoves as the Sentinel orb glides past, then dash for the key!",
      map: [
        "###########",
        "#P..#C#..E#",
        "#...T.T..D#",
        "#..C...C..#",
        "#.###K###.#",
        "###########"
      ],
      patrols: [
        { path: [[2,3], [8,3]], speed: 2.2 }
      ]
    },
    {
      id: 18, chapter: 4, name: "Twin Sentinels", parTime: 34,
      hint: "Use the safe center pillars for cover while timing both horizontal patrols.",
      map: [
        "###########",
        "#P...C...K#",
        "#.S.###.S.#",
        "#C.......C#",
        "#.S.###.S.#",
        "#E..D....C#",
        "###########"
      ],
      patrols: [
        { path: [[1,3], [9,3]], speed: 2.5 },
        { path: [[9,1], [3,1]], speed: 2.0 }
      ]
    },
    {
      id: 19, chapter: 4, name: "Guarded Switches", parTime: 40,
      hint: "Push the crate onto the plate between patrol sweeps, then slip through the gate.",
      map: [
        "#############",
        "#P..#...#..E#",
        "#.B...O.G...#",
        "#...#...#.C.#",
        "#C..T...T..K#",
        "######D######",
        "#....C......#",
        "#############"
      ],
      patrols: [
        { path: [[2,3], [10,3]], speed: 2.4 }
      ]
    },
    {
      id: 20, chapter: 4, name: "Ruins Gauntlet", parTime: 45,
      hint: "Grab the Gold Key from the lower corridor first, then time your run past the upper patrol.",
      map: [
        "#############",
        "#P.C..T..C.K#",
        "#.###.#.###.#",
        "#..S..#..S..#",
        "#C...D#E...C#",
        "#.T.###.###.#",
        "#.....C.....#",
        "#############"
      ],
      patrols: [
        { path: [[1,1], [11,1]], speed: 2.6 },
        { path: [[11,6], [1,6]], speed: 2.6 }
      ]
    },

    // ---------- CHAPTER 5: FROST & RIFT CAVERNS (Lv 21-25) — Ice & Warp Portals ----------
    {
      id: 21, chapter: 5, name: "Frozen Glide", parTime: 22,
      tutorial: "New Mechanic: Slippery Ice! You slide across ice until hitting a wall or normal floor.",
      hint: "Slide right onto the ice, hit the stopper wall, then slide down and right to the exit!",
      map: [
        "###########",
        "#P.IIII.C.#",
        "###IIII.###",
        "#C.IIII..E#",
        "###########"
      ]
    },
    {
      id: 22, chapter: 5, name: "Warp Pads", parTime: 26,
      tutorial: "New Mechanic: Warp Portals (1 & 2)! Step onto a numbered portal to teleport to its twin.",
      hint: "Step onto Portal 1 to warp across the wall, grab the key, unlock the door, then use Portal 2!",
      map: [
        "###########",
        "#P.C.1#2.E#",
        "#######.###",
        "#K...1#..C#",
        "#####D#####",
        "#C...2....#",
        "###########"
      ]
    },
    {
      id: 23, chapter: 5, name: "Ice Hockey", parTime: 34,
      hint: "Slide the crate across the ice—use the inner stone bumper to line it up with the plate!",
      map: [
        "###########",
        "#P.BIIIO#E#",
        "#..IIII.#G#",
        "#.CIIII.C.#",
        "#..##.#...#",
        "###########"
      ]
    },
    {
      id: 24, chapter: 5, name: "Frozen Rift", parTime: 38,
      hint: "Warp 1 drops you onto an ice lane—avoid sliding straight into the spikes!",
      map: [
        "#############",
        "#P.III1#..C.#",
        "#..IIIS#.1I.#",
        "#.CIII.#.II.#",
        "#..###.#KII2#",
        "#E.D...#2...#",
        "#############"
      ]
    },
    {
      id: 25, chapter: 5, name: "Glacier Sanctum", parTime: 44,
      hint: "Use Warp 1 to reach the northern key, then glide across the southern ice sheet to the Energy Gate.",
      map: [
        "#############",
        "#P.1#K.C#..E#",
        "###.#.#.#.D.#",
        "#C.BIIIO#.G.#",
        "#..IIII1#2.C#",
        "#..#2..C....#",
        "#############"
      ],
      patrols: [
        { path: [[5,5], [11,5]], speed: 2.2 }
      ]
    },

    // ---------- CHAPTER 6: SHATTERED SANCTUM (Lv 26-30) — Cracked Floors & Phase Switches ----------
    {
      id: 26, chapter: 6, name: "Thin Ice Glass", parTime: 24,
      tutorial: "New Mechanic: Cracked Glass (X) shatters into a Pit after you step off it once!",
      hint: "Plan a one-way sweep across the cracked tiles so you don't strand yourself.",
      map: [
        "###########",
        "#P.X.C.X.E#",
        "#.#X#.#X#.#",
        "#C.X.C.X.C#",
        "###########"
      ]
    },
    {
      id: 27, chapter: 6, name: "Phase Crystals", parTime: 28,
      tutorial: "New Mechanic: Crystal Switches (W) flip Blue Gates and Red Gates!",
      hint: "Step on the Crystal Switch to open the Blue Gate, grab the coin & key, then loop around to the exit.",
      map: [
        "###########",
        "#P.W.b.K.C#",
        "#..#.r..#.#",
        "#C...D...E#",
        "###########"
      ]
    },
    {
      id: 28, chapter: 6, name: "Fragile Bridges", parTime: 36,
      hint: "Cross the top cracked bridge to flip the switch, grab the key, then return across the bottom bridge!",
      map: [
        "###########",
        "#P.XXWXX.C#",
        "#####.###.#",
        "#K.b.C.r.E#",
        "#.#.###.#.#",
        "#C.XXXXX.D#",
        "###########"
      ]
    },
    {
      id: 29, chapter: 6, name: "Glass & Crates", parTime: 40,
      hint: "Don't break the middle glass tile before pushing the crate—use the outer path to loop around!",
      map: [
        "#############",
        "#P..B.X.O#..#",
        "#.#.#.#.#G.E#",
        "#C.W.b.r.#C.#",
        "#...X...X...#",
        "#############"
      ]
    },
    {
      id: 30, chapter: 6, name: "Sanctum Core", parTime: 46,
      hint: "Hit the first Crystal Switch, warp through 1, grab the Gold Key, and watch out for the cracked return path!",
      map: [
        "#############",
        "#P.W.b.K#1.E#",
        "#.X.#.#.#D#.#",
        "#C.X.r.C#X.X#",
        "#..#1#W.#b.C#",
        "#.....C.....#",
        "#############"
      ],
      patrols: [
        { path: [[1,5], [11,5]], speed: 2.5 }
      ]
    },

    // ---------- CHAPTER 7: CHRONO FACTORY (Lv 31-35) — Conveyors & Countdown Timers ----------
    {
      id: 31, chapter: 7, name: "Assembly Line", parTime: 18, timeLimit: 32,
      tutorial: "New Mechanic: Conveyor Belts & Countdown Timers! Ride belts and beat the clock!",
      hint: "Ride the fast conveyor belts around the loop—don't fight against the arrows!",
      map: [
        "###########",
        "#P>>>>v.C.#",
        "#.###.v...#",
        "#C..K..D.E#",
        "###########"
      ]
    },
    {
      id: 32, chapter: 7, name: "Cargo Rush", parTime: 24, timeLimit: 40,
      hint: "Push the crate onto the conveyor belt so the belt delivers it right onto the Pressure Plate!",
      map: [
        "###########",
        "#P.B>>>O#E#",
        "#..###..G.#",
        "#C.<<<..C.#",
        "###########"
      ]
    },
    {
      id: 33, chapter: 7, name: "Factory Dash", parTime: 28, timeLimit: 45,
      hint: "Time your step onto the timed spikes, ride the conveyor south, grab the key, and dash east!",
      map: [
        "#############",
        "#P.>>>v.C..E#",
        "#.#.#.v..##D#",
        "#C.T.....K..#",
        "#..^<<<<##.##",
        "#############"
      ],
      patrols: [
        { path: [[4,1], [10,1]], speed: 2.8 }
      ]
    },
    {
      id: 34, chapter: 7, name: "Sorting Belt", parTime: 32, timeLimit: 50,
      hint: "Use the Crystal Switch on the side aisle to open the Blue Gate before riding the upper belt.",
      map: [
        "#############",
        "#P.W.b>>>>vE#",
        "#.#..###..vD#",
        "#C.r.K......#",
        "#..^<<<<<<.C#",
        "#############"
      ]
    },
    {
      id: 35, chapter: 7, name: "Chrono Overdrive", parTime: 36, timeLimit: 55,
      hint: "Warp 1 shortcuts straight to the crate zone—let the conveyor feed the crate onto the plate!",
      map: [
        "#############",
        "#P.>>>1#B>O.#",
        "#.#.##.#.#G.#",
        "#C..K.<1#C.E#",
        "###.###.#D###",
        "#C..T...T..C#",
        "#############"
      ],
      patrols: [
        { path: [[2,5], [10,5]], speed: 3.0 }
      ]
    },

    // ---------- CHAPTER 8: PRISM CITADEL (Lv 36-40) — Laser Beams & Shield Blocks ----------
    {
      id: 36, chapter: 8, name: "Laser Shield", parTime: 24, timeLimit: 45,
      tutorial: "New Mechanic: Lasers & Shield Blocks (M)! Push a Silver Shield Block into a beam to block it!",
      hint: "Walk above the Silver Shield Block and push it down into the laser beam to clear the path!",
      map: [
        "###########",
        "#P....C..E#",
        "#.M.......#",
        "#L........#",
        "#..C...C..#",
        "###########"
      ],
      lasers: [
        { x: 1, y: 3, dir: "R" }
      ]
    },
    {
      id: 37, chapter: 8, name: "Crossfire", parTime: 30, timeLimit: 50,
      hint: "Block the vertical laser first with the upper Shield Block, then grab the Gold Key safely.",
      map: [
        "###########",
        "#P..#L#..E#",
        "#.M.....D.#",
        "#...#.#...#",
        "#L..M.K.C.#",
        "#.C.....C.#",
        "###########"
      ],
      lasers: [
        { x: 5, y: 1, dir: "D" },
        { x: 1, y: 4, dir: "R" }
      ]
    },
    {
      id: 38, chapter: 8, name: "Pulse Corridor", parTime: 32, timeLimit: 50,
      hint: "Pulsing lasers turn off briefly every couple of seconds—sprint between alcoves!",
      map: [
        "#############",
        "#P.C.L.C.L.E#",
        "#....#...#..#",
        "#..C...C...K#",
        "#..#...#...D#",
        "#############"
      ],
      lasers: [
        { x: 5, y: 1, dir: "D", interval: 2.6 },
        { x: 9, y: 1, dir: "D", interval: 2.6 }
      ]
    },
    {
      id: 39, chapter: 8, name: "Prism Switch", parTime: 38, timeLimit: 60,
      hint: "A Shield Block can BOTH block a laser AND hold down a Pressure Plate!",
      map: [
        "#############",
        "#P.......#..#",
        "#..M.....#.E#",
        "#L.....O.G.D#",
        "#..#W#...#..#",
        "#C.b.r.K...C#",
        "#############"
      ],
      lasers: [
        { x: 1, y: 3, dir: "R" }
      ]
    },
    {
      id: 40, chapter: 8, name: "Citadel Gatekeeper", parTime: 42, timeLimit: 65,
      hint: "Push the Shield Block down onto the Pressure Plate to block the continuous laser and open the Energy Gate!",
      map: [
        "#############",
        "#P..........#",
        "#..L.#..M...#",
        "#C...L..O.GE#",
        "#.###.###.###",
        "#K..C....D..#",
        "#############"
      ],
      lasers: [
        { x: 3, y: 2, dir: "D", interval: 2.4 },
        { x: 5, y: 3, dir: "R" }
      ],
      patrols: [
        { path: [[2,5], [10,5]], speed: 2.7 }
      ]
    },

    // ---------- CHAPTER 9: ASTRAL GAUNTLET (Lv 41-45) — Expert Combos ----------
    {
      id: 41, chapter: 9, name: "Frostburn", parTime: 36,
      tutorial: "Expert Trials Begin! Combine Ice, Lasers, Crates, and Phase Gates!",
      hint: "Slide the Shield Block across the ice row to block the vertical laser AND press the plate!",
      map: [
        "#############",
        "#P....#L#...#",
        "#..IIII.....#",
        "#..MIIIO#G.E#",
        "#..IIII##D###",
        "#C.W.b...K.C#",
        "#############"
      ],
      lasers: [
        { x: 7, y: 1, dir: "D" }
      ]
    },
    {
      id: 42, chapter: 9, name: "Shattered Belt", parTime: 40,
      hint: "Ride the top conveyor onto solid ground before crossing the cracked glass to both keys.",
      map: [
        "#############",
        "#P>>>X.KDkdE#",
        "#.##.X.#.#.##",
        "#C..X.W.b.r.#",
        "#..^<<<<..C.#",
        "#############"
      ],
      patrols: [
        { path: [[2,3], [10,3]], speed: 2.8 }
      ]
    },
    {
      id: 43, chapter: 9, name: "Twin Rifts", parTime: 44,
      hint: "Step into Warp 1 to reach the northern Shield Block, push it down onto the plate, then take Warp 2!",
      map: [
        "#############",
        "#P.1#1....#E#",
        "#.#.#...M.G.#",
        "#C..#L..O#2D#",
        "#.W.b.r.#K.2#",
        "#...C...#..C#",
        "#############"
      ],
      lasers: [
        { x: 5, y: 3, dir: "R" }
      ]
    },
    {
      id: 44, chapter: 9, name: "Sentinel Labyrinth", parTime: 48,
      hint: "Clear the western key first, toggle the Phase Gate, and watch the central cross-patrol.",
      map: [
        "#############",
        "#P..#K..#..E#",
        "#.T.#.###d#.#",
        "#C.W.b.r.k..#",
        "#.###.#.###.#",
        "#D..C...C..C#",
        "#############"
      ],
      patrols: [
        { path: [[1,3], [11,3]], speed: 3.1 },
        { path: [[2,5], [10,5]], speed: 2.9 }
      ]
    },
    {
      id: 45, chapter: 9, name: "Astral Pressure", parTime: 45, timeLimit: 70,
      hint: "Beat the clock! Flip the Crystal Switch, time the pulsing laser, ride the belt to Warp 1, and cross the glass!",
      map: [
        "#############",
        "#P.W....#1.E#",
        "#..#.#L.#D#.#",
        "#C.b...K#X.C#",
        "#..>>>>v..1.#",
        "#C.<<<.....C#",
        "#############"
      ],
      lasers: [
        { x: 6, y: 2, dir: "D", interval: 2.5 }
      ]
    },

    // ---------- CHAPTER 10: OBSIDIAN CITADEL & BOSS (Lv 46-50) ----------
    {
      id: 46, chapter: 10, name: "Obsidian Gate", parTime: 44,
      tutorial: "Final Chapter! Master-level puzzles stand between you and The Mind Core.",
      hint: "Use the ice slide to position yourself behind the Shield Block, then push it onto the plate.",
      map: [
        "#############",
        "#P.III#..M.O#",
        "#..III#.L..G#",
        "#C.IIIW.b.rE#",
        "#..#1##.#D###",
        "#K..1..C...C#",
        "#############"
      ],
      lasers: [
        { x: 8, y: 2, dir: "R" }
      ]
    },
    {
      id: 47, chapter: 10, name: "Laser Matrix", parTime: 48,
      hint: "Push the Shield Block down into the laser and onto the plate; watch the pulsing beam on the way to the exit!",
      map: [
        "#############",
        "#P....C..L.E#",
        "#..M..#..#D.#",
        "#L....O...G.#",
        "#..#..#..#K.#",
        "#C.W.b....C.#",
        "#############"
      ],
      lasers: [
        { x: 9, y: 1, dir: "D", interval: 2.4 },
        { x: 1, y: 3, dir: "R" }
      ]
    },
    {
      id: 48, chapter: 10, name: "Collapse Run", parTime: 42, timeLimit: 68,
      hint: "Don't hesitate! Ride the conveyors over cracked bridges while grabbing both keys.",
      map: [
        "#############",
        "#P>>X.KDkd.E#",
        "#.#.#.#.#.#.#",
        "#C.W.b.r..X.#",
        "#..^<<<<<..C#",
        "#############"
      ],
      patrols: [
        { path: [[2,3], [10,3]], speed: 3.1 }
      ]
    },
    {
      id: 49, chapter: 10, name: "Before the Core", parTime: 52,
      hint: "Solve the dual-crate plate room using Warp 1, block the laser with the Shield Block, and unlock the Ruby Citadel Door.",
      map: [
        "###############",
        "#P.B.O#1#..M.O#",
        "#.#..G#.#L...G#",
        "#C.W.b.r#..1.k#",
        "#.###.###.###d#",
        "#K..C...D....E#",
        "###############"
      ],
      lasers: [
        { x: 9, y: 2, dir: "R" }
      ],
      patrols: [
        { path: [[2,5], [12,5]], speed: 3.0 }
      ]
    },
    {
      id: 50, chapter: 10, name: "THE MIND CORE", parTime: 75, timeLimit: 120, isBoss: true,
      tutorial: "FINAL BOSS: Trigger all 3 glowing Shield Disrupter Cores (⚡) to shatter The Mind Core!",
      hint: "Break the 3 Disrupter Nodes: 1) Grab Gold Key & unlock West Node, 2) Cross south gate, hit Crystal Switch to open East Wing & North Node, 3) Push Shield Block onto Plate for East Node!",
      map: [
        "###############",
        "#P..C..L..M.O.#",
        "#.###.###...G.#",
        "#K..D.Q#..Q.#Q#",
        "#.###.###.#.###",
        "#..C..AAA..C..#",
        "#L....AAA....L#",
        "#.....AAA..b..#",
        "#.r.###.###.###",
        "#C....CWEC...C#",
        "###############"
      ],
      lasers: [
        { x: 7, y: 1, dir: "D" },
        { x: 1, y: 6, dir: "R", interval: 2.8 },
        { x: 13, y: 6, dir: "L", interval: 2.8 }
      ],
      patrols: [
        { path: [[1,5], [4,5], [4,7], [1,7]], speed: 2.4 },
        { path: [[13,5], [10,5], [10,7], [13,7]], speed: 2.4 }
      ]
    }
  ];

  MQ.CHAPTERS = CHAPTERS;
  MQ.LEVELS = LEVELS;
  MQ.getChapter = function (id) {
    return CHAPTERS.find((c) => c.id === id) || CHAPTERS[0];
  };
  MQ.getLevel = function (id) {
    return LEVELS.find((l) => l.id === id) || LEVELS[0];
  };
})(window);
