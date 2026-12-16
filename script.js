
const gamesPage = document.getElementById("gamesPage");
const gamePage = document.getElementById("gamePage");
const homeSection = document.getElementById("home");
const aboutSection = document.getElementById("about");
const navbar = document.querySelector(".navbar");
const header = document.querySelector(".header");
const loginButton = document.getElementById("loginButton");
const loginButtonLabel = document.getElementById("loginButtonLabel");
const loginDialog = document.getElementById("loginDialog");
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
const gameCatalog = window.ArcadeGameCatalog;
const taskCount = 10;

let selectedGameId = "";
let selectedLevel = 1;
let questionNumber = 1;
let correctCount = 0;
let answerLocked = false;
let gameSession = 0;
let progressLoadSession = 0;
let currentUser = null;
let firebaseAuth = null;
let firestore = null;
let firebaseSetupError = "";
let isSignUpMode = false;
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
        typeof window.firebase.firestore !== "function") {
        firebaseSetupError = "Firebase could not load. Check your internet connection and reload the page.";
        return;
    }

    if (!config || requiredConfigKeys.some(key =>
        typeof config[key] !== "string" || !config[key].trim() || config[key].startsWith("YOUR_")
    )) {
        firebaseSetupError = "Firebase is not configured yet. Follow the setup steps in README.md.";
        return;
    }

    try {
        const app = window.firebase.apps.length
            ? window.firebase.app()
            : window.firebase.initializeApp(config);
        firebaseAuth = app.auth();
        firestore = app.firestore();
        firebaseAuth.onAuthStateChanged(user => {
            const userChanged = (currentUser && currentUser.uid) !== (user && user.uid);
            currentUser = user;
            if (userChanged) {
                cloudProgressCache.clear();
            }
            updateLoginButton(user);
            if (selectedGameId) {
                loadGameProgress(selectedGameId);
            }
        }, error => {
            console.error("Could not read Firebase authentication state.", error);
            progressStatus.textContent = "Could not check your account status. Please reload and try again.";
        });
    } catch (error) {
        console.error("Could not initialize Firebase Authentication and Firestore.", error);
        firebaseSetupError = "Firebase could not be initialized. Check the web app configuration in firebase-config.js.";
    }
}

function updateLoginButton(user) {
    const accountLabel = user ? (user.email || "Account") : "";
    loginButtonLabel.textContent = accountLabel || "Log in";
    loginButton.setAttribute("aria-label", accountLabel ? `Profile: ${accountLabel}` : "Log in");
    logoutButton.hidden = !user;
}

function setAuthMode(signUp) {
    isSignUpMode = signUp;
    loginKicker.textContent = signUp ? "CREATE YOUR ACCOUNT" : "YOUR ACCOUNT";
    loginTitle.textContent = signUp ? "Sign up for Math Arcade" : "Log in to Math Arcade";
    loginHelp.textContent = signUp
        ? "Create an account with your email and password."
        : "Use your email and password to log in.";
    loginSubmitButton.textContent = signUp ? "Create account" : "Log in";
    authModeToggle.textContent = signUp ? "Already have an account? Log in" : "Need an account? Sign up";
    loginPasswordInput.autocomplete = signUp ? "new-password" : "current-password";
}

function getFirebaseErrorMessage(error) {
    const messages = {
        "auth/email-already-in-use": "An account already uses this email. Try logging in instead.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/invalid-credential": "Email or password is incorrect.",
        "auth/invalid-login-credentials": "Email or password is incorrect.",
        "auth/operation-not-allowed": "Email/password sign-in is disabled. Enable it in Firebase Authentication settings.",
        "auth/too-many-requests": "Too many attempts. Wait a little and try again.",
        "auth/user-not-found": "No account was found for this email.",
        "auth/weak-password": "Choose a password with at least 6 characters.",
        "auth/wrong-password": "Email or password is incorrect.",
        "auth/network-request-failed": "Network error. Check your connection and try again.",
        "permission-denied": "Cloud progress access was denied. Check the Firestore security rules.",
        "unavailable": "Cloud progress is temporarily unavailable. Check your connection and retry."
    };
    const code = error && error.code;

    if (code && messages[code]) {
        return messages[code];
    }

    console.error("Firebase request failed.", error);
    return "The Firebase request failed. Please try again.";
}

