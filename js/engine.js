/**
 * Logika gamifikasi murni: scoring, unlock level, scaffolding 3 percobaan,
 * evaluasi lencana, gelar konsultan, ringkasan ekspor, dan efek suara Web Audio opsional.
 */

import {
  AREAS_DATA,
  BADGES_DATA,
  CATEGORY_RULES,
  CONSULTANT_TITLES,
  QUIZ_DATA,
  ROLES_META
} from "./data.js";
import { getAreaStep } from "./state.js";

export function getAreaById(areaId) {
  return AREAS_DATA.find((area) => area.id === areaId) || null;
}

export function formatNumberId(value) {
  if (typeof value !== "number") return String(value ?? "");
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(".", ",");
}

export function getConsultantTitle(points) {
  const safePoints = Math.max(0, Number(points) || 0);
  const index = CONSULTANT_TITLES.findIndex(
    (tier) => safePoints >= tier.min && safePoints <= tier.max
  );
  const currentTier = index >= 0 ? CONSULTANT_TITLES[index] : CONSULTANT_TITLES[0];
  const nextTier = index >= 0 && index + 1 < CONSULTANT_TITLES.length ? CONSULTANT_TITLES[index + 1] : null;

  let progressPercent = 100;
  if (nextTier) {
    const span = nextTier.min - currentTier.min;
    progressPercent = span > 0 ? Math.min(100, Math.round(((safePoints - currentTier.min) / span) * 100)) : 100;
  }

  return {
    title: currentTier.title,
    nextTitle: nextTier ? nextTier.title : null,
    pointsToNext: nextTier ? Math.max(0, nextTier.min - safePoints) : 0,
    progressPercent
  };
}

export function getLevelCompletionCount(state, level) {
  const completed = state?.progress?.levels?.[level]?.completedAreas || {};
  return AREAS_DATA.filter((area) => Boolean(completed[area.id])).length;
}

export function isLevelCompleted(state, level) {
  return getLevelCompletionCount(state, level) >= AREAS_DATA.length;
}

export function evaluateBadges(state) {
  const p = state.progress;
  const earned = new Set(Array.isArray(p.badges) ? p.badges : []);

  if (isLevelCompleted(state, 1)) earned.add("pengamat-teliti");
  if (isLevelCompleted(state, 2)) earned.add("penakluk-sinyal");
  if (isLevelCompleted(state, 3)) earned.add("konsultan-bisnis");
  if ((p.firstTryCorrectCount || 0) >= 4) earned.add("akurasi-tinggi");
  if (p.reflection?.done && typeof p.quiz?.score === "number" && p.quiz.score >= 80) {
    earned.add("tuntas-evaluasi");
  }

  p.badges = BADGES_DATA.map((b) => b.id).filter((id) => earned.has(id));
  return p.badges;
}

export function submitPrediction(state, level, areaId, predictedCategory) {
  const area = getAreaById(areaId);
  if (!area || !CATEGORY_RULES[predictedCategory]) {
    return { awardedPoints: 0, alreadyAwarded: false };
  }

  const step = getAreaStep(state, level, areaId);
  let awardedPoints = 0;
  const alreadyAwarded = Boolean(step.predictionAwarded);

  if (!step.predictionAwarded) {
    step.predicted = predictedCategory;
    step.predictionAwarded = true;
    awardedPoints = 5;
    state.progress.points += awardedPoints;
  }

  return { awardedPoints, alreadyAwarded, predicted: step.predicted };
}

export function submitLevel1Answer(state, areaId, selectedIndex) {
  const area = getAreaById(areaId);
  if (!area) return null;

  const step = getAreaStep(state, 1, areaId);
  const q = area.level1Question;

  if (step.l1Answered) {
    return {
      alreadyAnswered: true,
      isCorrect: step.l1Correct,
      awardedPoints: 0,
      correctIndex: q.answerIndex,
      explanation: q.explanation
    };
  }

  const isCorrect = selectedIndex === q.answerIndex;
  const awardedPoints = isCorrect ? 15 : 0;

  step.l1Answered = true;
  step.l1Selected = selectedIndex;
  step.l1Correct = isCorrect;

  if (awardedPoints > 0) {
    state.progress.points += awardedPoints;
  }

  state.progress.levels[1].completedAreas[areaId] = {
    category: area.correctCategory,
    correct: isCorrect,
    completedAt: Date.now()
  };

  if (isLevelCompleted(state, 1)) {
    state.progress.unlockedLevel = Math.max(state.progress.unlockedLevel, 2);
  }

  evaluateBadges(state);

  return {
    alreadyAnswered: false,
    isCorrect,
    awardedPoints,
    correctIndex: q.answerIndex,
    explanation: q.explanation
  };
}

