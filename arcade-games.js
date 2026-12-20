(function () {
    const games = {
        ludo: {
            title: "Ludo",
            description: "Roll the dice and move your pawns around the board.",
            rules: "Choose a pawn after each roll and reach the finish before the computer. Get 7 of 10 turns right to pass."
        },
        chess: {
            title: "Chess Tactics",
            description: "Move the displayed chess piece to capture the target in one move.",
            rules: "Use the shown piece's movement to capture the target on the board. Each level has 10 one-move puzzles."
        },
        memory: {
            title: "Memory Match",
            description: "Turn over cards and find the matching pair.",
            rules: "Study the card board and reveal two matching symbols. Clear 7 of 10 boards to pass; all levels are open from the start."
        },
        runner: {
            title: "Race",
            description: "React quickly and choose the safe lane.",
            rules: "Choose a lane without an obstacle on each run. Avoid at least 7 of 10 obstacles to pass."
        },
        words: {
            title: "Word Spell",
            description: "Read a clue and choose the correctly spelled word.",
            rules: "Choose the correctly spelled word that matches the clue.",
            supportsOnline: false
        },
        difference: {
            title: "Spot the Difference",
            description: "Compare two symbol grids and find the changed cell.",
            rules: "Compare both grids and select the only cell that is different.",
            supportsOnline: false
        }
    };

    const colorNames = ["Blue", "Lime", "Violet", "Coral"];
    const colorValues = ["#61d4ff", "#b7f36b", "#ad8bff", "#ff9e8e"];
    const ludoStates = new Map();
    const spellingBands = [
        ["sun", "pen", "cat", "book"],
        ["bird", "river", "flower", "cloud"],
        ["pencil", "garden", "planet", "school"],
        ["picture", "window", "mountain", "rainbow"],
        ["calendar", "elephant", "adventure", "butterfly"]
    ];

    function t(key, values) {
        return window.MathArcadeLocale.t(`prompt.${key}`, values);
    }

    function createRandom(seed) {
        let state = seed >>> 0;
        return () => {
            state = (state * 1664525 + 1013904223) >>> 0;
            return state / 4294967296;
        };
    }

    function currentColorNames() {
        return ["colorBlue", "colorLime", "colorViolet", "colorCoral"].map(key => t(key));
    }

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (text !== undefined) {
            node.textContent = text;
        }
        return node;
    }

    function makeButton(text, className, onClick) {
        const button = element("button", className || "task-choice", text);
        button.type = "button";
        button.addEventListener("click", onClick);
        return button;
    }

    function shuffle(items, random) {
        return items
            .map(item => ({ item, order: random() }))
            .sort((first, second) => first.order - second.order)
            .map(entry => entry.item);
    }

    function renderChoices(root, choices, correctValue, onAnswer, random) {
        const choiceList = element("div", "task-choice-list");
        shuffle(choices, random).forEach(choice => {
            choiceList.appendChild(makeButton(choice.label, "task-choice", () => {
                onAnswer(choice.value === correctValue);
            }));
        });
        root.appendChild(choiceList);
    }

    function numberChoices(answer, step) {
        const values = new Set([answer]);
        let offset = 1;
        while (values.size < 4) {
            values.add(answer + (offset % 2 ? offset : -offset));
            offset += 1;
            if (offset > 20) {
                values.add(answer + values.size + step);
            }
        }
        return Array.from(values).map(value => ({ label: String(value), value }));
    }

    function renderMath(gameId, level, round, prompt, root, onAnswer, random) {
        const maximum = 5 + level * 5;
        let first = 1 + Math.floor(random() * maximum);
        let second = 1 + Math.floor(random() * maximum);
        const isAddition = gameId === "addition";

        if (!isAddition && second > first) {
            [first, second] = [second, first];
        }

        const answer = isAddition ? first + second : first - second;
        prompt.textContent = `${first} ${isAddition ? "+" : "−"} ${second} = ?`;
        root.classList.add("game-task-math");
        renderChoices(root, numberChoices(answer, level), answer, onAnswer, random);
    }

    function renderLudo(level, round, prompt, root, onAnswer, random) {
        root.replaceChildren();
        const stateKey = `ludo:${level}`;
        let state = ludoStates.get(stateKey);
        if (!state) {
            state = {
                dice: 1 + Math.floor(random() * 6),
                player: [-1, -1, -1, -1],
                computer: [-1, -1, -1, -1]
            };
            ludoStates.set(stateKey, state);
        }

        const path = [
            [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
            [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6], [0, 7],
            [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
            [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [7, 14],
            [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
            [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7],
            [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
            [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0], [7, 0]
        ];
        const safeCells = new Set(["6,1", "1,6", "8,13", "13,8"]);

        prompt.textContent = t("ludoDice", { dice: state.dice });
        root.classList.add("game-task-ludo");

        const board = element("div", "ludo-board");
        const diceButton = makeButton(String(state.dice), "ludo-dice", () => {
            state.dice = 1 + Math.floor(random() * 6);
            renderLudo(level, round, prompt, root, onAnswer, random);
        });
        diceButton.setAttribute("aria-label", t("ludoRollDice"));
        board.appendChild(diceButton);

        const grid = element("div", "ludo-grid");
        for (let row = 0; row < 15; row += 1) {
            for (let column = 0; column < 15; column += 1) {
                const cell = element("span", "ludo-cell");
                const key = `${row},${column}`;
                if (row <= 5 && column <= 5) {
                    cell.classList.add("ludo-home-green");
                } else if (row <= 5 && column >= 9) {
                    cell.classList.add("ludo-home-yellow");
                } else if (row >= 9 && column <= 5) {
                    cell.classList.add("ludo-home-blue");
                } else if (row >= 9 && column >= 9) {
                    cell.classList.add("ludo-home-red");
                } else if (row >= 6 && row <= 8 && column >= 6 && column <= 8) {
                    cell.classList.add("ludo-home-triangle");
                }
                if (row === 7 && column >= 1 && column <= 5) {
                    cell.classList.add("ludo-home-lane-green");
                } else if (column === 7 && row >= 1 && row <= 5) {
                    cell.classList.add("ludo-home-lane-yellow");
                } else if (row === 7 && column >= 9 && column <= 13) {
                    cell.classList.add("ludo-home-lane-red");
                } else if (column === 7 && row >= 9 && row <= 13) {
                    cell.classList.add("ludo-home-lane-blue");
                }
                if (path.some(([pathRow, pathColumn]) => pathRow === row && pathColumn === column)) {
                    cell.classList.add("ludo-track-cell");
                }
                if (safeCells.has(key)) {
                    cell.textContent = "★";
                    cell.classList.add("ludo-safe-cell");
                }
                grid.appendChild(cell);
            }
        }

        function putPawn(progress, className, label, baseRow, baseColumn) {
            const coordinates = progress < 0
                ? [baseRow, baseColumn]
                : progress >= path.length
                    ? [7, 7]
                    : path[progress];
            const cellIndex = coordinates[0] * 15 + coordinates[1];
            const pawn = element("span", `ludo-token ${className}`, "●");
            pawn.setAttribute("aria-label", label);
            grid.children[cellIndex].appendChild(pawn);
        }

        state.player.forEach((progress, index) => {
            const basePositions = [[2, 2], [2, 4], [4, 2], [4, 4]];
            putPawn(progress, "ludo-token-player", `Pawn ${index + 1}`, basePositions[index][0], basePositions[index][1]);
        });
        state.computer.forEach((progress, index) => {
            const basePositions = [[10, 10], [10, 12], [12, 10], [12, 12]];
            putPawn(progress, "ludo-token-computer", `Computer pawn ${index + 1}`, basePositions[index][0], basePositions[index][1]);
        });
        board.appendChild(grid);

        const controls = element("div", "ludo-controls");
        state.player.forEach((progress, index) => {
            const canMove = progress < 0
                ? state.dice === 6
                : progress + state.dice <= path.length;
            const pawn = makeButton(
                t("pawnMove", { number: index + 1, position: progress }),
                "ludo-pawn",
                () => {
                    if (!canMove) {
                        onAnswer(false);
                        return;
                    }

                    state.player[index] = progress < 0 ? 0 : progress + state.dice;

                    const movedPosition = state.player[index];
                    if (movedPosition < path.length) {
                        const movedCell = path[movedPosition].join(",");
                        if (!safeCells.has(movedCell)) {
                            state.computer.forEach((computerPosition, computerIndex) => {
                                if (computerPosition >= 0 && computerPosition < path.length &&
                                    path[computerPosition].join(",") === movedCell) {
                                    state.computer[computerIndex] = -1;
                                }
                            });
                        }
                    }

                    const movableComputer = state.computer
                        .map((computerPosition, computerIndex) => ({ computerPosition, computerIndex }))
                        .filter(({ computerPosition }) =>
                            computerPosition < 0
                                ? state.dice === 6
                                : computerPosition + state.dice <= path.length
                        );
                    if (movableComputer.length > 0) {
                        const choice = movableComputer[Math.floor(random() * movableComputer.length)];
                        state.computer[choice.computerIndex] = choice.computerPosition < 0
                            ? 0
                            : choice.computerPosition + state.dice;
                    }

                    onAnswer(true);
                }
            );
            pawn.style.setProperty("--pawn-color", colorValues[index]);
            pawn.disabled = !canMove;
            controls.appendChild(pawn);
        });
        board.appendChild(controls);
        root.appendChild(board);
    }

    function chessMoves(piece, row, column) {
        const moves = [];
        const directions = {
            rook: [[1, 0], [-1, 0], [0, 1], [0, -1]],
            bishop: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
            queen: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
        };

        if (piece === "knight") {
            [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]]
                .forEach(([rowStep, columnStep]) => {
                    const targetRow = row + rowStep;
                    const targetColumn = column + columnStep;
                    if (targetRow >= 0 && targetRow < 8 && targetColumn >= 0 && targetColumn < 8) {
                        moves.push([targetRow, targetColumn]);
                    }
                });
            return moves;
        }

        directions[piece].forEach(([rowStep, columnStep]) => {
            for (let distance = 1; distance < 8; distance += 1) {
                const targetRow = row + rowStep * distance;
                const targetColumn = column + columnStep * distance;
                if (targetRow < 0 || targetRow > 7 || targetColumn < 0 || targetColumn > 7) {
                    break;
                }
                moves.push([targetRow, targetColumn]);
                if (piece === "queen" || piece === "rook" || piece === "bishop") {
                    continue;
                }
            }
        });
        return moves;
    }

    function renderChess(level, round, prompt, root, onAnswer, random) {
        const pieces = [
            { name: t("knight"), symbol: "♘", movement: "knight" },
            { name: t("rook"), symbol: "♖", movement: "rook" },
            { name: t("bishop"), symbol: "♗", movement: "bishop" },
            { name: t("queen"), symbol: "♕", movement: "queen" }
        ];
        const piece = pieces[(level + round - 2) % Math.min(pieces.length, 1 + Math.floor((level + 1) / 3))];
        const row = Math.floor(random() * 8);
        const column = Math.floor(random() * 8);
        const moves = chessMoves(piece.movement, row, column);
        const target = moves[Math.floor(random() * moves.length)];
        const squares = element("div", "chess-board");

        prompt.textContent = t("chess", { piece: piece.name });
        root.classList.add("game-task-chess");

        for (let squareRow = 0; squareRow < 8; squareRow += 1) {
            for (let squareColumn = 0; squareColumn < 8; squareColumn += 1) {
                const isPiece = squareRow === row && squareColumn === column;
                const isTarget = squareRow === target[0] && squareColumn === target[1];
                const square = makeButton(
                    isPiece ? piece.symbol : (isTarget ? "●" : ""),
                    `chess-square ${(squareRow + squareColumn) % 2 ? "dark-square" : "light-square"}${isTarget ? " target-square" : ""}${isPiece ? " own-piece" : ""}`,
                    () => onAnswer(isTarget)
                );
                square.setAttribute("aria-label", isPiece ? `${piece.name} starting square` : (isTarget ? "Target square" : "Empty square"));
                squares.appendChild(square);
            }
        }
        root.appendChild(squares);
    }

    function renderMemory(level, round, prompt, root, onAnswer, random) {
        const pairCount = Math.min(2 + Math.floor((level - 1) / 3), 5);
        const symbols = shuffle(["◆", "●", "★", "▲", "✦", "⬟"], random).slice(0, pairCount);
        const cards = shuffle(symbols.concat(symbols), random);
        let revealed = [];
        let finished = false;
        const cardButtons = [];

        prompt.textContent = t("memoryPreview", { pairs: pairCount });
        root.classList.add("game-task-memory");
        const board = element("div", "memory-board");

        cards.forEach((symbol, index) => {
            const card = makeButton(symbol, "memory-card revealed", () => {
                if (finished || card.disabled || revealed.length === 2) {
                    return;
                }
                card.disabled = true;
                card.textContent = symbol;
                card.classList.add("revealed");
                revealed.push({ card, symbol });

                if (revealed.length === 2) {
                    finished = true;
                    onAnswer(revealed[0].symbol === revealed[1].symbol);
                }
            });
            card.disabled = true;
            card.setAttribute("aria-label", `Card ${index + 1}`);
            board.appendChild(card);
            cardButtons.push({ card, symbol });
        });
        root.appendChild(board);
        window.setTimeout(() => {
            if (!board.isConnected) {
                return;
            }
            prompt.textContent = t("memoryPlay");
            cardButtons.forEach(({ card }) => {
                card.disabled = false;
                card.textContent = "?";
                card.classList.remove("revealed");
            });
        }, Math.min(3000, 1300 + pairCount * 150));
    }

    function renderCarrom(level, round, prompt, root, onAnswer, random) {
        const direction = (level + round - 2) % 4;
        const pockets = ["top-left", "top-right", "bottom-left", "bottom-right"];
        const board = element("div", "carrom-board");
        const pocket = element("span", `carrom-pocket pocket-${pockets[direction]}`);
        const coin = element("span", "carrom-coin");
        const striker = element("span", "carrom-striker");

        prompt.textContent = t("carrom");
        root.classList.add("game-task-carrom");
        board.append(pocket, coin, striker);
        root.appendChild(board);

        const shots = ["topLeft", "topRight", "bottomLeft", "bottomRight"];
        renderChoices(root, shots.map((key, value) => ({ label: t(key), value })), direction, onAnswer, random);
    }

    function renderRunner(level, round, prompt, root, onAnswer, random) {
        const obstacleCount = level >= 4 ? 2 : 1;
        const obstacleLanes = [(level + round) % 3];
        while (obstacleLanes.length < obstacleCount) {
            const lane = (obstacleLanes[0] + 1 + obstacleLanes.length) % 3;
            if (!obstacleLanes.includes(lane)) {
                obstacleLanes.push(lane);
            }
        }
        const lanes = ["left", "center", "right"].map(key => t(key));
        prompt.textContent = t("runner");
        root.classList.add("game-task-runner");

        const track = element("div", "runner-track");
        lanes.forEach((lane, index) => {
            const laneColumn = element("div", "runner-lane");
            laneColumn.appendChild(element("span", "runner-obstacle", obstacleLanes.includes(index) ? "▲" : ""));
            if (index === 1) {
                const player = element("span", "runner-player", "●");
                player.setAttribute("aria-label", t("runnerYou"));
                laneColumn.appendChild(player);
            } else {
                laneColumn.appendChild(element("span", "runner-player-spacer"));
            }
            track.appendChild(laneColumn);
        });
        root.appendChild(track);
        const choiceList = element("div", "task-choice-list");
        lanes.forEach((lane, index) => {
            choiceList.appendChild(makeButton(lane, "task-choice", () => {
                onAnswer(!obstacleLanes.includes(index));
            }));
        });
        root.appendChild(choiceList);
    }

    function renderIq(level, round, prompt, root, onAnswer, random) {
        const operation = (level + round) % 3;
        const start = 2 + ((level * 3 + round) % 9);
        const step = 1 + (level % 4);
        const sequence = [];
        let value = start;

        for (let index = 0; index < 4; index += 1) {
            sequence.push(value);
            value = operation === 0 ? value + step : (operation === 1 ? value * 2 : value + step * (index + 1));
        }

        const answer = value;
        prompt.textContent = `${sequence.join("  ·  ")}  ·  ?`;
        root.classList.add("game-task-iq");
        renderChoices(root, numberChoices(answer, step), answer, onAnswer, random);
    }

    function makeRoute(turnCount, variant) {
        const directions = ["LEFT", "STRAIGHT", "RIGHT"];
        const route = [];
        for (let turn = 0; turn < turnCount; turn += 1) {
            route.push(directions[(turn + variant) % directions.length]);
        }
        return route;
    }

    function renderCar(level, round, prompt, root, onAnswer, random) {
        const turnCount = Math.min(3 + Math.floor((level - 1) / 3), 6);
        const correctRoute = makeRoute(turnCount, (level + round) % 3);
        const routes = [
            correctRoute,
            correctRoute.map((direction, index) => index === 0 ? (direction === "LEFT" ? "RIGHT" : "LEFT") : direction),
            correctRoute.map((direction, index) => index === turnCount - 1 ? (direction === "STRAIGHT" ? "LEFT" : "STRAIGHT") : direction)
        ];

        prompt.textContent = t("safeRoute", { turns: turnCount });
        root.classList.add("game-task-car");
        root.appendChild(element("div", "car-track-map", window.MathArcadeLocale.t("carTrackMap")));
        const directions = {
            LEFT: t("routeLeft"),
            STRAIGHT: t("routeStraight"),
            RIGHT: t("routeRight")
        };
        renderChoices(root, routes.map((route, value) => ({
            label: route.map(direction => directions[direction]).join("  →  "),
            value
        })), 0, onAnswer, random);
    }

    function renderBrain(level, round, prompt, root, onAnswer, random) {
        const sequenceLength = Math.min(3 + level, 12);
        const sequence = Array.from({ length: sequenceLength }, () => Math.floor(random() * colorNames.length));
        const labels = currentColorNames();
        let inputIndex = 0;
        let finished = false;

        prompt.textContent = t("repeatColors");
        root.classList.add("game-task-brain");
        const preview = element("div", "sequence-preview");
        sequence.forEach(color => {
            const tile = element("span", "sequence-tile", labels[color]);
            tile.style.setProperty("--sequence-color", colorValues[color]);
            preview.appendChild(tile);
        });
        root.appendChild(preview);

        window.setTimeout(() => {
            if (!preview.isConnected) {
                return;
            }
            preview.replaceChildren();
            const choices = element("div", "task-choice-list");
            labels.forEach((name, color) => {
                const button = makeButton(name, "sequence-choice", () => {
                    if (finished) {
                        return;
                    }
                    if (sequence[inputIndex] !== color) {
                        finished = true;
                        onAnswer(false);
                        return;
                    }
                    inputIndex += 1;
                    if (inputIndex === sequence.length) {
                        finished = true;
                        onAnswer(true);
                    }
                });
                button.style.setProperty("--sequence-color", colorValues[color]);
                choices.appendChild(button);
            });
            root.appendChild(choices);
            prompt.textContent = t("repeatColorsNow", { count: sequenceLength });
        }, Math.min(3000, 1200 + level * 100 + (round % 3) * 100));
    }

    function renderNumberPuzzle(level, round, prompt, root, onAnswer, random) {
        const size = Math.min(3 + Math.floor((level - 1) / 2), 7);
        const validSteps = Array.from({ length: size - 1 }, (_, index) => index + 1)
            .filter(step => {
                for (let value = 2; value <= Math.min(step, size); value += 1) {
                    if (step % value === 0 && size % value === 0) {
                        return false;
                    }
                }
                return true;
            });
        const step = validSteps[Math.floor(random() * validSteps.length)];
        const offset = Math.floor(random() * size);
        const missingRow = Math.floor(random() * size);
        const missingColumn = Math.floor(random() * size);
        const answer = (missingRow * step + missingColumn + offset) % size + 1;
        const board = element("div", "number-puzzle-grid");
        board.style.setProperty("--puzzle-size", size);

        for (let row = 0; row < size; row += 1) {
            for (let column = 0; column < size; column += 1) {
                const isMissing = row === missingRow && column === missingColumn;
                const value = (row * step + column + offset) % size + 1;
                board.appendChild(element(
                    "span",
                    `number-puzzle-cell${isMissing ? " is-missing" : ""}`,
                    isMissing ? "?" : String(value)
                ));
            }
        }

        prompt.textContent = t("numberPuzzlePrompt", {
            size,
            row: missingRow + 1,
            column: missingColumn + 1
        });
        root.classList.add("game-task-puzzle");
        root.appendChild(board);
        renderChoices(
            root,
            Array.from({ length: size }, (_, index) => ({
                label: String(index + 1),
                value: index + 1
            })),
            answer,
            onAnswer,
            random
        );
    }

    function renderSpelling(level, round, prompt, root, onAnswer, random) {
        const bandIndex = Math.min(spellingBands.length - 1, Math.floor((level - 1) / 2));
        const words = spellingBands[bandIndex];
        const answer = words[Math.floor(random() * words.length)];
        prompt.textContent = t("spellWordPrompt", {
            clue: t(`clue.${answer}`)
        });
        root.classList.add("game-task-spelling");
        renderChoices(
            root,
            words.map(word => ({
                label: t(`word.${word}`),
                value: word
            })),
            answer,
            onAnswer,
            random
        );
    }

    function renderDifference(level, round, prompt, root, onAnswer, random) {
        const size = Math.min(3 + Math.floor((level - 1) / 3), 6);
        const symbols = ["●", "◆", "▲", "✦", "■", "○", "⬟", "✚"];
        const cellCount = size * size;
        const before = Array.from({ length: cellCount }, () =>
            Math.floor(random() * symbols.length)
        );
        const changedIndex = Math.floor(random() * cellCount);
        const changedValue = (before[changedIndex] + 1 +
            Math.floor(random() * (symbols.length - 1))) % symbols.length;
        const after = before.slice();
        after[changedIndex] = changedValue;
        const pair = element("div", "difference-pair");

        function createBoard(title, values, interactive) {
            const panel = element("div", "difference-panel");
            const boardTitle = element("h3", "difference-board-title", title);
            const board = element("div", "difference-board");
            board.style.setProperty("--difference-size", size);

            values.forEach((value, index) => {
                const row = Math.floor(index / size) + 1;
                const column = index % size + 1;
                const label = symbols[value];
                if (!interactive) {
                    board.appendChild(element("span", "difference-cell", label));
                    return;
                }
                const cell = makeButton(label, "difference-cell", () => {
                    onAnswer(index === changedIndex);
                });
                cell.setAttribute("aria-label", t("differenceCell", { row, column }));
                board.appendChild(cell);
            });

            panel.append(boardTitle, board);
            return panel;
        }

        prompt.textContent = t("differencePrompt", { size });
        root.classList.add("game-task-difference");
        pair.append(
            createBoard(t("differenceBefore"), before, false),
            createBoard(t("differenceAfter"), after, true)
        );
        root.appendChild(pair);
    }

    function render(gameId, level, round, prompt, root, onAnswer, seed) {
        const game = games[gameId];
        if (!game) {
            throw new Error(`Unknown game: ${gameId}`);
        }

        prompt.textContent = "";
        root.replaceChildren();
        root.className = `answer-options game-task game-task-${gameId}`;
        const random = Number.isInteger(seed) ? createRandom(seed) : Math.random;

        if (gameId === "addition" || gameId === "subtraction") {
            renderMath(gameId, level, round, prompt, root, onAnswer, random);
        } else if (gameId === "ludo") {
            renderLudo(level, round, prompt, root, onAnswer, random);
        } else if (gameId === "chess") {
            renderChess(level, round, prompt, root, onAnswer, random);
        } else if (gameId === "memory") {
            renderMemory(level, round, prompt, root, onAnswer, random);
        } else if (gameId === "carrom") {
            renderCarrom(level, round, prompt, root, onAnswer, random);
        } else if (gameId === "runner") {
            renderRunner(level, round, prompt, root, onAnswer, random);
        } else if (gameId === "iq") {
            renderIq(level, round, prompt, root, onAnswer, random);
        } else if (gameId === "car") {
            renderCar(level, round, prompt, root, onAnswer, random);
        } else if (gameId === "puzzle") {
            renderNumberPuzzle(level, round, prompt, root, onAnswer, random);
        } else if (gameId === "words") {
            renderSpelling(level, round, prompt, root, onAnswer, random);
        } else if (gameId === "difference") {
            renderDifference(level, round, prompt, root, onAnswer, random);
        } else {
            renderBrain(level, round, prompt, root, onAnswer, random);
        }
    }

    window.ArcadeGameCatalog = {
        all: games,
        get: gameId => games[gameId],
        render,
        reset: gameId => {
            if (gameId === "ludo") {
                ludoStates.clear();
            }
        }
    };
})();
