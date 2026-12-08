/* 펜타 판다 시안 — 엔진. 규칙 모형(model.py, 설계서 6·7장)을 자바스크립트로 옮긴 것.
   브라우저(window.PPE)와 Node(require)에서 함께 쓴다. 화면 코드는 들어 있지 않다. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PPE = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var BASE_SEED = 20261204;
  var mod = function (a, n) { return ((a % n) + n) % n; };
  var numSort = function (a) { return a.slice().sort(function (x, y) { return x - y; }); };

  // ---------- 난수 (R-41) ----------
  function mulberry32(a) {
    var s = a >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function Rng(seed) {
    var r = mulberry32(seed);
    return {
      rnd: r,
      int: function (n) { return Math.floor(r() * n); },
      pick: function (lst) { return lst[Math.floor(r() * lst.length)]; },
      wpick: function (items, weights) {
        var sum = 0, i;
        for (i = 0; i < weights.length; i++) sum += weights[i];
        var x = r() * sum, acc = 0;
        for (i = 0; i < items.length; i++) { acc += weights[i]; if (x < acc) return items[i]; }
        return items[items.length - 1];
      },
      shuffle: function (lst) {
        var a = lst.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(r() * (i + 1));
          var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
      }
    };
  }
  function missionSeed(order, attempt, base) {
    return ((base === undefined ? BASE_SEED : base) + 1009 * order + 7919 * attempt) >>> 0;
  }

  // ---------- 음과 철자 (R-01~R-09) ----------
  var LET = 'CDEFGAB';
  var NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var BLACK = { 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 };
  var WHITE_NAME = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
  var BLACK_NAME = { 1: ['C#', 'Db'], 3: ['D#', 'Eb'], 6: ['F#', 'Gb'], 8: ['G#', 'Ab'], 10: ['A#', 'Bb'] };
  var MAJ_NAME = { 0: 'C', 7: 'G', 2: 'D', 9: 'A', 4: 'E', 11: 'B', 6: 'F#', 1: 'Db', 8: 'Ab', 3: 'Eb', 10: 'Bb', 5: 'F' };
  var MIN_NAME = { 9: 'A', 4: 'E', 11: 'B', 6: 'F#', 1: 'C#', 8: 'G#', 3: 'D#', 10: 'Bb', 5: 'F', 0: 'C', 7: 'G', 2: 'D' };
  var MAJ_ORDER = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
  var MIN_ORDER = ['A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'Bb', 'F', 'C', 'G', 'D'];
  var CELLS = { M: [0, 2, 4, 7, 9], m: [0, 3, 5, 7, 10], b: [0, 3, 5, 6, 7, 10] };
  var SEVEN = { M: [0, 2, 4, 5, 7, 9, 11], m: [0, 2, 3, 5, 7, 8, 10], b: [0, 2, 3, 5, 7, 8, 10] };
  var IVS = {
    M: [[0, 0], [1, 2], [2, 4], [4, 7], [5, 9]],
    m: [[0, 0], [2, 3], [3, 5], [4, 7], [6, 10]],
    b: [[0, 0], [2, 3], [3, 5], [4, 6], [4, 7], [6, 10]]
  };
  var SEVEN_IVS = {
    M: [[0, 0], [1, 2], [2, 4], [3, 5], [4, 7], [5, 9], [6, 11]],
    m: [[0, 0], [1, 2], [2, 3], [3, 5], [4, 7], [5, 8], [6, 10]]
  };
  var KIND_KO = { M: '메이저 펜타토닉', m: '마이너 펜타토닉', b: '블루스 스케일' };
  var DEG = {
    M: { 0: '1음', 2: '2음', 4: '3음', 7: '5음', 9: '6음' },
    m: { 0: '1음', 3: '♭3음', 5: '4음', 7: '5음', 10: '♭7음' },
    b: { 0: '1음', 3: '♭3음', 5: '4음', 6: '♭5음', 7: '5음', 10: '♭7음' }
  };
  var SOL = {
    M: { 0: '도', 2: '레', 4: '미', 7: '솔', 9: '라' },
    m: { 0: '라', 3: '도', 5: '레', 7: '미', 10: '솔' }
  };

  function parse(n) {
    var rest = n.slice(1), a = 0;
    for (var i = 0; i < rest.length; i++) { if (rest[i] === '#') a++; else if (rest[i] === 'b') a--; }
    return [n[0], a];
  }
  function pc(n) { var p = parse(n); return mod(NAT[p[0]] + p[1], 12); }
  function nm(letter, target) {
    var d = mod(target - NAT[letter], 12);
    if (d > 6) d -= 12;
    return letter + (d > 0 ? new Array(d + 1).join('#') : new Array(-d + 1).join('b'));
  }
  function byIv(rootName, ivs) {
    var i = LET.indexOf(rootName[0]), p = pc(rootName);
    return ivs.map(function (iv) { return nm(LET[(i + iv[0]) % 7], mod(p + iv[1], 12)); });
  }
  function sid(r, k) { return r + ':' + k; }
  function rootOf(s) { return s.split(':')[0]; }
  function kindOf(s) { return s.split(':')[1]; }
  function spell(s) {
    return byIv(rootOf(s), IVS[kindOf(s)]).map(function (x) { return x === 'Fb' ? 'E' : x === 'Cb' ? 'B' : x; });
  }
  function pretty(n) { return n.replace(/#/g, '♯').replace(/b/g, '♭'); }
  function scaleName(s) { return pretty(rootOf(s)) + ' ' + KIND_KO[kindOf(s)]; }
  function neutral(p) {
    p = mod(p, 12);
    if (WHITE_NAME[p] !== undefined) return WHITE_NAME[p];
    return pretty(BLACK_NAME[p][0]) + '/' + pretty(BLACK_NAME[p][1]);
  }
  function barName(s, cell) {
    var k = kindOf(s);
    cell = mod(cell, 12);
    var i = CELLS[k].indexOf(cell);
    if (i >= 0) return pretty(spell(s)[i]);
    var base = k === 'b' ? 'm' : k;
    i = SEVEN[base].indexOf(cell);
    if (i >= 0) return pretty(byIv(rootOf(s), SEVEN_IVS[base])[i]);
    return neutral(pc(rootOf(s)) + cell);
  }
  function allOf(order, k) { return order.map(function (r) { return sid(r, k); }); }
  var ALL_M = allOf(MAJ_ORDER, 'M'), ALL_m = allOf(MIN_ORDER, 'm'), ALL_b = allOf(MIN_ORDER, 'b');
  var W3M = ['C:M', 'G:M', 'F:M'], B12M = ['D:M', 'Bb:M', 'A:M', 'Eb:M'], B34M = ['E:M', 'Ab:M', 'B:M', 'Db:M'], B5M = ['F#:M'];
  var W3m = ['A:m', 'E:m', 'D:m'], B12m = ['B:m', 'G:m', 'F#:m', 'C:m'], B34m = ['C#:m', 'F:m', 'G#:m', 'Bb:m'], B5m = ['D#:m'];
  var BT1 = ['A:b', 'E:b', 'D:b'], BT2 = ['G:b', 'C:b', 'B:b'], BT3 = ['F#:b', 'C#:b', 'G#:b', 'D#:b', 'Bb:b', 'F:b'];

  function relative(s) {
    var r = rootOf(s);
    if (kindOf(s) === 'M') return sid(MIN_NAME[mod(pc(r) - 3, 12)], 'm');
    return sid(MAJ_NAME[mod(pc(r) + 3, 12)], 'M');
  }
  function parallel(s) {
    var r = rootOf(s);
    return kindOf(s) === 'M' ? sid(MIN_NAME[pc(r)], 'm') : sid(MAJ_NAME[pc(r)], 'M');
  }
  function pcs(s) {
    var p = pc(rootOf(s));
    return CELLS[kindOf(s)].map(function (c) { return mod(p + c, 12); });
  }

  // ---------- 창 (R-10~R-13) ----------
  function baseMidi(basePc) { return 68 + mod(basePc - 8, 12); }
  var FOREST = { A1: 6, A2: 5, B1: 11, B2: 10 };
  var FOREST_KEYS = ['A1', 'A2', 'B1', 'B2'];
  function forestBase(doPc, variant) { return baseMidi(mod(doPc + FOREST[variant], 12)); }
  function forestCells(variant) {
    var off = FOREST[variant];
    return { '도': mod(0 - off, 12), '레': mod(2 - off, 12), '미': mod(4 - off, 12), '솔': mod(7 - off, 12), '라': mod(9 - off, 12) };
  }
  function fcValues(fc) { return numSort([fc['도'], fc['레'], fc['미'], fc['솔'], fc['라']]); }

  // ---------- 문제 만들기 (R-40~R-49) ----------
  function without(a, b) { return a.filter(function (c) { return b.indexOf(c) < 0; }); }
  function qRemove(s) {
    var k = kindOf(s);
    var locked = k === 'M' ? [0, 4, 7, 12] : [0, 3, 7, 12];
    return { type: 'Q-01', scale: s, stand: SEVEN[k].concat([12]), locked: locked, free: without(SEVEN[k], locked),
      answer: numSort(without(SEVEN[k], CELLS[k])), key: ['Q-01', s] };
  }
  function qBuild(s) {
    var k = kindOf(s);
    return { type: k === 'b' ? 'Q-13' : 'Q-02', scale: s, stand: [0, 12], need: CELLS[k].length - 1,
      answer: numSort(CELLS[k].slice(1)), key: ['build', s] };
  }
  function outsiders(s) {
    var out = [], cells = CELLS[kindOf(s)];
    for (var c = 1; c < 12; c++) if (cells.indexOf(c) < 0) out.push(c);
    return out;
  }
  function dropped(s) {
    var k = kindOf(s) === 'b' ? 'm' : kindOf(s);
    return without(SEVEN[k], CELLS[kindOf(s)]);
  }
  function qExtra(s, mode, rng, avoid) {
    var pool = mode === 'dia' ? dropped(s) : outsiders(s);
    var pool2 = without(pool, avoid || []);
    if (!pool2.length) pool2 = pool;
    var o = rng.pick(pool2), cells = CELLS[kindOf(s)];
    return { type: 'Q-03a', scale: s, stand: numSort(cells.concat([o, 12])), answer: o,
      choices: numSort(cells.slice(1).concat([o])), key: ['Q-03a', s, o] };
  }
  function shiftVariants(s) {
    var cells = CELLS[kindOf(s)], out = [];
    cells.slice(1).forEach(function (m) {
      [-1, 1].forEach(function (d) {
        var t = m + d;
        if (t >= 1 && t <= 11 && cells.indexOf(t) < 0) {
          var rest = cells.filter(function (c) { return c !== m; }).concat([12]);
          var adj = rest.some(function (c) { return Math.abs(t - c) === 1; });
          out.push([m, t, adj]);
        }
      });
    });
    return out;
  }
  function qShift(s, mode, rng) {
    var vs = shiftVariants(s);
    if (mode === 'adj') vs = vs.filter(function (v) { return v[2]; });
    var v = rng.pick(vs), m = v[0], t = v[1], cells = CELLS[kindOf(s)];
    var stand = numSort(cells.filter(function (c) { return c !== m; }).concat([t, 12]));
    return { type: 'Q-03b', scale: s, stand: stand, answer: t, home_cell: m,
      choices: stand.filter(function (c) { return c !== 0 && c !== 12; }), key: ['Q-03b', s, m, t] };
  }
  function qNameFlag(s, mode, rng) {
    var r = rootOf(s), opts;
    if (mode === 'blues') {
      var rm = MIN_NAME[pc(r)];
      opts = [sid(rm, 'b'), sid(rm, 'm'), sid(MAJ_NAME[pc(r)], 'M'), relative(sid(rm, 'm'))];
    } else opts = [s, parallel(s), relative(s)];
    opts = rng.shuffle(opts);
    return { type: 'Q-04a', scale: s, stand: CELLS[kindOf(s)].concat([12]), options: opts, answer: s, key: ['Q-04a', s] };
  }
  function qTwoNames(sM, rng) {
    var v = rng.pick(FOREST_KEYS), rel = relative(sM);
    var opts = rng.shuffle([sM, rel, parallel(sM), parallel(rel)]);
    return { type: 'Q-04b', set: sM, variant: v, stand: fcValues(forestCells(v)), options: opts,
      answer: [sM, rel].sort(), key: ['Q-04b', sM] };
  }
  function qFindHome(sM, ask, rng) {
    var v = rng.pick(FOREST_KEYS), fc = forestCells(v);
    return { type: 'Q-05', set: sM, ask: ask, variant: v, stand: fcValues(fc), answer: ask === 'M' ? fc['도'] : fc['라'],
      choices: fcValues(fc), key: ['Q-05', sM, ask] };
  }
  function qRelative(s, rng) {
    var p = pc(rootOf(s)), ans = relative(s), wrong;
    if (kindOf(s) === 'M') wrong = [parallel(s), sid(MIN_NAME[mod(p + 4, 12)], 'm'), sid(MIN_NAME[mod(p + 3, 12)], 'm')];
    else wrong = [parallel(s), sid(MAJ_NAME[mod(p + 7, 12)], 'M'), sid(MAJ_NAME[mod(p - 3, 12)], 'M')];
    var opts = rng.shuffle([ans].concat(wrong));
    return { type: 'Q-06', scale: s, options: opts, answer: ans, same_home: wrong[0], key: ['Q-06', s] };
  }
  var REL_KINDS = ['rel', 'par', 'oth4', 'oth2'];
  function qPair(sM, relKind) {
    var p = pc(rootOf(sM));
    var other = { rel: relative(sM), par: parallel(sM), oth4: sid(MIN_NAME[mod(p + 4, 12)], 'm'), oth2: sid(MIN_NAME[mod(p + 2, 12)], 'm') }[relKind];
    var ans = { rel: 0, par: 1, oth4: 2, oth2: 2 }[relKind];
    return { type: 'Q-07', pair: [sM, other], options: ['L-22', 'L-23', 'L-24'], answer: ans, key: ['Q-07', sM, relKind] };
  }
  function melody(cells, length, must, rng) {
    cells = numSort(cells);
    var seq, notes, i, k;
    for (var tries = 0; tries < 50; tries++) {
      i = rng.int(cells.length);
      seq = [i];
      var rep = false;
      while (seq.length < length) {
        var cand = [], w = [], last = seq[seq.length - 1];
        var moves = [[-1, 3], [1, 3], [-2, 1], [2, 1], [0, rep ? 0 : 1]];
        for (k = 0; k < moves.length; k++) {
          var j = last + moves[k][0];
          if (j >= 0 && j < cells.length && moves[k][1] > 0) { cand.push(j); w.push(moves[k][1]); }
        }
        var nx = rng.wpick(cand, w);
        rep = nx === last;
        seq.push(nx);
      }
      notes = seq.map(function (x) { return cells[x]; });
      var distinct = notes.filter(function (x, idx) { return notes.indexOf(x) === idx; }).length;
      if (distinct >= 2 && must.every(function (m) { return notes.indexOf(m) >= 0; })) return notes;
    }
    notes = [];
    for (i = 0; i < length; i++) notes.push(cells[i % cells.length]);
    for (k = 0; k < must.length; k++) notes[k] = must[k];
    return notes;
  }
  function qEcho(s, cells, length, must, rng) {
    return { type: 'Q-09', scale: s, cells: numSort(cells), answer: melody(cells, length, must, rng),
      key: ['Q-09', s, numSort(cells), length] };
  }
  function qHiddenChord(sM, quality, rng) {
    var v = rng.pick(quality === 'M' ? ['B1', 'B2'] : ['A1', 'A2']), fc = forestCells(v);
    var ans = numSort(quality === 'M' ? [fc['도'], fc['미'], fc['솔']] : [fc['라'], fc['도'], fc['미']]);
    var rootName = quality === 'M' ? rootOf(sM) : rootOf(relative(sM)) + 'm';
    return { type: 'Q-10', set: sM, quality: quality, variant: v, stand: fcValues(fc), answer: ans, chord: pretty(rootName),
      key: ['Q-10', sM, quality] };
  }
  function chordTones(rootPc, quality) { return [mod(rootPc, 12), mod(rootPc + (quality === 'M' ? 4 : 3), 12), mod(rootPc + 7, 12)]; }
  function chordSymbol(rootPc, quality) {
    return quality === 'M' ? pretty(MAJ_NAME[mod(rootPc, 12)]) : pretty(MIN_NAME[mod(rootPc, 12)]) + 'm';
  }
  function chordScale(rootPc, quality) {
    return quality === 'M' ? sid(MAJ_NAME[mod(rootPc, 12)], 'M') : sid(MIN_NAME[mod(rootPc, 12)], 'm');
  }
  function chordSpell(rootPc, quality) {
    var r = (quality === 'M' ? MAJ_NAME : MIN_NAME)[mod(rootPc, 12)];
    return byIv(r, [[0, 0], [2, quality === 'M' ? 4 : 3], [4, 7]]).map(pretty);
  }
  function missingTone(option, rootPc, quality) {
    var tones = chordTones(rootPc, quality), names = ['근음', '3음', '5음'], have = pcs(option);
    for (var i = 0; i < 3; i++) if (have.indexOf(tones[i]) < 0) return [names[i], tones[i]];
    return null;
  }
  function qChordFit(rootPc, quality, rng, progression) {
    var ans = chordScale(rootPc, quality), par = parallel(ans), wrong;
    if (progression) {
      var others = progression.filter(function (x) { return !(mod(x[0], 12) === mod(rootPc, 12) && x[1] === quality); })
        .map(function (x) { return chordScale(x[0], x[1]); });
      wrong = [par].concat(others.slice(0, 2));
    } else wrong = [par, chordScale(rootPc + 7, quality), chordScale(rootPc + 5, quality)];
    var opts = rng.shuffle([ans].concat(wrong));
    return { type: 'Q-11', chord: chordSymbol(rootPc, quality), root: mod(rootPc, 12), quality: quality, options: opts, answer: ans,
      progression: progression ? progression.map(function (x) { return chordSymbol(x[0], x[1]); }) : null,
      key: ['Q-11', mod(rootPc, 12), quality, !!progression] };
  }
  function qBlue(s) {
    return { type: 'Q-12', scale: s, stand: CELLS.m.concat([12]), choices: [1, 2, 4, 6, 8, 9, 11], answer: 6, key: ['Q-12', s] };
  }
  function qInout(s, inside, rng, avoid) {
    var k = kindOf(s), cell;
    avoid = avoid || [];
    if (inside) {
      var pool = without(CELLS[k].slice(1), avoid);
      if (!pool.length) pool = CELLS[k].slice(1);
      cell = rng.pick(pool);
    } else {
      var outs = without(outsiders(s), avoid);
      if (!outs.length) outs = outsiders(s);
      var dr = dropped(s);
      cell = rng.wpick(outs, outs.map(function (c) { return dr.indexOf(c) >= 0 ? 3 : 1; }));
    }
    return { type: 'Q-14', scale: s, cell: cell, options: ['L-20', 'L-21'], answer: inside ? 0 : 1, key: ['Q-14', s, cell] };
  }
  function qPoint(s, naming, rng, avoid) {
    var k = kindOf(s);
    var pool = without(CELLS[k], avoid || []);
    if (!pool.length) pool = CELLS[k];
    var cell = rng.pick(pool);
    return { type: 'Q-15', scale: s, naming: naming, what: naming === 'sol' ? SOL[k][cell] : DEG[k][cell],
      stand: CELLS[k].concat([12]), answer: cell === 0 ? [0, 12] : [cell], key: ['Q-15', s, naming, cell] };
  }

  // ---------- 글 자료 (texts.py에서 뽑은 것). setTexts로 넣는다 ----------
  var TX = null;
  function setTexts(d) { TX = d; }
  function qWord(wid, rng, s) {
    var st = TX.STEMS[wid], opts, ans;
    if (st.options) { opts = st.options.slice(); ans = opts[0]; }
    else {
      var r = rootOf(s), p = pc(r);
      if (wid === 'W-10') {
        var seven = byIv(r, SEVEN_IVS.M).map(pretty);
        ans = rng.pick([seven[3], seven[6]]);
        opts = [ans].concat(rng.shuffle(spell(s).map(pretty)).slice(0, 3));
      } else if (wid === 'W-11') {
        var n = CELLS.M.filter(function (c) { return BLACK[mod(p + c, 12)]; }).length;
        var cand = [n - 2, n - 1, n + 1, n + 2].filter(function (x) { return x >= 0 && x <= 5; });
        var wrong = rng.shuffle(cand).slice(0, 3);
        ans = n + '개';
        opts = [ans].concat(wrong.map(function (x) { return x + '개'; }));
      } else if (wid === 'W-30') {
        var c = chordSymbol;
        opts = [c(p, 'M') + ' · ' + c(p - 3, 'm'), c(p, 'M') + ' · ' + c(p + 5, 'M'), c(p, 'M') + ' · ' + c(p + 7, 'M'), c(p - 3, 'm') + ' · ' + c(p + 2, 'm')];
        ans = opts[0];
      } else throw new Error('stem ' + wid);
    }
    opts = rng.shuffle(opts);
    return { type: 'Q-08', stem: wid, scale: s, options: opts, answer: ans, key: ['Q-08', wid, s] };
  }

  // ---------- 판 (부록 A) ----------
  function S(kind, o) { o = o || {}; o.kind = kind; return o; }
  var range12 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var MISSIONS = [
    ['1-1', '파와 시를 냠냠', [
      S('remove', { pool: ['C:M'] }), S('word', { stems: ['W-01'] }), S('extra', { pool: ['C:M'], mode: 'dia' }),
      S('word', { stems: ['W-02', 'W-03'] }), S('inout2', { pool: ['C:M'] }), S('inout2b')]],
    ['1-2', '다섯 막대 세우기', [
      S('build', { pool: ['C:M'] }), S('point', { pool: ['C:M'], naming: 'sol' }), S('word', { stems: ['W-04', 'W-05', 'W-06'] }),
      S('shift', { pool: ['C:M'], mode: 'any' }), S('point', { pool: ['C:M'], naming: 'num' }), S('inout', { pool: ['C:M'] })]],
    ['1-3', '메아리 숲', [
      S('echo', { pool: ['C:M'], cells: [4, 7], length: 3, must: [] }),
      S('echo', { pool: ['C:M'], cells: [4, 7, 9], length: 3, must: [9] }),
      S('echo', { pool: ['C:M'], cells: [0, 4, 7, 9], length: 4, must: [0] }),
      S('echo', { pool: ['C:M'], cells: [0, 2, 4, 7, 9], length: 4, must: [2] }),
      S('echo', { pool: ['C:M'], cells: [0, 2, 4, 7, 9, 12], length: 4, must: [12] }),
      S('echo', { pool: ['C:M'], cells: [0, 2, 4, 7, 9, 12], length: 5, must: [] })]],
    ['2-1', '흰 막대 세 조', [
      S('build', { pool: ['F:M', 'G:M'], fresh: true }), S('build', { pool: ['F:M', 'G:M'], fresh: true }),
      S('word', { stems: ['W-10'], pool: ['F:M', 'G:M'] }), S('extra', { pool: ['F:M', 'G:M'], mode: 'dia' }),
      S('inout', { pool: W3M }), S('echo', { pool: ['F:M', 'G:M'], cells: 'all', length: 4, must: [] })]],
    ['2-2', '검은 막대의 비밀', [
      S('build', { pool: B5M }), S('build', { pool: ['D:M', 'Bb:M'] }), S('build', { pool: ['A:M', 'Eb:M'] }),
      S('word', { stems: ['W-11', 'W-12', 'W-14'], pool: B12M }), S('shift', { pool: B12M, mode: 'any', fresh: true }),
      S('echo', { pool: B5M, cells: 'all', length: 4, must: [] })]],
    ['2-3', '열두 조 한 바퀴', [
      S('build', { pool: ['E:M', 'Ab:M'] }), S('build', { pool: ['B:M', 'Db:M'] }), S('build', { pool: ALL_M, fresh: true }),
      S('shift', { pool: ALL_M, mode: 'any', fresh: true }), S('word', { stems: ['W-10', 'W-11', 'W-13'], pool: B12M.concat(B34M) }),
      S('inout', { pool: ALL_M, fresh: true }), S('extra', { pool: ALL_M, mode: 'any', fresh: true }),
      S('echo', { pool: ALL_M, cells: 'all', length: 5, must: [], fresh: true })]],
    ['3-1', '라에서 시작', [
      S('remove', { pool: ['A:m'] }), S('build', { pool: ['A:m'] }), S('word', { stems: ['W-20', 'W-21', 'W-22'] }),
      S('build', { pool: ['E:m', 'D:m'] }), S('extra', { pool: W3m, mode: 'dia' }),
      S('echo', { pool: ['A:m'], cells: 'all', length: 4, must: [] })]],
    ['3-2', '집 찾기', [
      S('home', { pool: W3M, ask: 'M' }), S('home', { pool: W3M.concat(B12M), ask: 'm', fresh: true }),
      S('rel', { pool: W3M }), S('rel', { pool: W3m.concat(B12m) }), S('two', { pool: W3M.concat(B12M), fresh: true }),
      S('pair', { pool: W3M.concat(B12M) })]],
    ['3-3', '열두 짝', [
      S('build', { pool: B12m }), S('build', { pool: B34m.concat(B5m) }), S('home', { pool: ALL_M, ask: 'any' }),
      S('rel', { pool: ALL_M }), S('rel', { pool: ALL_m }), S('pair', { pool: ALL_M }),
      S('nameflag', { pool: ALL_M.concat(ALL_m), mode: 'pent' }), S('echo', { pool: ALL_m, cells: 'all', length: 5, must: [] })]],
    ['4-1', '숨은 화음', [
      S('hidden', { pool: ['C:M'], quality: 'M' }), S('hidden', { pool: W3M, quality: 'm' }),
      S('word', { stems: ['W-30', 'W-31'], pool: W3M }), S('hidden', { pool: B12M, quality: 'any' }),
      S('hidden', { pool: B12M.concat(B34M), quality: 'any', fresh: true }),
      S('echo', { pool: W3M, cells: [0, 4, 7, 12], length: 4, must: [] })]],
    ['4-2', '꼭 맞는 다섯 음', [
      S('fit', { roots: [0, 5, 7], quality: 'M' }), S('fit', { roots: [9, 4, 2], quality: 'm' }),
      S('fit', { roots: [2, 10, 9, 3], quality: 'M' }), S('fit', { roots: [11, 7, 6, 0], quality: 'm' }),
      S('word', { stems: ['W-32', 'W-33', 'W-34'] }), S('hidden', { pool: ALL_M, quality: 'any' })]],
    ['4-3', '갈아타기', [
      S('prog', { keys: [0, 7, 5, 2, 10], quality: 'M', idx: 0 }), S('prog', { idx: 1 }), S('prog', { idx: 2 }),
      S('prog', { keys: [9, 4, 2], quality: 'm', idx: 0 }), S('prog', { idx: 1 }), S('prog', { idx: 2 })]],
    ['5-1', '파란 막대 끼우기', [
      S('blue', { pool: ['A:m'] }), S('word', { stems: ['W-40', 'W-41'] }), S('blue', { pool: ['E:m', 'D:m'] }),
      S('inout', { pool: BT1 }), S('word', { stems: ['W-42', 'W-43', 'W-44'] }),
      S('echo', { pool: ['A:b'], cells: 'all', length: 4, must: [6] })]],
    ['5-2', '블루스 스케일 세우기', [
      S('build', { pool: ['A:b'] }), S('build', { pool: ['E:b', 'D:b'].concat(BT2) }), S('build', { pool: BT3 }),
      S('nameflag', { pool: BT1.concat(BT2).concat(['A:m', 'E:m', 'D:m', 'G:m', 'C:m', 'B:m']), mode: 'blues' }),
      S('shift', { pool: BT1.concat(BT2), mode: 'any' }), S('echo', { pool: BT1.concat(['G:b']), cells: 'all', length: 5, must: [6] })]],
    ['5-3', '숲속 음악회', [
      S('build', { pool: ALL_M }), S('build', { pool: ALL_m }), S('home', { pool: ALL_M, ask: 'any' }), S('rel', { pool: ALL_M.concat(ALL_m) }),
      S('hidden', { pool: ALL_M, quality: 'any' }), S('fit', { roots: range12, quality: 'any' }),
      S('build', { pool: ALL_b }), S('echo', { pool: ALL_M.concat(ALL_m).concat(ALL_b), cells: 'all', length: 6, must: [] })]]
  ];
  var MISSION_IDS = MISSIONS.map(function (m) { return m[0]; });
  var ORDER = {};
  MISSION_IDS.forEach(function (id, i) { ORDER[id] = i + 1; });
  var UNIT_NAMES = { 1: '다섯 음 만나기', 2: '틀은 그대로', 3: '같은 막대, 다른 집', 4: '화음과 다섯 음', 5: '파란 대나무' };
  function missionOf(mid) { return MISSIONS[ORDER[mid] - 1]; }

  function fillSlot(slot, rng, ctx) {
    var k = slot.kind, q, s, qual;
    function pickScale(pool) {
      if (slot.fresh) {
        var fresh = pool.filter(function (x) { return !ctx.used[x]; });
        if (fresh.length) pool = fresh;
      }
      return rng.pick(pool);
    }
    for (var tries = 0; tries < 40; tries++) {
      if (k === 'remove') q = qRemove(pickScale(slot.pool));
      else if (k === 'build') q = qBuild(pickScale(slot.pool));
      else if (k === 'extra') { s = pickScale(slot.pool); q = qExtra(s, slot.mode, rng, ctx.memo['cells|' + s]); }
      else if (k === 'shift') q = qShift(pickScale(slot.pool), slot.mode, rng);
      else if (k === 'word') {
        var wid = rng.pick(slot.stems);
        s = TX.STEMS[wid].param ? pickScale(slot.pool) : null;
        q = qWord(wid, rng, s);
      } else if (k === 'inout2') {
        s = pickScale(slot.pool);
        var first = rng.int(2) === 0;
        ctx.memo.inout2 = [s, !first];
        q = qInout(s, first, rng, ctx.memo['cells|' + s]);
      } else if (k === 'inout2b') {
        q = qInout(ctx.memo.inout2[0], ctx.memo.inout2[1], rng, ctx.memo['cells|' + ctx.memo.inout2[0]]);
      } else if (k === 'inout') {
        s = pickScale(slot.pool);
        q = qInout(s, rng.int(2) === 0, rng, ctx.memo['cells|' + s]);
      } else if (k === 'point') {
        s = pickScale(slot.pool);
        q = qPoint(s, slot.naming, rng, ctx.memo['point|' + s]);
      } else if (k === 'echo') {
        s = pickScale(slot.pool);
        q = qEcho(s, slot.cells === 'all' ? CELLS[kindOf(s)].concat([12]) : slot.cells, slot.length, slot.must, rng);
      } else if (k === 'home') {
        var ask = slot.ask !== 'any' ? slot.ask : rng.pick(['M', 'm']);
        q = qFindHome(pickScale(slot.pool), ask, rng);
      } else if (k === 'rel') q = qRelative(pickScale(slot.pool), rng);
      else if (k === 'two') q = qTwoNames(pickScale(slot.pool), rng);
      else if (k === 'pair') { s = pickScale(slot.pool); q = qPair(s, rng.pick(REL_KINDS)); }
      else if (k === 'nameflag') q = qNameFlag(pickScale(slot.pool), slot.mode, rng);
      else if (k === 'hidden') {
        qual = slot.quality !== 'any' ? slot.quality : rng.pick(['M', 'm']);
        q = qHiddenChord(pickScale(slot.pool), qual, rng);
      } else if (k === 'fit') {
        qual = slot.quality !== 'any' ? slot.quality : rng.pick(['M', 'm']);
        var roots = slot.roots.filter(function (r) { return !ctx.keys[JSON.stringify(['Q-11', mod(r, 12), qual, false])]; });
        if (!roots.length) roots = slot.roots;
        q = qChordFit(rng.pick(roots), qual, rng, null);
      } else if (k === 'prog') {
        if (slot.idx === 0) {
          var key = rng.pick(slot.keys);
          ctx.memo.prog = [[key, slot.quality], [key + 5, slot.quality], [key + 7, slot.quality]];
        }
        var pr = ctx.memo.prog[slot.idx];
        q = qChordFit(pr[0], pr[1], rng, ctx.memo.prog);
        q.key = q.key.concat([slot.idx]);
      } else if (k === 'blue') q = qBlue(pickScale(slot.pool));
      else throw new Error('slot ' + k);
      if (!ctx.keys[JSON.stringify(q.key)]) break;
    }
    ctx.keys[JSON.stringify(q.key)] = true;
    s = q.scale || q.set;
    if (s) {
      ctx.used[s] = true;
      if (q.type === 'Q-03a' || q.type === 'Q-14') {
        var c = q.type === 'Q-03a' ? q.answer : q.cell;
        ctx.memo['cells|' + s] = (ctx.memo['cells|' + s] || []).concat([c]);
      }
      if (q.type === 'Q-15') ctx.memo['point|' + s] = (ctx.memo['point|' + s] || []).concat([q.answer[0]]);
    }
    return q;
  }

  /* 문제지 (R-40, R-42). 돌려주는 값의 retry(i)는 다시 풀기 문제를 만든다(R-61: 같은 난수를 이어서 같은 슬롯으로). */
  function makeSheet(mid, attempt, base) {
    var rng = Rng(missionSeed(ORDER[mid], attempt || 0, base));
    var slots = missionOf(mid)[2];
    var ctx = { used: {}, keys: {}, memo: {} };
    var out = slots.map(function (slot, i) {
      var q = fillSlot(slot, rng, ctx);
      q.slot = mid + '#' + (i + 1);
      return q;
    });
    out.retry = function (i) {
      var q = fillSlot(slots[i], rng, ctx);
      q.slot = mid + '#' + (i + 1);
      q.retry = true;
      return q;
    };
    return out;
  }

  // ---------- 판정 (R-50~R-58) ----------
  function hasAdjacent(cells) {
    var c = numSort(cells.filter(function (x, i) { return cells.indexOf(x) === i; })), out = [];
    for (var i = 0; i + 1 < c.length; i++) if (c[i + 1] - c[i] === 1) out.push([c[i], c[i + 1]]);
    return out;
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  /* 돌려주는 값: [결과('ok'|'wrong'), 안내 번호, 표시] */
  function judge(q, ans) {
    var t = q.type;
    if (t === 'Q-01') {
      if (same(numSort(ans), q.answer)) return ['ok', 'T-12', null];
      return ['wrong', 'T-30', hasAdjacent(without(q.stand, ans))];
    }
    if (t === 'Q-02' || t === 'Q-13') {
      if (same(numSort(ans), q.answer)) return ['ok', t === 'Q-02' ? 'T-13' : 'T-22', null];
      var k = kindOf(q.scale);
      if (t === 'Q-13') {
        var all4 = CELLS.m.slice(1).every(function (c) { return ans.indexOf(c) >= 0; });
        return ['wrong', all4 ? 'T-35' : 'T-36', null];
      }
      var other = k === 'M' ? 'm' : 'M';
      if (same(numSort(ans), CELLS[other].slice(1))) return ['wrong', k === 'M' ? 'T-33' : 'T-34', null];
      var adj = hasAdjacent(ans.concat([0, 12]));
      if (adj.length) return ['wrong', 'T-31', adj];
      return ['wrong', 'T-32', null];
    }
    if (t === 'Q-03a' || t === 'Q-03b') {
      if (ans === q.answer) return ['ok', t === 'Q-03a' ? 'T-14' : 'T-15', null];
      return ['wrong', 'T-37', null];
    }
    if (t === 'Q-04a') return ans === q.answer ? ['ok', 'T-11', null] : ['wrong', 'T-40', null];
    if (t === 'Q-04b') return same(ans.slice().sort(), q.answer) ? ['ok', 'T-11', null] : ['wrong', 'T-39', null];
    if (t === 'Q-05') {
      if (ans === q.answer) return ['ok', 'T-16', null];
      return ['wrong', q.ask === 'M' ? 'T-41' : 'T-42', null];
    }
    if (t === 'Q-06') {
      if (ans === q.answer) return ['ok', 'T-17', null];
      return ['wrong', ans === q.same_home ? 'T-43' : 'T-44', null];
    }
    if (t === 'Q-07') return ans === q.answer ? ['ok', 'T-11', null] : ['wrong', 'T-45', null];
    if (t === 'Q-08') return ans === q.answer ? ['ok', 'T-11', null] : ['wrong', 'T-46', null];
    if (t === 'Q-09') {
      var n = Math.min(ans.length, q.answer.length);
      for (var i = 0; i < n; i++) if (ans[i] !== q.answer[i]) return ['wrong', 'T-47', i + 1];
      if (ans.length === q.answer.length) return ['ok', 'T-18', null];
      return ['wrong', 'T-47', ans.length + 1];
    }
    if (t === 'Q-10') {
      if (same(numSort(ans), q.answer)) return ['ok', 'T-19', null];
      var hit = ans.filter(function (c, idx) { return ans.indexOf(c) === idx && q.answer.indexOf(c) >= 0; }).length;
      if (hit === 2) return ['wrong', 'T-48', null];
      return ['wrong', q.quality === 'M' ? 'T-49' : 'T-50', null];
    }
    if (t === 'Q-11') {
      if (ans === q.answer) return ['ok', 'T-20', null];
      return ['wrong', 'T-51', missingTone(ans, q.root, q.quality)];
    }
    if (t === 'Q-12') return ans === q.answer ? ['ok', 'T-21', null] : ['wrong', 'T-52', null];
    if (t === 'Q-14') {
      if (ans === q.answer) return ['ok', 'T-11', null];
      return ['wrong', q.answer === 0 ? 'T-74' : 'T-75', null];
    }
    if (t === 'Q-15') return q.answer.indexOf(ans) >= 0 ? ['ok', 'T-11', null] : ['wrong', 'T-53', null];
    throw new Error('judge ' + t);
  }
  function attemptsAllowed(q) { return (q.options && q.options.length === 2) ? 1 : 2; }
  function combos(arr, n) {
    var out = [];
    (function rec(start, cur) {
      if (cur.length === n) { out.push(cur.slice()); return; }
      for (var i = start; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); }
    })(0, []);
    return out;
  }
  function answerSpace(q) {
    var t = q.type;
    if (t === 'Q-01') return combos(q.free, 2);
    if (t === 'Q-02' || t === 'Q-13') return combos([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], q.need);
    if (t === 'Q-03a' || t === 'Q-03b' || t === 'Q-05' || t === 'Q-12') return q.choices.slice();
    if (t === 'Q-04a' || t === 'Q-06' || t === 'Q-08' || t === 'Q-11') return q.options.slice();
    if (t === 'Q-04b') return combos(q.options, 2).map(function (c) { return c.slice().sort(); });
    if (t === 'Q-07' || t === 'Q-14') return q.options.map(function (_, i) { return i; });
    if (t === 'Q-10') return combos(q.stand, 3);
    if (t === 'Q-15') return q.stand.slice();
    if (t === 'Q-09') return null;
    throw new Error('space ' + t);
  }
  /* 정답으로 치는 답 하나 (자동 점검과 정답 공개에 쓴다) */
  function correctAnswer(q) {
    if (q.type === 'Q-15') return q.answer[0];
    return q.answer;
  }
  function stars(nQuestions, firstOk, usedHelp) {
    var st = 1;
    if (firstOk * 4 >= nQuestions * 3) { st = 2; if (firstOk === nQuestions && !usedHelp) st = 3; }
    return st;
  }

  // ---------- 문장 (R-80, 설계서 11장) ----------
  var REVEAL = { 'Q-01': 'T-60', 'Q-02': 'T-61', 'Q-13': 'T-61', 'Q-03a': 'T-62', 'Q-03b': 'T-63', 'Q-04a': 'T-64',
    'Q-04b': 'T-65', 'Q-05': 'T-66', 'Q-06': 'T-67', 'Q-07': 'T-68', 'Q-08': 'T-69', 'Q-09': 'T-70',
    'Q-10': 'T-71', 'Q-11': 'T-72', 'Q-12': 'T-73', 'Q-15': 'T-76' };
  function fill(t, v) { return t.replace(/\{(\w+)\}/g, function (_, k) { return v[k]; }); }
  function qBase(q) {
    if (q.set) return forestBase(pc(rootOf(q.set)), q.variant);
    if (q.type === 'Q-11') return baseMidi(q.root);
    if (q.scale) return baseMidi(pc(rootOf(q.scale)));
    return null;
  }
  function render(code, q, mark) {
    var t = TX.T[code][1], v = {}, s = q ? q.scale : null;
    if (code === 'T-47') v.n = mark;
    if (code === 'T-51') { v.deg = mark[0]; v.bar = chordSpell(q.root, q.quality)[['근음', '3음', '5음'].indexOf(mark[0])]; }
    if (code === 'T-14' || code === 'T-62' || code === 'T-63') v.bar = barName(s, q.answer);
    if (code === 'T-15') v.dir = q.home_cell < q.answer ? '왼쪽' : '오른쪽';
    if (code === 'T-16' || code === 'T-66') v.bar = neutral(qBase(q) + q.answer);
    if (code === 'T-19' || code === 'T-71') v.chord = q.chord;
    if (code === 'T-60') { v.a = barName(s, q.answer[0]); v.b = barName(s, q.answer[1]); }
    if (code === 'T-64' || code === 'T-67' || code === 'T-72') v.name = scaleName(q.answer);
    if (code === 'T-65') { v.name = scaleName(q.answer[0]); v.name2 = scaleName(q.answer[1]); }
    if (code === 'T-68') v.rel = TX.REL_TEXT[q.answer];
    if (code === 'T-69') v.opt = q.answer;
    if (code === 'T-74' || code === 'T-75') { v.bar = barName(s, q.cell); v.deg = DEG[kindOf(s)][q.cell] || ''; }
    if (code === 'T-76') v.what = q.naming === 'num' ? q.what : "'" + q.what + "'";
    if (code === 'T-02' || code === 'T-83') { v.n = mark[0]; v.k = mark[1]; }
    return fill(t, v);
  }
  /* 주문 문장. 음계 이름과 화음 기호는 \u0001 … \u0002 로 싸서 돌려준다(화면이 굵은 숲 색으로 바꾼다). */
  function orderText(q, soundOff) {
    var B = function (x) { return '\u0001' + x + '\u0002'; };
    var O = function (code, v) { return fill(TX.ORDERS[code][1], v || {}); };
    switch (q.type) {
      case 'Q-01': return O('O-01', { name: B(scaleName(q.scale)) });
      case 'Q-02': return O('O-02', { name: B(scaleName(q.scale)) });
      case 'Q-13': return O('O-15', { name: B(scaleName(q.scale)) });
      case 'Q-03a': return O('O-03', { name: B(scaleName(q.scale)) });
      case 'Q-03b': return O('O-04', { name: B(scaleName(q.scale)) });
      case 'Q-04a': return O('O-05');
      case 'Q-04b': return O('O-06');
      case 'Q-05': return O('O-07', { kind: B(KIND_KO[q.ask]) });
      case 'Q-06': return O('O-08', { name: B(scaleName(q.scale)), kind: KIND_KO[kindOf(q.scale) === 'M' ? 'm' : 'M'] });
      case 'Q-07': return O('O-09', { name: B(scaleName(q.pair[0])), name2: B(scaleName(q.pair[1])) });
      case 'Q-08': { var st = TX.STEMS[q.stem]; return st.param ? fill(st.text, { name: B(scaleName(q.scale)) }) : st.text; }
      case 'Q-09': return soundOff ? TX.T['T-87'][1] : O('O-11');
      case 'Q-10': return O('O-12', { quality: q.quality === 'M' ? '메이저' : '마이너' });
      case 'Q-11': return O('O-13', { chord: B(q.chord) });
      case 'Q-12': return O('O-14', { name: B(scaleName(q.scale)) });
      case 'Q-14': return O('O-16', { name: B(scaleName(q.scale)) });
      case 'Q-15': return O('O-17', { name: B(scaleName(q.scale)), what: q.naming === 'num' ? q.what : "'" + q.what + "'" });
    }
    throw new Error('order ' + q.type);
  }
  function plain(s) { return s.replace(/[\u0001\u0002]/g, ''); }
  /* 보기 단추의 글 */
  function optionLabel(q, i) {
    var o = q.options[i];
    if (q.type === 'Q-07' || q.type === 'Q-14') return TX.L[o];
    if (q.type === 'Q-08') return o;
    return scaleName(o);
  }

  return {
    BASE_SEED: BASE_SEED, mulberry32: mulberry32, Rng: Rng, missionSeed: missionSeed, mod: mod,
    NAT: NAT, BLACK: BLACK, CELLS: CELLS, SEVEN: SEVEN, DEG: DEG, SOL: SOL, KIND_KO: KIND_KO,
    MAJ_NAME: MAJ_NAME, MIN_NAME: MIN_NAME, MAJ_ORDER: MAJ_ORDER, MIN_ORDER: MIN_ORDER, ALL_M: ALL_M, ALL_m: ALL_m, ALL_b: ALL_b,
    pc: pc, sid: sid, rootOf: rootOf, kindOf: kindOf, spell: spell, pretty: pretty, scaleName: scaleName, neutral: neutral, barName: barName,
    relative: relative, parallel: parallel, pcs: pcs, baseMidi: baseMidi, FOREST: FOREST, forestBase: forestBase, forestCells: forestCells,
    chordTones: chordTones, chordSymbol: chordSymbol, chordScale: chordScale, chordSpell: chordSpell, shiftVariants: shiftVariants,
    MISSIONS: MISSIONS, MISSION_IDS: MISSION_IDS, ORDER: ORDER, UNIT_NAMES: UNIT_NAMES, missionOf: missionOf,
    setTexts: setTexts, makeSheet: makeSheet, judge: judge, attemptsAllowed: attemptsAllowed, answerSpace: answerSpace,
    correctAnswer: correctAnswer, stars: stars, hasAdjacent: hasAdjacent, REVEAL: REVEAL, qBase: qBase, render: render,
    orderText: orderText, plain: plain, optionLabel: optionLabel, melody: melody
  };
});
