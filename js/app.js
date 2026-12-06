/**
 * Controller utama SPA "Peta Sinyal Sekolah" (10 layar, DOM rendering,
 * SVG map interactions, Clipboard API + fallback, Print, ?peringkat=off, & SW).
 */

import {
  AREAS_DATA,
  BADGES_DATA,
  CATEGORY_RULES,
  LEVELS_META,
  PATTERN_SUMMARY,
  QUIZ_DATA,
  REFLECTION_CONCLUSIONS,
  ROLES_META
} from "./data.js";
import {
  clearLeaderboard,
  getAreaStep,
  hasSavedProgress,
  loadLeaderboard,
  loadState,
  resetSessionState,
  saveLeaderboardEntry,
  saveState
} from "./state.js";
import {
  buildBusinessComparison,
  buildSummaryText,
  formatModeAndRole,
  formatNumberId,
  getAreaById,
  getConsultantTitle,
  getLevelCompletionCount,
  isLevelCompleted,
  playTone,
  submitBusinessChallenge,
  submitCategorization,
  submitLevel1Answer,
  submitPrediction,
  submitQuiz,
  submitReflection
} from "./engine.js";

const SCREENS = [
  "screen-home",
  "screen-guide",
  "screen-missions",
  "screen-map",
  "screen-predict",
  "screen-categorize",
  "screen-business",
  "screen-reflection",
  "screen-profile",
  "screen-info"
];

let state = loadState();
let activeReflectionStep = 1;
let bizDraftDecision = null;
let bizDraftReasonId = null;
let modalConfirmHandler = null;
let toastTimer = null;

const $ = (id) => document.getElementById(id);

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}

function openConfirmModal({ title, message, confirmLabel = "Ya, Lanjutkan", extraCheckboxLabel = "", onConfirm }) {
  $("modal-title").textContent = title;
  $("modal-message").textContent = message;
  $("modal-confirm-btn").textContent = confirmLabel;

  const extraWrap = $("modal-extra-wrap");
  const extraCheckbox = $("modal-extra-checkbox");
  if (extraCheckboxLabel) {
    $("modal-extra-label").textContent = extraCheckboxLabel;
    extraCheckbox.checked = false;
    extraWrap.hidden = false;
  } else {
    extraCheckbox.checked = false;
    extraWrap.hidden = true;
  }

  modalConfirmHandler = onConfirm;
  $("confirm-modal").hidden = false;
  $("modal-cancel-btn").focus();
}

function closeConfirmModal() {
  $("confirm-modal").hidden = true;
  modalConfirmHandler = null;
}

function updateTopBar() {
  const topBar = $("top-bar");
  const current = state.navigation.currentScreen;
  const showBar = current !== "screen-home" && current !== "screen-guide";
  topBar.hidden = !showBar;

  if (!showBar) return;

  const nickname = state.profile.nickname?.trim() || "Konsultan";
  const roleShort = state.profile.mode === "kelompok" ? ` (${ROLES_META[state.profile.role]?.label || "Kelompok"})` : "";
  $("topbar-user").textContent = `${nickname}${roleShort}`;
  $("topbar-points").textContent = `${state.progress.points || 0} Poin`;

  $("nav-missions-btn").classList.toggle("is-current", current === "screen-missions");
  $("nav-profile-btn").classList.toggle("is-current", current === "screen-profile");
  $("nav-info-btn").classList.toggle("is-current", current === "screen-info");

  const soundBtn = $("toggle-sound-btn");
  soundBtn.textContent = state.settings.soundEnabled ? "🔊" : "🔇";
  soundBtn.setAttribute("aria-pressed", String(Boolean(state.settings.soundEnabled)));
}

function navigateTo(screenId, { scrollTop = true } = {}) {
  if (!SCREENS.includes(screenId)) return;

  const prev = state.navigation.currentScreen;
  if (screenId === "screen-info" && prev !== "screen-info") {
    state.navigation.previousScreen = prev || "screen-home";
  }

  state.navigation.currentScreen = screenId;
  saveState(state);

  SCREENS.forEach((id) => {
    const el = $(id);
    if (el) el.hidden = id !== screenId;
  });

  updateTopBar();
  renderScreen(screenId);

  if (scrollTop) {
    window.scrollTo({ top: 0, behavior: "auto" });
  }
}

function renderScreen(screenId) {
  switch (screenId) {
    case "screen-home":
      renderHome();
      break;
    case "screen-guide":
      renderGuide();
      break;
    case "screen-missions":
      renderMissions();
      break;
    case "screen-map":
      renderMap();
      break;
    case "screen-predict":
      renderPredict();
      break;
    case "screen-categorize":
      renderCategorize();
      break;
    case "screen-business":
      renderBusiness();
      break;
    case "screen-reflection":
      renderReflection();
      break;
    case "screen-profile":
      renderProfile();
      break;
    case "screen-info":
      renderInfo();
      break;
  }
}

/* ==========================================================================
   LAYAR 1: BERANDA
   ========================================================================== */
function renderHome() {
  const hasProgress = hasSavedProgress(state);
  $("home-fresh-actions").hidden = hasProgress;
  $("home-resume-actions").hidden = !hasProgress;
}

/* ==========================================================================
   LAYAR 2: PETUNJUK & PENGATURAN SESI
   ========================================================================== */
function syncGuideValidity() {
  const nickname = $("input-nickname").value.trim();
  const accepted = $("check-understand").checked;
  $("btn-guide-submit").disabled = !(nickname.length > 0 && accepted);
}

function renderGuide() {
  $("input-nickname").value = state.profile.nickname || "";
  const mode = state.profile.mode || "individu";
  document.querySelectorAll('input[name="session-mode"]').forEach((radio) => {
    radio.checked = radio.value === mode;
  });

  const isGroup = mode === "kelompok";
  $("group-roles-panel").hidden = !isGroup;
  if (isGroup) {
    const validRole = ["pengamat", "pencatat", "penyimpul"].includes(state.profile.role)
      ? state.profile.role
      : "pengamat";
    $("select-role").value = validRole;
  }

  $("check-understand").checked = Boolean(state.progress.guideAccepted);
  syncGuideValidity();
}

/* ==========================================================================
   LAYAR 3: PETA MISI
   ========================================================================== */
