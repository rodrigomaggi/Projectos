// ========================================== //
// PÁDEL MATCH WATCH - CORE APPLICATION LOGIC  //
// ========================================== //

// 1. STATE
let state = {
  teamA: "RODRIGO/MIGUEL",
  teamB: "JUAN/PEDRO",
  playerA1: "RODRIGO",
  playerA2: "MIGUEL",
  playerB1: "JUAN",
  playerB2: "PEDRO",

  // serveRotation[0] = game1 server, [1] = game2 server, [2] = game3, [3] = game4
  // Cycle repeats every 4 games: [0]%4, [1]%4, [2]%4, [3]%4
  serveRotation: ["A1", "B1", "A2", "B2"],

  scoreA: 0,
  scoreB: 0,
  isTieBreak: false,
  tieBreakA: 0,
  tieBreakB: 0,
  gamesA: 0,
  gamesB: 0,
  setHistory: [],
  setsA: 0,
  setsB: 0,
  matchEnded: false,
  winner: null,
  lastSetJustFinished: false, // true justo después de ganar un set, hasta el primer punto del siguiente

  // Flow flags
  playersConfigured: false,    // Has setup modal been completed?
  firstServeSet: false,        // Has game 1 server been chosen?
  secondServeSet: false,       // Has game 2 server been chosen?
  waitingForSecondServe: false,// Are we blocking scoring until game 2 server is chosen?

  // Config
  setsToWin: 2,
  goldenPoint: true,
  audioEnabled: true,
  vibrateEnabled: true
};

let undoStack = [];
let matchHistoryLog = [];

const SCORE_LABELS = { 0: "0", 1: "15", 2: "30", 3: "40", 4: "AV" };

// 2. DOM ELEMENTS
const el = {
  body: document.body,
  toast: document.getElementById("toast"),

  // Watch zones
  wBtnTeamA: document.getElementById("btn-team-a"),
  wBtnTeamB: document.getElementById("btn-team-b"),
  wNameA: document.getElementById("w-name-a"),
  wNameB: document.getElementById("w-name-b"),
  wScoreA: document.getElementById("w-score-a"),
  wScoreB: document.getElementById("w-score-b"),
  wSetsA: document.getElementById("w-sets-a"),
  wSetsB: document.getElementById("w-sets-b"),
  wSetsSummary: document.getElementById("w-current-sets-summary"),
  wBtnSetup: document.getElementById("btn-watch-setup"),
  wBtnMenu: document.getElementById("btn-watch-menu"),

  // Watch modals
  wModalSetup: document.getElementById("watch-modal-setup"),
  wSetupPlayerA1: document.getElementById("setup-player-a1"),
  wSetupPlayerA2: document.getElementById("setup-player-a2"),
  wSetupPlayerB1: document.getElementById("setup-player-b1"),
  wSetupPlayerB2: document.getElementById("setup-player-b2"),
  wBtnSetupStart: document.getElementById("btn-watch-setup-start"),

  wModalFirstServe: document.getElementById("watch-modal-first-serve"),
  wModalSecondServe: document.getElementById("watch-modal-second-serve"),

  wModalWin: document.getElementById("watch-modal-win"),
  wWinTitle: document.getElementById("watch-win-title"),
  wWinSubtitle: document.getElementById("watch-win-subtitle"),
  wBtnWinReset: document.getElementById("btn-watch-win-reset"),

  wModalMenu: document.getElementById("watch-modal-menu"),
  wBtnMenuGolden: document.getElementById("btn-watch-menu-toggle-golden"),
  wBtnMenuAudio: document.getElementById("btn-watch-menu-toggle-audio"),
  wBtnMenuReset: document.getElementById("btn-watch-menu-reset"),
  wBtnMenuClose: document.getElementById("btn-watch-menu-close"),
  wIndicatorGolden: document.getElementById("w-indicator-golden"),
  wIndicatorAudio: document.getElementById("w-indicator-audio"),

  // Phone
  btnToggleView: document.getElementById("btn-toggle-view-type"),
  inputPlayerA1: document.getElementById("input-player-a1"),
  inputPlayerA2: document.getElementById("input-player-a2"),
  inputPlayerB1: document.getElementById("input-player-b1"),
  inputPlayerB2: document.getElementById("input-player-b2"),
  pScoreA: document.getElementById("p-score-a"),
  pScoreB: document.getElementById("p-score-b"),
  boxScoreA: document.getElementById("box-score-a"),
  boxScoreB: document.getElementById("box-score-b"),
  btnPhoneA: document.getElementById("btn-phone-score-a"),
  btnPhoneB: document.getElementById("btn-phone-score-b"),
  pSetsHistoryA: document.getElementById("p-sets-history-a"),
  pSetsHistoryB: document.getElementById("p-sets-history-b"),
  pSetsSummary: document.getElementById("p-sets-summary"),
  btnPhoneUndo: document.getElementById("btn-phone-undo"),
  btnPhoneReset: document.getElementById("btn-phone-reset"),
  btnPhoneFinish: document.getElementById("btn-phone-finish"),
  rulesText: document.getElementById("rules-text"),
  selectServe1: document.getElementById("select-serve-1"),
  selectServe2: document.getElementById("select-serve-2"),
  rotationStepsDisplay: document.getElementById("rotation-steps-display"),
  dotA1: document.getElementById("dot-a1"),
  dotA2: document.getElementById("dot-a2"),
  dotB1: document.getElementById("dot-b1"),
  dotB2: document.getElementById("dot-b2"),
  selectSets: document.getElementById("select-sets"),
  checkGoldenPoint: document.getElementById("check-golden-point"),
  checkAudio: document.getElementById("check-audio"),
  checkVibrate: document.getElementById("check-vibrate"),
  emptyHistory: document.getElementById("empty-history"),
  historyList: document.getElementById("history-list")
};

