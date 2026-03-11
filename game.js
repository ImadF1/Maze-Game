import { LEVELS, getLevelLabel } from "./levels.js";
import {
  canMove,
  findShortestPathLength,
  generateMaze,
  getMazeCell,
} from "./mazeGenerator.js";
import { Player } from "./player.js";
import { RunTimer, formatTime } from "./timer.js";

const STORAGE_KEYS = {
  bestScore: "maze-escape-protocol-best-score",
  fastestRun: "maze-escape-protocol-fastest-run",
};

const STATES = {
  START: "start",
  PLAYING: "playing",
  LEVEL_COMPLETE: "level-complete",
  GAME_COMPLETE: "game-complete",
  TIME_UP: "time-up",
};

const KEY_TO_DIRECTION = {
  ArrowUp: { key: "top", dr: -1, dc: 0 },
  KeyW: { key: "top", dr: -1, dc: 0 },
  ArrowRight: { key: "right", dr: 0, dc: 1 },
  KeyD: { key: "right", dr: 0, dc: 1 },
  ArrowDown: { key: "bottom", dr: 1, dc: 0 },
  KeyS: { key: "bottom", dr: 1, dc: 0 },
  ArrowLeft: { key: "left", dr: 0, dc: -1 },
  KeyA: { key: "left", dr: 0, dc: -1 },
};

const BOARD_PADDING = 18;
const PLACEHOLDER_GRID = 12;

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Math.max(0, Math.round(value)));
}

function createSummaryCard(label, value) {
  return `
    <article class="summary-card">
      <span>${label}</span>
      <strong>${value}</strong>
    </article>
  `;
}

export class MazeGame {
  constructor() {
    this.canvas = document.querySelector("#maze-canvas");
    this.ctx = this.canvas.getContext("2d");

    this.elements = {
      levelHeading: document.querySelector("#level-heading"),
      levelName: document.querySelector("#level-name"),
      mazeSize: document.querySelector("#maze-size"),
      levelValue: document.querySelector("#level-value"),
      score: document.querySelector("#score-value"),
      bestScore: document.querySelector("#best-score-value"),
      timer: document.querySelector("#timer-value"),
      timeLimit: document.querySelector("#time-limit-value"),
      moves: document.querySelector("#moves-value"),
      path: document.querySelector("#path-value"),
      fastestRun: document.querySelector("#fastest-run-value"),
      status: document.querySelector("#status-value"),
      briefingTitle: document.querySelector("#briefing-title"),
      briefingText: document.querySelector("#briefing-text"),
      historyList: document.querySelector("#history-list"),
      overlay: document.querySelector("#overlay"),
      overlayEyebrow: document.querySelector("#overlay-eyebrow"),
      overlayTitle: document.querySelector("#overlay-title"),
      overlayDescription: document.querySelector("#overlay-description"),
      overlaySummary: document.querySelector("#overlay-summary"),
      primaryAction: document.querySelector("#primary-action"),
      secondaryAction: document.querySelector("#secondary-action"),
      restartRun: document.querySelector("#restart-run"),
      retryLevel: document.querySelector("#retry-level"),
    };

    this.state = STATES.START;
    this.levelIndex = 0;
    this.currentLevel = null;
    this.maze = null;
    this.shortestPath = 0;
    this.player = null;
    this.timer = new RunTimer();
    this.totalScore = 0;
    this.levelScores = [];
    this.levelMoveCount = 0;
    this.completedLevelTimes = [];
    this.currentLevelElapsedMs = 0;
    this.bestScore = Number(window.localStorage.getItem(STORAGE_KEYS.bestScore) || 0);
    this.fastestRunMs = Number(window.localStorage.getItem(STORAGE_KEYS.fastestRun) || 0);
    this.overlayPrimaryHandler = null;
    this.overlaySecondaryHandler = null;
    this.logicalWidth = 640;
    this.logicalHeight = 640;
    this.cellSize = 32;
    this.animationFrame = 0;
    this.lastFrameTime = 0;
    this.frameTime = 0;

    this.handlePrimaryAction = this.handlePrimaryAction.bind(this);
    this.handleSecondaryAction = this.handleSecondaryAction.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.frame = this.frame.bind(this);
  }