function renderMissions() {
  const container = $("missions-grid");
  container.innerHTML = "";

  LEVELS_META.forEach((meta) => {
    const unlocked = state.progress.unlockedLevel >= meta.level;
    const completedCount = getLevelCompletionCount(state, meta.level);
    const total = AREAS_DATA.length;
    const isDone = completedCount >= total;
    const pct = Math.round((completedCount / total) * 100);

    const card = document.createElement("article");
    card.className = `card mission-card${unlocked ? "" : " is-locked"}`;

    const statusBadgeClass = isDone ? "status-kuat" : unlocked ? "info-pill" : "lock-badge";
    const statusLabel = isDone ? "✓ Selesai" : unlocked ? "🔓 Terbuka" : "🔒 Terkunci";

    card.innerHTML = `
      <div>
        <div class="area-meta-header">
          <span class="eyebrow">${meta.tp}</span>
          <span class="status-pill ${statusBadgeClass}">${statusLabel}</span>
        </div>
        <h2>${meta.title}</h2>
        <p class="muted-text">${meta.subtitle}</p>
        <div class="progress-track-wrap">
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pct}%;"></div>
          </div>
          <p class="helper-text">${completedCount}/${total} Area Selesai</p>
        </div>
      </div>
    `;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `btn ${isDone ? "btn-outline" : "btn-primary"} btn-block`;
    btn.disabled = !unlocked;
    btn.textContent = !unlocked
      ? `Selesaikan Level ${meta.level - 1} Dahulu`
      : isDone
      ? `Tinjau Ulang Level ${meta.level}`
      : completedCount > 0
      ? `Lanjutkan Level ${meta.level} →`
      : `Mulai Level ${meta.level} →`;

    btn.addEventListener("click", () => {
      playTone("click", state.settings.soundEnabled);
      state.navigation.activeLevel = meta.level;
      state.navigation.activeAreaId = null;
      navigateTo("screen-map");
    });

    card.appendChild(btn);
    container.appendChild(card);
  });

  const level3Done = isLevelCompleted(state, 3);
  $("missions-reflection-banner").hidden = !level3Done;
}

/* ==========================================================================
   LAYAR 4: DENAH SEKOLAH (INLINE SVG)
   ========================================================================== */
function renderMap() {
  const level = state.navigation.activeLevel || 1;
  const meta = LEVELS_META.find((m) => m.level === level) || LEVELS_META[0];
  const completedMap = state.progress.levels[level]?.completedAreas || {};
  const completedCount = getLevelCompletionCount(state, level);
  const total = AREAS_DATA.length;

  $("map-level-label").textContent = meta.title;
  $("map-level-subtitle").textContent = meta.subtitle;
  $("map-progress-text").textContent = `${completedCount}/${total} Area Selesai`;

  $("map-instruction-text").textContent =
    level === 1
      ? "Klik salah satu area di denah sekolah, tebak kekuatan sinyalnya, lalu jawab 1 soal membaca data."
      : level === 2
      ? "Klik area pada denah, lakukan prediksi, lalu kategorikan sinyal (Kuat / Sedang / Lemah) sesuai tabel kriteria."
      : "Klik area pada denah, kategorikan sinyal, lalu analisis kelayakan skenario bisnis digitalnya.";

  // Update 5 elemen Inline SVG
  document.querySelectorAll("#school-map-svg .map-area").forEach((group) => {
    const areaId = group.dataset.areaId;
    const area = getAreaById(areaId);
    const isCompleted = Boolean(completedMap[areaId]);
    const isActive = state.navigation.activeAreaId === areaId;

    group.classList.toggle("is-completed", isCompleted);
    group.classList.toggle("is-active", isActive);
    group.classList.remove("badge-kuat", "badge-sedang", "badge-lemah");

    const badgeTextEl = group.querySelector(".area-badge-text");
    if (isCompleted && area) {
      if (level === 1) {
        group.classList.add("badge-kuat");
        badgeTextEl.textContent = "✓ Data Terbaca";
        group.setAttribute("aria-label", `${area.name} — Selesai dibaca`);
      } else {
        const rule = CATEGORY_RULES[area.correctCategory];
        group.classList.add(`badge-${area.correctCategory}`);
        badgeTextEl.textContent = `${rule.icon} ${rule.label}`;
        group.setAttribute("aria-label", `${area.name} — Selesai (${rule.label})`);
      }
    } else if (area) {
      badgeTextEl.textContent = "Belum Dikunjungi";
      group.setAttribute("aria-label", `${area.name} — Belum dikunjungi`);
    }
  });

  // Update daftar ringkas di panel samping
  const checklist = $("map-area-checklist");
  checklist.innerHTML = "";
  AREAS_DATA.forEach((area) => {
    const isDone = Boolean(completedMap[area.id]);
    const row = document.createElement("div");
    row.className = "mini-status-row";

    let badgeHtml = `<span class="info-pill">Belum</span>`;
    if (isDone) {
      if (level === 1) {
        badgeHtml = `<span class="status-pill status-kuat">✓ Selesai</span>`;
      } else {
        const rule = CATEGORY_RULES[area.correctCategory];
        badgeHtml = `<span class="status-pill status-${area.correctCategory}">${rule.icon} ${rule.label}</span>`;
      }
    }

    row.innerHTML = `<span><strong>${area.name}</strong> <small class="muted-text">(${area.shortTime})</small></span>${badgeHtml}`;
    checklist.appendChild(row);
  });

  // Panel lanjut level / refleksi
  const nextPanel = $("map-next-panel");
  const allDone = completedCount >= total;
  nextPanel.hidden = !allDone;
  if (allDone) {
    if (level === 1) {
      $("map-next-title").textContent = "Level 1 Tuntas!";
      $("map-next-desc").textContent = "Level 2 (Kategorisasi Sinyal) sekarang sudah terbuka.";
      $("btn-map-next").textContent = "Lanjut ke Level 2 →";
    } else if (level === 2) {
      $("map-next-title").textContent = "Level 2 Tuntas!";
      $("map-next-desc").textContent = "Level 3 (Kelayakan Bisnis Digital) sekarang sudah terbuka.";
      $("btn-map-next").textContent = "Lanjut ke Level 3 →";
    } else {
      $("map-next-title").textContent = "Semua 5 Area Level 3 Tuntas!";
      $("map-next-desc").textContent = "Saatnya menyimpulkan pola jaringan, mengerjakan kuis akhir, dan mencetak hasil.";
      $("btn-map-next").textContent = "Lanjut ke Refleksi & Kuis Akhir →";
    }
  }
}