// ========================================== //
// 3. INIT
// ========================================== //
window.addEventListener("DOMContentLoaded", () => {
  autoDetectView();
  window.addEventListener("resize", autoDetectView);
  loadFromStorage();
  setupEventListeners();
  updateUI();

  // If in watch mode and players not configured yet, show setup right away
  if (isWatchMode() && !state.playersConfigured) {
    showSetupModal();
  }

  registerServiceWorker();
});

function isWatchMode() {
  return el.body.classList.contains("view-watch");
}

function autoDetectView() {
  if (!el.body.classList.contains("view-watch") && !el.body.classList.contains("view-phone")) {
    const compact = window.innerWidth <= 480 && window.innerHeight <= 640;
    el.body.classList.add(compact ? "view-watch" : "view-phone");
  }
}

// ========================================== //
// 4. STORAGE
// ========================================== //
function saveToStorage() {
  localStorage.setItem("padel-watch-settings", JSON.stringify({
    setsToWin: state.setsToWin,
    goldenPoint: state.goldenPoint,
    audioEnabled: state.audioEnabled,
    vibrateEnabled: state.vibrateEnabled,
    playerA1: state.playerA1,
    playerA2: state.playerA2,
    playerB1: state.playerB1,
    playerB2: state.playerB2,
    serveRotation: state.serveRotation,
    playersConfigured: state.playersConfigured,
    firstServeSet: state.firstServeSet,
    secondServeSet: state.secondServeSet
  }));
  localStorage.setItem("padel-watch-history", JSON.stringify(matchHistoryLog));
}

function loadFromStorage() {
  const raw = localStorage.getItem("padel-watch-settings");
  if (raw) {
    const c = JSON.parse(raw);
    state.setsToWin = parseInt(c.setsToWin) || 2;
    state.goldenPoint = c.goldenPoint !== undefined ? c.goldenPoint : true;
    state.audioEnabled = c.audioEnabled !== undefined ? c.audioEnabled : true;
    state.vibrateEnabled = c.vibrateEnabled !== undefined ? c.vibrateEnabled : true;
    state.playerA1 = c.playerA1 || "RODRIGO";
    state.playerA2 = c.playerA2 || "MIGUEL";
    state.playerB1 = c.playerB1 || "JUAN";
    state.playerB2 = c.playerB2 || "PEDRO";
    state.serveRotation = c.serveRotation || ["A1", "B1", "A2", "B2"];
    state.playersConfigured = c.playersConfigured || false;
    state.firstServeSet = c.firstServeSet || false;
    state.secondServeSet = c.secondServeSet || false;
  }

  updateTeams();
  syncPhoneInputs();
  // FIX: Only sync dropdowns display, never rebuild the rotation from UI
  syncServeDropdownsDisplay();

  const hist = localStorage.getItem("padel-watch-history");
  if (hist) {
    matchHistoryLog = JSON.parse(hist);
    renderHistory();
  }
}

function syncPhoneInputs() {
  el.inputPlayerA1.value = state.playerA1;
  el.inputPlayerA2.value = state.playerA2;
  el.inputPlayerB1.value = state.playerB1;
  el.inputPlayerB2.value = state.playerB2;
  el.selectSets.value = state.setsToWin.toString();
  el.checkGoldenPoint.checked = state.goldenPoint;
  el.checkAudio.checked = state.audioEnabled;
  el.checkVibrate.checked = state.vibrateEnabled;
}

