
const gamesPage = document.getElementById("gamesPage");
const progressPage = document.getElementById("progressPage");
const gamePage = document.getElementById("gamePage");
const homeSection = document.getElementById("home");
const aboutSection = document.getElementById("about");
const navbar = document.querySelector(".navbar");
const header = document.querySelector(".header");
const loginButton = document.getElementById("loginButton");
const loginButtonLabel = document.getElementById("loginButtonLabel");
const languageSelect = document.getElementById("languageSelect");
const themeSelect = document.getElementById("themeSelect");
const loginDialog = document.getElementById("loginDialog");
const settingsDialog = document.getElementById("settingsDialog");
const settingsButton = document.getElementById("settingsButton");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const loginForm = document.getElementById("loginForm");
const loginEmailInput = document.getElementById("loginEmail");
const loginPasswordInput = document.getElementById("loginPassword");
const loginKicker = document.getElementById("loginKicker");
const loginTitle = document.getElementById("loginTitle");
const loginHelp = document.getElementById("loginHelp");
const loginSubmitButton = document.getElementById("loginSubmitButton");
const authModeToggle = document.getElementById("authModeToggle");
const loginError = document.getElementById("loginError");
const logoutButton = document.getElementById("logoutButton");
const selectedGameTitle = document.getElementById("selectedGameTitle");
const selectedGameDescription = document.getElementById("selectedGameDescription");
const gameReady = document.getElementById("gameReady");
const gamePlayArea = document.getElementById("gamePlayArea");
const levelContainer = document.getElementById("levelContainer");
const progressSummary = document.getElementById("gameProgressSummary");
const progressStatus = document.getElementById("progressStatus");
const questionText = document.getElementById("questionText");
const answerFeedback = document.getElementById("answerFeedback");
const answerOptions = document.getElementById("answerOptions");
const correctCountLabel = document.getElementById("correctCount");
const questionNumberLabel = document.getElementById("questionNumber");
const levelPointsLabel = document.getElementById("levelPoints");
const computerScoreDisplay = document.getElementById("computerScoreDisplay");
const computerScoreLabel = document.getElementById("computerScore");
const onlineScoreDisplay = document.getElementById("onlineScoreDisplay");
const onlineOpponentScoreLabel = document.getElementById("onlineOpponentScore");
const onlineMatchResult = document.getElementById("onlineMatchResult");
const computerModeButton = document.getElementById("computerModeButton");
const onlineModeButton = document.getElementById("onlineModeButton");
const computerModePanel = document.getElementById("computerModePanel");
const onlineModePanel = document.getElementById("onlineModePanel");
const onlineLevelSelect = document.getElementById("onlineLevelSelect");
const createRoomButton = document.getElementById("createRoomButton");
const joinRoomButton = document.getElementById("joinRoomButton");
const roomCodeInput = document.getElementById("roomCodeInput");
const onlineRoomStatus = document.getElementById("onlineRoomStatus");
const waitingRoom = document.getElementById("waitingRoom");
const activeRoomCodeLabel = document.getElementById("activeRoomCode");
const copyRoomCodeButton = document.getElementById("copyRoomCodeButton");
const cancelRoomButton = document.getElementById("cancelRoomButton");
const onlineAuthHint = document.getElementById("onlineAuthHint");
const onlineUnavailableHint = document.getElementById("onlineUnavailableHint");
const progressTrackerStatus = document.getElementById("progressTrackerStatus");
const progressTrackerSummary = document.getElementById("progressTrackerSummary");
const progressTrackerGrid = document.getElementById("progressTrackerGrid");
const onlineChat = document.getElementById("onlineChat");
const chatMessages = document.getElementById("chatMessages");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const reportOpponentButton = document.getElementById("reportOpponentButton");
const blockOpponentButton = document.getElementById("blockOpponentButton");
const gameCatalog = window.ArcadeGameCatalog;
const t = (key, values) => window.MathArcadeLocale.t(key, values);
const taskCount = 10;

let selectedGameId = "";
let selectedLevel = 1;
let selectedPlayMode = "computer";
let questionNumber = 1;
let correctCount = 0;
let computerCorrectCount = 0;
let answerLocked = false;
let gameSession = 0;
let progressLoadSession = 0;
let progressTrackerLoadSession = 0;
let currentUser = null;
let firebaseAuth = null;
let firestore = null;
let firebaseFunctions = null;
let firebaseSetupError = "";
let isSignUpMode = false;
let activeRoomCode = "";
let activeRoomData = null;
let roomActionPending = false;
let opponentUid = "";
let onlineStartedRoomCode = "";
let onlineCompletionRequestedRoom = "";
let roomUnsubscribe = null;
let roomMembersUnsubscribe = null;
let roomMessagesUnsubscribe = null;
let latestRoomMessagesSnapshot = null;
let taskSeed = 0;
const blockedMessageIds = new Set();
const cloudProgressCache = new Map();
const guestProgressCache = new Map();

function createEmptyProgress() {
    return { bestScores: {} };
}

function cleanBestScores(value) {
    const bestScores = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return bestScores;
    }

    for (let level = 1; level <= 10; level += 1) {
        const score = value[String(level)];
        if (Number.isInteger(score) && score >= 0 && score <= taskCount) {
            bestScores[String(level)] = score;
        }
    }
    return bestScores;
}