function handleSelectArea(areaId) {
  const area = getAreaById(areaId);
  if (!area) return;
  playTone("click", state.settings.soundEnabled);
  state.navigation.activeAreaId = areaId;
  navigateTo("screen-predict");
}

/* ==========================================================================
   LAYAR 5: KARTU DATA & PREDIKSI
   ========================================================================== */
function renderPredict() {
  const level = state.navigation.activeLevel || 1;
  const area = getAreaById(state.navigation.activeAreaId);
  if (!area) {
    navigateTo("screen-map");
    return;
  }

  const step = getAreaStep(state, level, area.id);
  const unlocked = Boolean(step.predictionAwarded);

  $("predict-area-meta").textContent = `Level ${level} • ${area.name}`;
  $("predict-area-name").textContent = area.name;
  $("predict-time-pill").textContent = area.measuredAt;
  $("predict-location-note").textContent = area.locationNote;
  $("predict-prompt").textContent = `Menurutmu, seberapa kuat sinyal di ${area.name}?`;

  const dataCard = $("predict-data-card");
  dataCard.classList.toggle("is-locked", !unlocked);
  const lockBadge = $("predict-lock-status");
  lockBadge.textContent = unlocked ? "🔓 Terbuka" : "🔒 Terkunci";
  lockBadge.classList.toggle("is-unlocked", unlocked);
  $("predict-lock-hint").hidden = unlocked;

  if (unlocked) {
    $("predict-val-download").textContent = `${formatNumberId(area.speedtest.download)} Mbps`;
    $("predict-val-upload").textContent = `${formatNumberId(area.speedtest.upload)} Mbps`;
    $("predict-val-ping").textContent = `${area.speedtest.ping} ms`;
  } else {
    $("predict-val-download").textContent = "•• Mbps";
    $("predict-val-upload").textContent = "•• Mbps";
    $("predict-val-ping").textContent = "•• ms";
  }

  // Tombol prediksi
  document.querySelectorAll("[data-predict-cat]").forEach((btn) => {
    const cat = btn.dataset.predictCat;
    btn.classList.toggle("is-selected", step.predicted === cat);
    btn.disabled = unlocked;
  });

  const predictFeedback = $("predict-feedback");
  if (unlocked) {
    const label = CATEGORY_RULES[step.predicted]?.label || step.predicted;
    predictFeedback.className = "feedback-box feedback-info";
    predictFeedback.innerHTML = `<strong>Prediksi tersimpan:</strong> ${label} (+5 poin partisipasi). Data speedtest kini terbuka!`;
    predictFeedback.hidden = false;
  } else {
    predictFeedback.hidden = true;
  }

  // Cabang Level 1 vs Level 2 & 3
  const l1Card = $("level1-question-card");
  const nextWrap = $("predict-next-wrap");

  if (!unlocked) {
    l1Card.hidden = true;
    nextWrap.hidden = true;
    return;
  }

  if (level === 1) {
    nextWrap.hidden = true;
    l1Card.hidden = false;
    renderLevel1Question(area, step);
  } else {
    l1Card.hidden = true;
    nextWrap.hidden = false;
  }
}

function renderLevel1Question(area, step) {
  const q = area.level1Question;
  $("l1-prompt").textContent = q.prompt;
  const optionsEl = $("l1-options");
  optionsEl.innerHTML = "";

  q.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn option-btn";
    btn.textContent = `${String.fromCharCode(65 + idx)}. ${optText}`;
    btn.disabled = Boolean(step.l1Answered);

    if (step.l1Answered) {
      if (idx === q.answerIndex) btn.classList.add("is-correct");
      else if (idx === step.l1Selected) btn.classList.add("is-wrong");
    }

    btn.addEventListener("click", () => {
      const result = submitLevel1Answer(state, area.id, idx);
      saveState(state);
      updateTopBar();
      playTone(result.isCorrect ? "success" : "warn", state.settings.soundEnabled);
      renderLevel1Question(area, getAreaStep(state, 1, area.id));
    });

    optionsEl.appendChild(btn);
  });

  const fb = $("l1-feedback");
  const backBtn = $("btn-l1-back-map");
  if (step.l1Answered) {
    fb.className = `feedback-box ${step.l1Correct ? "feedback-success" : "feedback-error"}`;
    fb.innerHTML = `<strong>${
      step.l1Correct ? "Benar! (+15 poin)" : "Kurang tepat (0 poin)"
    }</strong><p>${q.explanation}</p>`;
    fb.hidden = false;
    backBtn.hidden = false;
  } else {
    fb.hidden = true;
    backBtn.hidden = true;
  }
}

/* ==========================================================================
   LAYAR 6: TANTANGAN KATEGORISASI
   ========================================================================== */