// ========================================== //
// 5. EVENT LISTENERS
// ========================================== //
function setupEventListeners() {
  // View toggle
  el.btnToggleView.addEventListener("click", () => {
    if (el.body.classList.contains("view-watch")) {
      el.body.classList.replace("view-watch", "view-phone");
      el.btnToggleView.textContent = "Vista Reloj";
    } else {
      el.body.classList.replace("view-phone", "view-watch");
      el.btnToggleView.textContent = "Vista Teléfono";
      if (!state.playersConfigured) showSetupModal();
    }
  });

  // Phone player name inputs
  ["A1","A2","B1","B2"].forEach(key => {
    const field = el[`inputPlayer${key}`];
    const prop = `player${key}`;
    field.addEventListener("input", e => {
      state[prop] = e.target.value.toUpperCase().trim() || field.defaultValue;
      updateTeams();
      // FIX: Only refresh option labels, never rebuild rotation
      syncServeDropdownsDisplay();
      updateUI();
      saveToStorage();
    });
  });

  // Phone serve selects — only active when serve hasn't been locked in yet
  el.selectServe1.addEventListener("change", e => {
    // Only allow changing if first serve hasn't been confirmed yet
    if (!state.firstServeSet) {
      handleServe1Change(e.target.value);
      updateUI();
      saveToStorage();
    }
  });
  el.selectServe2.addEventListener("change", e => {
    // Only allow changing if second serve hasn't been confirmed yet
    if (!state.secondServeSet) {
      handleServe2Change(e.target.value);
      updateUI();
      saveToStorage();
    }
  });

  // Scoring — watch tap zones
  el.wBtnTeamA.addEventListener("click", e => {
    if (e.target.closest(".watch-center-pill")) return;
    scorePoint("A");
  });
  el.wBtnTeamB.addEventListener("click", e => {
    if (e.target.closest(".watch-center-pill")) return;
    scorePoint("B");
  });

  // Scoring — phone buttons
  el.btnPhoneA.addEventListener("click", () => scorePoint("A"));
  el.btnPhoneB.addEventListener("click", () => scorePoint("B"));

  // Undo
  el.btnPhoneUndo.addEventListener("click", triggerUndo);

  // Reset
  el.btnPhoneReset.addEventListener("click", resetMatchPrompt);
  el.wBtnMenuReset.addEventListener("click", () => {
    resetMatch();
    el.wModalMenu.classList.add("hidden");
    showToast("Partido reiniciado");
  });

  // Watch center pill buttons
  el.wBtnSetup.addEventListener("click", () => showSetupModal());
  el.wBtnMenu.addEventListener("click", () => el.wModalMenu.classList.remove("hidden"));
  el.wBtnMenuClose.addEventListener("click", () => el.wModalMenu.classList.add("hidden"));
  el.wBtnWinReset.addEventListener("click", () => {
    resetMatch();
    el.wModalWin.classList.add("hidden");
  });

  // Watch menu toggles
  el.wBtnMenuGolden.addEventListener("click", () => {
    state.goldenPoint = !state.goldenPoint;
    el.checkGoldenPoint.checked = state.goldenPoint;
    updateUI();
    saveToStorage();
    showToast(state.goldenPoint ? "Punto de Oro activo" : "Ventaja activa");
  });
  el.wBtnMenuAudio.addEventListener("click", () => {
    state.audioEnabled = !state.audioEnabled;
    el.checkAudio.checked = state.audioEnabled;
    updateUI();
    saveToStorage();
    showToast(state.audioEnabled ? "Audio activo" : "Audio silenciado");
  });

  // Phone settings
  el.selectSets.addEventListener("change", e => {
    state.setsToWin = parseInt(e.target.value);
    updateUI();
    saveToStorage();
  });
  el.checkGoldenPoint.addEventListener("change", e => {
    state.goldenPoint = e.target.checked;
    updateUI();
    saveToStorage();
    showToast(state.goldenPoint ? "Punto de Oro" : "Ventaja Tradicional");
  });
  el.checkAudio.addEventListener("change", e => {
    state.audioEnabled = e.target.checked;
    updateUI();
    saveToStorage();
  });
  el.checkVibrate.addEventListener("change", e => {
    state.vibrateEnabled = e.target.checked;
    updateUI();
    saveToStorage();
  });

  // Finish & save
  el.btnPhoneFinish.addEventListener("click", () => {
    if (state.matchEnded) {
      saveMatchToHistory();
      resetMatch();
      showToast("Partido guardado");
    }
  });

  // Setup modal
  el.wBtnSetupStart.addEventListener("click", handleSetupStart);

  // First serve modal buttons (static — names populated dynamically)
  document.getElementById("btn-first-serve-a1").addEventListener("click", () => confirmFirstServe("A1"));
  document.getElementById("btn-first-serve-a2").addEventListener("click", () => confirmFirstServe("A2"));
  document.getElementById("btn-first-serve-b1").addEventListener("click", () => confirmFirstServe("B1"));
  document.getElementById("btn-first-serve-b2").addEventListener("click", () => confirmFirstServe("B2"));

  // Página 1 del setup → siguiente
  document.getElementById("btn-setup-page1-next").addEventListener("click", () => {
    // Leer y guardar configuración de juego
    const setupSets = document.getElementById("setup-select-sets");
    if (setupSets) {
      state.setsToWin = parseInt(setupSets.value);
      el.selectSets.value = setupSets.value;
    }
    el.checkGoldenPoint.checked = state.goldenPoint;
    el.checkAudio.checked = state.audioEnabled;
    el.checkVibrate.checked = state.vibrateEnabled;
    saveToStorage();

    // Ir a página 2
    document.getElementById("setup-page-1").style.display = "none";
    document.getElementById("setup-page-2").style.display = "";
  });

  // Página 2 → volver
  document.getElementById("btn-setup-page2-back").addEventListener("click", () => {
    document.getElementById("setup-page-1").style.display = "";
    document.getElementById("setup-page-2").style.display = "none";
  });

  // Toggles en página 1 del setup
  document.getElementById("setup-toggle-golden").addEventListener("click", () => {
    state.goldenPoint = !state.goldenPoint;
    syncSetupIndicators();
    updateUI();
  });
  document.getElementById("setup-toggle-audio").addEventListener("click", () => {
    state.audioEnabled = !state.audioEnabled;
    syncSetupIndicators();
    updateUI();
  });
  document.getElementById("setup-toggle-vibrate").addEventListener("click", () => {
    state.vibrateEnabled = !state.vibrateEnabled;
    syncSetupIndicators();
    updateUI();
  });


}

// ========================================== //
// 6. SETUP MODAL
// ========================================== //
function showSetupModal() {
  // Poblar campos con valores actuales
  el.wSetupPlayerA1.value = state.playerA1;
  el.wSetupPlayerA2.value = state.playerA2;
  el.wSetupPlayerB1.value = state.playerB1;
  el.wSetupPlayerB2.value = state.playerB2;

  // Sincronizar controles de configuración
  const setupSets = document.getElementById("setup-select-sets");
  if (setupSets) setupSets.value = state.setsToWin.toString();
  syncSetupIndicators();

  // Arrancar siempre en página 1
  document.getElementById("setup-page-1").style.display = "";
  document.getElementById("setup-page-2").style.display = "none";

  hideAllModals();
  el.wModalSetup.classList.remove("hidden");
}

function syncSetupIndicators() {
  const indGolden  = document.getElementById("setup-indicator-golden");
  const indAudio   = document.getElementById("setup-indicator-audio");
  const indVibrate = document.getElementById("setup-indicator-vibrate");
  if (indGolden)  { indGolden.textContent  = state.goldenPoint      ? "SÍ" : "NO"; indGolden.className  = `status-indicator ${state.goldenPoint      ? "active" : ""}`; }
  if (indAudio)   { indAudio.textContent   = state.audioEnabled     ? "SÍ" : "NO"; indAudio.className   = `status-indicator ${state.audioEnabled     ? "active" : ""}`; }
  if (indVibrate) { indVibrate.textContent = state.vibrateEnabled   ? "SÍ" : "NO"; indVibrate.className = `status-indicator ${state.vibrateEnabled   ? "active" : ""}`; }
}

