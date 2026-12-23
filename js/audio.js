/* Alleyway Chef — synthesized Web Audio SFX */
(function (global) {
  "use strict";

  const AC = global.AC;
  let ctx = null;
  let master = null;
  let muted = false;
  let musicMuted = false;
  let sizzleNode = null;
  let fryNode = null;
  let blendNode = null;
  let musicNodes = null;

  function ensure() {
    if (ctx) return ctx;
    const ACX = window.AudioContext || window.webkitAudioContext;
    if (!ACX) return null;
    ctx = new ACX();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.22;
    master.connect(ctx.destination);
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === "suspended") c.resume().catch(function () {});
    startMusic();
  }

  function setMuted(value) {
    muted = !!value;
    if (master) master.gain.value = muted ? 0 : 0.22;
    if (muted) {
      stopLoops();
      stopMusic();
    } else {
      startMusic();
    }
  }

  function isMuted() {
    return muted;
  }

  function stopMusic() {
    if (!musicNodes) return;
    musicNodes.forEach(function (node) {
      try { node.stop(); } catch (err) { /* already stopped */ }
    });
    musicNodes = null;
  }

  function startMusic() {
    if (!ensure() || muted || musicMuted || musicNodes) return;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    gain.connect(master);
    const notes = [196, 247, 294];
    musicNodes = notes.map(function (freq, i) {
      const osc = ctx.createOscillator();
      osc.type = i === 2 ? "triangle" : "sine";
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start(now);
      return osc;
    });
  }

  function setMusicMuted(value) {
    musicMuted = !!value;
    if (musicMuted || muted) stopMusic();
    else startMusic();
  }

  function isMusicMuted() {
    return musicMuted;
  }

  function envGain(duration, peak) {
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    g.connect(master);
    return g;
  }

  function tone(freq, duration, type, peak, slideTo) {
    if (!ensure() || muted) return;
    const osc = ctx.createOscillator();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    osc.connect(envGain(duration, peak || 0.3));
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  function noiseBuffer(seconds) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function tap() {
    tone(520, 0.07, "triangle", 0.18, 380);
  }

  function sizzleBurst() {
    if (!ensure() || muted) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.18);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 0.7;
    src.connect(filter);
    filter.connect(envGain(0.18, 0.22));
    src.start();
  }

  function fryBubble() {
    if (!ensure() || muted) return;
    tone(180 + Math.random() * 80, 0.09, "sine", 0.12, 90);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.08);
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 900;
    src.connect(filter);
    filter.connect(envGain(0.08, 0.1));
    src.start();
  }

  function blenderWhirr() {
    if (!ensure() || muted) return;
    tone(140, 0.16, "sawtooth", 0.08, 220);
    tone(280, 0.16, "square", 0.04, 360);
  }

  function serveChime() {
    if (!ensure() || muted) return;
    tone(660, 0.12, "sine", 0.22);
    setTimeout(function () {
      tone(880, 0.16, "sine", 0.2);
    }, 70);
    setTimeout(function () {
      tone(1174, 0.2, "triangle", 0.16);
    }, 140);
  }

  function cash() {
    if (!ensure() || muted) return;
    tone(980, 0.08, "square", 0.12);
    setTimeout(function () {
      tone(1320, 0.1, "square", 0.12);
    }, 60);
    setTimeout(function () {
      tone(1760, 0.16, "triangle", 0.14);
    }, 120);
  }

  function comboFanfare(level) {
    if (!ensure() || muted) return;
    const notes = [523, 659, 784, 1046];
    notes.forEach(function (n, i) {
      setTimeout(function () {
        tone(n + level * 12, 0.14, "triangle", 0.16);
      }, i * 70);
    });
  }

  function burnBeep() {
    if (!ensure() || muted) return;
    tone(880, 0.09, "square", 0.16);
    setTimeout(function () {
      tone(660, 0.12, "square", 0.16);
    }, 110);
  }

  function fail() {
    tone(220, 0.22, "sawtooth", 0.12, 110);
  }

  function unlockSparkle() {
    if (!ensure() || muted) return;
    [784, 988, 1174, 1568].forEach(function (n, i) {
      setTimeout(function () {
        tone(n, 0.12, "sine", 0.14);
      }, i * 55);
    });
  }

  function missionComplete() {
    if (!ensure() || muted) return;
    [659, 784, 988, 1318].forEach(function (n, i) {
      setTimeout(function () {
        tone(n, 0.11, "triangle", 0.16);
      }, i * 48);
    });
  }

  function lastCall() {
    if (!ensure() || muted) return;
    [523, 659, 784, 1046, 1318].forEach(function (n, i) {
      setTimeout(function () {
        tone(n, 0.1, "square", 0.13);
      }, i * 42);
    });
  }

  function startLoop(kind) {
    if (!ensure() || muted) return;
    stopLoop(kind);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(1.2);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    if (kind === "sizzle") {
      filter.type = "bandpass";
      filter.frequency.value = 2100;
      gain.gain.value = 0.05;
    } else if (kind === "fry") {
      filter.type = "highpass";
      filter.frequency.value = 700;
      gain.gain.value = 0.045;
    } else {
      filter.type = "lowpass";
      filter.frequency.value = 500;
      gain.gain.value = 0.04;
    }
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    const node = { src: src, gain: gain };
    if (kind === "sizzle") sizzleNode = node;
    if (kind === "fry") fryNode = node;
    if (kind === "blend") blendNode = node;
  }

  function stopLoop(kind) {
    const node = kind === "sizzle" ? sizzleNode : kind === "fry" ? fryNode : blendNode;
    if (!node) return;
    try {
      node.src.stop();
    } catch (err) {
      /* already stopped */
    }
    if (kind === "sizzle") sizzleNode = null;
    if (kind === "fry") fryNode = null;
    if (kind === "blend") blendNode = null;
  }

  function stopLoops() {
    stopLoop("sizzle");
    stopLoop("fry");
    stopLoop("blend");
  }

  function syncLoops(active) {
    if (muted) {
      stopLoops();
      return;
    }
    ["sizzle", "fry", "blend"].forEach(function (kind) {
      const on = !!active[kind];
      const node = kind === "sizzle" ? sizzleNode : kind === "fry" ? fryNode : blendNode;
      if (on && !node) startLoop(kind);
      if (!on && node) stopLoop(kind);
    });
  }

  AC.audio = {
    unlock,
    setMuted,
    isMuted,
    setMusicMuted,
    isMusicMuted,
    startMusic,
    stopMusic,
    tap,
    sizzleBurst,
    fryBubble,
    blenderWhirr,
    serveChime,
    cash,
    comboFanfare,
    burnBeep,
    fail,
    unlockSparkle,
    missionComplete,
    lastCall,
    syncLoops,
    stopLoops,
  };
})(window);
