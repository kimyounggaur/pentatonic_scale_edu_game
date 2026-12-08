/* 펜타 판다 시안 — 소리 (설계서 10장의 출발값). 소리 파일 없이 Web Audio로 만든다. */
(function (root) {
  'use strict';
  var TUNE = {
    master: 0.9,
    bar: { amp: 0.30, tau: 0.28, p4: 0.30, tau4: 0.07, click: 0.12, clickDur: 0.012, att: 0.003 },
    drum: { amp: 0.22, tau: 0.5, p2: 0.35, p3: 1 / 9, att: 0.006 },
    chord: { amp: 0.07, tau: 0.35, p2: 0.3, att: 0.006 },
    rustle: { amp: 0.05, freq: 2000, dur: 1.6 },
    windGap: 0.18, windCount: 8, clashGap: 0.5, echoGap: 0.6, echoGlow: 0.45, beat: 0.6
  };
  var A = { ctx: null, synth: null, on: true, calls: 0, log: null };
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function noiseBuffer(c) {
    var n = Math.floor(c.sampleRate * 1.0), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    var s = 12345;
    for (var i = 0; i < n; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; d[i] = (s / 2147483648) - 1; }
    return buf;
  }
  /* 한 소리 장치(c)에 붙는 악기. 실제 재생과 세기 재기(OfflineAudioContext)에 같이 쓴다. */
  function makeSynth(c) {
    var out = c.createGain();
    out.gain.value = TUNE.master;
    out.connect(c.destination);
    var noise = noiseBuffer(c);
    /* 세기 값은 처음부터 0으로 둔다. 기본값 1인 채로 두면 소리가 예약 시각보다 한 견본 먼저 시작될 때 큰 딸깍 소리가 난다 */
    function env(g, t, peak, tau, att) {
      g.gain.value = 0;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak * Math.exp(-att / tau), t + att);
      g.gain.setTargetAtTime(0, t + att, tau);
    }
    function tone(f, t, peak, tau, att) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      env(g, t, peak, tau, att);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + att + tau * 7);
    }
    return {
      bar: function (m, t, amp) {
        var b = TUNE.bar, a = amp === undefined ? b.amp : amp, f = hz(m);
        tone(f, t, a, b.tau, b.att);
        tone(4 * f, t, a * b.p4, b.tau4, b.att);
        var src = c.createBufferSource(), g = c.createGain();
        src.buffer = noise;
        g.gain.value = 0;
        g.gain.setValueAtTime(a * b.click, t);
        g.gain.linearRampToValueAtTime(0, t + b.clickDur);
        src.connect(g); g.connect(out);
        src.start(t, (m % 12) * 0.05); src.stop(t + b.clickDur + 0.005);
      },
      drum: function (m, t, tau, amp) {
        var d = TUNE.drum, a = amp === undefined ? d.amp : amp, f = hz(m), ta = tau || d.tau;
        tone(f, t, a, ta, d.att); tone(2 * f, t, a * d.p2, ta, d.att); tone(3 * f, t, a * d.p3, ta, d.att);
      },
      chord: function (ms, t) {
        var ch = TUNE.chord;
        ms.forEach(function (m) { tone(hz(m), t, ch.amp, ch.tau, ch.att); tone(2 * hz(m), t, ch.amp * ch.p2, ch.tau, ch.att); });
      },
      rustle: function (t, dur) {
        var r = TUNE.rustle, D = dur || r.dur;
        var src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
        src.buffer = noise; src.loop = true;
        bp.type = 'bandpass'; bp.frequency.value = r.freq; bp.Q.value = 0.9;
        g.gain.value = 0;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(r.amp, t + D * 0.45);
        g.gain.linearRampToValueAtTime(0, t + D);
        src.connect(bp); bp.connect(g); g.connect(out);
        src.start(t); src.stop(t + D + 0.02);
      }
    };
  }

  /* 소리 장치를 만들거나 깨운다. 사용자가 누른 순간에 불러야 한다. */
  function ensure() {
    if (!A.on) return null;
    try {
      if (!A.ctx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return null;
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e1) { /* 없는 브라우저 */ }
        A.ctx = new AC();
        A.synth = makeSynth(A.ctx);
      }
      if (A.ctx.state === 'suspended') { var p = A.ctx.resume(); if (p && p.catch) p.catch(function () {}); }
      return A.ctx;
    } catch (e) { return null; }
  }
  function play(kind, args, delay) {
    A.calls++;
    if (A.log) A.log.push([kind].concat(args || []));
    var c = ensure();
    if (!c) return;
    var t = c.currentTime + 0.005 + (delay || 0);
    try {
      if (kind === 'bar') A.synth.bar(args[0], t, args[1]);
      else if (kind === 'drum') A.synth.drum(args[0], t, args[1], args[2]);
      else if (kind === 'chord') A.synth.chord(args[0], t);
      else if (kind === 'rustle') A.synth.rustle(t, args && args[0]);
    } catch (e) { /* 소리가 안 나도 놀이는 계속된다 */ }
  }

  // ---------- 잼의 반주 (10.5절). 소리 시계로 미리 예약한다 ----------
  var jam = null;
  function jamTick() {
    if (!jam) return;
    var c = A.ctx;
    while (jam.next < c.currentTime + 0.15) {
      var b = jam.beat, bars = jam.bars, bar = bars[Math.floor(b / 4) % bars.length], k = b % 4, t = jam.next;
      if (k === 0) A.synth.drum(bar.root, t);
      else if (k === 2) A.synth.drum(bar.fifth, t);
      else A.synth.chord(bar.tones, t);
      if (k === 0 && jam.onBar) {
        (function (idx, sym) {
          jam.tids.push(setTimeout(function () { if (jam) jam.onBar(idx, sym); }, Math.max(0, (t - c.currentTime) * 1000)));
        })(Math.floor(b / 4) % bars.length, bar.sym);
      }
      jam.next += TUNE.beat;
      jam.beat++;
    }
  }
  function jamStart(bars, onBar) {
    jamStop();
    var c = ensure();
    if (!c) return false;
    jam = { bars: bars, onBar: onBar, next: c.currentTime + 0.1, beat: 0, tids: [], timer: setInterval(jamTick, 25) };
    jamTick();
    return true;
  }
  function jamStop() {
    if (!jam) return;
    clearInterval(jam.timer);
    jam.tids.forEach(clearTimeout);
    jam = null;
  }

  /* 세기 재기: events = [[종류, 시각(초), 값…]], 돌려주는 값은 최댓값(Promise) */
  function offlinePeak(events, dur) {
    var OC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    var c = new OC(1, Math.floor(44100 * dur), 44100), s = makeSynth(c);
    events.forEach(function (e) {
      if (e[0] === 'bar') s.bar(e[2], e[1]);
      else if (e[0] === 'drum') s.drum(e[2], e[1]);
      else if (e[0] === 'chord') s.chord(e[2], e[1]);
      else if (e[0] === 'rustle') s.rustle(e[1]);
    });
    return c.startRendering().then(function (buf) {
      var d = buf.getChannelData(0), mx = 0;
      for (var i = 0; i < d.length; i++) { var v = Math.abs(d[i]); if (v > mx) mx = v; }
      return mx;
    });
  }

  root.PPA = {
    TUNE: TUNE, hz: hz, state: A,
    unlock: ensure,
    setOn: function (v) { A.on = !!v; if (!v) jamStop(); },
    isOn: function () { return A.on; },
    ready: function () { return !!(A.ctx && A.ctx.state === 'running'); },
    bar: function (m, delay, amp) { play('bar', [m, amp], delay); },
    drum: function (m, delay, tau, amp) { play('drum', [m, tau, amp], delay); },
    chord: function (ms, delay) { play('chord', [ms], delay); },
    rustle: function (dur, delay) { play('rustle', [dur], delay); },
    jamStart: jamStart, jamStop: jamStop, jamOn: function () { return !!jam; },
    offlinePeak: offlinePeak
  };
})(typeof self !== 'undefined' ? self : this);
