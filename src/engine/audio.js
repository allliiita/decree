// Web Audio API 宫廷音效与场景环境音合成器（纯本地合成，零外部依赖）

const MUTE_KEY = 'decree_banquet_muted_v1';
const TYPE_SFX_KEY = 'decree_banquet_type_sfx_v1';

class PalaceAudio {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(MUTE_KEY) === 'true';
    this.typeSfxEnabled = localStorage.getItem(TYPE_SFX_KEY) === 'true'; // 默认关闭
    this.ambientScene = null;
    this.ambientNodes = [];
    this.ambientTimers = [];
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
    if (this.muted) {
      this.stopAmbient();
    } else if (this.ambientScene) {
      const s = this.ambientScene;
      this.ambientScene = null;
      this.setAmbientScene(s);
    }
  }

  isMuted() {
    return this.muted;
  }

  setTypeSfxEnabled(val) {
    this.typeSfxEnabled = Boolean(val);
    localStorage.setItem(TYPE_SFX_KEY, String(this.typeSfxEnabled));
  }

  isTypeSfxEnabled() {
    return this.typeSfxEnabled;
  }

  // 极轻落笔声（出字音效，默认关闭）
  playTypeTick() {
    if (!this.typeSfxEnabled || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920 + Math.random() * 180, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.018);
    gain.gain.setValueAtTime(0.018, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.02);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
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
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // 有分量的蜡封撕开声（黄昏拆懿旨仪式）
  playUnsealDecree() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. 蜡封脆裂（短促高频脉冲）
    const crackOsc = ctx.createOscillator();
    const crackGain = ctx.createGain();
    crackOsc.type = 'sawtooth';
    crackOsc.frequency.setValueAtTime(1400, now);
    crackOsc.frequency.exponentialRampToValueAtTime(180, now + 0.07);
    crackGain.gain.setValueAtTime(0.18, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    crackOsc.connect(crackGain);
    crackGain.connect(ctx.destination);
    crackOsc.start(now);
    crackOsc.stop(now + 0.085);

    // 2. 宣纸撕裂与展开沙沙声
    const bufferSize = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.42));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, now + 0.04);
    filter.frequency.exponentialRampToValueAtTime(560, now + 0.44);
    filter.Q.value = 1.2;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now + 0.03);
    noiseGain.gain.linearRampToValueAtTime(0.26, now + 0.08);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now + 0.03);

    // 3. 玉印落案低沉重音
    const sealOsc = ctx.createOscillator();
    const sealGain = ctx.createGain();
    sealOsc.type = 'sine';
    sealOsc.frequency.setValueAtTime(190, now + 0.12);
    sealOsc.frequency.exponentialRampToValueAtTime(72, now + 0.6);
    sealGain.gain.setValueAtTime(0.22, now + 0.12);
    sealGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    sealOsc.connect(sealGain);
    sealGain.connect(ctx.destination);
    sealOsc.start(now + 0.12);
    sealOsc.stop(now + 0.68);
  }

  // 关键时刻重音（戳中软肋、懿旨办砸、皇子动怒或动情）
  playDramaticAccent() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.45);
    subGain.gain.setValueAtTime(0.26, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.52);

    const strike = ctx.createOscillator();
    const strikeGain = ctx.createGain();
    strike.type = 'triangle';
    strike.frequency.setValueAtTime(311.13, now);
    strike.frequency.exponentialRampToValueAtTime(220, now + 0.25);
    strikeGain.gain.setValueAtTime(0.14, now);
    strikeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    strike.connect(strikeGain);
    strikeGain.connect(ctx.destination);
    strike.start(now);
    strike.stop(now + 0.38);
  }

  // 懿旨办成：宋式五声玉磬清鸣
  playDecreeFulfilled() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 587.33, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  // 懿旨过期 / 失望：沉重宫廷闷钟
  playDecreeExpired() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [110, 116.54, 155.56];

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
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.09, now + 0.03);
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

    const pluck = ctx.createOscillator();
    const pluckGain = ctx.createGain();
    pluck.type = 'sawtooth';
    pluck.frequency.setValueAtTime(440, now);
    pluck.frequency.exponentialRampToValueAtTime(293.66, now + 0.18);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.42);
    pluckGain.gain.setValueAtTime(0.18, now);
    pluckGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    pluck.connect(filter);
    filter.connect(pluckGain);
    pluckGain.connect(ctx.destination);
    pluck.start(now);
    pluck.stop(now + 0.48);

    this.playDramaticAccent();
  }

  // 回溯到黄昏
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

  // 结局落幕远钟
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

  // 停止当前环境音层
  stopAmbient() {
    this.ambientTimers.forEach((id) => clearInterval(id));
    this.ambientTimers = [];
    this.ambientNodes.forEach((n) => {
      try {
        if (n.stop) n.stop();
        if (n.disconnect) n.disconnect();
      } catch {
        // ignore
      }
    });
    this.ambientNodes = [];
  }

  // 切换场景环境音：慈宁宫(木鱼+微风)、西苑/值房(炭火噼啪)、宫道(夜风+更鼓)、北境(风沙)
  setAmbientScene(sceneId) {
    if (this.ambientScene === sceneId && this.ambientNodes.length > 0) return;
    this.ambientScene = sceneId;
    this.stopAmbient();
    if (this.muted || !sceneId) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    // 底层持续滤波噪声（风声 / 风沙 / 炉火底噪）
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (sceneId === 'camp') {
      // 北境军帐：呼啸风沙
      filter.type = 'bandpass';
      filter.frequency.value = 520;
      filter.Q.value = 1.6;
      gain.gain.value = 0.032;
    } else if (sceneId === 'xiyuan' || sceneId === 'hubu' || sceneId === 'shanggong') {
      // 暖阁 / 值房 / 尚宫局：低暖炭火底噪
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      gain.gain.value = 0.018;
    } else {
      // 慈宁宫 / 宫道 / 御花园 / 乾清宫前：微弱夜风
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 2.0;
      gain.gain.value = 0.014;
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.ambientNodes.push(src, filter, gain);

    // 场景特色偶发音
    if (sceneId === 'cining') {
      // 远处木鱼轻敲
      const timer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(360, now + 0.09);
        g.gain.setValueAtTime(0.022, now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      }, 3600);
      this.ambientTimers.push(timer);
    } else if (sceneId === 'xiyuan' || sceneId === 'hubu' || sceneId === 'shanggong') {
      // 炭火偶发噼啪
      const timer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        if (Math.random() > 0.55) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(1600 + Math.random() * 1400, now);
        g.gain.setValueAtTime(0.012, now);
        g.gain.exponentialRampToValueAtTime(0.0004, now + 0.025);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.03);
      }, 900);
      this.ambientTimers.push(timer);
    } else if (sceneId === 'road' || sceneId === 'garden' || sceneId === 'qianqing') {
      // 远处更鼓低鸣
      const timer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(92, now);
        osc.frequency.exponentialRampToValueAtTime(64, now + 0.35);
        g.gain.setValueAtTime(0.03, now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.42);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
      }, 6200);
      this.ambientTimers.push(timer);
    }
  }
}

export const palaceAudio = new PalaceAudio();
