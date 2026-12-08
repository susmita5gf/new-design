
const gamesPage = document.getElementById("gamesPage");
const gamePage = document.getElementById("gamePage");
const homeSection = document.getElementById("home");
const aboutSection = document.getElementById("about");
const navbar = document.querySelector(".navbar");
const selectedGameTitle = document.getElementById("selectedGameTitle");
const gameReady = document.getElementById("gameReady");
const gamePlayArea = document.getElementById("gamePlayArea");
const levelNames = {
    easy: "Easy",
    medium: "Medium",
    hard: "Hard"
};
const difficultyLevels = ["easy", "medium", "hard"];

let selectedMode = "addition";
let selectedLevel = "";
let selectedSublevel = 0;
let questionNumber = 1;
let score = 0;
let correctAnswer = 0;
let activeAnswerTimeout = null;
let gameSession = 0;

function clearAnswerTimeout() {
    if (activeAnswerTimeout !== null) {
        window.clearTimeout(activeAnswerTimeout);
        activeAnswerTimeout = null;
    }
}

function updateSelectedMode(mode) {
    document.querySelectorAll(".mode-btn").forEach(button => {
        const isSelected = button.dataset.mode === mode;
        button.classList.toggle("selected", isSelected);
        button.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
}

function showPage(page) {
    if (page !== "game") {
        clearAnswerTimeout();
        gameSession += 1;
    }

    homeSection.hidden = page !== "home";
    aboutSection.hidden = page !== "about";
    gamesPage.hidden = page !== "games";
    gamePage.hidden = page !== "game";
    navbar.hidden = page === "game";

    document.querySelectorAll(".navbar a").forEach(link => {
        const isActive = link.id === `nav${page.charAt(0).toUpperCase()}${page.slice(1)}`
            || (page === "games" && link.id === "navGames");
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

function selectGame(mode) {
    selectedMode = mode;
    updateSelectedMode(mode);
    const isAddition = mode === "addition";

    selectedGameTitle.textContent = isAddition ? "Addition" : "Subtraction";
    selectedLevel = "";
    selectedSublevel = 0;
    document.querySelectorAll(".level-card").forEach(card => card.classList.remove("selected"));
    document.getElementById("levelContainer").hidden = false;
    document.getElementById("sublevelContainer").hidden = true;
    document.getElementById("sublevelHeading").hidden = true;
    document.getElementById("backToDifficultiesBtn").hidden = true;
    document.getElementById("playGameBtn").hidden = true;
    document.getElementById("playGameBtn").textContent = "Play";
    gameReady.hidden = false;
    gamePlayArea.hidden = true;
    document.getElementById("gameActionButtons").hidden = true;
    showPage("game");
}

function showSublevels(level) {
    const sublevelContainer = document.getElementById("sublevelContainer");
    const sublevelHeading = document.getElementById("sublevelHeading");
    sublevelContainer.innerHTML = "";
    sublevelHeading.textContent = `${levelNames[level]} Levels`;
    sublevelHeading.hidden = false;

    for (let sublevel = 1; sublevel <= 10; sublevel += 1) {
        const button = document.createElement("button");
        button.className = "level-card sublevel-card";
        button.dataset.sublevel = String(sublevel);

        const number = document.createElement("span");
        number.className = "level-number";
        number.textContent = String(sublevel);

        const label = document.createElement("strong");
        label.textContent = "Level";

        button.append(number, label);
        button.addEventListener("click", () => selectSublevel(sublevel));
        sublevelContainer.appendChild(button);
    }

    document.getElementById("levelContainer").hidden = true;
    sublevelContainer.hidden = false;
    document.getElementById("backToDifficultiesBtn").hidden = false;
    document.getElementById("playGameBtn").hidden = true;
}

function selectSublevel(sublevel) {
    selectedSublevel = sublevel;
    document.querySelectorAll(".sublevel-card").forEach(card => {
        card.classList.toggle("selected", Number(card.dataset.sublevel) === selectedSublevel);
    });
    document.getElementById("playGameBtn").hidden = false;
    document.getElementById("playGameBtn").textContent = "Play";
}

function getNextSublevel() {
    if (selectedSublevel < 10) {
        return { level: selectedLevel, sublevel: selectedSublevel + 1 };
    }

    const nextDifficulty = difficultyLevels[difficultyLevels.indexOf(selectedLevel) + 1];
    return nextDifficulty ? { level: nextDifficulty, sublevel: 1 } : null;
}

function makeQuestion() {
    const levelMaximum = {
        easy: 10,
        medium: 50,
        hard: 100
    };
    const maximum = levelMaximum[selectedLevel] || 10;
    let first = Math.floor(Math.random() * maximum) + 1;
    let second = Math.floor(Math.random() * maximum) + 1;

    if (selectedMode === "subtraction" && second > first) {
        [first, second] = [second, first];
    }

    correctAnswer = selectedMode === "addition"
        ? first + second
        : first - second;

    document.getElementById("questionText").textContent =
        selectedMode === "addition"
            ? `${first} + ${second} = ?`
            : `${first} − ${second} = ?`;
}

function showAnswers() {
    const options = new Set([correctAnswer]);

    while (options.size < 4) {
        const offset = Math.floor(Math.random() * 11) - 5;
        if (offset !== 0) {
            options.add(correctAnswer + offset);
        }
    }

    const shuffled = Array.from(options).sort(() => Math.random() - 0.5);
    const answerOptions = document.getElementById("answerOptions");
    answerOptions.innerHTML = "";

    shuffled.forEach(answer => {
        const button = document.createElement("button");
        button.textContent = answer;
        button.className = "answer-option";
        button.addEventListener("click", () => checkAnswer(answer, button));
        answerOptions.appendChild(button);
    });
}

function checkAnswer(answer, clickedButton) {
    const answerSession = gameSession;
    const buttons = document.querySelectorAll(".answer-option");
    const feedback = document.getElementById("answerFeedback");
    buttons.forEach(button => button.disabled = true);

    if (answer === correctAnswer) {
        score += 10;
        clickedButton.classList.add("correct");
        feedback.textContent = "Right!";
        feedback.className = "answer-feedback correct-feedback";
    } else {
        clickedButton.classList.add("wrong");
        feedback.textContent = `Wrong! Correct answer: ${correctAnswer}`;
        feedback.className = "answer-feedback wrong-feedback";
        buttons.forEach(button => {
            if (Number(button.textContent) === correctAnswer) {
                button.classList.add("correct");
            }
        });
    }

    document.getElementById("gameScore").textContent = score;

    clearAnswerTimeout();
    activeAnswerTimeout = window.setTimeout(() => {
        if (answerSession !== gameSession) {
            return;
        }

        document.getElementById("answerFeedback").textContent = "";
        document.getElementById("answerFeedback").className = "answer-feedback";
        if (questionNumber >= 10) {
            const nextStage = getNextSublevel();
            const answerOptions = document.getElementById("answerOptions");

            document.getElementById("questionText").textContent =
                `${nextStage ? `${levelNames[selectedLevel]} Level ${selectedSublevel} complete!` : "All levels complete!"} Score: ${score}`;
            answerOptions.innerHTML = "";

            const restartButton = document.createElement("button");
            restartButton.className = "answer-option";
            restartButton.textContent = "Restart";
            restartButton.addEventListener("click", startGame);
            answerOptions.appendChild(restartButton);

            if (nextStage) {
                const nextButton = document.createElement("button");
                nextButton.className = "answer-option";
                nextButton.textContent = "Next";
                nextButton.addEventListener("click", () => {
                    selectedLevel = nextStage.level;
                    document.querySelectorAll("#levelContainer .level-card").forEach(card => {
                        card.classList.toggle("selected", card.dataset.level === selectedLevel);
                    });
                    showSublevels(selectedLevel);
                    selectSublevel(nextStage.sublevel);
                    startGame();
                });
                answerOptions.appendChild(nextButton);
            }
        } else {
            questionNumber += 1;
            document.getElementById("questionNumber").textContent = questionNumber;
            makeQuestion();
            showAnswers();
        }
    }, 1200);
}

function startGame() {
    clearAnswerTimeout();
    gameSession += 1;
    questionNumber = 1;
    score = 0;
    document.getElementById("gameScore").textContent = "0";
    document.getElementById("questionNumber").textContent = "1";
    gameReady.hidden = true;
    gamePlayArea.hidden = false;
    document.getElementById("gameActionButtons").hidden = false;
    makeQuestion();
    showAnswers();
}

document.getElementById("navHome").addEventListener("click", event => {
    event.preventDefault();
    showPage("home");
});
document.getElementById("navGames").addEventListener("click", event => {
    event.preventDefault();
    showPage("games");
});
document.getElementById("navAbout").addEventListener("click", event => {
    event.preventDefault();
    showPage("about");
});
document.getElementById("backHomeBtn").addEventListener("click", () => showPage("home"));
document.getElementById("backGamesBtn").addEventListener("click", () => showPage("games"));
document.getElementById("playGameBtn").addEventListener("click", startGame);
document.getElementById("backToDifficultiesBtn").addEventListener("click", () => {
    selectedSublevel = 0;
    document.getElementById("levelContainer").hidden = false;
    document.getElementById("sublevelContainer").hidden = true;
    document.getElementById("sublevelHeading").hidden = true;
    document.getElementById("backToDifficultiesBtn").hidden = true;
    document.getElementById("playGameBtn").hidden = true;
});

document.querySelectorAll("#levelContainer .level-card").forEach(card => {
    card.addEventListener("click", () => {
        selectedLevel = card.dataset.level;

        document.querySelectorAll("#levelContainer .level-card").forEach(levelCard => {
            levelCard.classList.remove("selected");
        });
        card.classList.add("selected");
        showSublevels(selectedLevel);
    });
});

document.querySelectorAll(".mode-btn").forEach(button => {
    button.addEventListener("click", () => selectGame(button.dataset.mode));
});

showPage("home");
