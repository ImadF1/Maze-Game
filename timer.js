export class RunTimer {
  constructor() {
    this.reset();
  }

  reset() {
    this.elapsedMs = 0;
    this.lastTimestamp = 0;
    this.running = false;
  }

  start(now) {
    this.elapsedMs = 0;
    this.lastTimestamp = now;
    this.running = true;
  }

  stop(now) {
    if (this.running) {
      this.elapsedMs += now - this.lastTimestamp;
      this.lastTimestamp = now;
      this.running = false;
    }

    return this.elapsedMs;
  }

  update(now) {
    if (!this.running) {
      return this.elapsedMs;
    }

    this.elapsedMs += now - this.lastTimestamp;
    this.lastTimestamp = now;
    return this.elapsedMs;
  }

  getElapsedMs() {
    return this.elapsedMs;
  }
}

export function formatTime(ms) {
  if (!Number.isFinite(ms) || ms < 0) {
    return "--";
  }

  const totalTenths = Math.floor(ms / 100);
  const minutes = Math.floor(totalTenths / 600);
  const seconds = Math.floor((totalTenths % 600) / 10);
  const tenths = totalTenths % 10;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenths}`;
}