function renderCategorize() {
  const level = state.navigation.activeLevel || 2;
  const area = getAreaById(state.navigation.activeAreaId);
  if (!area) {
    navigateTo("screen-map");
    return;
  }

  const step = getAreaStep(state, level, area.id);

  $("categorize-area-meta").textContent = `Level ${level} • ${area.name}`;
  $("cat-area-name").textContent = area.name;
  $("cat-time-pill").textContent = area.shortTime;
  $("cat-val-download").textContent = `${formatNumberId(area.speedtest.download)} Mbps`;
  $("cat-val-upload").textContent = `${formatNumberId(area.speedtest.upload)} Mbps`;
  $("cat-val-ping").textContent = `${area.speedtest.ping} ms`;

  // Reset atau pertahankan panel kriteria
  const criteriaPanel = $("cat-criteria-panel");
  const criteriaBtn = $("btn-toggle-criteria");
  if (!step.catResolved && step.catAttempts === 2) {
    criteriaPanel.hidden = false;
    criteriaBtn.setAttribute("aria-expanded", "true");
  }

  document.querySelectorAll("[data-cat-choice]").forEach((btn) => {
    const cat = btn.dataset.catChoice;
    btn.classList.toggle("is-selected", step.catLastChoice === cat);
    btn.disabled = Boolean(step.catResolved);
  });

  const fb = $("cat-feedback");
  const nextBtn = $("btn-cat-next");

  if (step.catResolved) {
    const rule = CATEGORY_RULES[area.correctCategory];
    fb.className = `feedback-box ${step.catCorrect ? "feedback-success" : "feedback-error"}`;
    fb.innerHTML = step.catCorrect
      ? `<strong>Benar! (+${step.catPointsAwarded} poin)</strong><p>Kategori: <strong>${rule.icon} ${rule.label}</strong>. ${area.categoryExplanation}</p>`
      : `<strong>Pembahasan Lengkap (0 poin)</strong><p>Jawaban yang benar adalah <strong>${rule.icon} ${rule.label}</strong>. ${area.categoryExplanation}</p>`;
    fb.hidden = false;

    nextBtn.hidden = false;
    nextBtn.textContent = level === 3 ? "Lanjut ke Kelayakan Bisnis →" : "Kembali ke Denah Sekolah";
  } else if (step.catAttempts === 1) {
    fb.className = "feedback-box feedback-warn-1";
    fb.innerHTML =
      "<strong>Petunjuk 1 (Percobaan 2/3):</strong><p>Coba perhatikan lagi angka kecepatan Unduh (Download) dan Ping pada kartu data di atas.</p>";
    fb.hidden = false;
    nextBtn.hidden = true;
  } else if (step.catAttempts === 2) {
    fb.className = "feedback-box feedback-warn-2";
    fb.innerHTML = `<strong>Petunjuk 2 (Percobaan 3/3):</strong><p>Bandingkan angka Unduh (${formatNumberId(
      area.speedtest.download
    )} Mbps) dan Ping (${area.speedtest.ping} ms) dengan tabel batas kategori: Kuat, Sedang, dan Lemah.</p>`;
    fb.hidden = false;
    nextBtn.hidden = true;
  } else {
    fb.hidden = true;
    nextBtn.hidden = true;
  }
}

/* ==========================================================================
   LAYAR 7: TANTANGAN KELAYAKAN BISNIS
   ========================================================================== */
function syncBizSubmitState(step) {
  const ready = bizDraftDecision !== null && bizDraftReasonId !== null;
  $("btn-biz-submit").disabled = Boolean(step.bizSubmitted) || !ready;
}

function renderBusiness() {
  const area = getAreaById(state.navigation.activeAreaId);
  if (!area) {
    navigateTo("screen-map");
    return;
  }

  const step = getAreaStep(state, 3, area.id);
  const rule = CATEGORY_RULES[area.correctCategory];

  if (step.bizSubmitted) {
    bizDraftDecision = step.bizDecision;
    bizDraftReasonId = step.bizReasonId;
  } else {
    bizDraftDecision = null;
    bizDraftReasonId = null;
  }

  $("business-area-meta").textContent = `Level 3 • ${area.name}`;
  $("biz-area-name").textContent = area.name;
  const catPill = $("biz-cat-pill");
  catPill.className = `status-pill status-${area.correctCategory}`;
  catPill.textContent = `${rule.icon} ${rule.label}`;

  $("biz-val-download").textContent = `${formatNumberId(area.speedtest.download)} Mbps`;
  $("biz-val-upload").textContent = `${formatNumberId(area.speedtest.upload)} Mbps`;
  $("biz-val-ping").textContent = `${area.speedtest.ping} ms`;

  $("biz-scenario-title").textContent = area.businessScenario.title;
  $("biz-scenario-req").textContent = area.businessScenario.requirement;

  const yesBtn = $("btn-biz-feasible-yes");
  const noBtn = $("btn-biz-feasible-no");
  yesBtn.disabled = Boolean(step.bizSubmitted);
  noBtn.disabled = Boolean(step.bizSubmitted);
  yesBtn.classList.toggle("is-selected", bizDraftDecision === true);
  noBtn.classList.toggle("is-selected", bizDraftDecision === false);

  const reasonsList = $("biz-reasons-list");
  reasonsList.innerHTML = "";
  area.businessScenario.reasons.forEach((reason) => {
    const label = document.createElement("label");
    label.className = "option-card";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "biz-reason";
    radio.value = reason.id;
    radio.checked = bizDraftReasonId === reason.id;
    radio.disabled = Boolean(step.bizSubmitted);

    radio.addEventListener("change", () => {
      bizDraftReasonId = reason.id;
      syncBizSubmitState(step);
    });

    const span = document.createElement("span");
    span.textContent = reason.text;
    label.appendChild(radio);
    label.appendChild(span);
    reasonsList.appendChild(label);
  });

  syncBizSubmitState(step);

  const fb = $("biz-feedback");
  const compWrap = $("biz-comparison-wrap");
  const nextBtn = $("btn-biz-next");

  if (step.bizSubmitted) {
    const correctReason = area.businessScenario.reasons.find((r) => r.isCorrect);
    const decCorrect = step.bizDecision === area.businessScenario.isFeasible;
    const reasonCorrect = Boolean(correctReason && step.bizReasonId === correctReason.id);

    fb.className = `feedback-box ${
      decCorrect && reasonCorrect ? "feedback-success" : decCorrect ? "feedback-warn-1" : "feedback-error"
    }`;
    fb.innerHTML = `<strong>${
      decCorrect && reasonCorrect
        ? `Analisis Tepat! (+${step.bizPointsAwarded} poin)`
        : decCorrect
        ? `Keputusan Benar, Alasan Kurang Tepat (+${step.bizPointsAwarded} poin)`
        : "Keputusan Belum Tepat (0 poin)"
    }</strong><p>Kesimpulan yang benar: <strong>${
      area.businessScenario.isFeasible ? "Layak" : "Tidak Layak"
    }</strong> — ${correctReason ? correctReason.text : ""}</p>`;
    fb.hidden = false;

    const compBody = $("biz-comparison-body");
    compBody.innerHTML = "";
    buildBusinessComparison(area).forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${row.label}</td>
        <td><strong>${row.actual}</strong></td>
        <td>${row.required}</td>
        <td><span class="status-pill ${row.meets ? "status-kuat" : "status-lemah"}">${
        row.meets ? "✓ Memenuhi" : "✕ Tidak"
      }</span></td>
      `;
      compBody.appendChild(tr);
    });
    compWrap.hidden = false;

    nextBtn.hidden = false;
    nextBtn.textContent = isLevelCompleted(state, 3)
      ? "Lanjut ke Refleksi & Kuis Akhir →"
      : "Kembali ke Denah Sekolah";
  } else {
    fb.hidden = true;
    compWrap.hidden = true;
    nextBtn.hidden = true;
  }
}

/* ==========================================================================
   LAYAR 8: REFLEKSI, KUIS AKHIR & HASIL
   ========================================================================== */
function setReflectionSubStep(stepNumber) {
  if (stepNumber === 2 && !state.progress.reflection.done) {
    showToast("Selesaikan Tahap 1 (Refleksi Pola) terlebih dahulu.");
    return;
  }
  if (stepNumber === 3 && !state.progress.quiz.done) {
    showToast("Selesaikan Tahap 2 (Kuis Akhir) terlebih dahulu.");
    return;
  }

  activeReflectionStep = stepNumber;
  document.querySelectorAll(".step-tab").forEach((tab) => {
    tab.classList.toggle("is-active", Number(tab.dataset.step) === stepNumber);
  });

  $("reflection-step-1").hidden = stepNumber !== 1;
  $("reflection-step-2").hidden = stepNumber !== 2;
  $("reflection-step-3").hidden = stepNumber !== 3;

  if (stepNumber === 3) {
    renderSummaryCard();
  }
}

function renderReflection() {
  if (state.progress.quiz.done && activeReflectionStep < 3) {
    activeReflectionStep = 3;
  } else if (state.progress.reflection.done && !state.progress.quiz.done && activeReflectionStep === 1) {
    activeReflectionStep = 1;
  }

  // Tabel pola 5 area
  const tableBody = $("reflection-data-table");
  tableBody.innerHTML = "";
  AREAS_DATA.forEach((area) => {
    const rule = CATEGORY_RULES[area.correctCategory];
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${area.name}</strong></td>
      <td>${area.shortTime}</td>
      <td>${formatNumberId(area.speedtest.download)} Mbps</td>
      <td>${formatNumberId(area.speedtest.upload)} Mbps</td>
      <td>${area.speedtest.ping} ms</td>
      <td><span class="status-pill status-${area.correctCategory}">${rule.icon} ${rule.label}</span></td>
    `;
    tableBody.appendChild(tr);
  });

  // Tahap 1: Form Refleksi
  const textArea = $("input-reflection-text");
  textArea.value = state.progress.reflection.text || "";
  textArea.disabled = Boolean(state.progress.reflection.done);
  $("reflection-char-count").textContent = `${textArea.value.trim().length}/15 karakter minimum`;

  const conclusionsEl = $("reflection-conclusions-list");
  conclusionsEl.innerHTML = "";
  REFLECTION_CONCLUSIONS.forEach((item) => {
    const label = document.createElement("label");
    label.className = "option-card";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "reflection-conclusion";
    radio.value = item.id;
    radio.checked = state.progress.reflection.conclusionId === item.id;
    radio.disabled = Boolean(state.progress.reflection.done);
    const span = document.createElement("span");
    span.textContent = item.text;
    label.appendChild(radio);
    label.appendChild(span);
    conclusionsEl.appendChild(label);
  });

  $("btn-reflection-submit").hidden = Boolean(state.progress.reflection.done);
  $("reflection-pattern-result").hidden = !state.progress.reflection.done;
  $("reflection-pattern-text").textContent = PATTERN_SUMMARY;

  // Tahap 2: Kuis Akhir
  renderQuizForm();

  // Terapkan step aktif
  setReflectionSubStep(activeReflectionStep);
}

