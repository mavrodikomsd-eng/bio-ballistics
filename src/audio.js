export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.shaperCurve = null;
    this.samples = {};
    this.loadingSamples = false;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.ctx && !this.loadingSamples) {
      this.loadingSamples = true;
      const map = {
        pistol9: './sfx/user_pistol.mp3',
        revolver357: './sfx/user_pistol.mp3',
        ak74: './sfx/user_rifle.mp3',
        ar15: './sfx/user_ar15.mp4',
        pkm: './sfx/user_rifle.mp3',
        lever3030: './sfx/user_m1.mp3',
        barrett50: './sfx/user_m1.mp3',
        shotgun12: './sfx/user_saiga.mp3',
        saiga12: './sfx/user_saiga.mp3',
      };
      for (const [id, url] of Object.entries(map)) {
        fetch(url)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((buf) => (buf ? this.ctx.decodeAudioData(buf) : null))
          .then((decoded) => {
            if (!decoded) return;
            const ch = decoded.getChannelData(0);
            const sr = decoded.sampleRate;
            let peak = 0;
            for (let i = 0; i < ch.length; i++) {
              const v = Math.abs(ch[i]);
              if (v > peak) peak = v;
            }
            const thresh = peak * 0.08;
            let onsetIdx = 0;
            for (let i = 0; i < ch.length; i++) {
              if (Math.abs(ch[i]) >= thresh) {
                onsetIdx = i;
                break;
              }
            }
            const offsetSec = Math.max(0, onsetIdx / sr - 0.002);

            // Detect second shot in multi-shot recordings (like Saiga12k) and cut before it
            let cutSec = Math.min(1.15, decoded.duration - offsetSec);
            const scanStart = onsetIdx + Math.floor(sr * 0.13);
            const step = Math.floor(sr * 0.01);
            let envMin = peak;
            for (let i = scanStart; i < ch.length - step; i += step) {
              let wMax = 0;
              for (let j = i; j < i + step; j++) {
                const v = Math.abs(ch[j]);
                if (v > wMax) wMax = v;
              }
              if (wMax < envMin) envMin = wMax;
              if (wMax > peak * 0.30 && wMax > envMin * 2.8) {
                cutSec = Math.max(0.16, (i - Math.floor(sr * 0.01)) / sr - offsetSec);
                break;
              }
            }
            this.samples[id] = { buffer: decoded, offsetSec, cutSec };
          })
          .catch(() => {});
      }
    }
    if (this.ctx && !this.noiseBuffer) {
      const len = this.ctx.sampleRate * 1.2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // Soft-clipping saturation curve for realistic gunpowder crack
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = Math.tanh(x * 3.2);
      }
      this.shaperCurve = curve;
    }
  }

  noiseLayer({ delay = 0, duration = 0.2, startFreq = 1800, endFreq = 300, gainVal = 0.3, filterType = 'lowpass', q = 0.8, saturate = false }) {
    if (!this.ctx || !this.noiseBuffer) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(startFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

    if (saturate && this.shaperCurve) {
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.shaperCurve;
      src.connect(shaper);
      shaper.connect(filter);
    } else {
      src.connect(filter);
    }
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.02);
  }

  punchLayer({ startFreq = 160, endFreq = 45, duration = 0.09, gainVal = 0.35 }) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
  }

  shot(weaponId = 'ak74', suppressed = false) {
    this.init();
    if (!this.ctx) return;

    const sample = this.samples[weaponId];
    if (sample) {
      const src = this.ctx.createBufferSource();
      src.buffer = sample.buffer;
      const baseRate = weaponId === 'barrett50' ? 0.76 : 1.0;
      const rate = baseRate * (0.96 + Math.random() * 0.08);
      src.playbackRate.value = rate;

      const t0 = this.ctx.currentTime;
      const playDur = sample.cutSec / rate;
      const gain = this.ctx.createGain();
      const vol = suppressed ? 0.22 : 0.55;
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.setValueAtTime(vol, t0 + Math.max(0.05, playDur - 0.045));
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + playDur);

      if (suppressed) {
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 680;
        src.connect(lp);
        lp.connect(gain);
      } else {
        src.connect(gain);
      }
      gain.connect(this.ctx.destination);
      src.start(t0, sample.offsetSec, playDur + 0.01);
      return;
    }

    if (suppressed) {
      // Subsonic suppressed snap + audible mechanical bolt clack
      this.punchLayer({ startFreq: 130, endFreq: 55, duration: 0.045, gainVal: 0.16 });
      this.noiseLayer({ duration: 0.065, startFreq: 2400, endFreq: 700, gainVal: 0.16, filterType: 'bandpass', q: 1.4 });
      this.noiseLayer({ delay: 0.018, duration: 0.035, startFreq: 4200, endFreq: 2200, gainVal: 0.09, filterType: 'bandpass', q: 3.0 });
      return;
    }

    const profiles = {
      pistol9:     { punch: [185, 55, 0.07, 0.32], crack: [0.11, 3400, 650, 0.38], tail: [0.28, 900, 180, 0.14], bolt: true },
      revolver357: { punch: [195, 48, 0.10, 0.42], crack: [0.15, 2900, 500, 0.44], tail: [0.38, 1000, 160, 0.18], bolt: false },
      ak74:        { punch: [175, 48, 0.09, 0.40], crack: [0.13, 3800, 580, 0.45], tail: [0.36, 1100, 180, 0.18], bolt: true },
      lever3030:   { punch: [165, 42, 0.11, 0.44], crack: [0.16, 3200, 480, 0.46], tail: [0.45, 1050, 150, 0.21], bolt: false },
      pkm:         { punch: [160, 40, 0.11, 0.46], crack: [0.15, 3300, 460, 0.48], tail: [0.46, 1100, 150, 0.22], bolt: true },
      shotgun12:   { punch: [145, 34, 0.16, 0.55], crack: [0.22, 2200, 280, 0.52], tail: [0.52, 850, 120, 0.24], bolt: true },
      barrett50:   { punch: [130, 28, 0.22, 0.65], crack: [0.28, 2600, 240, 0.58], tail: [0.78, 950, 95, 0.30], bolt: true },
      rpg:         { punch: [115, 30, 0.25, 0.50], crack: [0.35, 1400, 260, 0.42], tail: [0.55, 700, 130, 0.22], bolt: false },
    };

    const p = profiles[weaponId] || profiles.ak74;
    // 1. Low-mid ballistic punch
    this.punchLayer({ startFreq: p.punch[0], endFreq: p.punch[1], duration: p.punch[2], gainVal: p.punch[3] });
    // 2. Saturated supersonic muzzle crack
    this.noiseLayer({ duration: p.crack[0], startFreq: p.crack[1], endFreq: p.crack[2], gainVal: p.crack[3], filterType: 'lowpass', saturate: true });
    // 3. Outdoor range echo / tail
    this.noiseLayer({ delay: 0.03, duration: p.tail[0], startFreq: p.tail[1], endFreq: p.tail[2], gainVal: p.tail[3], filterType: 'lowpass' });
    // 4. Mechanical bolt action click
    if (p.bolt) {
      this.noiseLayer({ delay: 0.025, duration: 0.03, startFreq: 4500, endFreq: 2600, gainVal: 0.07, filterType: 'bandpass', q: 3.5 });
    }
  }

  ricochet() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2600 + Math.random() * 700, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(700, this.ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.14, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.21);
  }

  explosion(power = 1.0) {
    this.init();
    if (!this.ctx) return;
    const p = Math.max(0.45, Math.min(1.8, power));
    // 1. Sharp shockwave transient crack
    this.noiseLayer({ duration: 0.065, startFreq: 3400, endFreq: 750, gainVal: 0.55 * Math.min(1.4, p), filterType: 'bandpass', q: 1.1, saturate: true });
    // 2. Deep chest-thumping sub-bass punch
    this.punchLayer({ startFreq: 145, endFreq: 18, duration: 0.42 * p, gainVal: 0.92 * Math.min(1.45, p) });
    // 3. Saturated fireball blast roar
    this.noiseLayer({ duration: 0.95 * p, startFreq: 1450, endFreq: 70, gainVal: 0.78 * Math.min(1.4, p), filterType: 'lowpass', saturate: true });
    // 4. Rolling distant echo & shrapnel/debris tail
    this.noiseLayer({ delay: 0.11, duration: 1.15 * p, startFreq: 520, endFreq: 65, gainVal: 0.32 * Math.min(1.3, p), filterType: 'lowpass' });
  }

  boneCrack() {
    this.init();
    if (!this.ctx) return;
    this.noiseLayer({ duration: 0.065, startFreq: 2400, endFreq: 900, gainVal: 0.26, filterType: 'bandpass', q: 2.8, saturate: true });
  }

  med() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, this.ctx.currentTime);
    osc.frequency.setValueAtTime(880, this.ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.13);
  }

  flatline() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.95);
  }

  droneLaunch(type) {
    this.init();
    if (!this.ctx) return;
    const isShahed = type === 'shahed';
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isShahed ? 'sawtooth' : 'triangle';
    const baseFreq = isShahed ? 92 : 420;
    osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(isShahed ? 118 : 680, this.ctx.currentTime + 0.28);
    gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.32);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.34);
  }

  droneDrop() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, this.ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.07, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.16);
  }

  _ensureDroneLoops() {
    if (!this.ctx || this._droneLoops) return;
    const now = this.ctx.currentTime;

    // 1. FPV / Lancet / Hexacopter high-RPM propeller whine + blade flutter LFO
    const fpvGain = this.ctx.createGain();
    fpvGain.gain.setValueAtTime(0, now);
    const fpvFilter = this.ctx.createBiquadFilter();
    fpvFilter.type = 'bandpass';
    fpvFilter.frequency.setValueAtTime(480, now);
    fpvFilter.Q.setValueAtTime(1.8, now);

    const fpvOsc1 = this.ctx.createOscillator();
    fpvOsc1.type = 'sawtooth';
    fpvOsc1.frequency.setValueAtTime(220, now);
    const fpvOsc2 = this.ctx.createOscillator();
    fpvOsc2.type = 'triangle';
    fpvOsc2.frequency.setValueAtTime(227, now);

    const fpvLfo = this.ctx.createOscillator();
    fpvLfo.frequency.setValueAtTime(34, now);
    const fpvLfoGain = this.ctx.createGain();
    fpvLfoGain.gain.setValueAtTime(48, now);
    fpvLfo.connect(fpvLfoGain);
    fpvLfoGain.connect(fpvOsc1.frequency);

    fpvOsc1.connect(fpvFilter);
    fpvOsc2.connect(fpvFilter);
    fpvFilter.connect(fpvGain);
    fpvGain.connect(this.ctx.destination);
    fpvOsc1.start(now);
    fpvOsc2.start(now);
    fpvLfo.start(now);

    // 2. Shahed / Geran-2 low-frequency 2-stroke moped engine chatter
    const shGain = this.ctx.createGain();
    shGain.gain.setValueAtTime(0, now);
    const shFilter = this.ctx.createBiquadFilter();
    shFilter.type = 'lowpass';
    shFilter.frequency.setValueAtTime(260, now);

    const shOsc = this.ctx.createOscillator();
    shOsc.type = 'sawtooth';
    shOsc.frequency.setValueAtTime(64, now);
    const shLfo = this.ctx.createOscillator();
    shLfo.type = 'square';
    shLfo.frequency.setValueAtTime(27, now);
    const shLfoGain = this.ctx.createGain();
    shLfoGain.gain.setValueAtTime(135, now);
    shLfo.connect(shLfoGain);
    shLfoGain.connect(shFilter.frequency);

    shOsc.connect(shFilter);
    shFilter.connect(shGain);
    shGain.connect(this.ctx.destination);
    shOsc.start(now);
    shLfo.start(now);

    this._droneLoops = { fpvGain, fpvFilter, fpvOsc1, fpvOsc2, shGain, shOsc };
  }

  updateDronesAudio(world) {
    if (!this.ctx) return;
    this._ensureDroneLoops();
    if (!this._droneLoops) return;

    const now = this.ctx.currentTime;
    const L = this._droneLoops;
    const drones = world.drones || [];
    const helis = world.helicopters || [];
    if (world.paused || (drones.length === 0 && helis.length === 0)) {
      L.fpvGain.gain.setTargetAtTime(0, now, 0.06);
      L.shGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const camCenterX = (world.viewWidth * 0.5 - world.camera.x) / world.camera.zoom;
    const camCenterY = (world.viewHeight * 0.5 - world.camera.y) / world.camera.zoom;

    let bestFpvDist = Infinity;
    let bestFpvSpeed = 0;
    let isHex = false;
    let isJet = false;
    let bestShDist = Infinity;
    let bestShSpeed = 0;

    for (const d of drones) {
      if (d.dead) continue;
      const dist = Math.hypot(d.x - camCenterX, d.y - camCenterY);
      const spd = Math.hypot(d.vx, d.vy);
      if (d.type === 'shahed') {
        if (dist < bestShDist) { bestShDist = dist; bestShSpeed = spd; }
      } else {
        if (dist < bestFpvDist) {
          bestFpvDist = dist;
          bestFpvSpeed = spd;
          isHex = d.type === 'heavy_hex' || d.type === 'cluster_hex';
          isJet = d.type === 'geran5';
        }
      }
    }

    if (bestFpvDist < (isJet ? 1850 : 1400)) {
      const range = isJet ? 1850 : 1400;
      const vol = Math.max(0, 1 - bestFpvDist / range) * (isJet ? 0.095 : 0.075);
      const baseHz = isJet ? 480 : isHex ? 115 : 215;
      const pitch = baseHz + Math.min(isJet ? 360 : 185, bestFpvSpeed * (isJet ? 0.34 : 0.22));
      L.fpvOsc1.frequency.setTargetAtTime(pitch, now, 0.05);
      L.fpvOsc2.frequency.setTargetAtTime(pitch * (isJet ? 1.5 : 1.035), now, 0.05);
      L.fpvFilter.frequency.setTargetAtTime(pitch * (isJet ? 3.2 : 2.1), now, 0.05);
      L.fpvGain.gain.setTargetAtTime(vol, now, 0.06);
    } else {
      L.fpvGain.gain.setTargetAtTime(0, now, 0.06);
    }

    if (bestShDist < 1900) {
      const vol = Math.max(0, 1 - bestShDist / 1900) * 0.085;
      const pitch = 58 + Math.min(28, bestShSpeed * 0.035);
      L.shOsc.frequency.setTargetAtTime(pitch, now, 0.08);
      L.shGain.gain.setTargetAtTime(vol, now, 0.08);
    } else if (helis.length > 0) {
      const h = helis[0];
      const hd = Math.hypot(h.x - camCenterX, h.y - camCenterY);
      const vol = Math.max(0, 1 - hd / 2000) * 0.075;
      L.shOsc.frequency.setTargetAtTime(36, now, 0.08);
      L.shGain.gain.setTargetAtTime(vol, now, 0.08);
    } else {
      L.shGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  crumble() {
    this.init();
    if (!this.ctx) return;
    this.punchLayer({ startFreq: 95, endFreq: 28, duration: 0.28, gainVal: 0.35 });
    this.noiseLayer({ duration: 0.45, startFreq: 650, endFreq: 110, gainVal: 0.28, filterType: 'lowpass' });
  }

  glassBreak() {
    this.init();
    if (!this.ctx) return;
    this.noiseLayer({ duration: 0.22, startFreq: 5200, endFreq: 1800, gainVal: 0.18, filterType: 'highpass' });
    this.noiseLayer({ delay: 0.04, duration: 0.28, startFreq: 4200, endFreq: 1400, gainVal: 0.14, filterType: 'bandpass', q: 2.2 });
  }

  eraTrigger() {
    this.init();
    if (!this.ctx) return;
    this.noiseLayer({ duration: 0.06, startFreq: 3200, endFreq: 900, gainVal: 0.35, filterType: 'bandpass', q: 1.5, saturate: true });
    this.punchLayer({ startFreq: 180, endFreq: 55, duration: 0.12, gainVal: 0.42 });
  }

  siren() {
    this.init();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, t0);
    osc.frequency.linearRampToValueAtTime(620, t0 + 0.65);
    osc.frequency.linearRampToValueAtTime(340, t0 + 1.3);
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(0.055, t0 + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 1.35);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 1.36);
  }
}
