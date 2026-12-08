/* 펜타 판다 시안 — 처음 화면, 숲 지도, 만나기 1, 놀이터, 소리 시험대, 설정 */
(function () {
  'use strict';
  var E = PP.E, A = PP.A, S = PP.S, T = PP.T, L = PP.L;
  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M14.5 5 l-7 7 l7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function head(title, right) {
    return '<header class="head"><button type="button" class="tbtn" data-act="back" aria-label="뒤로">' + BACK + '</button><div class="mid"><h1>' + PP.esc(title) + '</h1></div>' +
      (right || '<span class="tbtn ghost" aria-hidden="true"></span>') + '</header>';
  }
  function stars3(n) { var o = ''; for (var i = 0; i < 3; i++) o += PP.star(i < n); return o; }

  PP.go = function (name, arg) {
    if (name === 'home') return home();
    if (name === 'map') return map();
    if (name === 'stage') return (arg === '1-1' && !S.seenIntro) ? intro('1-1') : PP.startStage(arg);
    if (name === 'intro') return intro(arg || 'map');
    if (name === 'play') return play(arg || 'jam');
    if (name === 'bench') return bench();
    if (name === 'settings') return settings();
  };

  // ---------- S-1 처음 화면 ----------
  function home() {
    var html = '<div class="scr home"><p class="badge">시안</p><h1 class="title">펜타 판다</h1><p class="subt">다섯 음 대나무 실로폰</p>' +
      '<button type="button" class="hero" data-act="hero" aria-label="펜타. 누르면 막대를 하나 쳐요"><span id="hero">' + PP.penta(120, 'normal') + '</span></button>' +
      '<div class="hbtns"><button type="button" class="btn pri" data-act="start">' + L('L-01') + '</button>' +
      '<div class="row3"><button type="button" class="btn" data-act="play">' + L('L-03') + '</button><button type="button" class="btn" data-act="bench">소리 시험대</button>' +
      '<button type="button" class="btn" data-act="settings">' + L('L-05') + '</button></div></div>' +
      '<p class="fine">폰에서 눌러 보려고 만든 시안이에요. 모든 판이 열려 있고 기록은 남지 않아요. 수첩, 복습, 만나기 2~5는 들어 있지 않아요.</p></div>';
    PP.show('home', html, { onAct: function (act) {
      if (act === 'start') return map();
      if (act === 'play') return play('jam');
      if (act === 'bench') return bench();
      if (act === 'settings') return settings();
      if (act === 'hero') {
        var c = [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)], h = document.getElementById('hero');
        PP.snd('bar', 72 + c);
        if (h) { h.innerHTML = PP.penta(120, 'smile'); PP.later(500, function () { var h2 = document.getElementById('hero'); if (h2) h2.innerHTML = PP.penta(120, 'normal'); }); }
        return;
      }
      return false;
    } });
  }

  // ---------- S-2 숲 지도 (시안: 모든 판이 열려 있다) ----------
  function map() {
    var total = 0, html = '';
    E.MISSION_IDS.forEach(function (id) { total += S.best[id] || 0; });
    html += '<div class="scr map">' + head('숲 지도', '<span class="tally" aria-label="모은 별 ' + total + '개">' + PP.star(true) + total + ' / 45</span>');
    for (var u = 1; u <= 5; u++) {
      html += '<section class="unit"><div class="uh"><h2><b>' + u + '</b> ' + E.UNIT_NAMES[u] + '</h2>' +
        (u === 1 ? '<button type="button" class="btn sm" data-act="intro">' + L('L-06') + '</button>' : '<span class="soon">만나기는 시안에 없어요</span>') + '</div>';
      E.MISSIONS.forEach(function (m) {
        if (+m[0][0] !== u) return;
        html += '<button type="button" class="srow" data-act="stage" data-arg="' + m[0] + '"><span class="sid">' + m[0] + '</span><span class="snm">' + PP.esc(m[1]) + '</span>' +
          '<span class="sst" role="img" aria-label="별 ' + (S.best[m[0]] || 0) + '개">' + stars3(S.best[m[0]] || 0) + '</span></button>';
      });
      html += '</section>';
    }
    html += '</div>';
    PP.show('map', html, { onAct: function (act, arg) {
      if (act === 'back') return home();
      if (act === 'intro') return intro('map');
      if (act === 'stage') return PP.go('stage', arg);
      return false;
    } });
  }

  // ---------- S-3 만나기 1 「다섯 음 만나기」 (부록 D) ----------
  var I = null, SCRIPT = PP.D.INTRO['1'][1], DEMO = [7, 4, 7], TASK = { 2: 1, 6: 1, 7: 1 };
  var SEVEN_SOL = { 0: '도', 2: '레', 4: '미', 5: '파', 7: '솔', 9: '라', 11: '시', 12: '도' };
  function intro(then) {
    I = { step: 0, then: then, sel: [], hits: 0, pos: 0, done: true, playing: false, hint: false, eaten: false, pairs: [], flash: false, fx: null, mood: 'normal' };
    PP.show('intro', '', { onBar: introBar, onAct: introAct, redraw: renderIntro });
    introStep(0);
  }
  function introX(H) {
    var n = I.step, X = PP.newX(72, n >= 6 ? 'play' : 'col'), penta = E.CELLS.M.concat([12]), k;
    var up = (n <= 2 || (n === 3 && !I.eaten)) ? E.SEVEN.M.concat([12]) : penta;
    X.H = H;
    up.forEach(function (c) { X.cells[c].up = true; });
    for (k = 0; k < 13; k++) {
      var c = X.cells[k];
      c.label = c.up ? E.barName('C:M', k) : PP.neutralLabel(72 + k);
      if (c.up && S.solfege) c.sol = SEVEN_SOL[k];
      if (n === 4 && c.up) c.label = E.DEG.M[k % 12].replace('음', '');
    }
    X.flags = [0, 12];
    X.pairs = I.pairs; X.flash = I.flash;
    if (n === 2) {
      [0, 4, 7, 12].forEach(function (c2) { X.cells[c2].lock = true; });
      I.sel.forEach(function (c2) { X.cells[c2].sel = true; });
      if (I.hint) [5, 11].forEach(function (c2) { if (I.sel.indexOf(c2) < 0) X.cells[c2].blink = true; });
    }
    if (n === 3 && !I.eaten && I.fx === 'eat') {
      var w = (PP.size().w - 16) / 13;
      [5, 11].forEach(function (c2) { X.cells[c2].fx = { type: 'eat', ex: -(c2 + 0.5) * w + 24, ey: 120 }; });
    }
    if (n === 5) { X.frame = 'M'; X.frameDrop = I.fx === 'frame'; }
    if (n === 6 && I.hint) penta.forEach(function (c2) { X.cells[c2].blink = true; });
    if (n === 7 && I.hint && !I.playing) X.cells[DEMO[I.pos]].blink = true;
    return X;
  }
  function renderIntro() {
    var n = I.step, st = SCRIPT[n], sz = PP.size(), H = PP.clamp(sz.h - 244, 168, 248);
    var html = '<div class="scr intro">' + head('만나기 · ' + PP.D.INTRO['1'][0], '<button type="button" class="tbtn" data-act="skip">' + L('L-07') + '</button>') + '<div class="sp"></div>';
    if (n === 8) html += '<div class="icard"><p class="icid">1-1</p><p class="icnm">' + PP.esc(E.MISSIONS[0][1]) + '</p><div class="stars">' + stars3(0) + '</div></div>';
    else html += '<div class="xy" id="xy" style="height:' + H + 'px"></div>';
    html += '<div class="sp"></div><div class="isay"><div class="face">' + PP.penta(56, I.mood) + '</div><div class="bubble big" role="status" aria-live="polite"><span>' + PP.esc(st[1]) + '</span></div></div>' +
      '<div class="confirm"><span class="steps">' + (n + 1) + ' / ' + SCRIPT.length + '</span><button type="button" class="btn pri' + (I.done ? '' : ' off') + '" id="inext" data-act="next" aria-disabled="' + !I.done + '">' + L('L-08') + '</button></div></div>';
    PP.app.innerHTML = html;
    if (n !== 8) PP.drawXylo(document.getElementById('xy'), introX(H));
    I.fx = null; I.flash = false;
  }
  function introDone() {
    I.done = true; I.hint = false;
    var b = document.getElementById('inext');
    if (b) { b.classList.remove('off'); b.setAttribute('aria-disabled', 'false'); }
  }
  function playDemo() {
    var me = I, gap = S.echoGap * 1000;
    I.playing = true; I.pos = 0;
    DEMO.forEach(function (c, i) { PP.later(i * gap, function () { if (I !== me || I.step !== 7) return; PP.snd('bar', 72 + c); PP.flashGlow(c, gap * 0.75); PP.strike(c); }); });
    PP.later(DEMO.length * gap, function () { if (I === me) I.playing = false; });
  }
  function introStep(n) {
    PP.stopTimers();
    I.step = n; I.done = !TASK[n]; I.sel = []; I.hits = 0; I.pos = 0; I.hint = false; I.pairs = []; I.flash = false; I.playing = false; I.mood = 'normal';
    var me = I, steps;
    if (n === 1) {
      I.pairs = [[4, 5], [11, 12]];
      renderIntro();
      steps = PP.windSteps('xy', 72, E.SEVEN.M.concat([12]), 300);
      steps.push([1950, function () { I.flash = true; renderIntro(); }]);
      steps = steps.concat(PP.clashSteps(72, I.pairs, 2000));
      steps.forEach(function (s) { PP.later(s[0], function () { if (I === me && I.step === 1) s[1](); }); });
      return;
    }
    if (n === 3) {
      I.eaten = false; I.fx = 'eat'; I.mood = 'yum';
      renderIntro();
      PP.later(150, function () { PP.snd('drum', 60, 0, 0.16); });
      PP.later(450, function () { PP.snd('drum', 60, 0, 0.16); });
      PP.later(800, function () {
        if (I !== me || I.step !== 3) return;
        I.eaten = true; I.mood = 'smile';
        renderIntro();
        PP.windSteps('xy', 72, E.CELLS.M.concat([12]), 60).forEach(function (s) { PP.later(s[0], function () { if (I === me && I.step === 3) s[1](); }); });
      });
      return;
    }
    if (n === 5) I.fx = 'frame';
    if (n > 3) I.eaten = true;
    renderIntro();
    if (n === 7) PP.later(500, function () { if (I === me && I.step === 7) playDemo(); });
    if (TASK[n]) PP.later(10000, function () { if (I === me && I.step === n && !I.done) { I.hint = true; renderIntro(); } });   // 8.6절: 10초 동안 안 하면 깜빡인다
  }
  function introBar(k) {
    var n = I.step, X = document.getElementById('xy');
    var up = X && X._X ? X._X.cells[k].up : false;
    PP.snd('bar', 72 + k);
    if (n === 2 && !I.done) {
      if (k === 5 || k === 11) {
        var i = I.sel.indexOf(k);
        if (i >= 0) I.sel.splice(i, 1); else I.sel.push(k);
        if (I.sel.length === 2) I.done = true;
        renderIntro();
      } else if (!I.hint) { I.hint = true; renderIntro(); }
    } else if (n === 6 && up) {
      I.hits++;
      if (I.hits >= 4 && !I.done) introDone();
    } else if (n === 7 && up && !I.playing && !I.done) {
      if (k === DEMO[I.pos]) { I.pos++; if (I.pos === DEMO.length) { introDone(); I.mood = 'clap'; } }
      else { var me = I; I.playing = true; PP.later(700, function () { if (I === me && I.step === 7) playDemo(); }); }   // 틀려도 탓하지 않고 다시 보여 준다
    }
    PP.strike(k);
  }
  function introEnd() {
    S.seenIntro = true;
    var then = I.then;
    I = null;
    if (then === 'map') map(); else PP.startStage(then);
  }
  function introAct(act) {
    if (act === 'back') { I = null; return map(); }
    if (act === 'skip') return introEnd();
    if (act === 'next') {
      if (!I.done) { if (!I.hint) { I.hint = true; renderIntro(); } return; }
      if (I.step === SCRIPT.length - 1) return introEnd();   // 첫 판으로(숲 지도에서 열었으면 숲 지도로)
      return introStep(I.step + 1);
    }
    return false;
  }

  // ---------- S-7 놀이터: 잼과 바람 연주 ----------
  var P = { tab: 'jam', kind: 'M', root: 0, acc: true, picking: false, raised: [2, 4, 7, 9], pairs: [], flash: false };
  function jamSid() { return (P.kind === 'M' ? E.MAJ_ORDER : E.MIN_ORDER)[P.root] + ':' + P.kind; }
  function accBars() {
    var s = jamSid(), p = E.pc(E.rootOf(s)), base = E.baseMidi(p) - 12, k = P.kind;
    function mk(off, q, seventh) {
      var r = base + E.mod(off, 12), tones = [r, r + (q === 'M' ? 4 : 3), r + 7], fifth = r + 7;
      if (seventh) tones.push(r + 10);
      if (fifth > base + 12) fifth -= 12;
      var nm = (q === 'M' && k !== 'b') ? E.pretty(E.MAJ_NAME[E.mod(p + off, 12)]) : E.pretty(E.MIN_NAME[E.mod(p + off, 12)]) + (q === 'm' ? 'm' : '');
      return { root: r, fifth: fifth, tones: tones, sym: nm + (seventh ? '7' : '') };
    }
    if (k === 'M') return [mk(0, 'M'), mk(9, 'm'), mk(5, 'M'), mk(0, 'M')];
    if (k === 'm') return [mk(0, 'm'), mk(5, 'm'), mk(0, 'm'), mk(0, 'm')];
    var i7 = mk(0, 'M', true), iv7 = mk(5, 'M', true), v7 = mk(7, 'M', true);
    return [i7, i7, i7, i7, iv7, iv7, i7, i7, v7, iv7, i7, i7];
  }
  function startAcc() {
    A.jamStop();
    var el = document.getElementById('chord');
    if (el) el.textContent = '';
    if (!P.acc || !S.sound || P.tab !== 'jam') return;
    A.jamStart(accBars(), function (idx, sym) { var c = document.getElementById('chord'); if (c) c.textContent = sym; });
  }
  function playX(H) {
    var X, k;
    if (P.tab === 'jam') {
      var s = jamSid(), kind = P.kind;
      X = PP.newX(E.baseMidi(E.pc(E.rootOf(s))), 'play');
      E.CELLS[kind].concat([12]).forEach(function (c) {
        var cell = X.cells[c];
        cell.up = true; cell.label = E.barName(s, c);
        if (kind === 'b' && c === 6) { cell.blue = true; cell.sol = '♭5'; }
        else cell.sol = S.solfege ? E.SOL[kind === 'b' ? 'm' : kind][c % 12] : E.DEG[kind][c % 12].replace('음', '');
      });
      for (k = 0; k < 13; k++) if (!X.cells[k].up) X.cells[k].label = PP.neutralLabel(X.base + k);
    } else {
      X = PP.newX(72, 'col');
      [0, 12].concat(P.raised).forEach(function (c) { X.cells[c].up = true; });
      for (k = 0; k < 13; k++) X.cells[k].label = PP.neutralLabel(72 + k);
      X.pairs = P.pairs; X.flash = P.flash;
    }
    X.flags = [0, 12];
    X.H = H;
    return X;
  }
  function renderPlay() {
    var sz = PP.size(), jam = P.tab === 'jam', H = PP.clamp(sz.h - (jam ? 330 : 286), 168, 248), s = jamSid(), i;
    var html = '<div class="scr play">' + head(L('L-03')) +
      '<div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="' + jam + '" class="tab' + (jam ? ' on' : '') + '" data-act="tab" data-arg="jam">' + L('L-25') + '</button>' +
      '<button type="button" role="tab" aria-selected="' + !jam + '" class="tab' + (!jam ? ' on' : '') + '" data-act="tab" data-arg="wind">' + L('L-26') + '</button></div>';
    if (jam) {
      html += '<div class="jrow">';
      [['M', 'L-36'], ['m', 'L-37'], ['b', 'L-38']].forEach(function (kv) {
        html += '<button type="button" class="seg' + (P.kind === kv[0] ? ' on' : '') + '" aria-pressed="' + (P.kind === kv[0]) + '" data-act="kind" data-arg="' + kv[0] + '">' + L(kv[1]) + '</button>';
      });
      html += '</div><div class="jrow2"><button type="button" class="btn sm" data-act="pick">' + L('L-39') + '</button><p class="jname"><b class="nm">' + PP.esc(E.scaleName(s)) + '</b></p>' +
        '<span class="chord" id="chord" aria-live="off"></span></div>';
      if (P.picking) {
        html += '<div class="grid12">';
        var order = P.kind === 'M' ? E.MAJ_ORDER : E.MIN_ORDER;
        for (i = 0; i < 12; i++) html += '<button type="button" class="seg' + (i === P.root ? ' on' : '') + '" data-act="root" data-arg="' + i + '">' + PP.esc(E.pretty(order[i])) + '</button>';
        html += '</div>';
      }
    } else html += '<p class="hint">막대를 눌러 세우거나 눕히고 바람을 불어 봐요. 붙은 막대가 있으면 빛나요.</p>';
    html += '<div class="sp"></div><div class="xy" id="xy" style="height:' + H + 'px"></div><div class="sp"></div>';
    if (jam) {
      html += '<div class="guide"><div class="face">' + PP.tonic(44) + '</div><div class="bubble"><span>' + T(P.kind === 'b' ? 'T-91' : 'T-90') + '</span></div></div>' +
        '<div class="confirm"><button type="button" class="btn' + (P.acc ? ' pri' : '') + '" data-act="acc" aria-pressed="' + P.acc + '">' + L('L-27') + (P.acc ? ' 켬' : ' 끔') + '</button></div>';
    } else {
      html += '<div class="confirm two"><button type="button" class="btn" data-act="clear">' + L('L-44') + '</button><button type="button" class="btn pri" data-act="wind">' + L('L-11') + '</button></div>';
    }
    html += '</div>';
    PP.app.innerHTML = html;
    if (!(jam && P.picking)) PP.drawXylo(document.getElementById('xy'), playX(H));
    else document.getElementById('xy').style.display = 'none';
    P.flash = false;
  }
  function play(tab) {
    P.tab = tab; P.picking = false; P.pairs = [];
    PP.show('play', '', { onBar: playBar, onAct: playAct, redraw: renderPlay });
    renderPlay();
    startAcc();
  }
  function playBar(k) {
    var el = document.getElementById('xy'), base = el && el._X ? el._X.base : 72;
    PP.snd('bar', base + k);
    if (P.tab === 'wind') {
      if (k === 0 || k === 12) PP.toast(T('T-08'), 2200);
      else { var i = P.raised.indexOf(k); if (i >= 0) P.raised.splice(i, 1); else P.raised.push(k); P.pairs = []; renderPlay(); }
    }
    PP.strike(k);
  }
  function playAct(act, arg) {
    if (act === 'back') { A.jamStop(); return home(); }
    if (act === 'tab') return play(arg);
    if (act === 'kind') { P.kind = arg; P.picking = false; renderPlay(); return startAcc(); }
    if (act === 'pick') { P.picking = !P.picking; return renderPlay(); }
    if (act === 'root') { P.root = +arg; P.picking = false; renderPlay(); return startAcc(); }
    if (act === 'acc') { P.acc = !P.acc; renderPlay(); return startAcc(); }
    if (act === 'clear') { PP.stopTimers(); P.raised = []; P.pairs = []; return renderPlay(); }
    if (act === 'wind') {
      PP.stopTimers();
      var ups = [0, 12].concat(P.raised), pairs = E.hasAdjacent(ups);
      P.pairs = []; renderPlay();
      PP.windSteps('xy', 72, ups, 0).forEach(function (s) { PP.later(s[0], s[1]); });
      if (pairs.length) {
        PP.later(1650, function () { P.pairs = pairs; P.flash = true; renderPlay(); });
        PP.clashSteps(72, pairs, 1700).forEach(function (s) { PP.later(s[0], s[1]); });
      }
      return;
    }
    return false;
  }

  // ---------- 소리 시험대 (시안 전용) ----------
  var BENCH = [
    ['막대 한 음 (도)', function () { PP.snd('bar', 72); }],
    ['붙은 두 막대 (미–파)', function () { PP.snd('bar', 76); PP.snd('bar', 77); }],
    ['떨어진 두 막대 (미–솔)', function () { PP.snd('bar', 76); PP.snd('bar', 79); }],
    ['붙은 두 막대, 높은 쪽 (시–도)', function () { PP.snd('bar', 83); PP.snd('bar', 84); }],
    ['가장 낮은 막대와 가장 높은 막대', function () { PP.snd('bar', 68); PP.snd('bar', 91, 0.5); }],
    ['가장 낮은 통 (207Hz)', function () { PP.snd('drum', 56); }],
    ['가운데 통 (262Hz)', function () { PP.snd('drum', 60); }],
    ['통과 화음 (C)', function () { PP.snd('drum', 60); PP.snd('chord', [60, 64, 67], 0.6); }],
    ['바람: 일곱 막대', function () { windDemo([0, 2, 4, 5, 7, 9, 11, 12]); }],
    ['바람: 다섯 막대', function () { windDemo([0, 2, 4, 7, 9, 12]); }],
    ['정답 소리', function () { PP.snd('bar', 72); PP.snd('bar', 79, 0.12); }],
    ['오답 소리', function () { PP.snd('drum', 60, 0, 0.12); }]
  ];
  function windDemo(cells) {
    PP.snd('rustle');
    var last = -1;
    for (var i = 0; i < 8; i++) {
      var pool = cells.filter(function (c) { return c !== last; }), c = pool[Math.floor(Math.random() * pool.length)];
      last = c;
      PP.snd('bar', 72 + c, 0.08 + i * A.TUNE.windGap);
    }
  }
  function bench() {
    var sz = PP.size(), w = (sz.w - 16) / 13, fixed = { '가 (세우기, 메아리)': 304, '나 (이름 고르기)': 368, '다 (안팎)': 308, '라 (막대 고르기)': 256 }, r = function (v) { return Math.round(v * 10) / 10; };
    var html = '<div class="scr bench">' + head('소리 시험대') + '<p class="hint">시안에만 있는 화면이에요. 폰 스피커로 하나씩 들어 보세요.</p><div class="bgrid">';
    BENCH.forEach(function (b, i) { html += '<button type="button" class="btn" data-act="b" data-arg="' + i + '">' + PP.esc(b[0]) + '</button>'; });
    html += '</div><h2>메아리의 빠르기</h2><div class="jrow">' +
      [[0.6, '한 음 0.6초 (설계값)'], [0.45, '한 음 0.45초']].map(function (o) {
        return '<button type="button" class="seg' + (S.echoGap === o[0] ? ' on' : '') + '" aria-pressed="' + (S.echoGap === o[0]) + '" data-act="gap" data-arg="' + o[0] + '">' + o[1] + '</button>';
      }).join('') + '</div><h2>이 화면의 치수</h2><table class="dims"><tbody>' +
      '<tr><th>보이는 화면</th><td>' + sz.w + ' × ' + sz.h + '</td></tr><tr><th>칸 폭 / 막대 폭</th><td>' + r(w) + ' / ' + r(w - 3) + '</td></tr>';
    Object.keys(fixed).forEach(function (k) {
      var room = sz.h - fixed[k];
      html += '<tr><th>실로폰 높이: 배치 ' + k + '</th><td>' + PP.clamp(room, 168, 248) + (room < 168 ? ' (화면이 ' + (168 - room) + ' 모자라 스크롤)' : '') + '</td></tr>';
    });
    html += '<tr><th>소리 장치</th><td id="actx">' + (A.ready() ? '켜짐' : '아직 꺼짐 (단추를 누르면 켜져요)') + '</td></tr></tbody></table></div>';
    PP.show('bench', html, { redraw: bench, onAct: function (act, arg) {
      if (act === 'back') return home();
      if (act === 'b') { BENCH[+arg][1](); var a = document.getElementById('actx'); if (a) PP.later(200, function () { var a2 = document.getElementById('actx'); if (a2) a2.textContent = !S.sound ? '설정에서 소리가 꺼져 있어요' : A.ready() ? '켜짐' : '켜지지 않았어요'; }); return; }
      if (act === 'gap') { S.echoGap = +arg; return bench(); }
      return false;
    } });
  }

  // ---------- S-8 설정 (시안: 세 가지) ----------
  function settings() {
    var mot = { auto: '기기 설정을 따름', on: '켬', off: '끔' };
    var rows = [[L('L-28'), S.sound ? '켬' : '끔', 'sound'], [L('L-30'), S.solfege ? '켬' : '끔', 'sol'], [L('L-31'), mot[S.motion], 'motion']];
    var html = '<div class="scr settings">' + head(L('L-05')) + '<div class="setl">';
    rows.forEach(function (r) { html += '<button type="button" class="srow" data-act="set" data-arg="' + r[2] + '"><span class="snm">' + r[0] + '</span><span class="sval">' + r[1] + '</span></button>'; });
    html += '</div><p class="fine">글꼴: Jua, Gowun Dodum, Fredoka, Noto Music (SIL OFL 1.1). 시안이라 설정은 저장되지 않아요.</p></div>';
    PP.show('settings', html, { onAct: function (act, arg) {
      if (act === 'back') return home();
      if (act === 'set') {
        if (arg === 'sound') { S.sound = !S.sound; A.setOn(S.sound); }
        if (arg === 'sol') S.solfege = !S.solfege;
        if (arg === 'motion') S.motion = S.motion === 'auto' ? 'on' : S.motion === 'on' ? 'off' : 'auto';
        return settings();
      }
      return false;
    } });
  }

  PP.intro = function () { return I; };
  home();
})();