function handleSetupStart() {
  // Read names
  const a1 = el.wSetupPlayerA1.value.trim().toUpperCase();
  const a2 = el.wSetupPlayerA2.value.trim().toUpperCase();
  const b1 = el.wSetupPlayerB1.value.trim().toUpperCase();
  const b2 = el.wSetupPlayerB2.value.trim().toUpperCase();

  state.playerA1 = a1 || "JUGADOR 1";
  state.playerA2 = a2 || "JUGADOR 2";
  state.playerB1 = b1 || "JUGADOR 3";
  state.playerB2 = b2 || "JUGADOR 4";
  state.playersConfigured = true;

  // El primer servidor se elige en el modal dedicado (watch-modal-first-serve)
  // que se abre automáticamente cuando el usuario toca para anotar el primer punto.
  state.firstServeSet = false;
  state.secondServeSet = false;
  state.waitingForSecondServe = false;

  updateTeams();
  syncPhoneInputs();
  syncServeDropdownsDisplay();
  saveToStorage();

  el.wModalSetup.classList.add("hidden");
  updateUI();

  showToast("¡Listo! Toca para elegir quién saca");
}

// ========================================== //
// 7. SERVE FLOW
// ========================================== //

// Called when user taps to score a point
function scorePoint(team) {
  if (state.matchEnded) return;

  // GATE 1: Players not configured yet
  if (!state.playersConfigured) {
    showSetupModal();
    return;
  }

  // GATE 2: Game 1 server not chosen yet
  // (only reached if user skipped setup and went straight to scoring)
  if (!state.firstServeSet) {
    openFirstServeModal();
    return;
  }

  // GATE 3: Waiting for game 2 server choice (set after game 1 ends)
  if (state.waitingForSecondServe) {
    openSecondServeModal();
    return;
  }

  // All good — register the point
  saveState();
  state.lastSetJustFinished = false; // ya empezó el nuevo set

  if (state.isTieBreak) {
    handleTieBreakPoint(team);
  } else {
    handleNormalPoint(team);
  }

  updateUI();
  saveToStorage();
}

// Open first-serve modal and update player name labels
// (fallback path — normally the setup modal handles this)
function openFirstServeModal() {
  document.getElementById("name-a1-display").textContent = state.playerA1;
  document.getElementById("name-a2-display").textContent = state.playerA2;
  document.getElementById("name-b1-display").textContent = state.playerB1;
  document.getElementById("name-b2-display").textContent = state.playerB2;
  hideAllModals();
  el.wModalFirstServe.classList.remove("hidden");
}

// User picked who serves game 1 (from the standalone first-serve modal)
function confirmFirstServe(serverKey) {
  state.serveRotation[0] = serverKey;
  state.serveRotation[2] = getTeammate(serverKey);
  state.firstServeSet = true;
  el.wModalFirstServe.classList.add("hidden");

  syncServeDropdownsDisplay();
  updateUI();
  saveToStorage();

  const name = getPlayerName(serverKey);
  speakCustom(`Juego 1. Saca ${name}`);
  showToast(`Juego 1 — Saca: ${name}`);
}

// Open second-serve modal: only shows players from the opposing team
function openSecondServeModal() {
  const container = document.getElementById("second-serve-options");
  container.innerHTML = "";

  const firstTeam = state.serveRotation[0].charAt(0); // "A" or "B"
  const options = firstTeam === "A"
    ? [["B1", state.playerB1], ["B2", state.playerB2]]
    : [["A1", state.playerA1], ["A2", state.playerA2]];

  options.forEach(([key, name]) => {
    const btn = document.createElement("button");
    btn.className = "watch-menu-item";
    btn.innerHTML = `<span>🎾 ${name}</span>`;
    btn.onclick = () => confirmSecondServe(key);
    container.appendChild(btn);
  });

  hideAllModals();
  el.wModalSecondServe.classList.remove("hidden");
}

// User picked who serves game 2 — now the full rotation is known
function confirmSecondServe(serverKey) {
  // FIX: Build full rotation from the two confirmed servers,
  // preserving the original game-1 server choice exactly.
  state.serveRotation[1] = serverKey;
  // [2] was already set when game-1 server was confirmed (teammate of [0])
  // [3] = teammate of game-2 server
  state.serveRotation[3] = getTeammate(serverKey);

  state.secondServeSet = true;
  state.waitingForSecondServe = false;

  el.wModalSecondServe.classList.add("hidden");

  // FIX: Sync display only, never rebuild rotation from UI selects
  syncServeDropdownsDisplay();
  updateUI();
  saveToStorage();

  const name = getPlayerName(serverKey);
  speakCustom(`Juego 2. Saca ${name}`);
  showToast(`Juego 2 — Saca: ${name}`);
}

// Utility: close every watch modal overlay
function hideAllModals() {
  el.wModalSetup.classList.add("hidden");
  el.wModalFirstServe.classList.add("hidden");
  el.wModalSecondServe.classList.add("hidden");
  el.wModalMenu.classList.add("hidden");
  el.wModalWin.classList.add("hidden");
}

