/* 펜타 판다 시안 — 판 화면(S-4)과 결과(S-5): 문제를 보이고, 답을 받고, 판정 뒤의 연출을 한다 */
(function () {
  'use strict';
  var E = PP.E, S = PP.S, T = PP.T, L = PP.L;
  var G = null, V = null;
  var FIXED = { ga: 304, na: 368, da: 308, ra: 256, ma: 498 };   // 8.4절: 배치마다 고정 높이의 합
  var LAY = { 'Q-02': 'ga', 'Q-13': 'ga', 'Q-09': 'ga', 'Q-04a': 'na', 'Q-04b': 'na', 'Q-06': 'na', 'Q-11': 'na', 'Q-14': 'da',
    'Q-01': 'ra', 'Q-03a': 'ra', 'Q-03b': 'ra', 'Q-05': 'ra', 'Q-10': 'ra', 'Q-12': 'ra', 'Q-15': 'ra', 'Q-07': 'ma', 'Q-08': 'ma' };
  var CONFIRM = { 'Q-01': 'L-10', 'Q-02': 'L-11', 'Q-13': 'L-11', 'Q-03a': 'L-09', 'Q-03b': 'L-09', 'Q-04b': 'L-09', 'Q-05': 'L-09', 'Q-10': 'L-09', 'Q-12': 'L-09' };
  var NAMED = { 'Q-01': 1, 'Q-02': 1, 'Q-13': 1, 'Q-03a': 1, 'Q-03b': 1, 'Q-06': 1, 'Q-12': 1, 'Q-14': 1, 'Q-11': 1 };
  var HANDLERS = { onBar: onBar, onAct: onAct, skippable: function () { return !!V && V.state === 'fx'; }, redraw: function () { if (V) render(); } };

  function startStage(mid) {
    var att = S.attempts[mid] || 0;
    S.attempts[mid] = att + 1;
    var sheet = E.makeSheet(mid, att);
    G = { mid: mid, name: E.missionOf(mid)[1], att: att, sheet: sheet, n: sheet.length, i: 0, phase: 'main', results: [], retryQ: [], retryI: 0, usedHelp: false, toldBuild: false };
    PP.show('stage', '', HANDLERS);
    showQuestion(sheet[0], null);
  }
  function showQuestion(q, info) {
    V = { q: q, tries: 0, state: 'ask', sel: [], raised: [], dead: [], xbars: [], judged: null, text: info ? { s: info, tone: 'info' } : null,
      face: 'normal', frame: false, frameWarned: false, pairs: [], flash: false, tmpDown: [], eaten: false, fx: null, echo: null, pairStep: 0, pick: -1 };
    if ((q.type === 'Q-02' || q.type === 'Q-13') && !G.toldBuild && !info) { G.toldBuild = true; V.text = { s: T('T-01'), tone: 'info' }; }
    if (q.type === 'Q-09') V.echo = { playing: true, seq: [] };
    render();
    var me = V;
    if (q.type === 'Q-09') PP.later(500, function () { if (V === me) playMelody(); });
    if (q.type === 'Q-11') PP.later(350, function () { if (V === me) chordSound(); });
  }
  function homeMidi(q) {
    if (q.set) return E.qBase(q) + E.forestCells(q.variant)['도'];
    var b = E.qBase(q);
    return b === null ? 72 : b;
  }
  function chordCells(q) { return [0, q.quality === 'M' ? 4 : 3, 7]; }
  function chordSound() {
    var q = V.q, base = E.qBase(q), cells = q.type === 'Q-11' ? chordCells(q) : q.answer;
    PP.snd('chord', cells.map(function (c) { return base + c - 12; }));
  }
  function solOf(kind, cell) {
    if (kind === 'b' && cell === 6) return '♭5';
    return S.solfege ? E.SOL[kind === 'b' ? 'm' : kind][cell] : E.DEG[kind][cell].replace('음', '');
  }

  // ---------- 실로폰의 모습 ----------
  function buildX() {
    var q = V.q, t = q.type, j = V.judged, k;
    if (t === 'Q-08') return null;
    if (t === 'Q-07') return j ? pairX() : null;
    var base = E.qBase(q), X = PP.newX(base, (t === 'Q-09' || t === 'Q-15') ? 'play' : 'col'), forest = !!q.set;
    var s = t === 'Q-11' ? q.answer : (q.scale || null), kind = s ? E.kindOf(s) : null;
    var scaleCells = s ? E.CELLS[kind].concat([12]) : [], up = [], flags = forest ? [] : [0, 12];
    var glow = function (c) { X.cells[c].glow = true; };
    if (t === 'Q-01') up = V.eaten ? scaleCells : q.stand.filter(function (c) { return V.tmpDown.indexOf(c) < 0; });
    else if (t === 'Q-02' || t === 'Q-13') up = [0, 12].concat(j ? q.answer : V.raised);
    else if (t === 'Q-03a' || t === 'Q-03b') up = j ? scaleCells : q.stand;
    else if (t === 'Q-04a' || t === 'Q-04b' || t === 'Q-05' || t === 'Q-10') up = q.stand;
    else if (t === 'Q-06' || t === 'Q-15') up = scaleCells;
    else if (t === 'Q-09') up = q.cells;
    else if (t === 'Q-11') up = j ? scaleCells : chordCells(q);
    else if (t === 'Q-12') up = E.CELLS.m.concat([12]).concat(j ? [6] : []);
    else if (t === 'Q-14') up = j ? scaleCells : [0, 12];
    up.forEach(function (c) { X.cells[c].up = true; });
    if (t === 'Q-09' || t === 'Q-11') flags = flags.filter(function (c) { return X.cells[c].up; });
    if (t === 'Q-05' && j) flags = [q.answer];
    if (t === 'Q-06' && j) flags = [kind === 'M' ? 9 : 3];
    X.flags = flags;
    if (V.fx && V.fx.flag) X.flagFx = V.fx.flag;
    if (!j) {
      if (t === 'Q-01') q.locked.forEach(function (c) { X.cells[c].lock = true; });
      if (t !== 'Q-04b') V.sel.forEach(function (c) { X.cells[c].sel = true; });
      V.xbars.forEach(function (c) { X.cells[c].mark = 'no'; });
      if (t === 'Q-14') X.cells[q.cell].blink = true;
      if (t === 'Q-11') up.forEach(glow);
    } else {
      if (t === 'Q-01' && !V.eaten && V.fx && V.fx.eat) {
        var w = (PP.size().w - 16) / 13;
        q.answer.forEach(function (c) { X.cells[c].fx = { type: 'eat', ex: -(c + 0.5) * w + 20, ey: 110 }; });
      }
      if (t === 'Q-03a') glow(q.answer);
      if (t === 'Q-03b') { glow(q.home_cell); if (V.fx && V.fx.slide) X.cells[q.home_cell].fx = { type: 'slide', dx: (q.answer - q.home_cell) * (PP.size().w - 16) / 13 }; }
      if (t === 'Q-05') { glow(q.answer); if (j === 'ok') X.cells[q.answer].mark = 'ok'; }
      if (t === 'Q-10') q.answer.forEach(glow);
      if (t === 'Q-11') { chordCells(q).forEach(glow); if (V.fx && V.fx.rise) scaleCells.forEach(function (c, i) { X.cells[c].fx = { type: 'rise', dl: i * 0.03 }; }); }
      if (t === 'Q-12') X.cells[6].blue = true;
      if (t === 'Q-14') glow(q.cell);
      if (t === 'Q-15') q.answer.forEach(glow);
    }
    X.pairs = V.pairs; X.flash = V.flash;
    if ((t === 'Q-02' || t === 'Q-13') && V.frame) { X.frame = kind; X.frameDrop = !!(V.fx && V.fx.frameDrop); }
    var sLab = (t === 'Q-12' && j) ? E.sid(E.rootOf(q.scale), 'b') : s, kLab = sLab ? E.kindOf(sLab) : null;
    for (k = 0; k < 13; k++) {
      var c = X.cells[k], cell = k % 12;
      if (t === 'Q-15' && !j) continue;
      var inScale = !forest && sLab && E.CELLS[kLab].indexOf(cell) >= 0;
      if (j && inScale && c.up) { c.label = E.barName(sLab, k); c.sol = solOf(kLab, cell); }
      else if (!j && !forest && s && (k === 0 || k === 12) && NAMED[t]) c.label = E.pretty(E.rootOf(s));
      else c.label = PP.neutralLabel(base + k);
    }
    if (kLab === 'b' && X.cells[6].up && (j || t === 'Q-09')) X.cells[6].blue = true;   // 블루 노트는 파란 막대 (9.3절)
    if (forest && j && S.solfege) {
      var fc = E.forestCells(q.variant);
      Object.keys(fc).forEach(function (nm) { X.cells[fc[nm]].sol = nm; });
    }
    return X;
  }
  /* Q-07의 판정 뒤: 두 음계를 차례로 세워 보인다 (첫 음계의 집 창에서) */
  function pairX() {
    var q = V.q, sA = q.pair[0], cur = q.pair[V.pairStep ? 1 : 0], kind = E.kindOf(cur);
    var base = E.baseMidi(E.pc(E.rootOf(sA))), X = PP.newX(base, 'col');
    var off = E.mod(E.pc(E.rootOf(cur)) - E.pc(E.rootOf(sA)), 12), k;
    for (k = 0; k < 13; k++) X.cells[k].label = PP.neutralLabel(base + k);
    E.CELLS[kind].forEach(function (c) {
      var cells = [(off + c) % 12];
      if (cells[0] === 0) cells.push(12);
      cells.forEach(function (cell) { X.cells[cell].up = true; X.cells[cell].label = E.barName(cur, c); X.cells[cell].sol = solOf(kind, c); });
    });
    X.flags = off === 0 ? [0, 12] : [off];
    X.caption = E.scaleName(cur);
    return X;
  }

  // ---------- 화면 그리기 ----------
  function okIcon(tone) {
    if (tone === 'ok') return '<svg class="ti" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
    if (tone === 'no') return '<svg class="ti" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5 l9 9 M12.5 3.5 l-9 9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    return '';
  }
  function header() {
    var dots = '', i;
    for (i = 0; i < G.n; i++) dots += '<i class="dot ' + (G.results[i] || (G.phase === 'main' && i === G.i ? 'cur' : 'todo')) + '"></i>';
    var sub = G.phase === 'retry' ? '<span class="retry">다시 풀기 ' + (G.retryI + 1) + ' / ' + G.retryQ.length + '</span>' : '';
    return '<header class="head"><button type="button" class="tbtn" data-act="exit">' + L('L-18') + '</button>' +
      '<div class="mid"><h1>' + PP.esc(G.name) + '</h1><div class="dots" role="img" aria-label="문제 ' + G.n + '개 가운데 ' + Math.min(G.i + 1, G.n) + '번째">' + dots + sub + '</div></div>' +
      '<span class="tbtn ghost" aria-hidden="true"></span></header>';
  }
  function orderHTML() {
    var q = V.q, s;
    if (q.type === 'Q-06' && V.judged) s = '\u0001' + E.scaleName(q.scale) + '\u0002 = \u0001' + E.scaleName(q.answer) + '\u0002';
    else s = E.orderText(q, !S.sound);
    return '<div class="order"><p>' + PP.rich(s) + '</p></div>';
  }
  function guideHTML() {
    var q = V.q, inner = '', cls = 'bubble';
    if (V.text) { cls += ' ' + V.text.tone; inner = okIcon(V.text.tone) + '<span>' + PP.esc(V.text.s) + '</span>'; }
    else if (q.type === 'Q-11') {
      cls += ' chips';
      (q.progression || [q.chord]).forEach(function (ch) { inner += '<span class="chip' + (ch === q.chord ? ' cur' : '') + '">' + PP.esc(ch) + '</span>'; });
    }
    return '<div class="guide"><div class="face">' + PP.penta(44, V.face) + '</div><div class="' + cls + '" id="bubble" role="status" aria-live="polite">' + inner + '</div></div>';
  }
  function nameBtn(sid) {
    var k = E.kindOf(sid);
    return '<span class="l1">' + PP.esc(E.pretty(E.rootOf(sid)) + ' ' + (k === 'M' ? '메이저' : k === 'm' ? '마이너' : '블루스')) + '</span><span class="l2">' + (k === 'b' ? '스케일' : '펜타토닉') + '</span>';
  }
  function optsHTML(lay) {
    var q = V.q, t = q.type, j = V.judged, o = '', i;
    if (lay === 'ra') return '';
    if (lay === 'ga') {
      if (!j && (t === 'Q-02' || t === 'Q-13')) o = '<button type="button" class="btn sm" data-act="frame">' + L(V.frame ? 'L-14' : 'L-13') + '</button>';
      if (!j && t === 'Q-09') o = '<button type="button" class="btn sm' + (canReplay() ? '' : ' off') + '" id="again" data-act="again">' + L('L-12') + '</button>';
      return '<div class="opts">' + o + '</div>';
    }
    if (t === 'Q-07' && j) return '<div class="opts"><p class="cap" id="cap"></p><div class="xy" id="xy"></div></div>';
    for (i = 0; i < q.options.length; i++) {
      var cls = 'opt' + (lay === 'na' ? ' name' : ''), right = false;
      if (t === 'Q-04b') right = q.answer.indexOf(q.options[i]) >= 0;
      else if (t === 'Q-07' || t === 'Q-14') right = q.answer === i;
      else right = q.answer === q.options[i];
      if (j) cls += right ? ' right' : (i === V.pick || (t === 'Q-04b' && V.sel.indexOf(i) >= 0) ? ' wrong' : ' rest');
      else if (V.dead.indexOf(i) >= 0) cls += ' dead';
      else if (t === 'Q-04b' && V.sel.indexOf(i) >= 0) cls += ' on';
      o += '<button type="button" class="' + cls + '" data-act="opt" data-arg="' + i + '"' + ((j || V.dead.indexOf(i) >= 0) ? ' aria-disabled="true"' : '') +
        (cls.indexOf(' on') >= 0 ? ' aria-pressed="true"' : '') + '>' + (lay === 'na' ? nameBtn(q.options[i]) : PP.esc(E.optionLabel(q, i))) + '</button>';
    }
    return '<div class="opts">' + o + '</div>';
  }
  function countOk() {
    var q = V.q, t = q.type;
    if (t === 'Q-01' || t === 'Q-04b') return V.sel.length === 2;
    if (t === 'Q-02' || t === 'Q-13') return V.raised.length === q.need;
    if (t === 'Q-10') return V.sel.length === 3;
    return V.sel.length === 1;
  }
  function confirmHTML() {
    var c = CONFIRM[V.q.type], o = '';
    if (V.state === 'done') o = '<button type="button" class="btn pri" id="next" data-act="next">' + L('L-08') + '</button>';
    else if (c && V.state === 'ask') o = '<button type="button" class="btn pri' + (countOk() ? '' : ' off') + '" id="confirm" data-act="confirm" aria-disabled="' + !countOk() + '">' + L(c) + '</button>';
    return '<div class="confirm">' + o + '</div>';
  }
  function render() {
    var q = V.q, lay = LAY[q.type], sz = PP.size(), H = PP.clamp(sz.h - FIXED[lay], 168, 248), X = buildX();
    var html = '<div class="scr stage lay-' + lay + '" data-q="' + q.type + '">' + header() + orderHTML();
    if (lay !== 'ma') html += '<div class="xy" id="xy" style="height:' + H + 'px"></div>';
    html += guideHTML() + optsHTML(lay) + confirmHTML() + '</div>';
    PP.app.innerHTML = html;
    if (X) {
      X.H = lay === 'ma' ? PP.clamp(sz.h - 290, 168, 216) : H;
      PP.drawXylo(document.getElementById('xy'), X);
      var cap = document.getElementById('cap');
      if (cap) cap.textContent = X.caption || '';
    }
    V.fx = null; V.flash = false;
  }
  function say(s, tone) { V.text = { s: s, tone: tone || 'info' }; }

  // ---------- 누르기 ----------
  function toggleSel(v, max) {
    var i = V.sel.indexOf(v);
    if (i >= 0) V.sel.splice(i, 1);
    else { V.sel.push(v); if (V.sel.length > max) V.sel.shift(); }
    render();
  }
  function onBar(k) {
    var el = document.getElementById('xy'), base = el && el._X ? el._X.base : 72;
    var q = V.q, t = q.type;
    PP.snd('bar', base + k);
    if (V.state === 'ask') {
      if (t === 'Q-01') {
        if (q.locked.indexOf(k) >= 0) { say(T('T-07')); render(); }
        else if (q.free.indexOf(k) >= 0) toggleSel(k, 2);
      } else if (t === 'Q-02' || t === 'Q-13') {
        if (k === 0 || k === 12) say(T('T-08'));
        else { var i = V.raised.indexOf(k); if (i >= 0) V.raised.splice(i, 1); else V.raised.push(k); V.pairs = []; }
        render();
      } else if (t === 'Q-03a' || t === 'Q-03b') {
        if (k === 0 || k === 12) { say(T('T-08')); render(); }
        else if (q.choices.indexOf(k) >= 0) toggleSel(k, 1);
      } else if (t === 'Q-05' || t === 'Q-10') { if (q.stand.indexOf(k) >= 0) toggleSel(k, t === 'Q-10' ? 3 : 1); }
      else if (t === 'Q-12') { if (q.choices.indexOf(k) >= 0) toggleSel(k, 1); }
      else if (t === 'Q-09') { if (!V.echo.playing) echoPress(k); }
      else if (t === 'Q-15') submit(k);
    }
    PP.strike(k);
  }
  function onAct(act, arg) {
    if (act === 'exit') return PP.go('map');
    if (act === 'next') return next();
    if (act === 'confirm') return confirm();
    if (act === 'opt') return pressOpt(+arg);
    if (act === 'frame') return toggleFrame();
    if (act === 'again') { if (canReplay()) playMelody(); return; }
    return false;
  }
  function confirm() {
    if (V.state !== 'ask') return;
    var q = V.q, t = q.type;
    if (!countOk()) {
      say(t === 'Q-01' ? T('T-03') : (t === 'Q-02' || t === 'Q-13') ? E.render('T-02', null, [q.need, V.raised.length])
        : t === 'Q-04b' ? T('T-05') : t === 'Q-10' ? T('T-06') : T('T-04'));
      return render();
    }
    if (t === 'Q-01' || t === 'Q-10') return submit(V.sel.slice());
    if (t === 'Q-02' || t === 'Q-13') return submit(V.raised.slice());
    if (t === 'Q-04b') return submit(V.sel.map(function (i) { return q.options[i]; }));
    return submit(V.sel[0]);
  }
  function pressOpt(i) {
    if (V.state !== 'ask' || V.dead.indexOf(i) >= 0) return;
    var q = V.q, t = q.type;
    if (t === 'Q-04b') return toggleSel(i, 2);
    V.pick = i;
    submit((t === 'Q-07' || t === 'Q-14') ? i : q.options[i]);
  }
  function toggleFrame() {
    if (V.state !== 'ask') return;
    if (V.frame) V.frame = false;
    else if (!V.frameWarned && !G.usedHelp) { V.frameWarned = true; say(T('T-10')); }   // 한 번 더 누르면 틀이 보인다 (R-25)
    else { V.frame = true; G.usedHelp = true; V.fx = { frameDrop: true }; }
    render();
  }

  // ---------- 메아리 (Q-09) ----------
  function canReplay() { return !!V.echo && V.state === 'ask' && !V.echo.playing && V.echo.seq.length === 0; }
  function setAgain() { var b = document.getElementById('again'); if (b) b.classList.toggle('off', !canReplay()); }
  function playMelody() {
    var q = V.q, e = V.echo, me = V;
    if (!e) return;
    e.playing = true; e.seq = [];
    setAgain();
    var gap = S.echoGap * 1000, base = E.qBase(q);
    q.answer.forEach(function (c, i) {
      PP.later(i * gap, function () { if (V !== me) return; PP.snd('bar', base + c); PP.flashGlow(c, gap * 0.75); PP.strike(c); });
    });
    PP.later(q.answer.length * gap, function () { if (V !== me) return; e.playing = false; setAgain(); });
  }
  function echoPress(k) {
    var e = V.echo, q = V.q;
    e.seq.push(k);
    if (q.answer[e.seq.length - 1] !== k || e.seq.length === q.answer.length) submit(e.seq.slice());
    else setAgain();
  }

  // ---------- 판정과 연출 ----------
  function record(res) {
    if (G.phase !== 'main') return;
    G.results[G.i] = res;
    if (res === 'missed' && G.retryQ.length < 2) G.retryQ.push(G.i);
  }
  function submit(ans) {
    var q = V.q, j = E.judge(q, ans);
    V.tries++;
    if (j[0] === 'ok') return correct(j);
    if (V.tries < E.attemptsAllowed(q)) return firstWrong(j, ans);
    return reveal(j);
  }
  function note(q) { return q.type === 'Q-08' ? ' ' + PP.D.STEMS[q.stem].note : ''; }
  function correct(j) {
    var q = V.q, t = q.type, base = E.qBase(q), home = homeMidi(q), steps = [], me = V;
    var text = E.render(j[1], q, j[2]) + note(q);
    record(V.tries === 1 ? 'first' : 'second');
    V.judged = 'ok'; V.pairs = []; V.sel = t === 'Q-04b' ? V.sel : []; V.xbars = []; V.frame = false;
    V.face = t === 'Q-09' ? 'clap' : 'smile';
    PP.snd('bar', home); PP.snd('bar', home + 7, 0.12);            // 정답: 집 막대와 그 5음
    var done = function () { V.state = 'done'; V.eaten = true; V.face = t === 'Q-09' ? 'clap' : 'smile'; say(text, 'ok'); render(); };
    var wind = function (t0) { return PP.windSteps('xy', base, E.CELLS[E.kindOf(q.scale)].concat([12]), t0); };
    var windy = function () { say(T('T-89')); render(); };
    if (t === 'Q-01') {
      V.fx = { eat: true }; V.face = 'yum'; V.text = null;
      steps.push([150, function () { PP.snd('drum', base - 12, 0, 0.16); }], [450, function () { PP.snd('drum', base - 12, 0, 0.16); }]);
      steps.push([800, function () { V.eaten = true; V.face = 'smile'; windy(); }]);
      steps = steps.concat(wind(820));
    } else if (t === 'Q-02' || t === 'Q-13' || t === 'Q-03a') {
      say(T('T-89')); steps = wind(200);
    } else if (t === 'Q-03b') {
      V.fx = { slide: true }; V.text = null;
      steps.push([520, windy]);
      steps = steps.concat(wind(560));
    } else if (t === 'Q-05') {
      V.fx = { flag: { cell: q.answer, type: 'drop' } }; V.text = null;
      steps.push([200, function () { PP.snd('drum', base + q.answer - 12); }], [650, function () {}]);
    } else if (t === 'Q-06') {
      V.fx = { flag: { cell: E.kindOf(q.scale) === 'M' ? 9 : 3, type: 'move', from: 0 } }; V.text = null;
      steps.push([550, function () {}]);
    } else if (t === 'Q-10') {
      V.text = null; steps.push([250, chordSound], [900, function () {}]);
    } else if (t === 'Q-11') {
      V.fx = { rise: true }; V.text = null; steps.push([250, chordSound], [900, function () {}]);
    } else if (t === 'Q-12') {
      V.text = null;
      [5, 6, 7].forEach(function (c, i) { steps.push([250 + i * 300, function () { PP.snd('bar', base + c); PP.strike(c); }]); });
      steps.push([1200, function () {}]);
    }
    if (!steps.length) { done(); if (t === 'Q-07') pairShow(me); return; }
    V.state = 'fx';
    render();
    PP.fx(steps, done);
  }
  function firstWrong(j, ans) {
    var q = V.q, t = q.type, base = E.qBase(q), me = V;
    V.face = 'tilt';
    say(E.render(j[1], q, j[2]), 'no');
    PP.snd('drum', homeMidi(q) - 12, 0, 0.12);                      // 오답: 통을 짧게
    if (t === 'Q-01') {
      V.tmpDown = ans.slice(); V.sel = []; V.pairs = j[2]; V.state = 'fx';
      render();
      var ups = q.stand.filter(function (c) { return ans.indexOf(c) < 0; });
      var steps = PP.windSteps('xy', base, ups, 250);
      steps.push([1850, function () { V.flash = true; render(); }]);
      steps = steps.concat(PP.clashSteps(base, j[2], 1900));
      steps.push([2900, function () {}]);
      return PP.fx(steps, function () { V.tmpDown = []; V.pairs = []; V.state = 'ask'; render(); });
    }
    if ((t === 'Q-02') && j[2]) {
      V.pairs = j[2]; V.flash = true; V.state = 'fx';
      render();
      var st2 = PP.clashSteps(base, j[2], 150);
      st2.push([1150, function () {}]);
      return PP.fx(st2, function () { V.state = 'ask'; render(); });
    }
    if (t === 'Q-04b' || t === 'Q-10') V.sel = [];
    else if (t === 'Q-03a' || t === 'Q-03b' || t === 'Q-05' || t === 'Q-12' || t === 'Q-15') { V.xbars.push(ans); V.sel = []; }
    else if (V.pick >= 0 && t !== 'Q-09') V.dead.push(V.pick);
    if (t === 'Q-09') { V.echo.seq = []; V.echo.playing = true; PP.later(1000, function () { if (V === me) playMelody(); }); }
    render();
  }
  function reveal(j) {
    var q = V.q, t = q.type, me = V;
    record('missed');
    V.judged = 'reveal'; V.state = 'done'; V.face = 'point'; V.pairs = []; V.xbars = []; V.eaten = true;
    if (t !== 'Q-04b') V.sel = [];
    say(t === 'Q-14' ? E.render(j[1], q, j[2]) : E.render(E.REVEAL[t], q, null) + note(q), 'no');
    PP.snd('drum', homeMidi(q) - 12, 0, 0.12);
    if (t === 'Q-02' || t === 'Q-13') { V.frame = true; V.fx = { frameDrop: true }; }
    if (t === 'Q-03b') V.fx = { slide: true };
    if (t === 'Q-05') V.fx = { flag: { cell: q.answer, type: 'drop' } };
    if (t === 'Q-11') V.fx = { rise: true };
    render();
    if (t === 'Q-10' || t === 'Q-11') PP.later(300, function () { if (V === me) chordSound(); });
    if (t === 'Q-09') { V.echo.playing = true; PP.later(900, function () { if (V === me) playMelody(); }); }
    if (t === 'Q-07') pairShow(me);
  }
  function pairShow(me) {                                            // 두 음계를 1.6초마다 번갈아 보인다
    PP.later(1600, function tick() {
      if (V !== me || S.screen !== 'stage') return;
      V.pairStep = 1 - V.pairStep;
      var X = pairX(), el = document.getElementById('xy'), cap = document.getElementById('cap');
      if (!el) return;
      X.H = el._X ? el._X.H : 168;
      PP.drawXylo(el, X);
      if (cap) cap.textContent = X.caption;
      PP.later(1600, tick);
    });
  }

  // ---------- 판 진행 (7.5절) ----------
  function next() {
    if (!V || V.state !== 'done') return;
    PP.stopTimers();
    if (G.phase === 'main') {
      G.i++;
      if (G.i < G.n) return showQuestion(G.sheet[G.i], null);
      if (G.retryQ.length) { G.phase = 'retry'; G.retryI = 0; return showQuestion(G.sheet.retry(G.retryQ[0]), T('T-81')); }
      return showResult();
    }
    G.retryI++;
    if (G.retryI < G.retryQ.length) return showQuestion(G.sheet.retry(G.retryQ[G.retryI]), null);
    showResult();
  }
  function showResult() {
    var n = G.n, k = G.results.filter(function (r) { return r === 'first'; }).length, st = E.stars(n, k, G.usedHelp);
    var need = Math.ceil(n * 3 / 4), mid = G.mid, i;
    S.best[mid] = Math.max(S.best[mid] || 0, st);
    var idx = E.MISSION_IDS.indexOf(mid), nextMid = E.MISSION_IDS[idx + 1];
    var cond = [['끝까지 했어요', true], ['한 번에 맞힌 문제 ' + k + '개 (문턱 ' + need + '개)', k >= need], ['틀과 수첩 없이 모두 한 번에', st === 3]];
    var html = '<div class="scr result"><header class="head"><span class="tbtn ghost"></span><div class="mid"><h1>' + PP.esc(G.name) + '</h1></div><span class="tbtn ghost"></span></header>' +
      '<div class="rface">' + PP.penta(PP.size().h < 620 ? 96 : 120, st === 3 ? 'clap' : 'smile') + '</div><div class="stars" role="img" aria-label="별 ' + st + '개">';
    for (i = 0; i < 3; i++) html += PP.star(false);
    html += '</div><p class="rt">' + T('T-82') + '</p><p class="rs">' + PP.esc(E.render('T-83', null, [n, k])) + (st === 3 ? '<br>' + T('T-84') : '') + '</p><ul class="conds">';
    cond.forEach(function (c) { html += '<li class="' + (c[1] ? 'yes' : '') + '"><i></i>' + PP.esc(c[0]) + '</li>'; });
    html += '</ul><div class="rbtns">' + (nextMid ? '<button type="button" class="btn pri" data-act="go" data-arg="' + nextMid + '">' + L('L-16') + '</button>' : '') +
      '<div class="rrow"><button type="button" class="btn" data-act="go" data-arg="' + mid + '">' + L('L-15') + '</button>' +
      '<button type="button" class="btn" data-act="map">' + L('L-17') + '</button></div></div></div>';
    V = null;
    PP.show('result', html, { onAct: function (act, arg) {
      if (act === 'go') return PP.go('stage', arg);
      if (act === 'map') return PP.go('map');
      return false;
    } });
    G.stars = st;
    for (i = 0; i < st; i++) {
      (function (i2) {
        PP.later(350 + i2 * 400, function () {
          var el = PP.app.querySelectorAll('.stars .star')[i2];
          if (el) el.classList.add('on');
          PP.snd('bar', 84);                                           // 별: 높은 집 막대를 한 번씩
        });
      })(i);
    }
  }

  PP.startStage = startStage;
  PP.game = function () { return { G: G, V: V }; };
  /* 자동 점검용: 지금 문제와 정답 */
  PP.dbg = function () {
    if (!V) return { screen: S.screen, stars: G ? G.stars : null, results: G ? G.results.slice() : null, retry: G ? G.retryQ.slice() : null };
    return { screen: S.screen, mid: G.mid, i: G.i, n: G.n, phase: G.phase, type: V.q.type, state: V.state, tries: V.tries, q: V.q,
      answer: E.correctAnswer(V.q), space: E.answerSpace(V.q), playing: V.echo ? V.echo.playing : false, fx: PP.fxOn(), text: V.text ? V.text.s : '', judged: V.judged };
  };
})();