  init() {
    this.attachEvents();
    this.showStartOverlay();
    this.updateHud();
    this.resizeCanvas();
    this.animationFrame = window.requestAnimationFrame(this.frame);
  }

  attachEvents() {
    this.elements.primaryAction.addEventListener("click", this.handlePrimaryAction);
    this.elements.secondaryAction.addEventListener("click", this.handleSecondaryAction);
    this.elements.restartRun.addEventListener("click", () => this.startRun());
    this.elements.retryLevel.addEventListener("click", () => this.retryCurrentLevel());
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("resize", this.handleResize);
  }

  handleResize() {
    this.resizeCanvas();
  }

  startRun() {
    this.totalScore = 0;
    this.levelScores = [];
    this.completedLevelTimes = [];
    this.levelIndex = 0;
    this.startLevel(this.levelIndex);
  }

  retryCurrentLevel() {
    if (!this.currentLevel) {
      this.startRun();
      return;
    }

    if (this.state === STATES.LEVEL_COMPLETE || this.state === STATES.GAME_COMPLETE) {
      this.clearLevelResult(this.levelIndex);
    }

    this.startLevel(this.levelIndex);
  }

  startLevel(levelIndex) {
    this.levelIndex = levelIndex;
    this.currentLevel = LEVELS[levelIndex];
    this.maze = generateMaze(this.currentLevel.rows, this.currentLevel.cols);
    this.shortestPath = findShortestPathLength(this.maze);
    this.player = new Player(this.maze.start);
    this.levelMoveCount = 0;
    this.currentLevelElapsedMs = 0;
    this.timer.reset();
    this.timer.start(performance.now());
    this.state = STATES.PLAYING;
    this.resizeCanvas();
    this.hideOverlay();
    this.updateHud();
  }

  completeLevel() {
    const elapsed = this.timer.stop(performance.now());
    this.currentLevelElapsedMs = elapsed;
    const levelScore = this.calculateLevelScore(elapsed);
    this.levelScores[this.levelIndex] = levelScore;
    this.completedLevelTimes[this.levelIndex] = elapsed;
    this.recalculateTotalScore();
    this.syncBestScore();

    if (this.levelIndex >= LEVELS.length - 1) {
      this.finishGame(levelScore);
      return;
    }

    const nextLevel = this.levelIndex + 2;
    this.state = STATES.LEVEL_COMPLETE;
    this.setOverlay({
      eyebrow: "Level Cleared",
      title: `${getLevelLabel(this.levelIndex)} Complete`,
      description:
        "The maze has been solved. Lock in the split, bank the score, and push into the next sector.",
      summary: [
        ["Time", formatTime(elapsed)],
        ["Moves", formatNumber(this.levelMoveCount)],
        ["Level Score", formatNumber(levelScore)],
        ["Next", `Level ${nextLevel}`],
      ],
      primaryLabel: "Next Level",
      primaryAction: () => this.startLevel(this.levelIndex + 1),
      secondaryLabel: "Replay Level",
      secondaryAction: () => this.startLevel(this.levelIndex),
    });
    this.updateHud();
  }

  finishGame(lastLevelScore) {
    this.state = STATES.GAME_COMPLETE;
    const totalTime = this.completedLevelTimes.reduce(
      (sum, value) => sum + value,
      0,
    );

    if (!this.fastestRunMs || totalTime < this.fastestRunMs) {
      this.fastestRunMs = totalTime;
      window.localStorage.setItem(STORAGE_KEYS.fastestRun, String(totalTime));
    }

    this.setOverlay({
      eyebrow: "Run Complete",
      title: "All mazes escaped",
      description:
        "You cleared every sector in the protocol. Start another run for a fresh maze sequence and a better score line.",
      summary: [
        ["Final Score", formatNumber(this.totalScore)],
        ["Final Split", formatTime(this.currentLevelElapsedMs)],
        ["Last Level Score", formatNumber(lastLevelScore)],
        ["Full Run", formatTime(totalTime)],
      ],
      primaryLabel: "Play Again",
      primaryAction: () => this.startRun(),
      secondaryLabel: "Replay Last Level",
      secondaryAction: () => this.startLevel(this.levelIndex),
    });
    this.updateHud();
  }

