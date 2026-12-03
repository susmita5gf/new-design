
// Step 1: Generate a secret number
let secretNumber = Math.floor(Math.random() * 100) + 1;

// Step 2: Store attempts
let attempts = 0;

// Step 3: Get HTML elements
const guessInput = document.getElementById("guessInput");
const guessBtn = document.getElementById("guessBtn");
const message = document.getElementById("message");
const attemptsDisplay = document.getElementById("attempts");
const restartBtn = document.getElementById("restartBtn");

// Step 4: Check player's guess
function checkGuess() {

    const guess = Number(guessInput.value);

    if (guessInput.value.trim() === "") {
        message.textContent = "Please enter a number!";
        return;
    }

    if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
        message.textContent = "Enter a whole number from 1 to 100!";
        return;
    }

    attempts++;

    attemptsDisplay.textContent = attempts;

    if (guess > secretNumber) {
        message.textContent = "Too High! Try a smaller number.";
    }
    else if (guess < secretNumber) {
        message.textContent = "Too Low! Try a bigger number.";
    }
    else {
        message.textContent = "Correct! You Won!";
        guessBtn.disabled = true;
    }

    guessInput.value = "";
}

// Step 5: Button click event
guessBtn.addEventListener("click", checkGuess);
guessInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !guessBtn.disabled) {
        checkGuess();
    }
});

// Step 6: Restart game
restartBtn.addEventListener("click", function() {

    secretNumber = Math.floor(Math.random() * 100) + 1;

    attempts = 0;

    attemptsDisplay.textContent = attempts;

    message.textContent = "Good luck!";

    guessInput.value = "";

    guessBtn.disabled = false;

});