function renderQuizForm() {
  const container = $("quiz-questions-container");
  container.innerHTML = "";
  const quizDone = Boolean(state.progress.quiz.done);
  const savedAnswers = state.progress.quiz.answers || {};

  QUIZ_DATA.forEach((q, qIdx) => {
    const box = document.createElement("div");
    box.className = "quiz-item";
    const title = document.createElement("p");
    title.className = "quiz-item-title";
    title.textContent = `${qIdx + 1}. [${q.tp}] ${q.prompt}`;
    box.appendChild(title);

    const optStack = document.createElement("div");
    optStack.className = "option-stack";

    q.options.forEach((optText, oIdx) => {
      const label = document.createElement("label");
      label.className = "option-card";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `quiz-${q.id}`;
      radio.value = String(oIdx);
      radio.checked = Number(savedAnswers[q.id]) === oIdx;
      radio.disabled = quizDone;

      const span = document.createElement("span");
      span.textContent = `${String.fromCharCode(65 + oIdx)}. ${optText}`;
      label.appendChild(radio);
      label.appendChild(span);
      optStack.appendChild(label);
    });

    box.appendChild(optStack);

    if (quizDone) {
      const selected = Number(savedAnswers[q.id]);
      const isCorrect = selected === q.answerIndex;
      const exp = document.createElement("div");
      exp.className = `feedback-box ${isCorrect ? "feedback-success" : "feedback-error"}`;
      exp.innerHTML = `<strong>${isCorrect ? "✓ Benar (+10 poin)" : "✕ Kurang tepat"}</strong><p>${q.explanation}</p>`;
      box.appendChild(exp);
    }

    container.appendChild(box);
  });

  $("btn-quiz-submit").hidden = quizDone;
  const banner = $("quiz-result-banner");
  const summaryBtn = $("btn-goto-summary");

  if (quizDone) {
    const score = state.progress.quiz.score ?? 0;
    const correctCount = Math.round((score / 100) * QUIZ_DATA.length);
    banner.className = `feedback-box ${score >= 80 ? "feedback-success" : "feedback-info"}`;
    banner.innerHTML = `<strong>Skor Kuis Akhir: ${score}/100</strong> (${correctCount} dari ${QUIZ_DATA.length} soal benar).`;
    banner.hidden = false;
    summaryBtn.hidden = false;
  } else {
    banner.hidden = true;
    summaryBtn.hidden = true;
  }
}

