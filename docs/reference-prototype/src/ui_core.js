/* 펜타 판다 시안 — 화면의 바탕: 공통 도구, 실로폰 그리기, 얼굴 그림 */
var PP = (function () {
  'use strict';
  var E = PPE, A = PPA, D = PP_DATA;
  E.setTexts(D);
  var app = document.getElementById('app');
  var S = { sound: true, solfege: true, motion: 'auto', echoGap: A.TUNE.echoGap, attempts: {}, best: {}, seenIntro: false, told88: false, screen: '' };
  var ctx = { onBar: null, onAct: null };   // 지금 화면이 받는 일

  function T(c) { return D.T[c][1]; }
  function L(c) { return D.L[c]; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rich(s) { return esc(s).replace(/\u0001/g, '<b class="nm">').replace(/\u0002/g, '</b>'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function reduced() {
    if (S.motion === 'on') return true;
    if (S.motion === 'off') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function size() { return { w: app.clientWidth, h: app.clientHeight }; }

  // ---------- 시간 맞추기와 연출 ----------
  var tids = [];
  function later(ms, fn) {
    var id = setTimeout(function () { var i = tids.indexOf(id); if (i >= 0) tids.splice(i, 1); fn(); }, ms);
    tids.push(id);
    return id;
  }
  function stopTimers() { tids.forEach(clearTimeout); tids = []; }
  var FX = null;
  /* steps = [[밀리초, 할 일]…]. 끝나면(또는 화면을 눌러 건너뛰면) final을 한 번 부른다 (R-27) */
  function fx(steps, final) {
    stopTimers();
    var end = 0;
    steps.forEach(function (s) { if (s[0] > end) end = s[0]; later(s[0], s[1]); });
    FX = { final: final };
    later(end, function () { var f = FX; FX = null; if (f) f.final(); });
  }
  function skipFx() {
    if (!FX) return false;
    stopTimers();
    var f = FX; FX = null;
    f.final();
    return true;
  }
  var eatClick = false, eatClickUntil = 0;   // 연출을 건너뛴 그 누르기의 click만 삼킨다

  // ---------- 소리 ----------
  function snd(kind, a, b, c) { if (S.sound) A[kind](a, b, c); }
  function tell88() {
    if (S.told88 || !S.sound) return;
    S.told88 = true;
    toast(T('T-88'), 4200);
  }
  function toast(msg, ms) {
    var old = document.getElementById('toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, ms || 3000);
  }

  // ---------- 실로폰 (설계서 9.2~9.4절) ----------
  function newX(base, mode) {
    var cells = [];
    for (var i = 0; i < 13; i++) cells.push({ up: false, sel: false, lock: false, blink: false, glow: false, mark: null, blue: false, label: null, sol: null, fx: null });
    return { base: base, mode: mode || 'col', cells: cells, flags: [], flagFx: null, pairs: [], flash: false, frame: null, frameDrop: false, H: 0 };
  }
  function isBlack(X, k) { return !!E.BLACK[E.mod(X.base + k, 12)]; }
  function neutralLabel(p) { var n = E.neutral(p); return n.indexOf('/') >= 0 ? n.split('/') : n; }
  function geo(X, W, H, k) {
    var w = W / 13, black = isBlack(X, k);
    var len = (black ? 0.46 : 0.52) * H - k, y0 = black ? 22 : H - 24 - len;
    if (X.cells[k].up) y0 -= 4;
    return { w: w, x: k * w + 1.5, bw: w - 3, y0: y0, len: len, cx: (k + 0.5) * w, black: black };
  }
  var r1 = function (v) { return Math.round(v * 10) / 10; };
  var DEFS = '<defs><pattern id="wave" width="12" height="8" patternUnits="userSpaceOnUse">' +
    '<rect width="12" height="8" fill="#2F6FD0"/><path d="M0 4 q3 -4 6 0 t6 0" fill="none" stroke="#86AEEF" stroke-width="1.2"/></pattern></defs>';
  function barSVG(X, W, H, k) {
    var c = X.cells[k], g = geo(X, W, H, k), o = '';
    var cls = 'bar ' + (g.black ? 'k' : 'w') + (c.up ? ' up' : ' dn') + (c.sel ? ' sel' : '') + (c.blink ? ' blink' : '') +
      (c.glow ? ' glow' : '') + (c.blue ? ' blue' : '') + (c.fx ? ' fx-' + c.fx.type : '');
    var st = '';
    if (c.fx) {
      if (c.fx.dx !== undefined) st += '--dx:' + r1(c.fx.dx) + 'px;';
      if (c.fx.ex !== undefined) st += '--ex:' + r1(c.fx.ex) + 'px;--ey:' + r1(c.fx.ey) + 'px;';
      if (c.fx.dl !== undefined) st += '--dl:' + c.fx.dl + 's;';
    }
    o += '<g class="' + cls + '" id="bar' + k + '"' + (st ? ' style="' + st + '"' : '') + '>';
    if (c.up) o += '<rect class="sh" x="' + r1(g.x) + '" y="' + r1(g.y0 + 4) + '" width="' + r1(g.bw) + '" height="' + r1(g.len) + '" rx="5"/>';
    o += '<rect class="body" x="' + r1(g.x) + '" y="' + r1(g.y0) + '" width="' + r1(g.bw) + '" height="' + r1(g.len) + '" rx="5"/>';
    var lines = c.label ? (Array.isArray(c.label) ? c.label : [c.label]) : [];
    if (!(lines.length && g.black)) o += '<circle class="hole" cx="' + r1(g.cx) + '" cy="' + r1(g.y0 + 8) + '" r="1.3"/>';
    if (!(lines.length && !g.black)) o += '<circle class="hole" cx="' + r1(g.cx) + '" cy="' + r1(g.y0 + g.len - 8) + '" r="1.3"/>';
    lines.forEach(function (t, i) {
      var y = g.black ? g.y0 + 15 + i * 12 : g.y0 + g.len - 6 - (lines.length - 1 - i) * 12;
      o += '<text class="lb" x="' + r1(g.cx) + '" y="' + r1(y) + '">' + esc(t) + '</text>';
    });
    var cy = g.y0 + g.len / 2;
    if (c.lock) {
      o += '<g class="lock" transform="translate(' + r1(g.cx) + ' ' + r1(cy) + ')"><path d="M-3 -1 v-3 a3 3 0 0 1 6 0 v3" fill="none"/><rect x="-5" y="-1" width="10" height="8" rx="2"/></g>';
    }
    if (c.sel) {
      o += '<g class="chk" transform="translate(' + r1(g.cx) + ' ' + r1(cy) + ')"><circle r="8"/><path d="M-4 0 l3 3 l5 -6" fill="none"/></g>';
    }
    if (c.mark) {
      var my = g.black ? g.y0 + g.len - 13 : g.y0 + 13;
      o += '<g class="mk ' + c.mark + '" transform="translate(' + r1(g.cx) + ' ' + r1(my) + ')"><circle r="8"/>' +
        (c.mark === 'ok' ? '<circle r="3.6" class="in"/>' : '<path d="M-3.2 -3.2 l6.4 6.4 M3.2 -3.2 l-6.4 6.4" class="in"/>') + '</g>';
    }
    if (c.glow) o += '<circle class="lamp" cx="' + r1(g.cx) + '" cy="' + r1(g.y0 - 5) + '" r="3"/>';
    o += '</g>';
    if (c.sol) o += '<text class="sol" x="' + r1(g.cx) + '" y="' + (H - 7) + '">' + esc(c.sol) + '</text>';
    return o;
  }
  function xyloSVG(X, W, H) {
    var w = W / 13, o = '<svg viewBox="0 0 ' + r1(W) + ' ' + H + '" width="' + r1(W) + '" height="' + H + '" aria-hidden="true" focusable="false">' + DEFS, k;
    for (k = 0; k < 13; k++) o += barSVG(X, W, H, k);
    X.flags.forEach(function (f) {
      var g = geo(X, W, H, f), fxc = '', st = '';
      if (X.flagFx && X.flagFx.cell === f) {
        fxc = ' fx-' + X.flagFx.type;
        if (X.flagFx.from !== undefined) st = ' style="--dx:' + r1((X.flagFx.from - f) * w) + 'px"';
      }
      o += '<g class="flag' + fxc + '"' + st + '><line x1="' + r1(g.cx - 4) + '" y1="2" x2="' + r1(g.cx - 4) + '" y2="' + r1(g.y0) + '"/>' +
        '<path d="M' + r1(g.cx - 4) + ' 2 l14 6 l-14 6 z"/></g>';
    });
    if (X.pairs.length) {
      o += '<g class="pairs' + (X.flash ? ' flash' : '') + '">';
      X.pairs.forEach(function (p) {
        var a = geo(X, W, H, p[0]), b = geo(X, W, H, p[1]);
        var top = Math.max(a.y0, b.y0), bot = Math.min(a.y0 + a.len, b.y0 + b.len);
        var y = bot > top ? top + (bot - top) * 0.28 : (a.y0 + a.len / 2 + b.y0 + b.len / 2) / 2, x = (p[0] + 1) * w;
        var d = 'M' + r1(x - 9) + ' ' + r1(y) + ' q3 -6 6 0 t6 0 t6 0';
        o += '<path class="pm0" d="' + d + '"/><path class="pm" d="' + d + '"/>';
      });
      o += '</g>';
    }
    if (X.frame) {
      var holes = E.CELLS[X.frame].concat([12]), top0 = 16, bot0 = H - 22;
      var d2 = 'M0 ' + top0 + ' H' + r1(W) + ' V' + bot0 + ' H0 Z';
      holes.forEach(function (c) {
        var x = c * w + 0.5, y = top0 + 3, ww = w - 1, hh = bot0 - top0 - 6, r = 5;
        d2 += ' M' + r1(x + r) + ' ' + y + ' h' + r1(ww - 2 * r) + ' a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r + ' v' + (hh - 2 * r) +
          ' a' + r + ' ' + r + ' 0 0 1 -' + r + ' ' + r + ' h-' + r1(ww - 2 * r) + ' a' + r + ' ' + r + ' 0 0 1 -' + r + ' -' + r +
          ' v-' + (hh - 2 * r) + ' a' + r + ' ' + r + ' 0 0 1 ' + r + ' -' + r + ' Z';
      });
      o += '<g class="frame' + (X.frameDrop ? ' fx-drop' : '') + '"><path fill-rule="evenodd" d="' + d2 + '"/>';
      for (k = 0; k + 1 < holes.length; k++) {
        var gap = holes[k + 1] - holes[k];
        if (gap >= 2) o += '<text x="' + r1((holes[k] + holes[k + 1] + 1) / 2 * w) + '" y="' + r1((top0 + bot0) / 2 + 5) + '">' + gap + '</text>';
      }
      o += '</g>';
    }
    o += '<g class="leaves" style="--tx:' + r1(W + 40) + 'px">';
    for (k = 0; k < 5; k++) o += '<g transform="translate(-24 ' + r1(34 + ((k * 2) % 5) * (H - 80) / 4) + ')"><path class="leaf" style="--dl:' + (k * 0.2) + 's" d="M0 0 q8 -7 16 0 q-8 7 -16 0 z"/></g>';
    return o + '</g></svg>';
  }
  function hitsHTML(X, W) {
    if (X.mode === 'none') return '';
    var w = W / 13, o = '', k;
    function btn(k2, left, width) {
      var c = X.cells[k2], nm = E.neutral(X.base + k2).replace('/', ' 또는 ');
      return '<button type="button" class="hit" data-k="' + k2 + '" style="left:' + r1(left) + 'px;width:' + r1(width) + 'px" aria-label="자리 ' + k2 + ', ' + nm + ', ' + (c.up ? '서 있음' : '누워 있음') + '"></button>';
    }
    if (X.mode === 'play') {
      var ups = [];
      for (k = 0; k < 13; k++) if (X.cells[k].up) ups.push(k);
      var left = 0;
      ups.forEach(function (u, i) {
        var right = i + 1 < ups.length ? ((u + 0.5) * w + (ups[i + 1] + 0.5) * w) / 2 : W;
        o += btn(u, left, right - left);
        left = right;
      });
    } else for (k = 0; k < 13; k++) o += btn(k, k * w, w);
    return o;
  }
  function drawXylo(el, X) {
    if (!el) return;
    var W = el.clientWidth, H = X.H || el.clientHeight;
    el.className = 'xy' + (X.mode === 'play' ? ' play' : '') + (el.classList.contains('windy') ? ' windy' : '');
    el.style.height = H + 'px';
    el.innerHTML = xyloSVG(X, W, H) + hitsHTML(X, W);
    el._X = X;
  }
  function barEl(k) { return document.getElementById('bar' + k); }
  function strike(k) {
    var g = barEl(k);
    if (!g) return;
    g.classList.remove('struck');
    if (g.getBBox) g.getBBox();
    g.classList.add('struck');
  }
  function flashGlow(k, ms) {
    var g = barEl(k);
    if (!g) return;
    g.classList.add('glow');
    setTimeout(function () { if (g.parentNode) g.classList.remove('glow'); }, ms);
  }
  /* 바람 (9.6절, 10.4절): 선 막대 가운데 여덟 음을 0.18초 간격으로. 돌려주는 값은 fx의 단계 목록 */
  function windSteps(xyId, base, ups, t0) {
    var steps = [], gap = A.TUNE.windGap * 1000, last = -1;
    steps.push([t0, function () {
      snd('rustle');
      var el = document.getElementById(xyId);
      if (el) el.classList.add('windy');
    }]);
    for (var i = 0; i < A.TUNE.windCount; i++) {
      (function (i2) {
        steps.push([t0 + 80 + i2 * gap, function () {
          var pool = ups.filter(function (k) { return k !== last; });
          if (!pool.length) pool = ups;
          if (!pool.length) return;
          var k = pool[Math.floor(Math.random() * pool.length)];
          last = k;
          snd('bar', base + k);
          strike(k);
        }]);
      })(i);
    }
    steps.push([t0 + 1600, function () { var el = document.getElementById(xyId); if (el) el.classList.remove('windy'); }]);
    return steps;
  }
  /* 틀림 표시 (9.6절): 붙은 쌍을 0.5초 간격으로 두 번 함께 울린다. 쌍이 둘이면 한 번씩 울린다 */
  function clashSteps(base, pairs, t0) {
    var gap = A.TUNE.clashGap * 1000;
    return [0, 1].map(function (i) {
      return [t0 + i * gap, function () {
        var p = pairs[i % pairs.length];
        if (!p) return;
        snd('bar', base + p[0]); snd('bar', base + p[1]);
        strike(p[0]); strike(p[1]);
      }];
    });
  }

  // ---------- 얼굴 (9.5절) ----------
  function penta(px, mood) {
    var ink = '#2B2A27', eyes, mouth, extra = '', tilt = mood === 'tilt' ? ' transform="rotate(8 24 27)"' : '';
    if (mood === 'smile' || mood === 'clap') {
      eyes = '<path d="M13.5 24.5 q3 -3.4 6 0 M28.5 24.5 q3 -3.4 6 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>';
      mouth = '<path d="M20.5 33 q3.5 3.6 7 0" fill="none" stroke="' + ink + '" stroke-width="1.5" stroke-linecap="round"/>';
    } else {
      eyes = '<circle cx="17" cy="24" r="1.7" fill="#fff"/><circle cx="31" cy="24" r="1.7" fill="#fff"/>';
      mouth = mood === 'tilt' ? '<circle cx="24" cy="34.2" r="1.3" fill="' + ink + '"/>'
        : mood === 'yum' ? '<ellipse cx="24" cy="34.4" rx="2.6" ry="2" fill="' + ink + '"/>'
          : '<path d="M21.5 33.4 q2.5 2 5 0" fill="none" stroke="' + ink + '" stroke-width="1.5" stroke-linecap="round"/>';
    }
    if (mood === 'yum') extra += '<circle cx="12.5" cy="33" r="4" fill="#C8643C" opacity=".4"/><circle cx="35.5" cy="33" r="4" fill="#C8643C" opacity=".4"/>';
    if (mood === 'point') extra += '<circle cx="42.5" cy="33" r="4.5" fill="' + ink + '"/>';
    if (mood === 'clap') extra += '<circle cx="19.5" cy="44" r="4" fill="' + ink + '"/><circle cx="28.5" cy="44" r="4" fill="' + ink + '"/>';
    return '<svg class="pface" viewBox="0 0 48 48" width="' + px + '" height="' + px + '" aria-hidden="true"><g' + tilt + '>' +
      '<circle cx="11" cy="11" r="7" fill="' + ink + '"/><circle cx="37" cy="11" r="7" fill="' + ink + '"/>' +
      '<circle cx="24" cy="27" r="19" fill="#fff" stroke="' + ink + '" stroke-width="1.5"/>' +
      '<ellipse cx="16.5" cy="24.5" rx="5.2" ry="6.4" transform="rotate(-18 16.5 24.5)" fill="' + ink + '"/>' +
      '<ellipse cx="31.5" cy="24.5" rx="5.2" ry="6.4" transform="rotate(18 31.5 24.5)" fill="' + ink + '"/>' +
      eyes + '<ellipse cx="24" cy="30.6" rx="2.3" ry="1.5" fill="' + ink + '"/>' + mouth + extra + '</g></svg>';
  }
  function tonic(px) {
    var fur = '#C8643C', ink = '#2B2A27';
    return '<svg class="pface" viewBox="0 0 48 48" width="' + px + '" height="' + px + '" aria-hidden="true">' +
      '<circle cx="10.5" cy="12" r="7.5" fill="' + fur + '"/><circle cx="37.5" cy="12" r="7.5" fill="' + fur + '"/>' +
      '<circle cx="10.5" cy="12" r="4" fill="#fff"/><circle cx="37.5" cy="12" r="4" fill="#fff"/>' +
      '<circle cx="24" cy="27" r="18.5" fill="' + fur + '"/>' +
      '<ellipse cx="13.5" cy="31" rx="6" ry="5" fill="#fff"/><ellipse cx="34.5" cy="31" rx="6" ry="5" fill="#fff"/>' +
      '<ellipse cx="24" cy="33" rx="7" ry="5.4" fill="#fff"/>' +
      '<circle cx="17" cy="24.5" r="2" fill="' + ink + '"/><circle cx="31" cy="24.5" r="2" fill="' + ink + '"/>' +
      '<ellipse cx="24" cy="30.4" rx="2.2" ry="1.5" fill="' + ink + '"/>' +
      '<path d="M21.5 34.4 q2.5 1.8 5 0" fill="none" stroke="' + ink + '" stroke-width="1.4" stroke-linecap="round"/></svg>';
  }
  function star(on) {
    return '<svg class="star' + (on ? ' on' : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6 l2.9 6 l6.5 .9 l-4.7 4.6 l1.1 6.5 l-5.8 -3.1 l-5.8 3.1 l1.1 -6.5 l-4.7 -4.6 l6.5 -.9 z"/></svg>';
  }

  // ---------- 화면 바꾸기와 누르기 ----------
  function show(name, html, handlers) {
    stopTimers(); FX = null;
    A.jamStop();
    S.screen = name;
    ctx = handlers || {};
    app.className = reduced() ? 'rm' : '';
    app.innerHTML = html;
    app.scrollTop = 0;
  }
  app.addEventListener('pointerdown', function (ev) {
    A.unlock();
    eatClick = false;
    if (FX && ctx.skippable && ctx.skippable()) {
      skipFx();
      eatClick = true; eatClickUntil = Date.now() + 700;
      ev.preventDefault(); ev.stopPropagation();
      return;
    }
    var hit = ev.target.closest ? ev.target.closest('.hit') : null;
    if (hit && ctx.onBar) { ev.preventDefault(); tell88(); ctx.onBar(+hit.getAttribute('data-k')); }
  }, true);
  ['pointerup', 'touchend', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { A.unlock(); }, { passive: true }); });   // 아이폰은 손을 뗄 때 소리 장치가 켜진다
  app.addEventListener('click', function (ev) {
    A.unlock();
    if (eatClick && Date.now() < eatClickUntil) { eatClick = false; ev.preventDefault(); ev.stopPropagation(); return; }
    eatClick = false;
    var hit = ev.target.closest('.hit');
    if (hit) { if (ev.detail === 0 && ctx.onBar) ctx.onBar(+hit.getAttribute('data-k')); return; }   // 글쇠로 누른 막대
    var b = ev.target.closest('[data-act]');
    if (!b) return;
    tell88();
    var act = b.getAttribute('data-act'), arg = b.getAttribute('data-arg');
    if (ctx.onAct && ctx.onAct(act, arg, b) !== false) return;
  }, true);

  var rz = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () { if (ctx.redraw && !FX) ctx.redraw(); }, 150);
  });

  return {
    E: E, A: A, D: D, S: S, T: T, L: L, app: app, esc: esc, rich: rich, clamp: clamp, reduced: reduced, size: size,
    later: later, stopTimers: stopTimers, fx: fx, skipFx: skipFx, fxOn: function () { return !!FX; },
    snd: snd, toast: toast, newX: newX, isBlack: isBlack, neutralLabel: neutralLabel, drawXylo: drawXylo, barEl: barEl,
    strike: strike, flashGlow: flashGlow, windSteps: windSteps, clashSteps: clashSteps, penta: penta, tonic: tonic, star: star, show: show
  };
})();
