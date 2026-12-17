/* ============================================================
   Mind Quest — Persistent Save Storage (localStorage)
   ============================================================ */
(function (global) {
  const MQ = (global.MQ = global.MQ || {});
  const SAVE_KEY = "mind_quest_50_save_v1";

  function defaultState() {
    return {
      unlockedUpTo: 1, // 1..50
      completed: {},   // { [levelId]: { stars: 1..3, bestScore: number, bestTime: number } }
      totalCoins: 0,
      totalScore: 0,
      bonusCoins: 0,
      achievements: [], // array of achievement IDs
      hintsUsed: 0,
      settings: {
        music: true,
        sfx: true,
        dpad: "auto",
        particles: true
      }
    };
  }

  class StorageManager {
    constructor() {
      this.state = this.load();
    }

    load() {
      try {
        const raw = global.localStorage.getItem(SAVE_KEY);
        if (!raw) return defaultState();
        const parsed = JSON.parse(raw);
        const def = defaultState();
        return {
          ...def,
          ...parsed,
          settings: { ...def.settings, ...(parsed.settings || {}) },
          completed: parsed.completed || {},
          achievements: Array.isArray(parsed.achievements) ? parsed.achievements : []
        };
      } catch (e) {
        return defaultState();
      }
    }

    save() {
      try {
        global.localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      } catch (e) {
        // Ignore storage quota / privacy mode errors gracefully
      }
    }

    reset() {
      const currentSettings = { ...this.state.settings };
      this.state = defaultState();
      this.state.settings = currentSettings;
      this.save();
    }

    isLevelUnlocked(levelId) {
      return levelId <= this.state.unlockedUpTo;
    }

    getLevelRecord(levelId) {
      return this.state.completed[levelId] || null;
    }

    recordLevelWin(levelId, stars, score, timeSec, coinsEarned) {
      const prev = this.state.completed[levelId];
      let scoreDelta = score;
      let coinsDelta = coinsEarned;

      if (prev) {
        scoreDelta = Math.max(0, score - prev.bestScore);
        // Grant full coins on first clear, or small replay bonus
        coinsDelta = Math.max(1, Math.floor(coinsEarned * 0.25));
        this.state.completed[levelId] = {
          stars: Math.max(prev.stars, stars),
          bestScore: Math.max(prev.bestScore, score),
          bestTime: Math.min(prev.bestTime, timeSec)
        };
      } else {
        this.state.completed[levelId] = {
          stars,
          bestScore: score,
          bestTime: timeSec
        };
      }

      this.state.totalScore += scoreDelta;
      this.state.totalCoins += coinsDelta;

      let newlyUnlocked = null;
      if (levelId >= this.state.unlockedUpTo && levelId < 50) {
        this.state.unlockedUpTo = levelId + 1;
        newlyUnlocked = levelId + 1;
      }

      this.save();
      return { newlyUnlocked, isFirstClear: !prev };
    }

    getCompletedCount() {
      return Object.keys(this.state.completed).length;
    }

    getTotalStars() {
      return Object.values(this.state.completed).reduce((sum, rec) => sum + (rec.stars || 0), 0);
    }

    unlockAchievement(achId, rewardCoins) {
      if (this.state.achievements.includes(achId)) return false;
      this.state.achievements.push(achId);
      this.state.totalCoins += rewardCoins;
      this.state.bonusCoins += rewardCoins;
      this.save();
      return true;
    }
  }

  MQ.storage = new StorageManager();
})(window);