  handleTimeExpired() {
    if (this.state !== STATES.PLAYING) {
      return;
    }

    const elapsed = this.timer.stop(performance.now());
    this.currentLevelElapsedMs = elapsed;
    this.state = STATES.TIME_UP;
    this.setOverlay({
      eyebrow: "Time Up",
      title: "The sector locked down",
      description:
        "The timer expired before you reached the exit. Retry the current maze or restart the full run.",
      summary: [
        ["Time Limit", formatTime(this.currentLevel.timeLimitSeconds * 1000)],
        ["Elapsed", formatTime(elapsed)],
        ["Moves", formatNumber(this.levelMoveCount)],
        ["Level", getLevelLabel(this.levelIndex)],
      ],
      primaryLabel: "Retry Level",
      primaryAction: () => this.startLevel(this.levelIndex),
      secondaryLabel: "Restart Run",
      secondaryAction: () => this.startRun(),
    });
    this.updateHud();
  }

  calculateLevelScore(elapsedMs) {
    const level = this.currentLevel;
    const baseScore = 280 * level.difficulty;
    const sizeBonus = level.rows * level.cols * 3;
    const pathBonus = this.shortestPath * 8;
    const efficiencyMargin = Math.max(0, this.shortestPath * 2 - this.levelMoveCount);
    const efficiencyBonus = efficiencyMargin * 6;
    const timeBonusSource = level.timeLimitSeconds
      ? Math.max(0, level.timeLimitSeconds * 1000 - elapsedMs) / 45
      : Math.max(0, 180000 - elapsedMs) / 120;
    return Math.max(
      250,
      Math.round(baseScore + sizeBonus + pathBonus + efficiencyBonus + timeBonusSource),
    );
  }

  syncBestScore() {
    if (this.totalScore > this.bestScore) {
      this.bestScore = this.totalScore;
      window.localStorage.setItem(STORAGE_KEYS.bestScore, String(this.bestScore));
    }
  }

  recalculateTotalScore() {
    this.totalScore = this.levelScores.reduce(
      (sum, score) => sum + (score || 0),
      0,
    );
  }

  clearLevelResult(levelIndex) {
    this.levelScores[levelIndex] = 0;
    this.completedLevelTimes[levelIndex] = 0;
    this.recalculateTotalScore();
  }

  showStartOverlay() {
    this.setOverlay({
      eyebrow: "Mission Start",
      title: "Escape every maze",
      description:
        "Each run generates a fresh solvable maze. Reach the exit on the far side, clear all five levels, and survive the timed blackout stages.",
      summary: [
        ["Levels", String(LEVELS.length)],
        ["Late Fog", "Enabled"],
        ["Controls", "WASD / Arrows"],
        ["Best Score", formatNumber(this.bestScore)],
      ],
      primaryLabel: "Start Run",
      primaryAction: () => this.startRun(),
    });
  }

  setOverlay({
    eyebrow,
    title,
    description,
    summary = [],
    primaryLabel,
    primaryAction,
    secondaryLabel,
    secondaryAction,
  }) {
    this.elements.overlayEyebrow.textContent = eyebrow;
    this.elements.overlayTitle.textContent = title;
    this.elements.overlayDescription.textContent = description;
    this.elements.overlaySummary.innerHTML = summary
      .map(([label, value]) => createSummaryCard(label, value))
      .join("");
    this.elements.primaryAction.textContent = primaryLabel;
    this.overlayPrimaryHandler = primaryAction;

    if (secondaryLabel && secondaryAction) {
      this.elements.secondaryAction.textContent = secondaryLabel;
      this.elements.secondaryAction.classList.remove("hidden");
      this.overlaySecondaryHandler = secondaryAction;
    } else {
      this.elements.secondaryAction.classList.add("hidden");
      this.overlaySecondaryHandler = null;
    }

    this.elements.overlay.classList.add("visible");
  }

