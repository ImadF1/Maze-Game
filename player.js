const MOVE_DURATION_MS = 115;

function easeOutCubic(progress) {
  return 1 - (1 - progress) ** 3;
}

export class Player {
  constructor(start) {
    this.reset(start);
  }

  reset(start) {
    this.row = start.row;
    this.col = start.col;
    this.displayRow = start.row;
    this.displayCol = start.col;
    this.moveCount = 0;
    this.animation = null;
  }

  isAnimating() {
    return Boolean(this.animation);
  }

  moveTo(row, col) {
    this.animation = {
      fromRow: this.row,
      fromCol: this.col,
      toRow: row,
      toCol: col,
      elapsed: 0,
      duration: MOVE_DURATION_MS,
    };
    this.row = row;
    this.col = col;
    this.moveCount += 1;
  }

  update(deltaTime) {
    if (!this.animation) {
      this.displayRow = this.row;
      this.displayCol = this.col;
      return false;
    }

    this.animation.elapsed += deltaTime;
    const progress = Math.min(this.animation.elapsed / this.animation.duration, 1);
    const eased = easeOutCubic(progress);

    this.displayRow =
      this.animation.fromRow +
      (this.animation.toRow - this.animation.fromRow) * eased;
    this.displayCol =
      this.animation.fromCol +
      (this.animation.toCol - this.animation.fromCol) * eased;

    if (progress >= 1) {
      this.animation = null;
      this.displayRow = this.row;
      this.displayCol = this.col;
      return true;
    }

    return false;
  }
}