function configureFirebase() {
    const config = window.mathArcadeFirebaseConfig;
    const requiredConfigKeys = ["apiKey", "authDomain", "projectId", "appId"];

    if (!window.firebase || typeof window.firebase.auth !== "function" ||
        typeof window.firebase.firestore !== "function" ||
        typeof window.firebase.functions !== "function") {
        firebaseSetupError = t("firebaseLoadError");
        return;
    }

    if (!config || requiredConfigKeys.some(key =>
        typeof config[key] !== "string" || !config[key].trim() || config[key].startsWith("YOUR_")
    )) {
        firebaseSetupError = t("setupFirebase");
        return;
    }

    try {
        const app = window.firebase.apps.length
            ? window.firebase.app()
            : window.firebase.initializeApp(config);
        firebaseAuth = app.auth();
        firestore = app.firestore();
        firebaseFunctions = app.functions();
        firebaseAuth.onAuthStateChanged(user => {
            const userChanged = (currentUser && currentUser.uid) !== (user && user.uid);
            currentUser = user;
            if (userChanged) {
                cloudProgressCache.clear();
            }
            updateLoginButton(user);
            updateOnlineAccess();
            if (selectedGameId) {
                loadGameProgress(selectedGameId);
            }
            if (!progressPage.hidden) {
                loadProgressTracker();
            }
        }, error => {
            console.error("Could not read Firebase authentication state.", error);
            progressStatus.textContent = t("accountCheckError");
        });
    } catch (error) {
        console.error("Could not initialize Firebase Authentication and Firestore.", error);
        firebaseSetupError = t("firebaseInitError");
    }
}

function updateLoginButton(user) {
    const accountLabel = user ? (user.email || t("account")) : "";
    loginButtonLabel.textContent = accountLabel || t("authLogin");
    loginButton.setAttribute("aria-label", accountLabel ? `${t("profile")}: ${accountLabel}` : t("authLogin"));
    logoutButton.hidden = !user;
}

function initializePreferences() {
    const savedTheme = localStorage.getItem("mathArcadeTheme");
    const theme = ["auto", "light", "dark"].includes(savedTheme) ? savedTheme : "auto";
    document.documentElement.dataset.theme = theme;
    themeSelect.value = theme;
    languageSelect.value = window.MathArcadeLocale.getLocale();
    window.MathArcadeLocale.apply();
}

function updateOnlineAccess() {
    const game = selectedGameId ? gameCatalog.get(selectedGameId) : null;
    const supportsOnline = !game || game.supportsOnline !== false;
    onlineModeButton.disabled = !supportsOnline;
    onlineUnavailableHint.hidden = supportsOnline;
    const cloudReady = Boolean(firestore && firebaseFunctions);
    onlineAuthHint.textContent = !cloudReady
        ? t("firebaseUnavailable")
        : (!currentUser ? t("signInForOnline") : "");
    const levelAvailable = onlineLevelSelect.options.length > 0;
    const roomUnavailable = roomActionPending || Boolean(activeRoomCode);
    createRoomButton.disabled = !currentUser || !firestore || !firebaseFunctions || !levelAvailable || roomUnavailable;
    joinRoomButton.disabled = !currentUser || !firestore || !firebaseFunctions || !levelAvailable || roomUnavailable;
}

function setAuthMode(signUp) {
    isSignUpMode = signUp;
    loginKicker.textContent = t("account");
    loginTitle.textContent = signUp ? t("authSignupTitle") : t("authLoginTitle");
    loginHelp.textContent = signUp ? t("authSignupHelp") : t("authLoginHelp");
    loginSubmitButton.textContent = signUp ? t("authCreateAccount") : t("authLogin");
    authModeToggle.textContent = signUp ? t("authAlreadyAccount") : t("authNeedAccount");
    loginPasswordInput.autocomplete = signUp ? "new-password" : "current-password";
}

function getFirebaseErrorMessage(error) {
    const code = error && error.code;
    const messageKeys = {
        "auth/email-already-in-use": "errorEmailInUse",
        "auth/invalid-email": "errorInvalidEmail",
        "auth/invalid-credential": "errorInvalidCredentials",
        "auth/invalid-login-credentials": "errorInvalidCredentials",
        "auth/operation-not-allowed": "errorAuthDisabled",
        "auth/too-many-requests": "errorTooManyAttempts",
        "auth/user-not-found": "errorInvalidCredentials",
        "auth/weak-password": "errorWeakPassword",
        "auth/wrong-password": "errorInvalidCredentials",
        "auth/network-request-failed": "errorNetwork",
        "permission-denied": "errorProgressPermission",
        "unavailable": "errorCloudUnavailable",
        "functions/unauthenticated": "authRequired",
        "functions/not-found": "roomNotFound",
        "functions/failed-precondition": "roomAlreadyStarted",
        "functions/resource-exhausted": "chatRateLimited",
        "functions/invalid-argument": "chatFiltered",
        "functions/permission-denied": "roomPermissionDenied"
    };

    if (code && messageKeys[code]) {
        return t(messageKeys[code]);
    }

    console.error("Firebase request failed.", error);
    return t("errorFirebaseRequest");
}

function updateSelectedMode(mode) {
    document.querySelectorAll(".game-launch-card").forEach(card => {
        card.classList.toggle("selected", card.dataset.mode === mode);
    });
}

function reopenOnlineChat() {
    chatInput.disabled = false;
    chatForm.querySelector("button[type='submit']").disabled = false;
    reportOpponentButton.disabled = false;
    blockOpponentButton.disabled = false;
    document.querySelectorAll("[data-chat-reaction]").forEach(button => {
        button.disabled = false;
    });
}

