// The player on this site. It keeps time without a sound until someone presses
// play, and then makes the songs itself, so there is no audio to load.

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

function song({ title, artist, sleeve, colour, pace, chords, tune, words }) {
  const [beat, bars] = [60 / pace, words.length + 2];
  const notes = [];
  for (let bar = 0; bar < bars; bar++) {
    const [chord, at] = [chords[bar % chords.length], bar * 4 * beat];
    for (const n of chord) notes.push({ kind: "pad", at, pitch: n, long: 4.2 * beat, loud: 0.045 });
    notes.push({ kind: "bass", at, pitch: chord[0] - 24, long: 2.4 * beat, loud: 0.2 }, { kind: "bass", at: at + 2.5 * beat, pitch: chord[0] - 24, long: 1.2 * beat, loud: 0.12 });
    for (let i = 0; i < 8; i++) {
      const step = tune[(bar * 8 + i) % tune.length];
      const swing = i % 2 ? 0.14 : 0;
      if (step !== null) notes.push({ kind: "pluck", at: at + ((i + swing) * beat) / 2, pitch: chord[step % chord.length] + 12 * (1 + Math.floor(step / chord.length)), long: 1.5 * beat, loud: i % 4 ? 0.07 : 0.11 });
      if (i % 2 && bar > 0 && bar < bars - 1) notes.push({ kind: "brush", at: at + ((i + swing) * beat) / 2, pitch: 0, long: 0.05, loud: 0.028 });
    }
  }
  notes.sort((a, b) => a.at - b.at);
  return { title, artist, sleeve, colour, notes, length: bars * 4 * beat, lines: words.map((text, i) => ({ at: (i + 1) * 4 * beat, text })) };
}

const _ = null;
/** The songs that the app plays in its own demo. */
export const SONGS = [
  song({
    title: "Low Sun", artist: "Harbour Lights", sleeve: "sun", colour: "#ffb48a", pace: 78,
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 65]],
    tune: [4, _, 3, 2, 1, _, 2, _, 0, 2, 4, _, 5, 4, _, 2],
    words: ["Low sun on the water", "Boats are coming home", "Leave the lamp a little higher", "We are not alone", "Salt along the window", "Bread upon the stone", "Sing it softer, sing it slower", "We are not alone"],
  }),
  song({
    title: "Night Ferry", artist: "Marlow & the Tide", sleeve: "ferry", colour: "#9cc9ff", pace: 90,
    chords: [[52, 55, 59, 62], [48, 52, 55, 59], [55, 59, 62, 66], [50, 54, 57, 60]],
    tune: [0, _, 2, 3, _, 5, 4, _, 3, _, 2, _, 4, 3, 1, _],
    words: ["Last call for the far side", "Engines under my feet", "All the lights we left behind us", "Float down the street", "Coffee in a paper cup", "Nobody takes a seat", "Every light we left behind us", "Follows the beat"],
  }),
  song({
    title: "Paper Boats", artist: "Isle of Wren", sleeve: "boats", colour: "#7fe0cb", pace: 84,
    chords: [[60, 64, 67, 71], [55, 59, 62, 67], [57, 60, 64, 67], [53, 57, 60, 65]],
    tune: [2, 3, _, 5, _, 4, 2, _, 1, _, 3, 2, 0, _, 2, _],
    words: ["Fold it once and fold it over", "Set it where the river bends", "If it sinks, we fold another", "If it floats, it never ends"],
  }),
];

/** Which line is sung at `time`, or -1 before the first. */
export const lineAt = (s, time) => s.lines.findLastIndex((l) => l.at <= time);

class Player extends EventTarget {
  index = 0;
  playing = false;
  /** Whether it makes a sound. Before that, it only shows what it would. */
  heard = false;
  volume = 0.7;
  #from = 0;
  #began = 0;
  #sound = null;
  #bus = null;
  #next = 0;
  #timer = 0;