export function submitCategorization(state, level, areaId, chosenCategory) {
  const area = getAreaById(areaId);
  if (!area || !CATEGORY_RULES[chosenCategory]) return null;

  const step = getAreaStep(state, level, areaId);
  if (step.catResolved) {
    return {
      alreadyResolved: true,
      isCorrect: step.catCorrect,
      resolved: true,
      attempts: step.catAttempts,
      awardedPoints: 0,
      hintLevel: step.catCorrect ? 0 : 3,
      message: area.categoryExplanation,
      correctCategory: area.correctCategory
    };
  }

  step.catAttempts += 1;
  step.catLastChoice = chosenCategory;
  const isCorrect = chosenCategory === area.correctCategory;
  const ruleLabel = CATEGORY_RULES[area.correctCategory].label;

  if (isCorrect) {
    const attemptPoints = step.catAttempts === 1 ? 20 : step.catAttempts === 2 ? 10 : 5;
    step.catResolved = true;
    step.catCorrect = true;
    step.catPointsAwarded = attemptPoints;
    state.progress.points += attemptPoints;

    if (step.catAttempts === 1 && level === 2) {
      if (!state.progress.firstTryAreas.includes(areaId)) {
        state.progress.firstTryAreas.push(areaId);
      }
      state.progress.firstTryCorrectCount = state.progress.firstTryAreas.length;
    }

    if (level === 2) {
      state.progress.levels[2].completedAreas[areaId] = {
        category: area.correctCategory,
        attempts: step.catAttempts,
        points: attemptPoints
      };
      if (isLevelCompleted(state, 2)) {
        state.progress.unlockedLevel = Math.max(state.progress.unlockedLevel, 3);
      }
    }

    evaluateBadges(state);

    return {
      alreadyResolved: false,
      isCorrect: true,
      resolved: true,
      attempts: step.catAttempts,
      awardedPoints: attemptPoints,
      hintLevel: 0,
      message: `Tepat! ${area.name} termasuk kategori ${ruleLabel}. ${area.categoryExplanation}`,
      correctCategory: area.correctCategory
    };
  }

  if (step.catAttempts === 1) {
    return {
      alreadyResolved: false,
      isCorrect: false,
      resolved: false,
      attempts: 1,
      awardedPoints: 0,
      hintLevel: 1,
      message:
        "Coba perhatikan lagi angka kecepatan Unduh (Download) dan Ping pada kartu data di atas.",
      correctCategory: area.correctCategory
    };
  }

  if (step.catAttempts === 2) {
    return {
      alreadyResolved: false,
      isCorrect: false,
      resolved: false,
      attempts: 2,
      awardedPoints: 0,
      hintLevel: 2,
      message: `Bandingkan angka Unduh (${formatNumberId(area.speedtest.download)} Mbps) dan Ping (${area.speedtest.ping} ms) dengan tabel batas kategori: Kuat, Sedang, dan Lemah.`,
      correctCategory: area.correctCategory
    };
  }

  // Percobaan ke-3 gagal -> buka pembahasan lengkap & tombol lanjut tanpa buntu
  step.catResolved = true;
  step.catCorrect = false;
  step.catPointsAwarded = 0;

  if (level === 2) {
    state.progress.levels[2].completedAreas[areaId] = {
      category: area.correctCategory,
      attempts: step.catAttempts,
      points: 0
    };
    if (isLevelCompleted(state, 2)) {
      state.progress.unlockedLevel = Math.max(state.progress.unlockedLevel, 3);
    }
  }

  evaluateBadges(state);

  return {
    alreadyResolved: false,
    isCorrect: false,
    resolved: true,
    attempts: 3,
    awardedPoints: 0,
    hintLevel: 3,
    message: `Kesempatan percobaan habis. Jawaban yang benar adalah kategori ${ruleLabel}. ${area.categoryExplanation}`,
    correctCategory: area.correctCategory
  };
}

export function buildBusinessComparison(area) {
  const { speedtest, businessScenario } = area;
  return [
    {
      label: "Kecepatan Unduh",
      actual: `${formatNumberId(speedtest.download)} Mbps`,
      required: `≥ ${formatNumberId(businessScenario.minDownload)} Mbps`,
      meets: speedtest.download >= businessScenario.minDownload
    },
    {
      label: "Kecepatan Unggah",
      actual: `${formatNumberId(speedtest.upload)} Mbps`,
      required: `≥ ${formatNumberId(businessScenario.minUpload)} Mbps`,
      meets: speedtest.upload >= businessScenario.minUpload
    },
    {
      label: "Ping / Latency",
      actual: `${speedtest.ping} ms`,
      required: `< ${businessScenario.maxPing} ms`,
      meets: speedtest.ping < businessScenario.maxPing
    }
  ];
}