// ========================================== //
// 8. POINT LOGIC
// ========================================== //
function handleNormalPoint(team) {
  let won = false;

  if (team === "A") {
    if (state.scoreA < 3) {
      state.scoreA++;
    } else if (state.scoreA === 3) {
      if (state.scoreB === 3) {
        won = state.goldenPoint ? winGame("A") : (() => { state.scoreA = 4; return false; })();
      } else if (state.scoreB === 4) {
        state.scoreB = 3; // deuce
      } else {
        won = winGame("A");
      }
    } else if (state.scoreA === 4) {
      won = winGame("A");
    }
  } else {
    if (state.scoreB < 3) {
      state.scoreB++;
    } else if (state.scoreB === 3) {
      if (state.scoreA === 3) {
        won = state.goldenPoint ? winGame("B") : (() => { state.scoreB = 4; return false; })();
      } else if (state.scoreA === 4) {
        state.scoreA = 3;
      } else {
        won = winGame("B");
      }
    } else if (state.scoreB === 4) {
      won = winGame("B");
    }
  }

  if (!won) {
    triggerVibration(team === "A" ? "point-a" : "point-b");
    speakCurrentScore();
  }
}

function handleTieBreakPoint(team) {
  if (team === "A") state.tieBreakA++;
  else state.tieBreakB++;

  let won = false;
  if (state.tieBreakA >= 7 && (state.tieBreakA - state.tieBreakB) >= 2) won = winGame("A");
  else if (state.tieBreakB >= 7 && (state.tieBreakB - state.tieBreakA) >= 2) won = winGame("B");

  if (!won) {
    triggerVibration(team === "A" ? "point-a" : "point-b");
    speakCurrentScore();
  }
}

function winGame(team) {
  state.scoreA = 0;
  state.scoreB = 0;
  state.tieBreakA = 0;
  state.tieBreakB = 0;
  state.isTieBreak = false;

  if (team === "A") state.gamesA++;
  else state.gamesB++;

  checkSetWin(team);
  return true;
}

function checkSetWin(winningTeam) {
  const diff = Math.abs(state.gamesA - state.gamesB);

  if (state.gamesA >= 6 && diff >= 2) {
    winSet("A");
    return;
  }
  if (state.gamesB >= 6 && diff >= 2) {
    winSet("B");
    return;
  }
  if (state.gamesA === 6 && state.gamesB === 6) {
    state.isTieBreak = true;
    showToast("¡Tie-Break!");
    triggerVibration("tiebreak");
    speakCustom(`Tie break. Saca ${getPlayerName(getCurrentServerKey())}`);
    return;
  }

  // Normal game won — check if this is the end of game 1 (total games in set = 1)
  const totalGamesInSet = state.gamesA + state.gamesB;
  const completedSetsTotal = state.setHistory.reduce((s, set) => s + set.a + set.b, 0);
  const isFirstGameOfMatch = completedSetsTotal === 0 && totalGamesInSet === 1;

  triggerVibration("game-won");

  if (isFirstGameOfMatch && !state.secondServeSet) {
    // Game 1 just ended — need to ask for game 2 server before continuing
    state.waitingForSecondServe = true;
    const winnerName = getTeamAnnouncementName(winningTeam);
    speakCustom(`Juego ${winnerName}. ¿Quién saca el juego 2?`);
    setTimeout(() => openSecondServeModal(), 400);
  } else {
    const nextServer = getPlayerName(getCurrentServerKey());
    const winnerName = getTeamAnnouncementName(winningTeam);
    speakCustom(`Juego ${winnerName}. ${state.gamesA} a ${state.gamesB}. Saca ${nextServer}`);
  }
}

function winSet(winningTeam) {
  state.setHistory.push({ a: state.gamesA, b: state.gamesB });
  state.gamesA = 0;
  state.gamesB = 0;
  state.isTieBreak = false;

  if (winningTeam === "A") state.setsA++;
  else state.setsB++;

  if (state.setsA === state.setsToWin) { winMatch("A"); return; }
  if (state.setsB === state.setsToWin) { winMatch("B"); return; }

  state.lastSetJustFinished = true;
  const winnerName = getTeamAnnouncementName(winningTeam);
  const nextServer = getPlayerName(getCurrentServerKey());
  speakCustom(`Set para ${winnerName}. ${state.setsA} a ${state.setsB} en sets. Saca ${nextServer}`);
  showToast(`Set: ${winnerName}`);
}

function winMatch(winningTeam) {
  state.matchEnded = true;
  state.winner = winningTeam;
  const winnerTeamName = winningTeam === "A" ? state.teamA : state.teamB;
  const winnerAnnouncement = getTeamAnnouncementName(winningTeam);

  triggerVibration("match-won");
  speakCustom(`¡Partido! Ganan ${winnerAnnouncement}. ¡Enhorabuena!`);

  el.wWinTitle.textContent = "¡Campeón!";
  el.wWinSubtitle.textContent = winnerTeamName;
  el.wModalWin.classList.remove("hidden");

  saveMatchToHistory();
  showToast(`¡Ganador: ${winnerTeamName}!`);
}

// ========================================== //
// 9. UNDO
// ========================================== //
function saveState() {
  undoStack.push(JSON.stringify({
    ...state,
    serveRotation: [...state.serveRotation],
    setHistory: JSON.parse(JSON.stringify(state.setHistory))
  }));
  if (undoStack.length > 25) undoStack.shift();
}

function triggerUndo() {
  if (undoStack.length === 0) { showToast("Nada que deshacer"); return; }
  const prev = JSON.parse(undoStack.pop());
  Object.assign(state, prev);
  syncPhoneInputs();
  // FIX: Only refresh display, never rebuild rotation
  syncServeDropdownsDisplay();
  hideAllModals();
  updateUI();
  triggerVibration("undo");
  showToast("Último punto deshecho");
}

// ========================================== //
// 10. RESET
// ========================================== //
function resetMatchPrompt() {
  if (confirm("¿Reiniciar el partido? Se perderá el marcador actual.")) {
    resetMatch();
    showToast("Partido reiniciado");
  }
}

