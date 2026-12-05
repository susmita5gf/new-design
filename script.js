
const gamesPage = document.getElementById("gamesPage");
const gamePage = document.getElementById("gamePage");
const homeSection = document.getElementById("home");
const aboutSection = document.getElementById("about");
const navbar = document.querySelector(".navbar");
const selectedGameTitle = document.getElementById("selectedGameTitle");
const gameReady = document.getElementById("gameReady");
const gamePlayArea = document.getElementById("gamePlayArea");

let selectedMode = "addition";
let selectedLevel = "";
let questionNumber = 1;
let score = 0;
let correctAnswer = 0;

function updateSelectedMode(mode) {
    document.querySelectorAll(".mode-btn").forEach(button => {
        const isSelected = button.dataset.mode === mode;
        button.classList.toggle("selected", isSelected);
        button.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
}

function showPage(page) {
    homeSection.hidden = page !== "home";
    aboutSection.hidden = page !== "about";
    gamesPage.hidden = page !== "games";
    gamePage.hidden = page !== "game";
    navbar.hidden = page === "game";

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
    document.querySelectorAll(".level-card").forEach(card => card.classList.remove("selected"));
    document.getElementById("playGameBtn").hidden = true;
    document.getElementById("playGameBtn").textContent = "Play Game";
    gameReady.hidden = false;
    gamePlayArea.hidden = true;
    document.getElementById("gameActionButtons").hidden = true;
    showPage("game");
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
        options.add(correctAnswer + Math.floor(Math.random() * 11) - 5);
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

    setTimeout(() => {
        document.getElementById("answerFeedback").textContent = "";
        document.getElementById("answerFeedback").className = "answer-feedback";
        if (questionNumber >= 10) {
            document.getElementById("questionText").textContent = `Great job! Score: ${score}`;
            document.getElementById("answerOptions").innerHTML =
                '<button class="answer-option restart-button" id="restartBtn">Play Again</button>';
            document.getElementById("restartBtn").addEventListener("click", startGame);
        } else {
            questionNumber += 1;
            document.getElementById("questionNumber").textContent = questionNumber;
            makeQuestion();
            showAnswers();
        }
    }, 1200);
}

function startGame() {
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
document.getElementById("restartGameBtn").addEventListener("click", () => {
    if (selectedLevel) {
        startGame();
        return;
    }

    selectedLevel = "";
    document.querySelectorAll(".level-card").forEach(card => card.classList.remove("selected"));
    document.getElementById("playGameBtn").hidden = true;
    document.getElementById("playGameBtn").textContent = "Play Game";
    gameReady.hidden = false;
    gamePlayArea.hidden = true;
    document.getElementById("gameActionButtons").hidden = true;
});

document.querySelectorAll(".level-card").forEach(card => {
    card.addEventListener("click", () => {
        selectedLevel = card.dataset.level;

        document.querySelectorAll(".level-card").forEach(levelCard => {
            levelCard.classList.remove("selected");
        });
        card.classList.add("selected");

        document.getElementById("playGameBtn").hidden = false;
        document.getElementById("playGameBtn").textContent =
            `Play ${card.querySelector("strong").textContent} Level`;
    });
});

document.querySelectorAll(".mode-btn").forEach(button => {
    button.addEventListener("click", () => selectGame(button.dataset.mode));
});

showPage("home");