export function submitBusinessChallenge(state, areaId, isFeasibleChoice, reasonId) {
  const area = getAreaById(areaId);
  if (!area) return null;

  const step = getAreaStep(state, 3, areaId);
  const scenario = area.businessScenario;
  const correctReason = scenario.reasons.find((r) => r.isCorrect);
  const comparison = buildBusinessComparison(area);

  if (step.bizSubmitted) {
    const prevDecisionCorrect = step.bizDecision === scenario.isFeasible;
    const prevReasonCorrect = Boolean(correctReason && step.bizReasonId === correctReason.id);
    return {
      alreadySubmitted: true,
      decisionCorrect: prevDecisionCorrect,
      reasonCorrect: prevReasonCorrect,
      awardedPoints: 0,
      isFeasible: scenario.isFeasible,
      correctReasonText: correctReason ? correctReason.text : "",
      comparison
    };
  }

  const decisionCorrect = Boolean(isFeasibleChoice) === Boolean(scenario.isFeasible);
  const reasonCorrect = Boolean(correctReason && reasonId === correctReason.id);

  let awardedPoints = 0;
  if (decisionCorrect && reasonCorrect) {
    awardedPoints = 30;
  } else if (decisionCorrect) {
    awardedPoints = 10;
  }

  step.bizSubmitted = true;
  step.bizDecision = Boolean(isFeasibleChoice);
  step.bizReasonId = reasonId;
  step.bizPointsAwarded = awardedPoints;

  if (awardedPoints > 0) {
    state.progress.points += awardedPoints;
  }

  state.progress.levels[3].completedAreas[areaId] = {
    category: area.correctCategory,
    decision: step.bizDecision,
    points: awardedPoints
  };

  evaluateBadges(state);

  return {
    alreadySubmitted: false,
    decisionCorrect,
    reasonCorrect,
    awardedPoints,
    isFeasible: scenario.isFeasible,
    correctReasonText: correctReason ? correctReason.text : "",
    comparison
  };
}

export function submitReflection(state, text, conclusionId) {
  const cleanText = String(text || "").trim();
  if (cleanText.length < 15 || !conclusionId) {
    return { valid: false, awardedPoints: 0 };
  }

  const alreadyDone = Boolean(state.progress.reflection.done);
  state.progress.reflection.text = cleanText;
  state.progress.reflection.conclusionId = conclusionId;
  state.progress.reflection.done = true;

  let awardedPoints = 0;
  if (!alreadyDone) {
    awardedPoints = 10;
    state.progress.points += awardedPoints;
  }

  evaluateBadges(state);

  return { valid: true, awardedPoints, alreadyDone };
}

export function submitQuiz(state, answersMap) {
  const alreadyDone = Boolean(state.progress.quiz.done);
  let correctCount = 0;
  const breakdown = QUIZ_DATA.map((item) => {
    const selected = Number(answersMap[item.id]);
    const isCorrect = selected === item.answerIndex;
    if (isCorrect) correctCount += 1;
    return {
      id: item.id,
      tp: item.tp,
      selected,
      answerIndex: item.answerIndex,
      isCorrect,
      explanation: item.explanation
    };
  });

  const score = Math.round((correctCount / QUIZ_DATA.length) * 100);
  const quizPoints = correctCount * 10;

  state.progress.quiz.answers = { ...answersMap };
  state.progress.quiz.score = score;
  state.progress.quiz.done = true;

  let awardedPoints = 0;
  if (!alreadyDone) {
    awardedPoints = quizPoints;
    state.progress.points += awardedPoints;
  }

  evaluateBadges(state);

  return {
    alreadyDone,
    correctCount,
    totalQuestions: QUIZ_DATA.length,
    score,
    awardedPoints,
    breakdown
  };
}

export function formatModeAndRole(profile) {
  const modeLabel = profile.mode === "kelompok" ? "Kelompok" : "Individu";
  const roleName = ROLES_META[profile.role]?.label || "Semua Peran";
  return `${modeLabel} - ${roleName}`;
}

export function buildSummaryText(state) {
  const nickname = state.profile.nickname?.trim() || "Konsultan Siswa";
  const modeRole = formatModeAndRole(state.profile);
  const points = state.progress.points || 0;
  const titleInfo = getConsultantTitle(points);

  const badgeNames = (state.progress.badges || [])
    .map((id) => BADGES_DATA.find((b) => b.id === id)?.name)
    .filter(Boolean);
  const badgesText = badgeNames.length > 0 ? badgeNames.join(", ") : "Belum ada lencana";

  const quizScore = typeof state.progress.quiz.score === "number" ? state.progress.quiz.score : 0;
  const reflectionText = state.progress.reflection.text?.trim() || "Belum diisi";

  return [
    "=== HASIL PETA SINYAL SEKOLAH ===",
    `Nama: ${nickname} (Mode: ${modeRole})`,
    `Total Poin: ${points} | Gelar: ${titleInfo.title}`,
    `Lencana: ${badgesText}`,
    `Skor Kuis Akhir: ${quizScore}/100`,
    `Refleksi: "${reflectionText}"`
  ].join("\n");
}

let sharedAudioCtx = null;

export function playTone(type, enabled) {
  if (!enabled) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioContextClass();
    }
    if (sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }

    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);

    if (type === "success") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.12);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === "warn") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(280, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else {
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  } catch {
    // Abaikan jika Web Audio API diblokir
  }
}