  hideOverlay() {
    this.elements.overlay.classList.remove("visible");
  }

  handlePrimaryAction() {
    this.overlayPrimaryHandler?.();
  }

  handleSecondaryAction() {
    this.overlaySecondaryHandler?.();
  }

  handleKeyDown(event) {
    const direction = KEY_TO_DIRECTION[event.code];
    const overlayVisible = this.elements.overlay.classList.contains("visible");

    if (direction || event.code === "Enter" || event.code === "Space" || event.code === "KeyR") {
      event.preventDefault();
    }

    if (overlayVisible && this.state !== STATES.PLAYING) {
      if (event.code === "Enter" || event.code === "Space") {
        this.handlePrimaryAction();
      }
      return;
    }

    if (event.code === "KeyR") {
      this.retryCurrentLevel();
      return;
    }

    if (this.state !== STATES.PLAYING || !direction || !this.player || this.player.isAnimating()) {
      return;
    }

    if (!canMove(this.maze, this.player.row, this.player.col, direction.key)) {
      return;
    }

    this.player.moveTo(
      this.player.row + direction.dr,
      this.player.col + direction.dc,
    );
    this.levelMoveCount = this.player.moveCount;
    this.updateHud();
  }

  resizeCanvas() {
    const maxBoardPixels =
      window.innerWidth < 900
        ? Math.max(300, Math.min(window.innerWidth - 72, 620))
        : 660;
    const largestDimension = this.currentLevel
      ? Math.max(this.currentLevel.rows, this.currentLevel.cols)
      : PLACEHOLDER_GRID;
    this.cellSize = Math.max(
      14,
      Math.floor((maxBoardPixels - BOARD_PADDING * 2) / largestDimension),
    );
    this.logicalWidth =
      largestDimension * this.cellSize + BOARD_PADDING * 2;
    this.logicalHeight = this.logicalWidth;

    const pixelRatio = window.devicePixelRatio || 1;
    this.canvas.width = this.logicalWidth * pixelRatio;
    this.canvas.height = this.logicalHeight * pixelRatio;
    this.canvas.style.width = `${this.logicalWidth}px`;
    this.canvas.style.height = `${this.logicalHeight}px`;
    this.ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  frame(timestamp) {
    if (!this.lastFrameTime) {
      this.lastFrameTime = timestamp;
    }

    const deltaTime = timestamp - this.lastFrameTime;
    this.lastFrameTime = timestamp;
    this.frameTime = timestamp;

    if (this.state === STATES.PLAYING) {
      this.currentLevelElapsedMs = this.timer.update(timestamp);
      const animationFinished = this.player?.update(deltaTime);

      if (
        this.currentLevel?.timeLimitSeconds &&
        this.currentLevelElapsedMs >= this.currentLevel.timeLimitSeconds * 1000
      ) {
        this.handleTimeExpired();
      } else if (
        animationFinished &&
        this.player.row === this.maze.exit.row &&
        this.player.col === this.maze.exit.col
      ) {
        this.completeLevel();
      }
    }

    this.render();
    this.updateHud();
    this.animationFrame = window.requestAnimationFrame(this.frame);
  }

  updateHud() {
    const activeLevelIndex = Math.min(this.levelIndex, LEVELS.length - 1);
    const currentDescriptor = this.currentLevel ?? LEVELS[activeLevelIndex];
    const levelNumber = activeLevelIndex + 1;
    const timerValue =
      this.state === STATES.START
        ? "00:00.0"
        : formatTime(this.currentLevelElapsedMs);
    const timeLimitValue = currentDescriptor.timeLimitSeconds
      ? formatTime(currentDescriptor.timeLimitSeconds * 1000)
      : "No limit";

    this.elements.levelHeading.textContent = getLevelLabel(activeLevelIndex);
    this.elements.levelName.textContent = currentDescriptor.name;
    this.elements.mazeSize.textContent = `${currentDescriptor.cols} x ${currentDescriptor.rows}`;
    this.elements.levelValue.textContent = `${levelNumber} / ${LEVELS.length}`;
    this.elements.score.textContent = formatNumber(this.totalScore);
    this.elements.bestScore.textContent = formatNumber(this.bestScore);
    this.elements.timer.textContent = timerValue;
    this.elements.timeLimit.textContent = timeLimitValue;
    this.elements.moves.textContent = formatNumber(this.levelMoveCount);
    this.elements.path.textContent = formatNumber(this.shortestPath);
    this.elements.fastestRun.textContent = this.fastestRunMs
      ? formatTime(this.fastestRunMs)
      : "--";
    this.elements.briefingTitle.textContent = currentDescriptor.name;
    this.elements.briefingText.textContent = currentDescriptor.briefing;

    this.elements.status.textContent = {
      [STATES.START]: "Awaiting launch",
      [STATES.PLAYING]: "Traversing maze",
      [STATES.LEVEL_COMPLETE]: "Level secured",
      [STATES.GAME_COMPLETE]: "Run completed",
      [STATES.TIME_UP]: "Lockdown triggered",
    }[this.state];

    if (!this.completedLevelTimes.some(Boolean)) {
      this.elements.historyList.innerHTML = "<li>No levels cleared yet.</li>";
    } else {
      this.elements.historyList.innerHTML = this.completedLevelTimes
        .map((time, index) => {
          if (!time) {
            return "";
          }

          return `<li>${getLevelLabel(index)} <strong>${formatTime(time)}</strong></li>`;
        })
        .join("");
    }
  }

  render() {
    this.ctx.clearRect(0, 0, this.logicalWidth, this.logicalHeight);
    this.drawBackground();

    if (!this.maze || !this.player) {
      this.drawPlaceholderGrid();
      return;
    }

    this.ctx.save();
    this.ctx.translate(BOARD_PADDING, BOARD_PADDING);
    this.drawMazeCells();
    this.drawEndpoints();
    this.drawMazeWalls();
    this.drawExitPulse();
    this.drawPlayer();

    if (this.currentLevel.fog) {
      this.drawFogOfWar();
      this.drawPlayer();
    }

    this.ctx.restore();
  }

  drawBackground() {
    const gradient = this.ctx.createLinearGradient(0, 0, this.logicalWidth, this.logicalHeight);
    gradient.addColorStop(0, "#081526");
    gradient.addColorStop(1, "#050c17");
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    this.ctx.fillStyle = "rgba(121, 200, 255, 0.06)";
    this.ctx.fillRect(10, 10, this.logicalWidth - 20, this.logicalHeight - 20);
  }

  drawPlaceholderGrid() {
    const cell = (this.logicalWidth - BOARD_PADDING * 2) / PLACEHOLDER_GRID;

    this.ctx.save();
    this.ctx.translate(BOARD_PADDING, BOARD_PADDING);
    this.ctx.strokeStyle = "rgba(121, 200, 255, 0.12)";
    this.ctx.lineWidth = 1;

    for (let row = 0; row < PLACEHOLDER_GRID; row += 1) {
      for (let col = 0; col < PLACEHOLDER_GRID; col += 1) {
        this.ctx.strokeRect(col * cell, row * cell, cell, cell);
      }
    }

    this.ctx.restore();
  }

  drawMazeCells() {
    for (let row = 0; row < this.maze.rows; row += 1) {
      for (let col = 0; col < this.maze.cols; col += 1) {
        const x = col * this.cellSize;
        const y = row * this.cellSize;
        const tint = (row + col) % 2 === 0 ? 0.1 : 0.04;
        this.ctx.fillStyle = `rgba(121, 200, 255, ${tint})`;
        this.ctx.fillRect(x, y, this.cellSize, this.cellSize);
      }
    }
  }

  drawEndpoints() {
    const startX = this.maze.start.col * this.cellSize;
    const startY = this.maze.start.row * this.cellSize;
    const exitX = this.maze.exit.col * this.cellSize;
    const exitY = this.maze.exit.row * this.cellSize;

    this.ctx.fillStyle = "rgba(86, 240, 180, 0.3)";
    this.ctx.fillRect(startX + 3, startY + 3, this.cellSize - 6, this.cellSize - 6);

    this.ctx.fillStyle = "rgba(255, 138, 99, 0.35)";
    this.ctx.fillRect(exitX + 3, exitY + 3, this.cellSize - 6, this.cellSize - 6);
  }

  drawMazeWalls() {
    this.ctx.strokeStyle = "rgba(236, 246, 255, 0.92)";
    this.ctx.lineWidth = Math.max(2, this.cellSize * 0.08);
    this.ctx.lineCap = "round";

    for (let row = 0; row < this.maze.rows; row += 1) {
      for (let col = 0; col < this.maze.cols; col += 1) {
        const cell = getMazeCell(this.maze, row, col);
        const x = col * this.cellSize;
        const y = row * this.cellSize;

        if (cell.walls.top) {
          this.drawLine(x, y, x + this.cellSize, y);
        }

        if (cell.walls.right) {
          this.drawLine(x + this.cellSize, y, x + this.cellSize, y + this.cellSize);
        }

        if (cell.walls.bottom) {
          this.drawLine(x, y + this.cellSize, x + this.cellSize, y + this.cellSize);
        }

        if (cell.walls.left) {
          this.drawLine(x, y, x, y + this.cellSize);
        }
      }
    }
  }

  drawLine(x1, y1, x2, y2) {
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
  }

  drawExitPulse() {
    const centerX = this.maze.exit.col * this.cellSize + this.cellSize / 2;
    const centerY = this.maze.exit.row * this.cellSize + this.cellSize / 2;
    const pulse = 0.35 + (Math.sin(this.frameTime / 170) + 1) * 0.15;

    this.ctx.save();
    this.ctx.fillStyle = `rgba(255, 138, 99, ${pulse})`;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, this.cellSize * 0.18, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
  }

  drawPlayer() {
    const x = this.player.displayCol * this.cellSize + this.cellSize * 0.18;
    const y = this.player.displayRow * this.cellSize + this.cellSize * 0.18;
    const size = this.cellSize * 0.64;
    const radius = Math.max(6, this.cellSize * 0.14);

    this.ctx.save();
    this.ctx.fillStyle = "rgba(121, 200, 255, 0.26)";
    this.roundRect(x - 4, y - 4, size + 8, size + 8, radius + 2);
    this.ctx.fill();
    this.ctx.fillStyle = "#79c8ff";
    this.roundRect(x, y, size, size, radius);
    this.ctx.fill();
    this.ctx.restore();
  }

  drawFogOfWar() {
    const centerX = this.player.displayCol * this.cellSize + this.cellSize / 2;
    const centerY = this.player.displayRow * this.cellSize + this.cellSize / 2;
    const outerRadius = this.cellSize * this.currentLevel.visionRadius;
    const innerRadius = this.cellSize * 1.2;

    this.ctx.save();
    this.ctx.fillStyle = "rgba(2, 8, 16, 0.76)";
    this.ctx.fillRect(0, 0, this.maze.cols * this.cellSize, this.maze.rows * this.cellSize);
    this.ctx.globalCompositeOperation = "destination-out";

    const gradient = this.ctx.createRadialGradient(
      centerX,
      centerY,
      innerRadius,
      centerX,
      centerY,
      outerRadius,
    );
    gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
    gradient.addColorStop(0.7, "rgba(0, 0, 0, 0.82)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

    this.ctx.fillStyle = gradient;
    this.ctx.beginPath();
    this.ctx.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.restore();
  }

  roundRect(x, y, width, height, radius) {
    this.ctx.beginPath();
    this.ctx.moveTo(x + radius, y);
    this.ctx.lineTo(x + width - radius, y);
    this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    this.ctx.lineTo(x + width, y + height - radius);
    this.ctx.quadraticCurveTo(
      x + width,
      y + height,
      x + width - radius,
      y + height,
    );
    this.ctx.lineTo(x + radius, y + height);
    this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    this.ctx.lineTo(x, y + radius);
    this.ctx.quadraticCurveTo(x, y, x + radius, y);
    this.ctx.closePath();
  }
}