  get song() {
    return SONGS[this.index];
  }
  #clock() {
    return this.heard && this.#sound ? this.#sound.on.currentTime : performance.now() / 1000;
  }
  get time() {
    if (!this.playing) return this.#from;
    const at = this.#from + this.#clock() - this.#began;
    if (at < this.song.length) return Math.max(0, at);
    this.seek(0);
    return 0;
  }
  #changed() {
    this.dispatchEvent(new Event("change"));
  }
  play(aloud = this.heard) {
    const at = this.time;
    if (aloud) (this.#sound ??= this.#build()).on.resume();
    [this.heard, this.playing] = [aloud, true];
    this.#start(at);
    this.#changed();
  }
  pause() {
    this.#from = this.time;
    this.playing = false;
    this.#hush();
    this.#changed();
  }
  toggle() {
    if (this.playing && this.heard) this.pause();
    else this.play(true);
  }
  seek(to) {
    this.#from = Math.min(this.song.length - 0.05, Math.max(0, to));
    if (this.playing) this.#start(this.#from);
    this.#changed();
  }
  skip(by) {
    if (by < 0 && this.time > 3) return this.seek(0);
    const at = (this.index + by + SONGS.length) % SONGS.length;
    this.#from = 0;
    this.index = at;
    this.seek(0);
  }
  setVolume(to) {
    this.volume = to;
    this.#sound?.out.gain.setTargetAtTime(to * to, this.#sound.on.currentTime, 0.03);
    this.#changed();
  }

  /** Six bars, from the sound itself or from the notes it would play. */
  levels() {
    if (!this.playing) return Array(6).fill(0);
    if (this.heard && this.volume > 0.02) {
      const { ear, bins } = this.#sound;
      ear.getByteFrequencyData(bins);
      const edges = [2, 4, 7, 11, 17, 26, 40];
      return edges.slice(0, 6).map((from, i) => Math.min(1, Math.max(0, Math.max(...bins.subarray(from, edges[i + 1])) / 255 - 0.18) * 1.5));
    }
    const [at, bars] = [this.time, Array(6).fill(0.08)];
    for (const n of this.song.notes) {
      if (n.at > at) break;
      if (n.kind === "pad" || at - n.at > 1.2) continue;
      const i = n.kind === "bass" ? 0 : n.kind === "brush" ? 5 : 1 + (n.pitch % 4);
      const now = Math.exp((n.at - at) * 3.6) * (n.kind === "brush" ? 0.5 : 0.9);
      bars[i] = Math.max(bars[i], now);
      if (i) bars[i - 1] = Math.max(bars[i - 1], now / 2);
    }
    return bars;
  }

  #build() {
    const on = new AudioContext();
    const [out, ear, soft] = [on.createGain(), on.createAnalyser(), on.createDynamicsCompressor()];
    out.gain.value = this.volume ** 2;
    [ear.fftSize, ear.smoothingTimeConstant] = [512, 0.6];
    ear.connect(soft).connect(out).connect(on.destination);
    const brush = on.createBuffer(1, on.sampleRate * 0.05, on.sampleRate);
    const data = brush.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
    return { on, out, ear, brush, bins: new Uint8Array(ear.frequencyBinCount) };
  }
  #hush() {
    clearInterval(this.#timer);
    const bus = this.#bus;
    if (!bus) return;
    bus.gain.setTargetAtTime(0, this.#sound.on.currentTime, 0.03);
    setTimeout(() => bus.disconnect(), 300);
    this.#bus = null;
  }
  #start(at) {
    this.#hush();
    this.#from = at;
    this.#began = this.#clock();
    if (!this.heard) return;
    const { on, ear } = this.#sound;
    const [bus, echo, back] = [on.createGain(), on.createDelay(1), on.createGain()];
    [echo.delayTime.value, back.gain.value] = [0.31, 0.26];
    bus.connect(ear);
    bus.connect(echo).connect(back).connect(echo);
    back.connect(ear);
    this.#bus = bus;
    this.#next = this.song.notes.findIndex((n) => n.at >= at - 0.02);
    // A little ahead at a time, so a pause or a skip is heard at once.
    const ahead = () => {
      const [now, { notes }] = [this.time, this.song];
      while (this.#next >= 0 && this.#next < notes.length && notes[this.#next].at < now + 0.25) {
        const n = notes[this.#next++];
        this.#note(n, this.#began + n.at - this.#from);
      }
    };
    ahead();
    this.#timer = setInterval(ahead, 60);
  }
  #note(n, when) {
    if (!this.#bus) return;
    const { on, brush } = this.#sound;
    const at = Math.max(when, on.currentTime);
    const [gain, filter] = [on.createGain(), on.createBiquadFilter()];
    filter.connect(gain).connect(this.#bus);
    if (n.kind === "brush") {
      const noise = on.createBufferSource();
      [filter.type, filter.frequency.value, gain.gain.value, noise.buffer] = ["highpass", 6000, n.loud * 2, brush];
      noise.connect(filter);
      return noise.start(at);
    }
    const pad = n.kind === "pad";
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(pad ? 850 : n.kind === "bass" ? 480 : 2500, at);
    if (n.kind === "pluck") filter.frequency.exponentialRampToValueAtTime(480, at + n.long * 0.6);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(n.loud, at + (pad ? 0.5 : 0.008));
    if (pad) gain.gain.setValueAtTime(n.loud, at + n.long * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + n.long);
    for (const off of pad ? [-7, 5] : [0]) {
      const tone = on.createOscillator();
      [tone.type, tone.frequency.value, tone.detune.value] = [pad ? "sawtooth" : "triangle", midi(n.pitch), off];
      tone.connect(filter);
      tone.start(at);
      tone.stop(at + n.long + 0.05);
    }
  }
}
export const player = new Player();
