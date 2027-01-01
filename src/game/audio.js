export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.nitroGain = null;
    this.sirenOsc = null;
    this.sirenGain = null;
    this.musicTimer = null;
    this.musicStep = 0;

    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.initialized = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxEnabled ? 0.85 : 0;
    this.sfxGain.connect(this.master);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicEnabled ? 0.35 : 0;
    this.musicGain.connect(this.master);

    // Continuous Engine Nodes
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 260;
    this.engineFilter.Q.value = 3.5;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 55;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 110;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);

    this.engineOsc1.start();
    this.engineOsc2.start();

    // Nitro Noise Loop
    const bufferSize = this.ctx.sampleRate;
    const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noiseSrc = this.ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    const nitroFilter = this.ctx.createBiquadFilter();
    nitroFilter.type = 'bandpass';
    nitroFilter.frequency.value = 650;
    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.value = 0;
    noiseSrc.connect(nitroFilter);
    nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.sfxGain);
    noiseSrc.start();

    // Police Siren
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'sine';
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.sfxGain);
    this.sirenOsc.start();

    this.initialized = true;
  }

  setSettings(sfx, music) {
    this.sfxEnabled = sfx;
    this.musicEnabled = music;
    if (!this.initialized) return;
    this.sfxGain.gain.setTargetAtTime(sfx ? 0.85 : 0, this.ctx.currentTime, 0.05);
    this.musicGain.gain.setTargetAtTime(music ? 0.35 : 0, this.ctx.currentTime, 0.05);
  }

  updateRaceAudio(speedRatio, isNitro, isRacing, policeProximity = 0) {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;

    if (!isRacing) {
      this.engineGain.gain.setTargetAtTime(0, t, 0.08);
      this.nitroGain.gain.setTargetAtTime(0, t, 0.08);
      this.sirenGain.gain.setTargetAtTime(0, t, 0.08);
      return;
    }

    // Simulate 6 gears
    const gearFloat = Math.min(5.99, speedRatio * 6);
    const gearFrac = gearFloat - Math.floor(gearFloat);
    const rpm = 0.28 + gearFrac * 0.65 + (isNitro ? 0.22 : 0);
    const baseFreq = 46 + rpm * 105 + speedRatio * 45;

    this.engineOsc1.frequency.setTargetAtTime(baseFreq, t, 0.04);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, t, 0.04);
    this.engineFilter.frequency.setTargetAtTime(220 + rpm * 750 + (isNitro ? 400 : 0), t, 0.05);
    this.engineGain.gain.setTargetAtTime(0.16 + speedRatio * 0.12, t, 0.05);

    this.nitroGain.gain.setTargetAtTime(isNitro ? 0.24 : 0, t, 0.06);

    if (policeProximity > 0.05) {
      const wail = 660 + Math.sin(t * 7.5) * 210;
      this.sirenOsc.frequency.setTargetAtTime(wail, t, 0.02);
      this.sirenGain.gain.setTargetAtTime(policeProximity * 0.09, t, 0.08);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, t, 0.1);
    }
  }

  startMusic() {
    this.init();
    if (this.musicTimer) return;
    const bassNotes = [55, 55, 65.41, 55, 73.42, 65.41, 49, 55]; // A1, C2, D2, G1
    let step = 0;
    this.musicTimer = setInterval(() => {
      if (!this.initialized || !this.musicEnabled || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;

      // Kick every 2 steps
      if (step % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        kick.frequency.setValueAtTime(140, t);
        kick.frequency.exponentialRampToValueAtTime(38, t + 0.12);
        kg.gain.setValueAtTime(0.5, t);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        kick.connect(kg);
        kg.connect(this.musicGain);
        kick.start(t);
        kick.stop(t + 0.15);
      }

      // Snare on 2 & 6
      if (step % 4 === 2) {
        const osc = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, t);
        osc.frequency.exponentialRampToValueAtTime(90, t + 0.09);
        sg.gain.setValueAtTime(0.22, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(sg);
        sg.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 0.11);
      }

      // Driving Synthwave Bass
      const note = bassNotes[Math.floor(step / 2) % bassNotes.length];
      const bass = this.ctx.createOscillator();
      const bf = this.ctx.createBiquadFilter();
      const bg = this.ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(note, t);
      bf.type = 'lowpass';
      bf.frequency.setValueAtTime(620, t);
      bf.frequency.exponentialRampToValueAtTime(180, t + 0.14);
      bg.gain.setValueAtTime(0.28, t);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      bass.connect(bf);
      bf.connect(bg);
      bg.connect(this.musicGain);
      bass.start(t);
      bass.stop(t + 0.16);

      step = (step + 1) % 16;
    }, 135);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playHit(weapon = 'fist') {
    if (!this.initialized || !this.sfxEnabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = weapon === 'taser' ? 'square' : weapon === 'bat' ? 'triangle' : 'sine';
    const startF = weapon === 'taser' ? 520 : weapon === 'bat' ? 280 : 170;
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playSwing() {
    if (!this.initialized || !this.sfxEnabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.09);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  playParry() {
    if (!this.initialized || !this.sfxEnabled) return;
    const t = this.ctx.currentTime;
    for (const [f, delay] of [[587, 0], [880, 0.06], [1174, 0.12]]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + delay);
      g.gain.setValueAtTime(0.3, t + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.16);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + delay);
      osc.stop(t + delay + 0.17);
    }
  }

  playCrash() {
    if (!this.initialized || !this.sfxEnabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.35);
    g.gain.setValueAtTime(0.65, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  playCountdown(go = false) {
    if (!this.initialized || !this.sfxEnabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(go ? 880 : 440, t);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (go ? 0.35 : 0.16));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + (go ? 0.36 : 0.18));
  }

  playClick() {
    this.init();
    if (!this.initialized || !this.sfxEnabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.04);
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.06);
  }
}
