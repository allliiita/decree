// Web Audio API 宫廷音效合成器（无需外部音频文件，纯本地合成）

const MUTE_KEY = 'decree_banquet_muted_v1';

class PalaceAudio {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(MUTE_KEY) === 'true';
  }

  ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(val) {
    this.muted = Boolean(val);
    localStorage.setItem(MUTE_KEY, String(this.muted));
  }

  isMuted() {
    return this.muted;
  }

  // 轻柔竹木点击声
  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // 拆懿旨：蜡封脆裂 + 宣纸展开沙沙声 + 低沉玉印落案
  playUnsealDecree() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. 宣纸展开滤波白噪
    const bufferSize = Math.floor(ctx.sampleRate * 0.36);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(650, now + 0.34);
    filter.Q.value = 1.4;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2. 蜡封脆响 + 玉印低沉余韵
    const sealOsc = ctx.createOscillator();
    const sealGain = ctx.createGain();
    sealOsc.type = 'sine';
    sealOsc.frequency.setValueAtTime(220, now + 0.08);
    sealOsc.frequency.exponentialRampToValueAtTime(110, now + 0.45);
    sealGain.gain.setValueAtTime(0.16, now + 0.08);
    sealGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sealOsc.connect(sealGain);
    sealGain.connect(ctx.destination);
    sealOsc.start(now + 0.08);
    sealOsc.stop(now + 0.5);
  }

  // 懿旨办成：宋式五声玉磬清鸣（宫-商-徵-羽）
  playDecreeFulfilled() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 587.33, 783.99, 1046.5]; // C5, D5, G5, C6

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2.0, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.85);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.03, t);
      overGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.35);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.9);
      overtone.stop(t + 0.4);
    });
  }

  // 懿旨过期 / 失望：沉重宫廷闷钟 + 不协和裂音
  playDecreeExpired() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [110, 116.54, 155.56]; // A2 + minor 2nd + tritone tension

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.86, now + 1.1);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.13 : 0.09, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.25);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  }

  // 戳中软肋：古琴急拨 + 心跳低震
  playSoftSpotHit() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 急拨弦音
    const pluck = ctx.createOscillator();
    const pluckGain = ctx.createGain();
    pluck.type = 'sawtooth';
    pluck.frequency.setValueAtTime(440, now);
    pluck.frequency.exponentialRampToValueAtTime(293.66, now + 0.18);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.42);

    pluckGain.gain.setValueAtTime(0.16, now);
    pluckGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    pluck.connect(filter);
    filter.connect(pluckGain);
    pluckGain.connect(ctx.destination);
    pluck.start(now);
    pluck.stop(now + 0.48);

    // 低频心跳
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(85, now + 0.05);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.35);
    subGain.gain.setValueAtTime(0.2, now + 0.05);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now + 0.05);
    sub.stop(now + 0.4);
  }

  // 回溯到黄昏：逆向光泽铃音
  playRewind() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 523.25, 659.25].forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.9, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.35);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  // 结局落幕：深宫远钟
  playEnding() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [196, 293.66, 392].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.12 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + 2.3);
    });
  }
}

export const palaceAudio = new PalaceAudio();