function resetMatch() {
  saveState();
  state.scoreA = 0;
  state.scoreB = 0;
  state.tieBreakA = 0;
  state.tieBreakB = 0;
  state.isTieBreak = false;
  state.gamesA = 0;
  state.gamesB = 0;
  state.setHistory = [];
  state.setsA = 0;
  state.setsB = 0;
  state.matchEnded = false;
  state.winner = null;
  state.lastSetJustFinished = false;
  state.firstServeSet = false;
  state.secondServeSet = false;
  state.waitingForSecondServe = false;
  undoStack = [];
  hideAllModals();
  updateUI();
  saveToStorage();
}

// ========================================== //
// 11. HISTORY
// ========================================== //
function saveMatchToHistory() {
  const dupe = matchHistoryLog.some(m =>
    Date.now() - m.timestamp < 5000 && m.setsA === state.setsA && m.setsB === state.setsB
  );
  if (dupe) return;

  matchHistoryLog.unshift({
    id: `match-${Date.now()}`,
    timestamp: Date.now(),
    dateStr: new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
    teamA: state.teamA,
    teamB: state.teamB,
    setsA: state.setsA,
    setsB: state.setsB,
    setHistory: [...state.setHistory],
    goldenPoint: state.goldenPoint,
    setsToWin: state.setsToWin,
    winner: state.winner
  });

  if (matchHistoryLog.length > 15) matchHistoryLog.pop();
  renderHistory();
  saveToStorage();
}

function deleteMatch(matchId) {
  matchHistoryLog = matchHistoryLog.filter(m => m.id !== matchId);
  renderHistory();
  saveToStorage();
  showToast("Partido eliminado");
}

// ========================================== //
// 12. HAPTICS
// ========================================== //
function triggerVibration(type) {
  if (!state.vibrateEnabled || !navigator.vibrate) return;
  const patterns = {
    "point-a":  [100],
    "point-b":  [100, 60, 100],
    "game-won": [250, 100, 250],
    "set-won":  [400, 100, 100, 100, 400],
    "match-won":[600, 100, 600, 100, 800],
    "tiebreak": [150, 50, 150, 50, 150],
    "undo":     [50, 50, 50]
  };
  if (patterns[type]) navigator.vibrate(patterns[type]);
}

