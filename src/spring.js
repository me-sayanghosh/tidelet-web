// What moves here moves on springs, as in the app: it can be sent somewhere
// else at any moment and never jumps.

const STEP = 1 / 240;

export class Spring {
  /** `pull` is how fast it is, `drag` how soon it is still: 1 never swings past. */
  constructor(at = 0, { pull = 16, drag = 0.76 } = {}) {
    Object.assign(this, { at, to: at, speed: 0, pull, drag, loose: drag });
  }
  /** Sends it to `to`, at will with a push, and with more swing than usual. */
  send(to, push, drag = this.drag) {
    [this.to, this.loose] = [to, drag];
    if (push !== undefined) this.speed = push;
  }
  set(at) {
    [this.at, this.to, this.speed] = [at, at, 0];
  }
  get still() {
    return Math.abs(this.at - this.to) < 0.04 && Math.abs(this.speed) < 0.4;
  }
  step(seconds) {
    if (this.still) return this.set(this.to);
    for (let left = seconds; left > 0; left -= STEP) {
      const by = Math.min(left, STEP);
      this.speed += ((this.to - this.at) * this.pull ** 2 - 2 * this.loose * this.pull * this.speed) * by;
      this.at += this.speed * by;
    }
  }
}

/** The further it is pulled, the less it gives, and never more than `most`. */
export const rubber = (by, most) => (Math.sign(by) * most * Math.abs(by)) / (Math.abs(by) + most / 0.55);