function renderSummaryCard() {
  const nickname = state.profile.nickname?.trim() || "Konsultan Siswa";
  const modeRole = formatModeAndRole(state.profile);
  const points = state.progress.points || 0;
  const titleInfo = getConsultantTitle(points);
  const quizScore = typeof state.progress.quiz.score === "number" ? state.progress.quiz.score : 0;

  const badgeNames = (state.progress.badges || [])
    .map((id) => BADGES_DATA.find((b) => b.id === id)?.name)
    .filter(Boolean);

  $("summary-identity").textContent = `${nickname} (${modeRole})`;
  $("summary-points").textContent = `${points} Poin`;
  $("summary-title").textContent = titleInfo.title;
  $("summary-quiz-score").textContent = `${quizScore}/100`;
  $("summary-badges").textContent = badgeNames.length > 0 ? badgeNames.join(", ") : "Belum ada lencana";
  $("summary-reflection-quote").textContent = state.progress.reflection.text?.trim() || "Belum diisi";

  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  $("summary-date-stamp").textContent = stamp;

  const recapGrid = $("summary-areas-recap");
  recapGrid.innerHTML = "";
  AREAS_DATA.forEach((area) => {
    const rule = CATEGORY_RULES[area.correctCategory];
    const div = document.createElement("div");
    div.className = "mini-recap-item";
    div.innerHTML = `
      <strong>${area.name}</strong><br>
      <span>${rule.icon} ${rule.label} • ${area.businessScenario.isFeasible ? "Layak" : "Tidak Layak"}</span>
    `;
    recapGrid.appendChild(div);
  });
}

function saveCurrentSessionToLeaderboard() {
  const now = new Date();
  const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  saveLeaderboardEntry({
    sessionId: state.sessionId,
    nickname: state.profile.nickname?.trim() || "Konsultan",
    mode: state.profile.mode || "individu",
    points: state.progress.points || 0,
    quizScore: state.progress.quiz.score ?? 0,
    timestamp
  });
}

async function copySummaryToClipboard() {
  const text = buildSummaryText(state);
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      showToast("Ringkasan hasil disalin ke clipboard!");
      return;
    }
  } catch {
    // Lanjutkan ke fallback textarea
  }

  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    showToast("Ringkasan hasil disalin ke clipboard!");
  } catch {
    showToast("Gagal menyalin otomatis. Gunakan Cetak / Simpan PDF.");
  } finally {
    document.body.removeChild(ta);
  }
}

/* ==========================================================================
   LAYAR 9: PROFIL & PERINGKAT LOKAL
   ========================================================================== */