// ========================================== //
// 13. SPEECH
// ========================================== //
function speakCustom(text) {
  if (!state.audioEnabled || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "es-ES";
  u.rate = 1.05;
  u.pitch = 1.0;
  window.speechSynthesis.speak(u);
}

function speakCurrentScore() {
  if (!state.audioEnabled) return;
  let ann = "";
  if (state.isTieBreak) {
    ann = `Tie break, ${state.tieBreakA} a ${state.tieBreakB}`;
  } else if (state.scoreA === 3 && state.scoreB === 3) {
    ann = state.goldenPoint ? "¡Punto de Oro!" : "Iguales";
  } else if (state.scoreA === 4) {
    ann = `Ventaja ${state.teamA}`;
  } else if (state.scoreB === 4) {
    ann = `Ventaja ${state.teamB}`;
  } else {
    const labels = ["cero", "quince", "treinta", "cuarenta"];
    if (state.scoreA === state.scoreB && state.scoreA > 0) {
      ann = `${labels[state.scoreA]} iguales`;
    } else {
      ann = `${labels[state.scoreA]} a ${labels[state.scoreB]}`;
    }
  }
  speakCustom(ann);
}

// ========================================== //
// 14. UI SYNC
// ========================================== //
function updateUI() {
  // Rules text
  el.rulesText.textContent = `${state.goldenPoint ? "Punto de Oro" : "Ventaja"} • Al mejor de ${state.setsToWin} Sets`;

  // Watch menu indicators
  el.wIndicatorGolden.textContent = state.goldenPoint ? "SÍ" : "NO";
  el.wIndicatorGolden.className = `status-indicator ${state.goldenPoint ? "active" : ""}`;
  el.wIndicatorAudio.textContent = state.audioEnabled ? "SÍ" : "NO";
  el.wIndicatorAudio.className = `status-indicator ${state.audioEnabled ? "active" : ""}`;

  const serverKey = getCurrentServerKey();

  // Watch team name labels — show 🎾 next to current server if serve is configured
  if (state.firstServeSet) {
    el.wNameA.textContent = buildWatchTeamLabel("A", serverKey);
    el.wNameB.textContent = buildWatchTeamLabel("B", serverKey);
  } else {
    el.wNameA.textContent = `${state.playerA1} / ${state.playerA2}`;
    el.wNameB.textContent = `${state.playerB1} / ${state.playerB2}`;
  }

  // Watch scores
  if (state.isTieBreak) {
    el.wScoreA.textContent = state.tieBreakA.toString();
    el.wScoreB.textContent = state.tieBreakB.toString();
    el.wSetsA.textContent = `TB • Juegos: ${state.gamesA}`;
    el.wSetsB.textContent = `TB • Juegos: ${state.gamesB}`;
  } else {
    el.wScoreA.textContent = SCORE_LABELS[state.scoreA];
    el.wScoreB.textContent = SCORE_LABELS[state.scoreB];
    el.wSetsA.textContent = `Juegos: ${state.gamesA}`;
    el.wSetsB.textContent = `Juegos: ${state.gamesB}`;
  }

  // Append set history to watch labels
  if (state.setHistory.length > 0) {
    const hist = state.setHistory.map(s => `${s.a}-${s.b}`).join(" / ");
    el.wSetsA.textContent += ` (${hist})`;
    el.wSetsB.textContent += ` (${hist})`;
  }

  // Watch center pill — muestra sets en dorado (si > 0) + juegos, o resultado del set recién terminado
  el.wSetsSummary.innerHTML = buildCenterPillHTML();

  // Phone scores
  if (state.isTieBreak) {
    el.pScoreA.textContent = state.tieBreakA.toString();
    el.pScoreB.textContent = state.tieBreakB.toString();
  } else {
    el.pScoreA.textContent = SCORE_LABELS[state.scoreA];
    el.pScoreB.textContent = SCORE_LABELS[state.scoreB];
  }

  // Advantage glow
  el.boxScoreA.style.borderColor = state.scoreA === 4 ? "var(--neon-blue)" : "";
  el.boxScoreA.style.boxShadow  = state.scoreA === 4 ? "0 0 15px var(--neon-blue-glow)" : "";
  el.boxScoreB.style.borderColor = state.scoreB === 4 ? "var(--neon-padel)" : "";
  el.boxScoreB.style.boxShadow  = state.scoreB === 4 ? "0 0 15px var(--neon-padel-glow)" : "";

  // Phone serve dots
  const showDots = state.firstServeSet;
  el.dotA1.classList.toggle("active", showDots && serverKey === "A1");
  el.dotA2.classList.toggle("active", showDots && serverKey === "A2");
  el.dotB1.classList.toggle("active", showDots && serverKey === "B1");
  el.dotB2.classList.toggle("active", showDots && serverKey === "B2");

  // Rotation preview (phone)
  if (el.rotationStepsDisplay) {
    el.rotationStepsDisplay.innerHTML = "";
    state.serveRotation.forEach((key, idx) => {
      const span = document.createElement("span");
      span.className = `rot-step${(showDots && key === serverKey) ? " active" : ""}`;
      span.textContent = `${idx + 1}º: ${getPlayerName(key)}`;
      el.rotationStepsDisplay.appendChild(span);
      if (idx < 3) {
        const sep = document.createElement("span");
        sep.className = "rot-sep";
        sep.textContent = "➔";
        el.rotationStepsDisplay.appendChild(sep);
      }
    });
  }

  el.pSetsSummary.textContent = `${state.setsA} - ${state.setsB}`;
  renderPhoneSetLists();

  el.btnPhoneFinish.disabled = !state.matchEnded;

  // FIX: Lock phone serve dropdowns once serve is confirmed so user
  // can't accidentally change them mid-match
  if (el.selectServe1) {
    el.selectServe1.disabled = state.firstServeSet;
    el.selectServe2.disabled = state.secondServeSet;
  }
}

// Build the HTML for the center pill:
// — If a set just finished (before first point of new set): show last set result
// — Otherwise: [setsA]· gamesA - gamesB ·[setsB], sets in gold only when > 0
function buildCenterPillHTML() {
  const SET_COLOR = "#f5c542"; // dorado cálido
  const SEP = `<span style="color:#555;font-size:0.7rem;"> · </span>`;

  if (state.lastSetJustFinished && state.setHistory.length > 0) {
    // Formato: 0 (0–6) 1  — sets en dorado, resultado del set en blanco
    const last = state.setHistory[state.setHistory.length - 1];
    const sA = `<span style="color:${SET_COLOR};font-size:0.9rem;font-weight:800;">${state.setsA}</span>`;
    const sB = `<span style="color:${SET_COLOR};font-size:0.9rem;font-weight:800;">${state.setsB}</span>`;
    const result = `<span style="color:#fff;font-size:0.78rem;font-weight:600;">(${last.a}–${last.b})</span>`;
    return `${sA}${SEP}${result}${SEP}${sB}`;
  }

  const hasSets = state.setsA > 0 || state.setsB > 0;
  const games = `<span style="color:#fff;font-size:1rem;font-weight:700;">${state.gamesA}&nbsp;–&nbsp;${state.gamesB}</span>`;

  if (!hasSets) return games;

  const setsA = `<span style="color:${SET_COLOR};font-size:0.8rem;font-weight:800;">${state.setsA}</span>`;
  const setsB = `<span style="color:${SET_COLOR};font-size:0.8rem;font-weight:800;">${state.setsB}</span>`;
  return `${setsA}${SEP}${games}${SEP}${setsB}`;
}

// Build the name label for a team in watch view, inserting 🎾 next to the server
function buildWatchTeamLabel(team, serverKey) {
  const p1key = `${team}1`;
  const p2key = `${team}2`;
  const p1 = getPlayerName(p1key);
  const p2 = getPlayerName(p2key);
  if (serverKey === p1key) return `🎾 ${p1}  ${p2}`;
  if (serverKey === p2key) return `${p1}  🎾 ${p2}`;
  return `${p1} / ${p2}`;
}

function renderPhoneSetLists() {
  el.pSetsHistoryA.innerHTML = "";
  el.pSetsHistoryB.innerHTML = "";

  state.setHistory.forEach(set => {
    const bA = document.createElement("span");
    const bB = document.createElement("span");
    bA.textContent = set.a;
    bB.textContent = set.b;
    if (set.a > set.b) bA.classList.add("winner");
    else bB.classList.add("winner");
    el.pSetsHistoryA.appendChild(bA);
    el.pSetsHistoryB.appendChild(bB);
  });

  if (!state.matchEnded) {
    const aA = document.createElement("span");
    const aB = document.createElement("span");
    aA.textContent = state.gamesA;
    aB.textContent = state.gamesB;
    aA.style.borderStyle = "solid";
    aB.style.borderStyle = "solid";
    el.pSetsHistoryA.appendChild(aA);
    el.pSetsHistoryB.appendChild(aB);
  }
}

function renderHistory() {
  if (matchHistoryLog.length === 0) {
    el.emptyHistory.classList.remove("hidden");
    el.historyList.classList.add("hidden");
    return;
  }
  el.emptyHistory.classList.add("hidden");
  el.historyList.classList.remove("hidden");
  el.historyList.innerHTML = "";

  matchHistoryLog.forEach(match => {
    const item = document.createElement("div");
    item.className = "history-item";
    const sets = match.setHistory.map(s => `${s.a}-${s.b}`).join(", ");
    item.innerHTML = `
      <div class="history-header">
        <span class="history-date">${match.dateStr}</span>
        <button class="btn-delete-history" data-id="${match.id}" title="Eliminar">
          <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        </button>
      </div>
      <div class="history-matchup">
        <span class="history-team-name ${match.winner === "A" ? "winner" : ""}">${match.teamA}</span>
        <span class="history-score">${match.setsA} - ${match.setsB}</span>
        <span class="history-team-name ${match.winner === "B" ? "winner" : ""}">${match.teamB}</span>
      </div>
      <div class="history-details-row">
        <span>Sets: [${sets}]</span>
        <span>${match.goldenPoint ? "Punto de Oro" : "Ventaja"}</span>
      </div>
    `;
    item.querySelector(".btn-delete-history").addEventListener("click", e => {
      e.stopPropagation();
      deleteMatch(e.currentTarget.getAttribute("data-id"));
    });
    el.historyList.appendChild(item);
  });
}

// ========================================== //
// 15. TOAST
// ========================================== //
let toastTimeout;
function showToast(msg) {
  clearTimeout(toastTimeout);
  el.toast.innerHTML = `
    <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <polyline points="22 4 12 14.01 9 11.01"></polyline>
    </svg>
    <span>${msg}</span>
  `;
  el.toast.classList.remove("hidden");
  toastTimeout = setTimeout(() => el.toast.classList.add("hidden"), 2500);
}

// ========================================== //
// 16. PWA
// ========================================== //
function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js")
      .then(r => console.log("[PWA] SW:", r.scope))
      .catch(e => console.error("[PWA]", e));
  }
}

