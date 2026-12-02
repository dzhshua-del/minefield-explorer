const boardEl = document.getElementById("board");
const presetSelect = document.getElementById("preset-select");
const resetBtn = document.getElementById("reset-btn");
const minesLeftEl = document.getElementById("mines-left");
const statusTextEl = document.getElementById("status-text");
const timerEl = document.getElementById("timer");
const resultDialog = document.getElementById("result-dialog");
const resultIcon = document.getElementById("result-icon");
const resultTitle = document.getElementById("result-title");
const resultMessage = document.getElementById("result-message");
const playAgainBtn = document.getElementById("play-again-btn");

let rows = 9;
let cols = 9;
let totalMines = 10;
let grid = [];
let minesPlaced = false;
let gameOver = false;
let revealedCount = 0;
let flaggedCount = 0;
let seconds = 0;
let timerId = null;

function parsePreset(value) {
  const [r, c, m] = value.split("x").map(Number);
  rows = r;
  cols = c;
  totalMines = m;
}

function startTimer() {
  if (timerId !== null) return;
  timerId = setInterval(() => {
    seconds += 1;
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    timerEl.textContent = `${mins}:${secs}`;
  }, 1000);
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function neighbors(r, c) {
  const list = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        list.push([nr, nc]);
      }
    }
  }
  return list;
}

function initGame() {
  stopTimer();
  resultDialog.hidden = true;
  seconds = 0;
  timerEl.textContent = "00:00";
  minesPlaced = false;
  gameOver = false;
  revealedCount = 0;
  flaggedCount = 0;
  statusTextEl.textContent = "Playing";
  minesLeftEl.textContent = String(totalMines);
  boardEl.style.setProperty("--cell-size", cols >= 16 ? "30px" : "34px");

  grid = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }))
  );

  boardEl.style.gridTemplateColumns = `repeat(${cols}, 34px)`;
  renderBoard();
}

function placeMines(safeR, safeC) {
  const forbidden = new Set([`${safeR},${safeC}`]);
  for (const [nr, nc] of neighbors(safeR, safeC)) {
    forbidden.add(`${nr},${nc}`);
  }

  const candidates = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!forbidden.has(`${r},${c}`)) {
        candidates.push([r, c]);
      }
    }
  }

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  for (let i = 0; i < Math.min(totalMines, candidates.length); i++) {
    const [mr, mc] = candidates[i];
    grid[mr][mc].mine = true;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].mine) continue;
      grid[r][c].adjacent = neighbors(r, c).filter(
        ([nr, nc]) => grid[nr][nc].mine
      ).length;
    }
  }

  minesPlaced = true;
}

function revealCell(r, c) {
  if (gameOver) return;
  const cell = grid[r][c];
  if (cell.revealed || cell.flagged) return;

  if (!minesPlaced) {
    placeMines(r, c);
    startTimer();
  }

  cell.revealed = true;
  revealedCount += 1;

  if (cell.mine) {
    gameOver = true;
    stopTimer();
    statusTextEl.textContent = "Mine hit";
    revealAllMines();
    renderBoard();
    showResult(false);
    return;
  }

  if (cell.adjacent === 0) {
    const queue = [[r, c]];
    while (queue.length > 0) {
      const [cr, cc] = queue.shift();
      for (const [nr, nc] of neighbors(cr, cc)) {
        const next = grid[nr][nc];
        if (!next.revealed && !next.flagged && !next.mine) {
          next.revealed = true;
          revealedCount += 1;
          if (next.adjacent === 0) {
            queue.push([nr, nc]);
          }
        }
      }
    }
  }

  const safeCells = rows * cols - totalMines;
  if (revealedCount === safeCells) {
    gameOver = true;
    stopTimer();
    statusTextEl.textContent = "Board cleared";
    showResult(true);
  }

  renderBoard();
}

function toggleFlag(r, c) {
  if (gameOver) return;
  const cell = grid[r][c];
  if (cell.revealed) return;

  if (!minesPlaced) {
    startTimer();
  }

  cell.flagged = !cell.flagged;
  flaggedCount += cell.flagged ? 1 : -1;
  minesLeftEl.textContent = String(totalMines - flaggedCount);
  renderBoard();
}

function revealAllMines() {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].mine) {
        grid[r][c].revealed = true;
      }
    }

    function showResult(won) {
      if (won) {
        resultIcon.textContent = "🏆";
        resultTitle.textContent = "Congratulations!";
        resultMessage.textContent = `You cleared the minefield in ${timerEl.textContent}!`;
      } else {
        resultIcon.textContent = "💥";
        resultTitle.textContent = "Game Over";
        resultMessage.textContent = "You hit a mine. Try a new board!";
      }

      resultDialog.hidden = false;
      playAgainBtn.focus();
    }
  }
}

function renderBoard() {
  boardEl.innerHTML = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = grid[r][c];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cell";
      btn.setAttribute("role", "gridcell");
      btn.setAttribute("aria-label", `Row ${r + 1}, Column ${c + 1}`);

      if (cell.revealed) {
        btn.classList.add("revealed");
        if (cell.mine) {
          btn.classList.add("mine");
          btn.textContent = "💣";
        } else if (cell.adjacent > 0) {
          btn.textContent = String(cell.adjacent);
          btn.classList.add(`n${cell.adjacent}`);
        }
      } else if (cell.flagged) {
        btn.classList.add("flagged");
        btn.textContent = "⚑";
      }

      btn.addEventListener("click", (e) => {
        if (e.shiftKey) {
          toggleFlag(r, c);
        } else {
          revealCell(r, c);
        }
      });

      btn.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        toggleFlag(r, c);
      });

      boardEl.appendChild(btn);
    }
  }
}

presetSelect.addEventListener("change", () => {
  parsePreset(presetSelect.value);
  initGame();
});

resetBtn.addEventListener("click", initGame);
playAgainBtn.addEventListener("click", initGame);

parsePreset(presetSelect.value);
initGame();