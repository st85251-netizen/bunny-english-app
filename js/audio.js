/* Speech (TTS), Mic (voice-activity only, nothing recorded), Sfx (synth sounds). */
(function () {
  'use strict';

  // ---------------- Speech ----------------
  const Speech = {
    voice: null,
    zhVoice: null,
    rate: 0.85,
    listeners: { start: [], end: [] },
    on(ev, fn) { this.listeners[ev].push(fn); },
    emit(ev, data) { this.listeners[ev].forEach((f) => f(data)); },
    supported: 'speechSynthesis' in window,

    voices() {
      if (!this.supported) return [];
      return speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
    },
    pickVoice(preferredName) {
      const vs = this.voices();
      if (!vs.length) return null;
      if (preferredName) {
        const v = vs.find((x) => x.name === preferredName);
        if (v) return (this.voice = v);
      }
      const prefs = [/samantha/i, /google us english/i, /aria/i, /jenny/i, /ava/i, /allison/i, /zira/i, /karen/i, /female/i, /en[-_]us/i];
      for (const re of prefs) {
        const v = vs.find((x) => re.test(x.name) || re.test(x.lang));
        if (v) return (this.voice = v);
      }
      return (this.voice = vs[0]);
    },
    pickZhVoice() {
      if (!this.supported) return null;
      const all = speechSynthesis.getVoices();
      const tw = all.filter((v) => /zh[-_]TW/i.test(v.lang));
      const prefs = [/mei-?jia|美佳/i, /google/i, /hsiao|曉/i, /yating|雅婷/i, /hanhan|涵涵/i];
      for (const re of prefs) { const v = tw.find((x) => re.test(x.name)); if (v) return (this.zhVoice = v); }
      return (this.zhVoice = tw[0] || all.find((v) => /^zh/i.test(v.lang) && !/HK|yue/i.test(v.lang)) || null);
    },
    init(preferredName) {
      if (!this.supported) return;
      this.pickVoice(preferredName);
      this.pickZhVoice();
      speechSynthesis.onvoiceschanged = () => {
        if (!this.voice || preferredName) this.pickVoice(preferredName);
        if (!this.zhVoice) this.pickZhVoice();
      };
    },
    // iOS needs the first utterance inside a user gesture
    unlock() {
      if (!this.supported) return;
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    },
    stop() { if (this.supported) speechSynthesis.cancel(); this.emit('end'); },
    say(text, opts) {
      opts = opts || {};
      return new Promise((resolve) => {
        const zh = opts.lang === 'zh-TW';
        const rate = opts.rate || (zh ? 1 : this.rate);
        const fallbackMs = 1800 + (text.length * (zh ? 260 : 95)) / rate;
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          this.emit('end', opts);
          resolve();
        };
        const timer = setTimeout(finish, fallbackMs);
        this.emit('start', Object.assign({ text }, opts));
        if (!this.supported) return;
        try {
          speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = zh ? 'zh-TW' : 'en-US';
          const v = zh ? this.zhVoice : this.voice;
          if (v) u.voice = v;
          u.rate = rate;
          u.pitch = opts.pitch || (zh ? 1.1 : 1.15);
          u.onend = finish;
          u.onerror = finish;
          speechSynthesis.speak(u);
        } catch (e) { /* fallback timer resolves */ }
      });
    },
  };

  // ---------------- Mic: only detects "did she make a sound?" ----------------
  const Mic = {
    stream: null, ctx: null, analyser: null, denied: false,
    get available() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext) && !this.denied; },
    async ensure() {
      if (this.analyser) return true;
      if (!this.available) return false;
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        this.ctx = Sfx.ctx || new (window.AudioContext || window.webkitAudioContext)();
        const src = this.ctx.createMediaStreamSource(this.stream);
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 1024;
        src.connect(this.analyser);
        return true;
      } catch (e) {
        this.denied = true;
        return false;
      }
    },
    level() {
      const buf = new Float32Array(this.analyser.fftSize);
      this.analyser.getFloatTimeDomainData(buf);
      let s = 0;
      for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
      return Math.sqrt(s / buf.length);
    },
    /** resolves 'voice' | 'silence' | 'unavailable'. onLevel(0..1) for UI. */
    async listen(ms, onLevel, abortCheck) {
      const ok = await this.ensure();
      if (!ok) return 'unavailable';
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      // calibrate noise floor briefly
      let floor = 0;
      for (let i = 0; i < 6; i++) { floor = Math.max(floor, this.level()); await wait(40); }
      const threshold = Math.max(0.025, floor * 2.2);
      const start = performance.now();
      let loudMs = 0, last = start;
      while (performance.now() - start < ms) {
        if (abortCheck && abortCheck()) return 'silence';
        const lv = this.level();
        const now = performance.now();
        if (onLevel) onLevel(Math.min(1, lv / (threshold * 3)));
        if (lv > threshold) loudMs += now - last;
        last = now;
        if (loudMs > 220) { await wait(500); return 'voice'; }
        await wait(30);
      }
      return 'silence';
    },
  };

  // ---------------- Sfx ----------------
  const Sfx = {
    ctx: null, enabled: true,
    unlock() {
      try {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { /* no audio */ }
    },
    tone(freq, dur, type, when, vol) {
      if (!this.ctx || !this.enabled) return;
      const t = this.ctx.currentTime + (when || 0);
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.05);
    },
    ding() { this.tone(880, 0.25, 'triangle'); this.tone(1320, 0.35, 'triangle', 0.1); },
    pop() { this.tone(600, 0.08, 'square', 0, 0.08); this.tone(900, 0.1, 'sine', 0.03); },
    boop() { this.tone(330, 0.18, 'sine', 0, 0.12); this.tone(262, 0.22, 'sine', 0.12, 0.1); },
    tap() { this.tone(700, 0.06, 'sine', 0, 0.08); },
    clap() {
      if (!this.ctx || !this.enabled) return;
      const len = 0.12, buf = this.ctx.createBuffer(1, this.ctx.sampleRate * len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
      g.gain.value = 0.35; s.buffer = buf; s.connect(g).connect(this.ctx.destination); s.start();
    },
    cheer() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'triangle', i * 0.09)); },
    munch() { [0, 0.12, 0.24].forEach((w) => this.tone(180 + Math.random() * 60, 0.07, 'square', w, 0.06)); },
  };

  function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

  window.Speech = Speech;
  window.Mic = Mic;
  window.Sfx = Sfx;
  window.wait = wait;
})();