function renderProfile() {
  const points = state.progress.points || 0;
  const titleInfo = getConsultantTitle(points);

  $("profile-nickname").textContent = state.profile.nickname?.trim() || "Belum diatur";
  $("profile-mode-role").textContent = formatModeAndRole(state.profile);
  $("profile-points").textContent = `${points} Poin`;
  $("profile-consultant-title").textContent = titleInfo.title;
  $("profile-title-bar").style.width = `${titleInfo.progressPercent}%`;
  $("profile-title-next").textContent = titleInfo.nextTitle
    ? `Butuh ${titleInfo.pointsToNext} poin lagi untuk gelar "${titleInfo.nextTitle}".`
    : "Selamat! Kamu telah mencapai gelar tertinggi konsultan.";

  // Galeri Lencana
  const gallery = $("badges-gallery");
  gallery.innerHTML = "";
  const unlockedSet = new Set(state.progress.badges || []);

  BADGES_DATA.forEach((badge) => {
    const unlocked = unlockedSet.has(badge.id);
    const card = document.createElement("div");
    card.className = `badge-card${unlocked ? " is-unlocked" : ""}`;
    card.innerHTML = `
      <div class="badge-title-row">
        <span aria-hidden="true">${badge.icon}</span>
        <span>${badge.name}</span>
      </div>
      <p class="helper-text">${badge.criteria}</p>
      <span class="status-pill ${unlocked ? "status-kuat" : "info-pill"}">${unlocked ? "✓ Terbuka" : "🔒 Terkunci"}</span>
    `;
    gallery.appendChild(card);
  });

  // Papan Peringkat Lokal (tersembunyi otomatis jika ?peringkat=off atau toggle guru dimatikan)
  const leaderboardCard = $("leaderboard-card");
  leaderboardCard.hidden = !state.settings.showLeaderboard;

  if (state.settings.showLeaderboard) {
    const list = loadLeaderboard();
    const content = $("leaderboard-content");
    if (list.length === 0) {
      content.innerHTML = `<p class="muted-text">Belum ada skor tuntas di perangkat ini. Selesaikan Kuis Akhir untuk mencatat skor.</p>`;
    } else {
      const rowsHtml = list
        .map(
          (entry, idx) => `
          <tr>
            <td><strong>#${idx + 1}</strong></td>
            <td>${escapeHtml(entry.nickname)}</td>
            <td>${entry.mode === "kelompok" ? "Kelompok" : "Individu"}</td>
            <td><strong>${entry.points}</strong></td>
            <td>${entry.quizScore}/100</td>
          </tr>`
        )
        .join("");

      content.innerHTML = `
        <div class="table-scroll">
          <table class="compact-table">
            <thead>
              <tr>
                <th>No</th>
                <th>Nama</th>
                <th>Mode</th>
                <th>Poin</th>
                <th>Kuis</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      `;
    }
  }
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ==========================================================================
   LAYAR 10: INFO & PANDUAN GURU
   ========================================================================== */
function renderInfo() {
  const lbBtn = $("btn-toggle-leaderboard");
  const lbOn = Boolean(state.settings.showLeaderboard);
  lbBtn.textContent = lbOn ? "Aktif" : "Disembunyikan";
  lbBtn.setAttribute("aria-pressed", String(lbOn));
  lbBtn.className = `btn ${lbOn ? "btn-secondary" : "btn-outline"}`;

  const soundBtn = $("btn-info-sound");
  const soundOn = Boolean(state.settings.soundEnabled);
  soundBtn.textContent = soundOn ? "Aktif" : "Nonaktif";
  soundBtn.setAttribute("aria-pressed", String(soundOn));
  soundBtn.className = `btn ${soundOn ? "btn-secondary" : "btn-outline"}`;

  const tbody = $("info-scenarios-table");
  tbody.innerHTML = "";
  AREAS_DATA.forEach((area) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${area.name}</strong></td>
      <td>${area.businessScenario.title}</td>
      <td>${area.businessScenario.requirement}</td>
      <td><span class="status-pill ${area.businessScenario.isFeasible ? "status-kuat" : "status-lemah"}">${
      area.businessScenario.isFeasible ? "Layak" : "Tidak Layak"
    }</span></td>
    `;
    tbody.appendChild(tr);
  });
}

/* ==========================================================================
   INISIALISASI EVENT & SERVICE WORKER
   ========================================================================== */
function bindEvents() {
  // Top bar
  $("nav-missions-btn").addEventListener("click", () => navigateTo("screen-missions"));
  $("nav-profile-btn").addEventListener("click", () => navigateTo("screen-profile"));
  $("nav-info-btn").addEventListener("click", () => navigateTo("screen-info"));
  $("toggle-sound-btn").addEventListener("click", () => {
    state.settings.soundEnabled = !state.settings.soundEnabled;
    saveState(state);
    updateTopBar();
    if (state.navigation.currentScreen === "screen-info") renderInfo();
    playTone("click", state.settings.soundEnabled);
  });

  // Layar 1: Beranda
  $("btn-start-fresh").addEventListener("click", () => {
    playTone("click", state.settings.soundEnabled);
    navigateTo("screen-guide");
  });
  $("btn-resume-mission").addEventListener("click", () => {
    playTone("click", state.settings.soundEnabled);
    navigateTo(state.progress.guideAccepted ? "screen-missions" : "screen-guide");
  });
  $("btn-new-session").addEventListener("click", () => {
    openConfirmModal({
      title: "Mulai Sesi Baru?",
      message: "Progres misi yang tersimpan pada sesi aktif akan direset agar kamu dapat memulai dari awal.",
      confirmLabel: "Ya, Mulai Sesi Baru",
      onConfirm: () => {
        state = resetSessionState(state.settings);
        saveState(state);
        closeConfirmModal();
        navigateTo("screen-guide");
      }
    });
  });
  $("home-info-btn").addEventListener("click", () => navigateTo("screen-info"));

  // Layar 2: Petunjuk & Pengaturan Sesi
  $("btn-guide-back").addEventListener("click", () => navigateTo("screen-home"));
  $("input-nickname").addEventListener("input", syncGuideValidity);
  $("check-understand").addEventListener("change", syncGuideValidity);
  document.querySelectorAll('input[name="session-mode"]').forEach((radio) => {
    radio.addEventListener("change", (e) => {
      const isGroup = e.target.value === "kelompok";
      $("group-roles-panel").hidden = !isGroup;
    });
  });
  $("guide-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const nickname = $("input-nickname").value.trim();
    const modeEl = document.querySelector('input[name="session-mode"]:checked');
    const mode = modeEl ? modeEl.value : "individu";
    const role = mode === "kelompok" ? $("select-role").value : "semua";

    if (!nickname || !$("check-understand").checked) {
      syncGuideValidity();
      return;
    }

    state.profile.nickname = nickname;
    state.profile.mode = mode;
    state.profile.role = role;
    state.progress.guideAccepted = true;
    playTone("success", state.settings.soundEnabled);
    navigateTo("screen-missions");
  });

  // Layar 3: Peta Misi
  $("btn-missions-to-reflection").addEventListener("click", () => {
    activeReflectionStep = state.progress.quiz.done ? 3 : 1;
    navigateTo("screen-reflection");
  });

  // Layar 4: Denah Sekolah Inline SVG
  $("btn-map-back").addEventListener("click", () => navigateTo("screen-missions"));
  document.querySelectorAll("#school-map-svg .map-area").forEach((group) => {
    group.addEventListener("click", () => handleSelectArea(group.dataset.areaId));
    group.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSelectArea(group.dataset.areaId);
      }
    });
  });
  $("btn-map-next").addEventListener("click", () => {
    const level = state.navigation.activeLevel || 1;
    playTone("click", state.settings.soundEnabled);
    if (level === 1 && isLevelCompleted(state, 1)) {
      state.navigation.activeLevel = 2;
      state.navigation.activeAreaId = null;
      saveState(state);
      renderMap();
    } else if (level === 2 && isLevelCompleted(state, 2)) {
      state.navigation.activeLevel = 3;
      state.navigation.activeAreaId = null;
      saveState(state);
      renderMap();
    } else if (level === 3 && isLevelCompleted(state, 3)) {
      activeReflectionStep = state.progress.quiz.done ? 3 : 1;
      navigateTo("screen-reflection");
    }
  });

  // Layar 5: Kartu Data & Prediksi
  $("btn-predict-back").addEventListener("click", () => navigateTo("screen-map"));
  document.querySelectorAll("[data-predict-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const level = state.navigation.activeLevel || 1;
      const areaId = state.navigation.activeAreaId;
      const result = submitPrediction(state, level, areaId, btn.dataset.predictCat);
      saveState(state);
      updateTopBar();
      if (result.awardedPoints > 0) {
        playTone("success", state.settings.soundEnabled);
      }
      renderPredict();
    });
  });
  $("btn-l1-back-map").addEventListener("click", () => navigateTo("screen-map"));
  $("btn-predict-to-categorize").addEventListener("click", () => {
    playTone("click", state.settings.soundEnabled);
    navigateTo("screen-categorize");
  });

  // Layar 6: Kategorisasi
  $("btn-categorize-back").addEventListener("click", () => navigateTo("screen-predict"));
  $("btn-toggle-criteria").addEventListener("click", () => {
    const panel = $("cat-criteria-panel");
    const nextHidden = !panel.hidden;
    panel.hidden = nextHidden;
    $("btn-toggle-criteria").setAttribute("aria-expanded", String(!nextHidden));
  });
  document.querySelectorAll("[data-cat-choice]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const level = state.navigation.activeLevel || 2;
      const areaId = state.navigation.activeAreaId;
      const result = submitCategorization(state, level, areaId, btn.dataset.catChoice);
      saveState(state);
      updateTopBar();
      if (result) {
        playTone(result.isCorrect ? "success" : "warn", state.settings.soundEnabled);
      }
      renderCategorize();
    });
  });
  $("btn-cat-next").addEventListener("click", () => {
    const level = state.navigation.activeLevel || 2;
    playTone("click", state.settings.soundEnabled);
    if (level === 3) {
      navigateTo("screen-business");
    } else {
      navigateTo("screen-map");
    }
  });

  // Layar 7: Kelayakan Bisnis
  $("btn-business-back").addEventListener("click", () => navigateTo("screen-categorize"));
  ["btn-biz-feasible-yes", "btn-biz-feasible-no"].forEach((id) => {
    $(id).addEventListener("click", (e) => {
      const areaId = state.navigation.activeAreaId;
      const step = getAreaStep(state, 3, areaId);
      if (step.bizSubmitted) return;
      bizDraftDecision = e.currentTarget.dataset.feasible === "true";
      $("btn-biz-feasible-yes").classList.toggle("is-selected", bizDraftDecision === true);
      $("btn-biz-feasible-no").classList.toggle("is-selected", bizDraftDecision === false);
      syncBizSubmitState(step);
    });
  });
  $("btn-biz-submit").addEventListener("click", () => {
    const areaId = state.navigation.activeAreaId;
    if (bizDraftDecision === null || !bizDraftReasonId) return;
    const res = submitBusinessChallenge(state, areaId, bizDraftDecision, bizDraftReasonId);
    saveState(state);
    updateTopBar();
    if (res) {
      playTone(res.decisionCorrect && res.reasonCorrect ? "success" : "warn", state.settings.soundEnabled);
    }
    renderBusiness();
  });
  $("btn-biz-next").addEventListener("click", () => {
    playTone("click", state.settings.soundEnabled);
    if (isLevelCompleted(state, 3)) {
      activeReflectionStep = state.progress.quiz.done ? 3 : 1;
      navigateTo("screen-reflection");
    } else {
      navigateTo("screen-map");
    }
  });

  // Layar 8: Refleksi, Kuis & Hasil
  $("btn-reflection-back").addEventListener("click", () => navigateTo("screen-missions"));
  document.querySelectorAll(".step-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      setReflectionSubStep(Number(tab.dataset.step));
    });
  });
  $("input-reflection-text").addEventListener("input", (e) => {
    $("reflection-char-count").textContent = `${e.target.value.trim().length}/15 karakter minimum`;
  });
  $("reflection-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("input-reflection-text").value.trim();
    const selectedConclusion = document.querySelector('input[name="reflection-conclusion"]:checked')?.value;

    if (text.length < 15) {
      showToast("Tuliskan refleksi minimal 15 karakter.");
      $("input-reflection-text").focus();
      return;
    }
    if (!selectedConclusion) {
      showToast("Pilih salah satu kesimpulan utama terlebih dahulu.");
      return;
    }

    submitReflection(state, text, selectedConclusion);
    saveState(state);
    updateTopBar();
    playTone("success", state.settings.soundEnabled);
    renderReflection();
  });
  $("btn-goto-quiz").addEventListener("click", () => setReflectionSubStep(2));
  $("quiz-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const answersMap = {};
    for (const q of QUIZ_DATA) {
      const checked = document.querySelector(`input[name="quiz-${q.id}"]:checked`);
      if (!checked) {
        showToast(`Lengkapi jawaban soal nomor ${QUIZ_DATA.indexOf(q) + 1} terlebih dahulu.`);
        return;
      }
      answersMap[q.id] = Number(checked.value);
    }

    const result = submitQuiz(state, answersMap);
    saveState(state);
    saveCurrentSessionToLeaderboard();
    updateTopBar();
    playTone(result.score >= 80 ? "success" : "click", state.settings.soundEnabled);
    renderReflection();
  });
  $("btn-goto-summary").addEventListener("click", () => setReflectionSubStep(3));
  $("btn-copy-summary").addEventListener("click", copySummaryToClipboard);
  $("btn-print-summary").addEventListener("click", () => window.print());
  $("btn-summary-to-missions").addEventListener("click", () => navigateTo("screen-missions"));
  $("btn-summary-to-profile").addEventListener("click", () => navigateTo("screen-profile"));

  // Layar 9: Profil & Peringkat
  $("btn-profile-back").addEventListener("click", () => navigateTo("screen-missions"));
  $("btn-reset-progress").addEventListener("click", () => {
    openConfirmModal({
      title: "Reset Progres Sesi?",
      message: "Semua poin, lencana, dan progres level pada sesi ini akan dihapus agar perangkat siap untuk siswa berikutnya.",
      confirmLabel: "Reset Progres",
      extraCheckboxLabel: "Sekaligus bersihkan Papan Peringkat Lokal di perangkat ini",
      onConfirm: () => {
        const wipeLb = $("modal-extra-checkbox").checked;
        if (wipeLb) {
          clearLeaderboard();
        }
        state = resetSessionState(state.settings);
        saveState(state);
        closeConfirmModal();
        showToast("Progres sesi berhasil dibersihkan.");
        navigateTo("screen-home");
      }
    });
  });

  // Layar 10: Info & Panduan Guru
  $("btn-info-back").addEventListener("click", () => {
    const target = state.navigation.previousScreen;
    const safeTarget = SCREENS.includes(target) && target !== "screen-info" ? target : "screen-home";
    navigateTo(safeTarget);
  });
  $("btn-toggle-leaderboard").addEventListener("click", () => {
    state.settings.showLeaderboard = !state.settings.showLeaderboard;
    saveState(state);
    renderInfo();
    showToast(
      state.settings.showLeaderboard
        ? "Papan Peringkat Lokal ditampilkan."
        : "Papan Peringkat Lokal disembunyikan."
    );
  });
  $("btn-info-sound").addEventListener("click", () => {
    state.settings.soundEnabled = !state.settings.soundEnabled;
    saveState(state);
    updateTopBar();
    renderInfo();
    playTone("click", state.settings.soundEnabled);
  });

  // Modal konfirmasi
  $("modal-cancel-btn").addEventListener("click", closeConfirmModal);
  $("modal-confirm-btn").addEventListener("click", () => {
    if (typeof modalConfirmHandler === "function") {
      modalConfirmHandler();
    }
  });
  $("confirm-modal").addEventListener("click", (e) => {
    if (e.target === $("confirm-modal")) closeConfirmModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("confirm-modal").hidden) {
      closeConfirmModal();
    }
  });
}

function applyUrlControls() {
  const params = new URLSearchParams(window.location.search);
  const peringkat = params.get("peringkat");
  if (peringkat && peringkat.toLowerCase() === "off") {
    state.settings.showLeaderboard = false;
    saveState(state);
  }
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Abaikan jika browser menonaktifkan service worker
    });
  }
}

function init() {
  applyUrlControls();
  bindEvents();
  registerServiceWorker();

  const initialScreen = SCREENS.includes(state.navigation.currentScreen)
    ? state.navigation.currentScreen
    : "screen-home";
  navigateTo(initialScreen, { scrollTop: false });
}

init();