function showPage(page) {
    if (page !== "game") {
        gameSession += 1;
    }

    homeSection.hidden = page !== "home";
    aboutSection.hidden = page !== "about";
    gamesPage.hidden = page !== "games";
    progressPage.hidden = page !== "progress";
    gamePage.hidden = page !== "game";
    header.hidden = page === "game";

    const activeNavLink = {
        home: "navHome",
        games: "navGames",
        progress: "navProgress",
        about: "navAbout"
    }[page];
    navbar.querySelectorAll("a").forEach(link => {
        const isActive = link.id === activeNavLink;
        link.classList.toggle("active", isActive);
        if (isActive) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    if (page !== "home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
}

function closeActiveRoom() {
    const roomCode = activeRoomCode;
    const wasWaiting = activeRoomData && activeRoomData.status === "waiting";
    stopOnlineListeners();
    activeRoomCode = "";
    activeRoomData = null;
    onlineCompletionRequestedRoom = "";
    waitingRoom.hidden = true;
    updateOnlineAccess();

    if (!roomCode || !firebaseFunctions) {
        return;
    }

    const callableName = wasWaiting ? "cancelOnlineRoom" : "leaveOnlineRoom";
    firebaseFunctions.httpsCallable(callableName)({ roomCode })
        .catch(error => console.error("Could not close the online room.", error));
}

function getProgress(gameId) {
    const cache = currentUser ? cloudProgressCache : guestProgressCache;
    return cache.get(gameId) || createEmptyProgress();
}

function getTotalPoints(progress) {
    return Object.values(progress.bestScores)
        .reduce((total, best) => total + best * 10, 0);
}

function getGoldBadgeCount(progress) {
    return Object.values(progress.bestScores)
        .filter(best => best >= 9).length;
}

function renderProgressSummary(progress) {
    progressSummary.textContent = t("progressSummary", {
        points: getTotalPoints(progress),
        badges: getGoldBadgeCount(progress)
    });
    renderOnlineLevelOptions(progress);
}

function renderOnlineLevelOptions(progress) {
    const selected = Math.min(Number(onlineLevelSelect.value) || 1, taskCount);
    onlineLevelSelect.replaceChildren();

    for (let level = 1; level <= taskCount; level += 1) {
        const option = document.createElement("option");
        option.value = String(level);
        option.textContent = `${t("level")} ${level}`;
        onlineLevelSelect.appendChild(option);
    }

    onlineLevelSelect.value = String(selected);
    updateOnlineAccess();
}

function renderLevelButtons(progress) {
    levelContainer.replaceChildren();

    for (let level = 1; level <= 10; level += 1) {
        const hasScore = Object.prototype.hasOwnProperty.call(progress.bestScores, String(level));
        const best = hasScore ? progress.bestScores[String(level)] : null;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "level-card";
        button.dataset.level = String(level);
        button.classList.toggle("has-gold", hasScore && best >= 9);
        button.classList.toggle("is-passed", hasScore && best >= 7);
        button.classList.toggle("is-failed", hasScore && best < 7);
        button.setAttribute("aria-label", hasScore
            ? t("levelStatusLabel", {
                level,
                score: best,
                status: t(best >= 7 ? "passed" : "failed")
            })
            : t("levelUnplayedLabel", { level }));
        button.textContent = hasScore
            ? t("levelStatusLabel", {
                level,
                score: best,
                status: t(best >= 7 ? "passed" : "failed")
            })
            : t("levelUnplayedLabel", { level });
        button.addEventListener("click", () => {
            if (selectedPlayMode === "computer") {
                startGame(level);
            } else {
                onlineLevelSelect.value = String(level);
                onlineModePanel.scrollIntoView({ block: "nearest", behavior: "smooth" });
            }
        });
        levelContainer.appendChild(button);
    }
}

function renderProgressTracker() {
    const gameIds = Object.keys(gameCatalog.all);
    let passedLevels = 0;
    let playedLevelCount = 0;
    let totalPoints = 0;
    let totalBadges = 0;
    progressTrackerGrid.replaceChildren();

    gameIds.forEach(gameId => {
        const progress = getProgress(gameId);
        const scores = progress.bestScores;
        const playedScores = Object.entries(scores);
        const passed = Object.values(scores).filter(score => score >= 7).length;
        const badges = getGoldBadgeCount(progress);
        const points = getTotalPoints(progress);
        passedLevels += passed;
        playedLevelCount += playedScores.length;
        totalPoints += points;
        totalBadges += badges;

        if (playedScores.length === 0) {
            return;
        }

        const card = document.createElement("details");
        card.className = "progress-game-card";
        const summary = document.createElement("summary");
        const title = document.createElement("h2");
        title.textContent = t(`game.${gameId}.title`);
        const scoreSummary = document.createElement("p");
        scoreSummary.textContent = t("progressGameSummary", { passed, points, badges });
        const progressBar = document.createElement("progress");
        progressBar.max = taskCount;
        progressBar.value = passed;
        progressBar.setAttribute("aria-label", scoreSummary.textContent);
        summary.append(title, scoreSummary, progressBar);
        card.appendChild(summary);

        const levelGrid = document.createElement("div");
        levelGrid.className = "progress-level-grid";
        for (let level = 1; level <= taskCount; level += 1) {
            const hasScore = Object.prototype.hasOwnProperty.call(scores, String(level));
            if (!hasScore) {
                continue;
            }
            const score = scores[String(level)];
            const statusKey = score >= 7 ? "passed" : "failed";
            const item = document.createElement("div");
            item.className = `progress-level-item ${statusKey}`;
            const levelLabel = document.createElement("span");
            levelLabel.textContent = `${t("level")} ${level}`;
            const scoreLabel = document.createElement("strong");
            scoreLabel.textContent = t("progressLevelScore", { score });
            const statusLabel = document.createElement("span");
            statusLabel.textContent = t(statusKey);
            item.append(levelLabel, scoreLabel, statusLabel);
            levelGrid.appendChild(item);
        }
        card.appendChild(levelGrid);
        progressTrackerGrid.appendChild(card);
    });

    progressTrackerSummary.textContent = playedLevelCount === 0
        ? t("progressTrackerEmpty")
        : t("progressTrackerSummary", {
        passed: passedLevels,
        total: playedLevelCount,
        points: totalPoints,
        badges: totalBadges
    });
}

async function loadProgressTracker() {
    const requestId = ++progressTrackerLoadSession;
    progressTrackerStatus.textContent = t("progressTrackerLoading");

    if (!currentUser || !firestore) {
        renderProgressTracker();
        progressTrackerStatus.textContent = t("progressTrackerGuest");
        return;
    }

    const userId = currentUser.uid;
    try {
        const snapshot = await firestore.collection("users")
            .doc(userId)
            .collection("gameProgress")
            .get();
        if (requestId !== progressTrackerLoadSession || !currentUser || currentUser.uid !== userId) {
            return;
        }

        Object.keys(gameCatalog.all).forEach(gameId => {
            cloudProgressCache.set(gameId, createEmptyProgress());
        });
        snapshot.forEach(documentSnapshot => {
            if (gameCatalog.get(documentSnapshot.id)) {
                const progress = createEmptyProgress();
                progress.bestScores = cleanBestScores(
                    documentSnapshot.exists ? documentSnapshot.data().bestScores : null
                );
                cloudProgressCache.set(documentSnapshot.id, progress);
            }
        });
        renderProgressTracker();
        progressTrackerStatus.textContent = t("progressTrackerLoaded");
    } catch (error) {
        console.error("Could not load the progress tracker.", error);
        if (requestId !== progressTrackerLoadSession) {
            return;
        }
        renderProgressTracker();
        progressTrackerStatus.textContent = `${getFirebaseErrorMessage(error)} ${t("progressMayNotSync")}`;
    }
}

async function loadGameProgress(gameId) {
    const requestId = ++progressLoadSession;

    if (!currentUser || !firestore) {
        const progress = guestProgressCache.get(gameId) || createEmptyProgress();
        guestProgressCache.set(gameId, progress);
        renderProgressSummary(progress);
        renderLevelButtons(progress);
        progressStatus.textContent = t("guestNotice");
        return;
    }

    const userId = currentUser.uid;
    progressStatus.textContent = t("loadingProgress");

    try {
        const snapshot = await firestore.collection("users")
            .doc(userId)
            .collection("gameProgress")
            .doc(gameId)
            .get();
        if (requestId !== progressLoadSession || selectedGameId !== gameId || currentUser.uid !== userId) {
            return;
        }

        const progress = createEmptyProgress();
        progress.bestScores = cleanBestScores(snapshot.exists ? snapshot.data().bestScores : null);
        cloudProgressCache.set(gameId, progress);
        renderProgressSummary(progress);
        renderLevelButtons(progress);
        progressStatus.textContent = t("cloudLoaded");
    } catch (error) {
        console.error("Could not load cloud game progress.", error);
        if (requestId !== progressLoadSession || selectedGameId !== gameId) {
            return;
        }
        const progress = cloudProgressCache.get(gameId) || createEmptyProgress();
        cloudProgressCache.set(gameId, progress);
        renderProgressSummary(progress);
        renderLevelButtons(progress);
        progressStatus.textContent = `${getFirebaseErrorMessage(error)} ${t("progressMayNotSync")}`;
    }
}

async function saveGameProgress(gameId, level, correct) {
    const userId = currentUser.uid;
    const progressRef = firestore.collection("users")
        .doc(userId)
        .collection("gameProgress")
        .doc(gameId);
    let savedProgress = createEmptyProgress();

    await firestore.runTransaction(async transaction => {
        const snapshot = await transaction.get(progressRef);
        const bestScores = cleanBestScores(snapshot.exists ? snapshot.data().bestScores : null);
        const levelKey = String(level);
        bestScores[levelKey] = Math.max(bestScores[levelKey] || 0, correct);
        savedProgress = { bestScores };
        transaction.set(progressRef, {
            bestScores,
            updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
        });
    });

    return savedProgress;
}

function stopOnlineListeners() {
    [roomUnsubscribe, roomMembersUnsubscribe, roomMessagesUnsubscribe].forEach(unsubscribe => {
        if (unsubscribe) {
            unsubscribe();
        }
    });
    roomUnsubscribe = null;
    roomMembersUnsubscribe = null;
    roomMessagesUnsubscribe = null;
    latestRoomMessagesSnapshot = null;
}

function hashSeed(value) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
        hash ^= value.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

function setPlayMode(mode) {
    const game = selectedGameId ? gameCatalog.get(selectedGameId) : null;
    if (mode === "online" && game && game.supportsOnline === false) {
        mode = "computer";
    }
    selectedPlayMode = mode;
    const computer = mode === "computer";
    computerModeButton.classList.toggle("is-active", computer);
    onlineModeButton.classList.toggle("is-active", !computer);
    computerModePanel.hidden = !computer;
    onlineModePanel.hidden = computer;
    updateOnlineAccess();
}

function showOnlineError(error) {
    console.error("Online room action failed.", error);
    const message = getFirebaseErrorMessage(error);
    if (gamePlayArea.hidden) {
        onlineRoomStatus.textContent = message;
    } else {
        onlineMatchResult.textContent = message;
    }
}

function updateSelectedGameText() {
    selectedGameTitle.textContent = t(`game.${selectedGameId}.title`);
    selectedGameDescription.textContent = t(`game.${selectedGameId}.description`);
}

function selectGame(gameId) {
    const game = gameCatalog.get(gameId);
    if (!game) {
        throw new Error(`Unknown game selected: ${gameId}`);
    }

    stopOnlineListeners();
    activeRoomCode = "";
    activeRoomData = null;
    opponentUid = "";
    onlineStartedRoomCode = "";
    onlineCompletionRequestedRoom = "";
    blockedMessageIds.clear();
    waitingRoom.hidden = true;
    onlineRoomStatus.textContent = "";
    roomCodeInput.value = "";
    selectedGameId = gameId;
    selectedLevel = 1;
    setPlayMode("computer");
    updateSelectedMode(gameId);
    updateSelectedGameText();
    renderOnlineLevelOptions(getProgress(gameId));
    gameReady.hidden = false;
    gamePlayArea.hidden = true;
    levelContainer.replaceChildren();
    progressSummary.textContent = "";
    progressStatus.textContent = "";
    document.getElementById("gameActionButtons").hidden = true;
    showPage("game");
    loadGameProgress(gameId);
}

function startGame(level) {
    if (selectedPlayMode === "online" &&
        (!activeRoomData || activeRoomData.status !== "playing" || !currentUser)) {
        return;
    }

    selectedLevel = level;
    if (selectedGameId === "ludo" && typeof gameCatalog.reset === "function") {
        gameCatalog.reset("ludo");
    }
    questionNumber = 1;
    correctCount = 0;
    computerCorrectCount = 0;
    answerLocked = false;
    taskSeed = activeRoomData ? activeRoomData.seed : Math.floor(Math.random() * 4294967296);
    gameSession += 1;
    correctCountLabel.textContent = "0";
    questionNumberLabel.textContent = "1";
    levelPointsLabel.textContent = "0";
    computerScoreLabel.textContent = "0";
    onlineOpponentScoreLabel.textContent = "0";
    computerScoreDisplay.hidden = selectedPlayMode !== "computer";
    onlineScoreDisplay.hidden = selectedPlayMode !== "online";
    onlineChat.hidden = selectedPlayMode !== "online" || !activeRoomData;
    answerFeedback.textContent = "";
    answerFeedback.className = "answer-feedback";
    gameReady.hidden = true;
    gamePlayArea.hidden = false;
    document.getElementById("gameActionButtons").hidden = false;
    renderTask(gameSession);
}

function renderTask(session) {
    questionText.textContent = t("taskLabel", { level: selectedLevel, task: questionNumber });
    const seed = hashSeed(`${taskSeed}:${selectedGameId}:${selectedLevel}:${questionNumber}`);
    gameCatalog.render(
        selectedGameId,
        selectedLevel,
        questionNumber,
        questionText,
        answerOptions,
        isCorrect => {
            if (session !== gameSession) {
                return;
            }
            handleTaskResult(isCorrect, session);
        },
        seed
    );
}

function computerGetsTaskRight(gameId, level, task) {
    const accuracy = Math.max(0.45, 0.82 - (level - 1) * 0.035);
    const roll = hashSeed(`${gameId}:${level}:${task}:computer`) % 100;
    return roll < accuracy * 100;
}

function handleTaskResult(isCorrect, session) {
    if (answerLocked || session !== gameSession) {
        return;
    }
    answerLocked = true;

    if (isCorrect) {
        correctCount += 1;
        answerFeedback.textContent = t("correctFeedback");
        answerFeedback.className = "answer-feedback correct-feedback";
    } else {
        answerFeedback.textContent = t("wrongFeedback");
        answerFeedback.className = "answer-feedback wrong-feedback";
    }

    if (selectedPlayMode === "computer" && computerGetsTaskRight(selectedGameId, selectedLevel, questionNumber)) {
        computerCorrectCount += 1;
        computerScoreLabel.textContent = String(computerCorrectCount);
    }

    correctCountLabel.textContent = String(correctCount);
    levelPointsLabel.textContent = String(correctCount * 10);
    if (selectedPlayMode === "online") {
        recordOnlineProgress(false).catch(error => {
            console.error("Could not sync online match score.", error);
            onlineMatchResult.textContent = getFirebaseErrorMessage(error);
        });
    }
    window.setTimeout(() => {
        if (session !== gameSession) {
            return;
        }
        if (questionNumber === taskCount) {
            finishLevel(session);
            return;
        }
        questionNumber += 1;
        questionNumberLabel.textContent = String(questionNumber);
        answerFeedback.textContent = "";
        answerFeedback.className = "answer-feedback";
        answerLocked = false;
        renderTask(session);
    }, 650);
}

function mergeBestScore(progress, level, correct) {
    const bestScores = { ...progress.bestScores };
    const key = String(level);
    bestScores[key] = Math.max(bestScores[key] || 0, correct);
    return { bestScores };
}

function getRoomReference(roomCode) {
    return firestore.collection("onlineRooms").doc(roomCode);
}

function subscribeToRoom(roomCode) {
    stopOnlineListeners();
    const roomReference = getRoomReference(roomCode);
    roomUnsubscribe = roomReference.onSnapshot(snapshot => {
        if (!snapshot.exists) {
            onlineRoomStatus.textContent = t("roomError");
            stopOnlineListeners();
            return;
        }

        activeRoomData = snapshot.data();
        if (activeRoomData.status === "playing" && onlineStartedRoomCode !== roomCode) {
            onlineStartedRoomCode = roomCode;
            waitingRoom.hidden = true;
            onlineRoomStatus.textContent = t("roomReady");
            startOnlineMatch().catch(error => {
                console.error("Could not start the online match.", error);
                onlineStartedRoomCode = "";
                showOnlineMessage(t("roomConnectionError"));
            });
        } else if (activeRoomData.status === "finished" && activeRoomData.finishReason === "player_left") {
            if (activeRoomData.leftUid !== (currentUser && currentUser.uid)) {
                gameSession += 1;
                answerLocked = true;
                answerOptions.querySelectorAll("button").forEach(button => {
                    button.disabled = true;
                });
                onlineMatchResult.textContent = t("opponentLeft");
                closeOnlineChat();
            }
        } else if (activeRoomData.status === "finished" && activeRoomData.finishReason === "complete") {
            if (!onlineMatchResult.textContent) {
                onlineMatchResult.textContent = t("matchComplete");
            }
            closeOnlineChat();
        } else if (activeRoomData.status === "cancelled") {
            waitingRoom.hidden = true;
            onlineRoomStatus.textContent = t("roomCancelled");
        }
    }, error => {
        console.error("Could not listen to the online room.", error);
        onlineRoomStatus.textContent = t("roomConnectionError");
    });
}

async function createOnlineRoom() {
    if (!currentUser || !firestore || !firebaseFunctions) {
        onlineRoomStatus.textContent = t("authRequired");
        return;
    }
    if (roomActionPending || activeRoomCode) {
        return;
    }

    const level = Number(onlineLevelSelect.value);
    roomActionPending = true;
    updateOnlineAccess();
    try {
        const createRoom = firebaseFunctions.httpsCallable("createOnlineRoom");
        const result = await createRoom({ gameId: selectedGameId, level });
        const roomCode = result.data.roomCode;
        activeRoomCode = roomCode;
        activeRoomData = {
            gameId: selectedGameId,
            level,
            hostUid: currentUser.uid,
            guestUid: null,
            status: "waiting"
        };
        onlineStartedRoomCode = "";
        onlineCompletionRequestedRoom = "";
        activeRoomCodeLabel.textContent = roomCode;
        waitingRoom.hidden = false;
        onlineRoomStatus.textContent = t("roomCreated");
        subscribeToRoom(roomCode);
    } catch (error) {
        showOnlineError(error);
    } finally {
        roomActionPending = false;
        updateOnlineAccess();
    }
}

async function joinOnlineRoom() {
    if (!currentUser || !firestore || !firebaseFunctions) {
        onlineRoomStatus.textContent = t("authRequired");
        return;
    }
    if (roomActionPending || activeRoomCode) {
        return;
    }

    const roomCode = roomCodeInput.value.trim().toUpperCase();
    if (!/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode)) {
        onlineRoomStatus.textContent = t("roomNotFound");
        return;
    }

    const joinRoom = firebaseFunctions.httpsCallable("joinOnlineRoom");
    roomActionPending = true;
    updateOnlineAccess();
    try {
        await joinRoom({
            roomCode,
            gameId: selectedGameId,
            level: Number(onlineLevelSelect.value)
        });
        activeRoomCode = roomCode;
        onlineStartedRoomCode = "";
        onlineRoomStatus.textContent = t("roomJoined");
        subscribeToRoom(roomCode);
    } catch (error) {
        showOnlineError(error);
    } finally {
        roomActionPending = false;
        updateOnlineAccess();
    }
}

async function startOnlineMatch() {
    if (!activeRoomData || activeRoomData.gameId !== selectedGameId ||
        activeRoomData.hostUid === activeRoomData.guestUid) {
        throw new Error("Online room data is invalid.");
    }

    selectedLevel = activeRoomData.level;
    opponentUid = currentUser.uid === activeRoomData.hostUid
        ? activeRoomData.guestUid
        : activeRoomData.hostUid;
    setPlayMode("online");
    gameReady.hidden = true;
    gamePlayArea.hidden = false;
    document.getElementById("gameActionButtons").hidden = false;
    onlineChat.hidden = false;
    onlineMatchResult.textContent = "";
    blockedMessageIds.clear();
    chatMessages.replaceChildren();
    reopenOnlineChat();
    roomMessagesUnsubscribe = getRoomReference(activeRoomCode)
        .collection("messages")
        .orderBy("createdAt")
        .limitToLast(60)
        .onSnapshot(snapshot => {
            renderRoomMessages(snapshot);
        }, error => {
            console.error("Could not listen to online chat.", error);
            onlineRoomStatus.textContent = t("chatUnavailable");
        });
    roomMembersUnsubscribe = getRoomReference(activeRoomCode)
        .collection("members")
        .onSnapshot(snapshot => {
            renderOnlineScores(snapshot);
        }, error => {
            console.error("Could not listen to online scores.", error);
            onlineMatchResult.textContent = t("roomConnectionError");
        });
    startGame(selectedLevel);
    await recordOnlineProgress(false);
}

function renderOnlineScores(snapshot) {
    const opponent = snapshot.docs.find(member => member.id === opponentUid);
    if (opponent) {
        const opponentData = opponent.data();
        onlineOpponentScoreLabel.textContent = String(opponentData.score || 0);
    }

    const ownMember = snapshot.docs.find(member => member.id === currentUser.uid);
    if (!ownMember || !opponent) {
        return;
    }

    const ownData = ownMember.data();
    const opponentData = opponent.data();
    if (ownData.finished && opponentData.finished) {
        const resultKey = ownData.score > opponentData.score
            ? "youWin"
            : (ownData.score < opponentData.score ? "opponentWins" : "scoreTie");
        onlineMatchResult.textContent = t(resultKey);
        if (onlineCompletionRequestedRoom !== activeRoomCode) {
            onlineCompletionRequestedRoom = activeRoomCode;
            firebaseFunctions.httpsCallable("finishOnlineRoom")({ roomCode: activeRoomCode })
                .catch(error => {
                    onlineCompletionRequestedRoom = "";
                    showOnlineError(error);
                });
        }
        closeOnlineChat();
    } else if (ownData.finished) {
        onlineMatchResult.textContent = t("waitingOpponentResult");
    }
}

function renderRoomMessages(snapshot) {
    latestRoomMessagesSnapshot = snapshot;
    chatMessages.replaceChildren();
    if (snapshot.empty) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "chat-empty";
        emptyMessage.textContent = t("chatEmpty");
        chatMessages.appendChild(emptyMessage);
        return;
    }

    snapshot.docs.forEach(messageSnapshot => {
        const messageData = messageSnapshot.data();
        if (isBlockedMessage(messageData.senderUid)) {
            return;
        }
        const message = document.createElement("div");
        message.className = "chat-message";
        message.dataset.messageId = messageSnapshot.id;
        message.dataset.senderUid = messageData.senderUid;
        message.classList.toggle("own-message", messageData.senderUid === currentUser.uid);
        const name = document.createElement("span");
        name.className = "chat-message-name";
        name.textContent = messageData.senderUid === currentUser.uid ? t("youScore") : t("opponentProgress");
        const text = document.createElement("span");
        text.textContent = messageData.text;
        message.append(name, text);
        chatMessages.appendChild(message);
    });
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function closeOnlineChat() {
    chatInput.disabled = true;
    chatForm.querySelector("button[type='submit']").disabled = true;
    document.querySelectorAll("[data-chat-reaction]").forEach(button => {
        button.disabled = true;
    });
}

function isBlockedMessage(senderUid) {
    return blockedMessageIds.has(senderUid);
}

async function recordOnlineProgress(finished) {
    if (!activeRoomCode || !currentUser || !firestore) {
        return;
    }

    await getRoomReference(activeRoomCode)
        .collection("members")
        .doc(currentUser.uid)
        .set({
            score: correctCount,
            completedTask: questionNumber,
            finished,
            updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
}

function showOnlineMessage(text) {
    if (gamePlayArea.hidden) {
        onlineRoomStatus.textContent = text;
    } else {
        onlineMatchResult.textContent = text;
    }
}

async function sendRoomMessage(text) {
    if (!activeRoomCode || !firebaseFunctions) {
        throw new Error(t("chatUnavailable"));
    }
    const sendMessage = firebaseFunctions.httpsCallable("sendRoomMessage");
    await sendMessage({ roomCode: activeRoomCode, text });
}

async function reportOpponent() {
    if (!activeRoomCode || !opponentUid || !firebaseFunctions) {
        throw new Error(t("chatUnavailable"));
    }
    const reportMessage = firebaseFunctions.httpsCallable("reportRoomPlayer");
    await reportMessage({ roomCode: activeRoomCode, targetUid: opponentUid });
    showOnlineMessage(t("reportSent"));
}

async function blockOpponent() {
    if (!activeRoomCode || !opponentUid || !firebaseFunctions) {
        throw new Error(t("chatUnavailable"));
    }
    const blockPlayer = firebaseFunctions.httpsCallable("blockRoomPlayer");
    await blockPlayer({ roomCode: activeRoomCode, targetUid: opponentUid });
    blockedMessageIds.add(opponentUid);
    blockOpponentButton.disabled = true;
    if (latestRoomMessagesSnapshot) {
        renderRoomMessages(latestRoomMessagesSnapshot);
    }
    showOnlineMessage(t("blockedPlayer"));
}

function filterGames(category) {
    document.querySelectorAll(".game-filter").forEach(button => {
        button.classList.toggle("is-active", button.dataset.category === category);
    });
    document.querySelectorAll(".game-launch-card").forEach(card => {
        card.hidden = category !== "all" && card.dataset.category !== category;
    });
}

function showCallableError(error) {
    const code = error && error.code;
    if (code === "functions/invalid-argument") {
        return t("chatFiltered");
    }
    return getFirebaseErrorMessage(error);
}

async function submitChatMessage(text) {
    if (!text.trim()) {
        return false;
    }
    try {
        await sendRoomMessage(text);
        return true;
    } catch (error) {
        onlineMatchResult.textContent = showCallableError(error);
        console.error("Could not send online chat message.", error);
        return false;
    }
}

async function finishLevel(session) {
    const currentProgress = getProgress(selectedGameId);
    const updatedProgress = mergeBestScore(currentProgress, selectedLevel, correctCount);
    const passed = correctCount >= 7;
    const gameId = selectedGameId;
    const level = selectedLevel;

    if (selectedPlayMode === "online") {
        try {
            await recordOnlineProgress(true);
        } catch (error) {
            console.error("Could not save final online match score.", error);
            onlineMatchResult.textContent = t("roomConnectionError");
        }
    }

    if (currentUser && firestore) {
        try {
            const savedProgress = await saveGameProgress(gameId, level, correctCount);
            if (session !== gameSession) {
                return;
            }
            cloudProgressCache.set(gameId, savedProgress);
            progressStatus.textContent = t("cloudSynced");
        } catch (error) {
            console.error("Could not save cloud game progress.", error);
            cloudProgressCache.set(gameId, updatedProgress);
            progressStatus.textContent = `${getFirebaseErrorMessage(error)} ${t("progressNotSynced")}`;
        }
    } else {
        guestProgressCache.set(gameId, updatedProgress);
        progressStatus.textContent = t("guestSaved");
    }

    if (session !== gameSession) {
        return;
    }

    const best = getProgress(gameId).bestScores[String(level)] || 0;
    const completedAll = passed && level === 10;
    questionText.textContent = completedAll
        ? t("resultComplete", { score: correctCount, points: correctCount * 10 })
        : t(passed ? "resultPassed" : "resultFailed", { score: correctCount, points: correctCount * 10 });
    const bestMessage = best >= 9
        ? t("goldEarned")
        : t(passed ? "passFeedback" : "failFeedback");
    const rivalMessage = selectedPlayMode === "computer"
        ? t(correctCount > computerCorrectCount ? "youWin" : (correctCount < computerCorrectCount ? "computerWins" : "scoreTie"))
        : "";
    answerFeedback.textContent = [bestMessage, rivalMessage].filter(Boolean).join(" · ");
    answerFeedback.className = `answer-feedback ${passed ? "correct-feedback" : "wrong-feedback"}`;
    answerOptions.replaceChildren();
    answerOptions.className = "answer-options game-result";
    renderProgressSummary(getProgress(gameId));

    if (selectedPlayMode === "computer") {
        const retryButton = document.createElement("button");
        retryButton.type = "button";
        retryButton.className = "task-choice";
        retryButton.textContent = t("retryLevel");
        retryButton.addEventListener("click", () => startGame(level));
        answerOptions.appendChild(retryButton);
    }

    if (selectedPlayMode === "computer" && passed && level < 10) {
        const nextButton = document.createElement("button");
        nextButton.type = "button";
        nextButton.className = "task-choice";
        nextButton.textContent = t("playLevel", { level: level + 1 });
        nextButton.addEventListener("click", () => {
            progressStatus.textContent = t("loadingProgress");
            startGame(level + 1);
        });
        answerOptions.appendChild(nextButton);
    }

    const levelsButton = document.createElement("button");
    levelsButton.type = "button";
    levelsButton.className = "task-choice";
    levelsButton.textContent = t("viewLevels");
    levelsButton.addEventListener("click", () => {
        if (selectedPlayMode === "online") {
            closeActiveRoom();
        }
        showLevelMenu();
    });
    answerOptions.appendChild(levelsButton);
}

function showLevelMenu() {
    gameSession += 1;
    gamePlayArea.hidden = true;
    gameReady.hidden = false;
    document.getElementById("gameActionButtons").hidden = true;
    const progress = getProgress(selectedGameId);
    renderProgressSummary(progress);
    renderLevelButtons(progress);
    showPage("game");
}

document.getElementById("navHome").addEventListener("click", event => {
    event.preventDefault();
    showPage("home");
});
document.getElementById("brandHome").addEventListener("click", event => {
    event.preventDefault();
    showPage("home");
});
document.getElementById("homePlayBtn").addEventListener("click", () => showPage("games"));
document.getElementById("navGames").addEventListener("click", event => {
    event.preventDefault();
    showPage("games");
});
document.getElementById("navProgress").addEventListener("click", event => {
    event.preventDefault();
    showPage("progress");
    loadProgressTracker();
});
document.getElementById("navAbout").addEventListener("click", event => {
    event.preventDefault();
    showPage("about");
});
document.getElementById("backHomeBtn").addEventListener("click", () => showPage("home"));
document.getElementById("backFromLevelsBtn").addEventListener("click", () => {
    closeActiveRoom();
    selectedGameId = "";
    showPage("games");
});
document.getElementById("backGamesBtn").addEventListener("click", () => {
    closeActiveRoom();
    selectedGameId = "";
    showPage("games");
});
document.querySelectorAll(".game-launch-card").forEach(card => {
    card.addEventListener("click", event => {
        event.preventDefault();
        selectGame(card.dataset.mode);
    });
});
document.getElementById("closeLoginBtn").addEventListener("click", () => loginDialog.close());
settingsButton.addEventListener("click", () => settingsDialog.showModal());
closeSettingsBtn.addEventListener("click", () => settingsDialog.close());
settingsDialog.addEventListener("click", event => {
    if (event.target === settingsDialog) {
        settingsDialog.close();
    }
});
loginButton.addEventListener("click", () => {
    loginError.textContent = firebaseSetupError;
    loginForm.reset();
    setAuthMode(false);
    loginDialog.showModal();
    loginEmailInput.focus();
});
loginForm.addEventListener("input", () => {
    loginError.textContent = "";
});
authModeToggle.addEventListener("click", () => {
    loginError.textContent = "";
    loginPasswordInput.value = "";
    setAuthMode(!isSignUpMode);
});
loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!firebaseAuth) {
        loginError.textContent = firebaseSetupError || "Firebase Authentication is unavailable.";
        return;
    }

    try {
        const email = loginEmailInput.value.trim();
        const password = loginPasswordInput.value;
        if (isSignUpMode) {
            await firebaseAuth.createUserWithEmailAndPassword(email, password);
        } else {
            await firebaseAuth.signInWithEmailAndPassword(email, password);
        }

        updateLoginButton(firebaseAuth.currentUser);
        loginDialog.close();
        loginForm.reset();
    } catch (error) {
        loginError.textContent = getFirebaseErrorMessage(error);
    }
});
logoutButton.addEventListener("click", async () => {
    if (!firebaseAuth) {
        loginError.textContent = firebaseSetupError || "Firebase Authentication is unavailable.";
        return;
    }

    try {
        await firebaseAuth.signOut();
        updateLoginButton(null);
        loginDialog.close();
    } catch (error) {
        loginError.textContent = getFirebaseErrorMessage(error);
    }
});

languageSelect.addEventListener("change", () => {
    window.MathArcadeLocale.setLocale(languageSelect.value);
    if (selectedGameId) {
        updateSelectedGameText();
        renderProgressSummary(getProgress(selectedGameId));
        renderLevelButtons(getProgress(selectedGameId));
    }
    if (!progressPage.hidden) {
        renderProgressTracker();
        progressTrackerStatus.textContent = t(currentUser && firestore
            ? "progressTrackerLoaded"
            : "progressTrackerGuest");
    }
    if (latestRoomMessagesSnapshot) {
        renderRoomMessages(latestRoomMessagesSnapshot);
    }
    updateLoginButton(currentUser);
    setAuthMode(isSignUpMode);
    updateOnlineAccess();
});
themeSelect.addEventListener("change", () => {
    const theme = themeSelect.value;
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("mathArcadeTheme", theme);
});
document.querySelectorAll(".game-filter").forEach(button => {
    button.addEventListener("click", () => filterGames(button.dataset.category));
});
computerModeButton.addEventListener("click", () => setPlayMode("computer"));
onlineModeButton.addEventListener("click", () => setPlayMode("online"));
createRoomButton.addEventListener("click", createOnlineRoom);
joinRoomButton.addEventListener("click", joinOnlineRoom);
copyRoomCodeButton.addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(activeRoomCode);
        onlineRoomStatus.textContent = t("copiedCode");
    } catch (error) {
        console.error("Could not copy the online room code.", error);
        onlineRoomStatus.textContent = t("copyFailed");
    }
});
cancelRoomButton.addEventListener("click", async () => {
    if (!activeRoomCode || !firebaseFunctions) {
        return;
    }
    try {
        await firebaseFunctions.httpsCallable("cancelOnlineRoom")({ roomCode: activeRoomCode });
        stopOnlineListeners();
        activeRoomCode = "";
        activeRoomData = null;
        waitingRoom.hidden = true;
        onlineRoomStatus.textContent = t("roomCancelled");
        updateOnlineAccess();
    } catch (error) {
        showOnlineError(error);
    }
});
chatForm.addEventListener("submit", async event => {
    event.preventDefault();
    const text = chatInput.value.trim();
    if (!text) {
        return;
    }
    if (await submitChatMessage(text)) {
        chatInput.value = "";
    }
});
document.querySelectorAll("[data-chat-reaction]").forEach(button => {
    button.addEventListener("click", () => submitChatMessage(button.dataset.chatReaction));
});
reportOpponentButton.addEventListener("click", async () => {
    try {
        await reportOpponent();
        reportOpponentButton.disabled = true;
    } catch (error) {
        showOnlineError(error);
    }
});
blockOpponentButton.addEventListener("click", async () => {
    try {
        await blockOpponent();
    } catch (error) {
        showOnlineError(error);
    }
});

initializePreferences();
configureFirebase();
updateLoginButton(null);
showPage("home");
