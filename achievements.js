/* ============================================================
   Mind Quest — Achievements & Bonus Rewards System
   ============================================================ */
(function (global) {
  const MQ = (global.MQ = global.MQ || {});

  const ACHIEVEMENTS = [
    {
      id: "first_step",
      icon: "🌱",
      title: "First Steps",
      desc: "Complete Level 1 to begin your Mind Quest.",
      reward: 25,
      check: (s) => !!s.completed[1]
    },
    {
      id: "tutorial_grad",
      icon: "🎓",
      title: "Meadow Explorer",
      desc: "Complete all 10 Tutorial & Vault levels (Lv 1–10).",
      reward: 60,
      check: (s) => rangeCleared(s, 1, 10)
    },
    {
      id: "crate_master",
      icon: "📦",
      title: "Puzzle Architect",
      desc: "Complete Chapter 3: Clockwork Chambers (Lv 11–15).",
      reward: 75,
      check: (s) => rangeCleared(s, 11, 15)
    },
    {
      id: "sentinel_dodger",
      icon: "🛡️",
      title: "Nimble Reflexes",
      desc: "Complete Chapter 4: Sentinel Ruins (Lv 16–20).",
      reward: 90,
      check: (s) => rangeCleared(s, 16, 20)
    },
    {
      id: "frost_walker",
      icon: "❄️",
      title: "Frost & Rift Master",
      desc: "Complete Chapter 5 (Lv 21–25).",
      reward: 100,
      check: (s) => rangeCleared(s, 21, 25)
    },
    {
      id: "chrono_sprinter",
      icon: "⏱️",
      title: "Chrono Runner",
      desc: "Beat all Timed Challenges in Chapter 7 (Lv 31–35).",
      reward: 140,
      check: (s) => rangeCleared(s, 31, 35)
    },
    {
      id: "laser_deflector",
      icon: "🔦",
      title: "Prism Tactician",
      desc: "Complete Chapter 8: Prism Citadel (Lv 36–40).",
      reward: 160,
      check: (s) => rangeCleared(s, 36, 40)
    },
    {
      id: "speed_demon",
      icon: "⚡",
      title: "Speedrunner",
      desc: "Earn 3 Stars on any level with a Speed Bonus.",
      reward: 50,
      check: (s, ctx) => !!(ctx && ctx.stars === 3 && ctx.speedBonus > 0)
    },
    {
      id: "perfectionist_15",
      icon: "⭐",
      title: "Star Collector",
      desc: "Earn at least 45 total Stars across levels.",
      reward: 100,
      check: (s) => totalStars(s) >= 45
    },
    {
      id: "coin_hoarder",
      icon: "🪙",
      title: "Treasure Hunter",
      desc: "Collect 250 total Coins.",
      reward: 120,
      check: (s) => s.totalCoins >= 250
    },
    {
      id: "untouchable",
      icon: "💖",
      title: "Flawless Victory",
      desc: "Clear any Level 20+ without losing a single Heart.",
      reward: 80,
      check: (s, ctx) => !!(ctx && ctx.levelId >= 20 && ctx.heartsLeft === 3)
    },
    {
      id: "boss_slayer",
      icon: "👑",
      title: "Mind Core Conqueror",
      desc: "Defeat the Final Boss on Level 50!",
      reward: 500,
      check: (s) => !!s.completed[50]
    }
  ];

  function rangeCleared(state, start, end) {
    for (let i = start; i <= end; i++) {
      if (!state.completed[i]) return false;
    }
    return true;
  }

  function totalStars(state) {
    return Object.values(state.completed).reduce((sum, r) => sum + (r.stars || 0), 0);
  }

  function evaluate(ctx) {
    const newlyUnlocked = [];
    for (const ach of ACHIEVEMENTS) {
      if (!MQ.storage.state.achievements.includes(ach.id)) {
        if (ach.check(MQ.storage.state, ctx)) {
          if (MQ.storage.unlockAchievement(ach.id, ach.reward)) {
            newlyUnlocked.push(ach);
          }
        }
      }
    }
    return newlyUnlocked;
  }

  MQ.achievements = {
    list: ACHIEVEMENTS,
    evaluate
  };
})(window);