// ========================================== //
// 17. HELPERS
// ========================================== //
function updateTeams() {
  state.teamA = `${state.playerA1} / ${state.playerA2}`;
  state.teamB = `${state.playerB1} / ${state.playerB2}`;
}

function getTeammate(key) {
  const map = { A1: "A2", A2: "A1", B1: "B2", B2: "B1" };
  return map[key] || "A1";
}

function getPlayerName(key) {
  const map = {
    A1: state.playerA1, A2: state.playerA2,
    B1: state.playerB1, B2: state.playerB2
  };
  return map[key] || "";
}

function getTeamAnnouncementName(teamKey) {
  return teamKey === "A"
    ? `${state.playerA1} y ${state.playerA2}`
    : `${state.playerB1} y ${state.playerB2}`;
}

// Returns which player key serves in the current game
function getCurrentServerKey() {
  if (!state.firstServeSet || state.serveRotation.length < 4) {
    return state.serveRotation[0] || "A1";
  }

  const gamesInPastSets = state.setHistory.reduce((sum, s) => sum + s.a + s.b, 0);
  const totalGames = gamesInPastSets + state.gamesA + state.gamesB;

  if (state.isTieBreak) {
    // Tiebreak: server changes every 2 points starting from point 1
    const pts = state.tieBreakA + state.tieBreakB;
    return state.serveRotation[(totalGames + Math.floor((pts + 1) / 2)) % 4];
  }

  return state.serveRotation[totalGames % 4];
}

// FIX: Renamed from updateServeDropdowns.
// This function ONLY updates the text labels and selected values
// in the phone UI dropdowns to reflect state.serveRotation.
// It NEVER calls buildRotation() or modifies state.serveRotation.
function syncServeDropdownsDisplay() {
  if (!el.selectServe1 || !el.selectServe2) return;

  const s1 = state.serveRotation[0] || "A1";
  const s2 = state.serveRotation[1] || "B1";

  // Rebuild option labels with current player names
  el.selectServe1.innerHTML = `
    <option value="A1">${state.playerA1} (Pareja A)</option>
    <option value="A2">${state.playerA2} (Pareja A)</option>
    <option value="B1">${state.playerB1} (Pareja B)</option>
    <option value="B2">${state.playerB2} (Pareja B)</option>
  `;
  el.selectServe1.value = s1;

  const teamA = s1.startsWith("A");
  if (teamA) {
    el.selectServe2.innerHTML = `
      <option value="B1">${state.playerB1} (Pareja B)</option>
      <option value="B2">${state.playerB2} (Pareja B)</option>
    `;
    el.selectServe2.value = s2.startsWith("B") ? s2 : "B1";
  } else {
    el.selectServe2.innerHTML = `
      <option value="A1">${state.playerA1} (Pareja A)</option>
      <option value="A2">${state.playerA2} (Pareja A)</option>
    `;
    el.selectServe2.value = s2.startsWith("A") ? s2 : "A1";
  }

  // Update rotation preview display
  if (el.rotationStepsDisplay) {
    el.rotationStepsDisplay.innerHTML = "";
    const serverKey = getCurrentServerKey();
    const showDots = state.firstServeSet;
    state.serveRotation.forEach((key, idx) => {
      const span = document.createElement("span");
      span.className = `rot-step${(showDots && key === serverKey) ? " active" : ""}`;
      span.textContent = `${idx + 1}º: ${getPlayerName(key)}`;
      el.rotationStepsDisplay.appendChild(span);
      if (idx < 3) {
        const sep = document.createElement("span");
        sep.className = "rot-sep";
        sep.textContent = "➔";
        el.rotationStepsDisplay.appendChild(sep);
      }
    });
  }
}

// These two handlers are only called from the phone dropdowns
// BEFORE the serve has been confirmed (dropdowns are disabled after).
function handleServe1Change(val) {
  state.serveRotation[0] = val;
  state.serveRotation[2] = getTeammate(val);
  syncServeDropdownsDisplay();
}

function handleServe2Change(val) {
  state.serveRotation[1] = val;
  state.serveRotation[3] = getTeammate(val);
  syncServeDropdownsDisplay();
}