function updateSelectedMode(mode) {
    document.querySelectorAll(".game-launch-card").forEach(card => {
        card.classList.toggle("selected", card.dataset.mode === mode);
    });
}

function showPage(page) {
    if (page !== "game") {
        gameSession += 1;
    }

    homeSection.hidden = page !== "home";
    aboutSection.hidden = page !== "about";
    gamesPage.hidden = page !== "games";
    gamePage.hidden = page !== "game";
    header.hidden = page === "game";

    const activeNavLink = {
        home: "navHome",
        games: "navGames",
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

function getHighestUnlockedLevel(progress) {
    let highest = 1;
    for (let level = 1; level < 10; level += 1) {
        if (progress.bestScores[String(level)] >= 7) {
            highest = level + 1;
        } else {
            break;
        }
    }
    return highest;
}

function renderProgressSummary(progress) {
    progressSummary.textContent =
        `${getTotalPoints(progress)} points · ${getGoldBadgeCount(progress)}/10 Gold badges`;
}

function renderLevelButtons(progress) {
    levelContainer.replaceChildren();
    const highestUnlocked = getHighestUnlockedLevel(progress);

    for (let level = 1; level <= 10; level += 1) {
        const best = progress.bestScores[String(level)] || 0;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "level-card";
        button.dataset.level = String(level);
        button.disabled = level > highestUnlocked;
        button.classList.toggle("has-gold", best >= 9);
        button.setAttribute("aria-label", `Level ${level}${best ? `, best ${best} of 10` : ""}${best >= 9 ? ", gold badge" : ""}`);
        button.textContent = best ? `Level ${level} · ${best}/10` : `Level ${level}`;
        button.addEventListener("click", () => startGame(level));
        levelContainer.appendChild(button);
    }
}

async function loadGameProgress(gameId) {
    const requestId = ++progressLoadSession;

    if (!currentUser || !firestore) {
        const progress = guestProgressCache.get(gameId) || createEmptyProgress();
        guestProgressCache.set(gameId, progress);
        renderProgressSummary(progress);
        renderLevelButtons(progress);
        progressStatus.textContent = "Guest play: progress is temporary. Sign in to sync it to your account.";
        return;
    }

    const userId = currentUser.uid;
    progressStatus.textContent = "Loading your cloud progress…";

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
        progressStatus.textContent = "Cloud progress loaded.";
    } catch (error) {
        console.error("Could not load cloud game progress.", error);
        if (requestId !== progressLoadSession || selectedGameId !== gameId) {
            return;
        }
        const progress = cloudProgressCache.get(gameId) || createEmptyProgress();
        cloudProgressCache.set(gameId, progress);
        renderProgressSummary(progress);
        renderLevelButtons(progress);
        progressStatus.textContent = `${getFirebaseErrorMessage(error)} You can still play, but progress may not sync.`;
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

function selectGame(gameId) {
    const game = gameCatalog.get(gameId);
    if (!game) {
        throw new Error(`Unknown game selected: ${gameId}`);
    }

    selectedGameId = gameId;
    selectedLevel = 1;
    updateSelectedMode(gameId);
    selectedGameTitle.textContent = game.title;
    selectedGameDescription.textContent = game.description;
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
    selectedLevel = level;
    questionNumber = 1;
    correctCount = 0;
    answerLocked = false;
    gameSession += 1;
    correctCountLabel.textContent = "0";
    questionNumberLabel.textContent = "1";
    levelPointsLabel.textContent = "0";
    answerFeedback.textContent = "";
    answerFeedback.className = "answer-feedback";
    gameReady.hidden = true;
    gamePlayArea.hidden = false;
    document.getElementById("gameActionButtons").hidden = false;
    renderTask(gameSession);
}

function renderTask(session) {
    questionText.textContent = `Level ${selectedLevel} · Task ${questionNumber}`;
    gameCatalog.render(selectedGameId, selectedLevel, questionNumber, questionText, answerOptions, isCorrect => {
        if (session !== gameSession) {
            return;
        }
        handleTaskResult(isCorrect, session);
    });
}

function handleTaskResult(isCorrect, session) {
    if (answerLocked || session !== gameSession) {
        return;
    }
    answerLocked = true;

    if (isCorrect) {
        correctCount += 1;
        answerFeedback.textContent = "Correct · +10 points";
        answerFeedback.className = "answer-feedback correct-feedback";
    } else {
        answerFeedback.textContent = "Not quite. Keep going.";
        answerFeedback.className = "answer-feedback wrong-feedback";
    }

    correctCountLabel.textContent = String(correctCount);
    levelPointsLabel.textContent = String(correctCount * 10);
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

async function finishLevel(session) {
    const currentProgress = getProgress(selectedGameId);
    const updatedProgress = mergeBestScore(currentProgress, selectedLevel, correctCount);
    const passed = correctCount >= 7;
    const gameId = selectedGameId;
    const level = selectedLevel;

    if (currentUser && firestore) {
        try {
            const savedProgress = await saveGameProgress(gameId, level, correctCount);
            if (session !== gameSession) {
                return;
            }
            cloudProgressCache.set(gameId, savedProgress);
            progressStatus.textContent = "Progress synced to your account.";
        } catch (error) {
            console.error("Could not save cloud game progress.", error);
            cloudProgressCache.set(gameId, updatedProgress);
            progressStatus.textContent = `${getFirebaseErrorMessage(error)} This session's result is not synced.`;
        }
    } else {
        guestProgressCache.set(gameId, updatedProgress);
        progressStatus.textContent = "Guest result saved for this session only. Sign in to sync across devices.";
    }

    if (session !== gameSession) {
        return;
    }

    const best = getProgress(gameId).bestScores[String(level)] || 0;
    const completedAll = passed && level === 10;
    questionText.textContent = completedAll
        ? `Game complete! ${correctCount}/10 correct · ${correctCount * 10} points`
        : `${passed ? "Level passed" : "Try again"} · ${correctCount}/10 correct · ${correctCount * 10} points`;
    answerFeedback.textContent = best >= 9 ? "Gold badge earned for this level!" : (passed ? "Next level unlocked." : "You need 7 correct answers to pass.");
    answerFeedback.className = `answer-feedback ${passed ? "correct-feedback" : "wrong-feedback"}`;
    answerOptions.replaceChildren();
    answerOptions.className = "answer-options game-result";
    renderProgressSummary(getProgress(gameId));

    const retryButton = document.createElement("button");
    retryButton.type = "button";
    retryButton.className = "task-choice";
    retryButton.textContent = "Retry level";
    retryButton.addEventListener("click", () => startGame(level));
    answerOptions.appendChild(retryButton);

    if (passed && level < 10) {
        const nextButton = document.createElement("button");
        nextButton.type = "button";
        nextButton.className = "task-choice";
        nextButton.textContent = `Play level ${level + 1}`;
        nextButton.addEventListener("click", () => {
            progressStatus.textContent = "Loading your progress…";
            startGame(level + 1);
        });
        answerOptions.appendChild(nextButton);
    }

    const levelsButton = document.createElement("button");
    levelsButton.type = "button";
    levelsButton.className = "task-choice";
    levelsButton.textContent = "View levels";
    levelsButton.addEventListener("click", showLevelMenu);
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
document.getElementById("navAbout").addEventListener("click", event => {
    event.preventDefault();
    showPage("about");
});
document.getElementById("backHomeBtn").addEventListener("click", () => showPage("home"));
document.getElementById("backFromLevelsBtn").addEventListener("click", () => {
    selectedGameId = "";
    showPage("games");
});
document.getElementById("backGamesBtn").addEventListener("click", () => {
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

configureFirebase();
updateLoginButton(null);
showPage("home");
