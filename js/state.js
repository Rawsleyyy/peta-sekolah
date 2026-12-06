/**
 * Manajemen state terpusat dan sinkronisasi localStorage untuk "Peta Sinyal Sekolah".
 */

export const STATE_KEY = "peta_sinyal_state_v1";
export const LEADERBOARD_KEY = "peta_sinyal_leaderboard_v1";
export const MAX_LEADERBOARD_ENTRIES = 20;

function generateSessionId() {
  return `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createInitialState() {
  return {
    sessionId: generateSessionId(),
    profile: {
      nickname: "",
      mode: "individu", // "individu" | "kelompok"
      role: "semua" // "semua" | "pengamat" | "pencatat" | "penyimpul"
    },
    navigation: {
      currentScreen: "screen-home",
      previousScreen: "screen-home",
      activeLevel: 1,
      activeAreaId: null
    },
    progress: {
      guideAccepted: false,
      unlockedLevel: 1,
      points: 0,
      badges: [],
      firstTryAreas: [],
      firstTryCorrectCount: 0,
      levels: {
        1: { completedAreas: {}, areaSteps: {} },
        2: { completedAreas: {}, areaSteps: {} },
        3: { completedAreas: {}, areaSteps: {} }
      },
      reflection: { text: "", conclusionId: null, done: false },
      quiz: { answers: {}, score: null, done: false }
    },
    settings: {
      showLeaderboard: true,
      soundEnabled: false
    }
  };
}

function mergeStateWithDefaults(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== "object") {
    return base;
  }

  const merged = {
    ...base,
    sessionId: typeof raw.sessionId === "string" && raw.sessionId ? raw.sessionId : base.sessionId,
    profile: {
      ...base.profile,
      ...(raw.profile && typeof raw.profile === "object" ? raw.profile : {})
    },
    navigation: {
      ...base.navigation,
      ...(raw.navigation && typeof raw.navigation === "object" ? raw.navigation : {})
    },
    progress: {
      ...base.progress,
      ...(raw.progress && typeof raw.progress === "object" ? raw.progress : {}),
      levels: {
        1: {
          completedAreas: { ...(raw.progress?.levels?.[1]?.completedAreas || {}) },
          areaSteps: { ...(raw.progress?.levels?.[1]?.areaSteps || {}) }
        },
        2: {
          completedAreas: { ...(raw.progress?.levels?.[2]?.completedAreas || {}) },
          areaSteps: { ...(raw.progress?.levels?.[2]?.areaSteps || {}) }
        },
        3: {
          completedAreas: { ...(raw.progress?.levels?.[3]?.completedAreas || {}) },
          areaSteps: { ...(raw.progress?.levels?.[3]?.areaSteps || {}) }
        }
      },
      reflection: {
        ...base.progress.reflection,
        ...(raw.progress?.reflection && typeof raw.progress.reflection === "object" ? raw.progress.reflection : {})
      },
      quiz: {
        ...base.progress.quiz,
        ...(raw.progress?.quiz && typeof raw.progress.quiz === "object" ? raw.progress.quiz : {})
      }
    },
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === "object" ? raw.settings : {})
    }
  };

  if (!Array.isArray(merged.progress.badges)) {
    merged.progress.badges = [];
  }
  if (!Array.isArray(merged.progress.firstTryAreas)) {
    merged.progress.firstTryAreas = [];
  }
  merged.progress.firstTryCorrectCount = Math.max(
    Number(merged.progress.firstTryCorrectCount) || 0,
    merged.progress.firstTryAreas.length
  );

  return merged;
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) {
      return createInitialState();
    }
    return mergeStateWithDefaults(JSON.parse(raw));
  } catch {
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan jika penyimpanan lokal penuh atau dibatasi peramban
  }
}

export function resetSessionState(preserveSettings = null) {
  const fresh = createInitialState();
  if (preserveSettings && typeof preserveSettings === "object") {
    fresh.settings = { ...fresh.settings, ...preserveSettings };
  }
  try {
    window.localStorage.removeItem(STATE_KEY);
  } catch {
    // Abaikan jika akses localStorage terbatas
  }
  return fresh;
}

export function hasSavedProgress(state) {
  if (!state || !state.progress) return false;
  const p = state.progress;
  const hasCompleted =
    Object.keys(p.levels[1].completedAreas).length > 0 ||
    Object.keys(p.levels[2].completedAreas).length > 0 ||
    Object.keys(p.levels[3].completedAreas).length > 0;
  return Boolean(
    (state.profile.nickname && state.profile.nickname.trim()) ||
      p.guideAccepted ||
      p.points > 0 ||
      hasCompleted ||
      p.reflection.done ||
      p.quiz.done
  );
}

export function getAreaStep(state, level, areaId) {
  const lvl = state.progress.levels[level];
  if (!lvl.areaSteps) {
    lvl.areaSteps = {};
  }
  if (!lvl.areaSteps[areaId]) {
    lvl.areaSteps[areaId] = {
      predicted: null,
      predictionAwarded: false,
      l1Answered: false,
      l1Selected: null,
      l1Correct: false,
      catAttempts: 0,
      catResolved: false,
      catCorrect: false,
      catLastChoice: null,
      catPointsAwarded: 0,
      bizSubmitted: false,
      bizDecision: null,
      bizReasonId: null,
      bizPointsAwarded: 0
    };
  }
  return lvl.areaSteps[areaId];
}

export function loadLeaderboard() {
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(entry) {
  try {
    const list = loadLeaderboard();
    const existingIndex = entry.sessionId
      ? list.findIndex((item) => item.sessionId === entry.sessionId)
      : -1;

    if (existingIndex >= 0) {
      list[existingIndex] = entry;
    } else {
      list.push(entry);
    }

    list.sort((a, b) => {
      if ((b.points || 0) !== (a.points || 0)) {
        return (b.points || 0) - (a.points || 0);
      }
      return (b.quizScore || 0) - (a.quizScore || 0);
    });

    const trimmed = list.slice(0, MAX_LEADERBOARD_ENTRIES);
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(trimmed));
    return trimmed;
  } catch {
    return [];
  }
}

export function clearLeaderboard() {
  try {
    window.localStorage.removeItem(LEADERBOARD_KEY);
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
}
