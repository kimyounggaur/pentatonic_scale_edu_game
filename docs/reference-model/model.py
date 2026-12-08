#!/usr/bin/env python3
"""펜타 판다 — 규칙 모형 (상세 설계서 v1.0의 6·7장을 계산으로 옮긴 것). 순수 파이썬."""
from itertools import combinations

M32 = 0xFFFFFFFF
BASE_SEED = 20261204


# ---------- 난수 (R-70) ----------
def mulberry32(a):
    state = [a & M32]

    def imul(x, y):
        return (x * y) & M32

    def rnd():
        state[0] = (state[0] + 0x6D2B79F5) & M32
        a = state[0]
        t = imul(a ^ (a >> 15), a | 1)
        t = ((t + imul(t ^ (t >> 7), t | 61)) & M32) ^ t
        return ((t ^ (t >> 14)) & M32) / 4294967296
    return rnd


class Rng:
    def __init__(self, seed):
        self.rnd = mulberry32(seed)

    def int(self, n):
        return int(self.rnd() * n)

    def pick(self, lst):
        return lst[self.int(len(lst))]

    def wpick(self, items, weights):
        r = self.rnd() * sum(weights)
        acc = 0
        for it, w in zip(items, weights):
            acc += w
            if r < acc:
                return it
        return items[-1]

    def shuffle(self, lst):
        lst = list(lst)
        for i in range(len(lst) - 1, 0, -1):
            j = self.int(i + 1)
            lst[i], lst[j] = lst[j], lst[i]
        return lst


def mission_seed(order, attempt, base=BASE_SEED):
    return (base + 1009 * order + 7919 * attempt) & M32


# ---------- 음과 철자 ----------
LET = "CDEFGAB"
NAT = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
BLACK = {1, 3, 6, 8, 10}
WHITE_NAME = {0: "C", 2: "D", 4: "E", 5: "F", 7: "G", 9: "A", 11: "B"}
BLACK_NAME = {1: ("C#", "Db"), 3: ("D#", "Eb"), 6: ("F#", "Gb"), 8: ("G#", "Ab"), 10: ("A#", "Bb")}
MAJ_NAME = {0: "C", 7: "G", 2: "D", 9: "A", 4: "E", 11: "B", 6: "F#", 1: "Db", 8: "Ab", 3: "Eb", 10: "Bb", 5: "F"}
MIN_NAME = {9: "A", 4: "E", 11: "B", 6: "F#", 1: "C#", 8: "G#", 3: "D#", 10: "Bb", 5: "F", 0: "C", 7: "G", 2: "D"}
MAJ_ORDER = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"]
MIN_ORDER = ["A", "E", "B", "F#", "C#", "G#", "D#", "Bb", "F", "C", "G", "D"]
CELLS = {"M": [0, 2, 4, 7, 9], "m": [0, 3, 5, 7, 10], "b": [0, 3, 5, 6, 7, 10]}
SEVEN = {"M": [0, 2, 4, 5, 7, 9, 11], "m": [0, 2, 3, 5, 7, 8, 10], "b": [0, 2, 3, 5, 7, 8, 10]}
IVS = {"M": [(0, 0), (1, 2), (2, 4), (4, 7), (5, 9)],
       "m": [(0, 0), (2, 3), (3, 5), (4, 7), (6, 10)],
       "b": [(0, 0), (2, 3), (3, 5), (4, 6), (4, 7), (6, 10)]}
SEVEN_IVS = {"M": [(0, 0), (1, 2), (2, 4), (3, 5), (4, 7), (5, 9), (6, 11)],
             "m": [(0, 0), (1, 2), (2, 3), (3, 5), (4, 7), (5, 8), (6, 10)]}
KIND_KO = {"M": "메이저 펜타토닉", "m": "마이너 펜타토닉", "b": "블루스 스케일"}
DEG = {"M": {0: "1음", 2: "2음", 4: "3음", 7: "5음", 9: "6음"},
       "m": {0: "1음", 3: "♭3음", 5: "4음", 7: "5음", 10: "♭7음"},
       "b": {0: "1음", 3: "♭3음", 5: "4음", 6: "♭5음", 7: "5음", 10: "♭7음"}}
SOL = {"M": {0: "도", 2: "레", 4: "미", 7: "솔", 9: "라"},
       "m": {0: "라", 3: "도", 5: "레", 7: "미", 10: "솔"}}


def parse(n):
    return n[0], n[1:].count("#") - n[1:].count("b")


def pc(n):
    l, a = parse(n)
    return (NAT[l] + a) % 12


def nm(letter, target):
    d = (target - NAT[letter]) % 12
    if d > 6:
        d -= 12
    return letter + ("#" * d if d > 0 else "b" * (-d))


def by_iv(root, ivs):
    l, _ = parse(root)
    i = LET.index(l)
    p = pc(root)
    return [nm(LET[(i + ls) % 7], (p + st) % 12) for ls, st in ivs]


def sid(root, kind):
    return f"{root}:{kind}"


def root_of(s):
    return s.split(":")[0]


def kind_of(s):
    return s.split(":")[1]


def spell(s):
    """음계의 철자 (R-05). 블루 노트가 F♭·C♭이 되면 흰 막대 이름 E·B로 적는다."""
    out = by_iv(root_of(s), IVS[kind_of(s)])
    return [{"Fb": "E", "Cb": "B"}.get(x, x) for x in out]


def pretty(n):
    return n.replace("#", "♯").replace("b", "♭")


def scale_name(s):
    return f"{pretty(root_of(s))} {KIND_KO[kind_of(s)]}"


def neutral(p):
    """중립 이름표 (R-06): 흰 막대는 글자, 검은 막대는 두 이름."""
    p %= 12
    if p in WHITE_NAME:
        return WHITE_NAME[p]
    a, b = BLACK_NAME[p]
    return f"{pretty(a)}/{pretty(b)}"


def bar_name(s, cell):
    """문장에 쓰는 막대 이름 (R-07): 음계의 음은 그 철자, 일곱 음 음계의 음은 그 철자, 나머지는 중립."""
    k = kind_of(s)
    cell %= 12
    if cell in CELLS[k]:
        return pretty(spell(s)[CELLS[k].index(cell)])
    base = "m" if k == "b" else k
    if cell in SEVEN[base]:
        return pretty(by_iv(root_of(s), SEVEN_IVS[base])[SEVEN[base].index(cell)])
    return neutral(pc(root_of(s)) + cell)


ALL_M = [sid(r, "M") for r in MAJ_ORDER]
ALL_m = [sid(r, "m") for r in MIN_ORDER]
ALL_b = [sid(r, "b") for r in MIN_ORDER]
W3M = ["C:M", "G:M", "F:M"]
B12M = ["D:M", "Bb:M", "A:M", "Eb:M"]
B34M = ["E:M", "Ab:M", "B:M", "Db:M"]
B5M = ["F#:M"]
W3m = ["A:m", "E:m", "D:m"]
B12m = ["B:m", "G:m", "F#:m", "C:m"]
B34m = ["C#:m", "F:m", "G#:m", "Bb:m"]
B5m = ["D#:m"]
BT1 = ["A:b", "E:b", "D:b"]
BT2 = ["G:b", "C:b", "B:b"]
BT3 = ["F#:b", "C#:b", "G#:b", "D#:b", "Bb:b", "F:b"]


def relative(s):
    r, k = root_of(s), kind_of(s)
    if k == "M":
        return sid(MIN_NAME[(pc(r) - 3) % 12], "m")
    return sid(MAJ_NAME[(pc(r) + 3) % 12], "M")


def parallel(s):
    r, k = root_of(s), kind_of(s)
    return sid(MIN_NAME[pc(r)], "m") if k == "M" else sid(MAJ_NAME[pc(r)], "M")


def pcs(s):
    return frozenset((pc(root_of(s)) + c) % 12 for c in CELLS[kind_of(s)])


# ---------- 창 (R-10~R-13) ----------
def base_midi(base_pc):
    return 68 + ((base_pc - 8) % 12)


def home_window(s):
    return {"base": base_midi(pc(root_of(s))), "kind": "home"}


FOREST = {"A1": 6, "A2": 5, "B1": 11, "B2": 10}  # 도에서 본 창의 시작 (반음)


def forest_window(do_pc, variant):
    return {"base": base_midi((do_pc + FOREST[variant]) % 12), "kind": "forest", "variant": variant}


def forest_cells(variant):
    """숲 창에서 도·레·미·솔·라가 놓이는 자리."""
    off = FOREST[variant]
    return {name: (d - off) % 12 for name, d in (("도", 0), ("레", 2), ("미", 4), ("솔", 7), ("라", 9))}


# ---------- 문제 만들기 ----------
def q_remove(s):  # Q-01
    k = kind_of(s)
    stand = SEVEN[k] + [12]
    locked = [0, 4, 7, 12] if k == "M" else [0, 3, 7, 12]
    ans = sorted(set(SEVEN[k]) - set(CELLS[k]))
    return {"type": "Q-01", "scale": s, "stand": stand, "locked": locked,
            "free": [c for c in SEVEN[k] if c not in locked], "answer": ans, "key": ("Q-01", s)}


def q_build(s):  # Q-02, Q-13
    k = kind_of(s)
    return {"type": "Q-13" if k == "b" else "Q-02", "scale": s, "stand": [0, 12], "need": len(CELLS[k]) - 1,
            "answer": sorted(CELLS[k][1:]), "key": ("build", s)}


def outsiders(s):
    return [c for c in range(1, 12) if c not in CELLS[kind_of(s)]]


def dropped(s):
    k = "m" if kind_of(s) == "b" else kind_of(s)
    return [c for c in SEVEN[k] if c not in CELLS[kind_of(s)]]


def q_extra(s, mode, rng, avoid=()):  # Q-03a
    pool = dropped(s) if mode == "dia" else outsiders(s)
    pool2 = [c for c in pool if c not in avoid] or pool
    o = rng.pick(pool2)
    return {"type": "Q-03a", "scale": s, "stand": sorted(CELLS[kind_of(s)] + [o, 12]), "answer": o,
            "choices": sorted(CELLS[kind_of(s)][1:] + [o]), "key": ("Q-03a", s, o)}


def shift_variants(s):
    cells = CELLS[kind_of(s)]
    out = []
    for m in cells[1:]:
        for d in (-1, 1):
            t = m + d
            if 1 <= t <= 11 and t not in cells:
                rest = [c for c in cells if c != m] + [12]
                adj = any(abs(t - c) == 1 for c in rest)
                out.append((m, t, adj))
    return out


def q_shift(s, mode, rng):  # Q-03b
    vs = shift_variants(s)
    if mode == "adj":
        vs = [v for v in vs if v[2]]
    m, t, adj = rng.pick(vs)
    cells = CELLS[kind_of(s)]
    stand = sorted([c for c in cells if c != m] + [t, 12])
    return {"type": "Q-03b", "scale": s, "stand": stand, "answer": t, "home_cell": m,
            "choices": [c for c in stand if c not in (0, 12)], "key": ("Q-03b", s, m, t)}


def q_name_flag(s, mode, rng):  # Q-04a
    r = root_of(s)
    if mode == "blues":
        rm = MIN_NAME[pc(r)]
        opts = [sid(rm, "b"), sid(rm, "m"), sid(MAJ_NAME[pc(r)], "M"), relative(sid(rm, "m"))]
    else:
        opts = [s, parallel(s), relative(s)]
    opts = rng.shuffle(opts)
    return {"type": "Q-04a", "scale": s, "stand": CELLS[kind_of(s)] + [12], "options": opts,
            "answer": s, "key": ("Q-04a", s)}


def q_two_names(sM, rng):  # Q-04b
    v = rng.pick(list(FOREST))
    rel = relative(sM)
    opts = rng.shuffle([sM, rel, parallel(sM), parallel(rel)])
    fc = forest_cells(v)
    return {"type": "Q-04b", "set": sM, "variant": v, "stand": sorted(fc.values()), "options": opts,
            "answer": sorted([sM, rel]), "key": ("Q-04b", sM)}


def q_find_home(sM, ask, rng):  # Q-05
    v = rng.pick(list(FOREST))
    fc = forest_cells(v)
    ans = fc["도"] if ask == "M" else fc["라"]
    return {"type": "Q-05", "set": sM, "ask": ask, "variant": v, "stand": sorted(fc.values()), "answer": ans,
            "choices": sorted(fc.values()), "key": ("Q-05", sM, ask)}


def q_relative(s, rng):  # Q-06
    r, k = root_of(s), kind_of(s)
    p = pc(r)
    if k == "M":
        ans = relative(s)
        wrong = [parallel(s), sid(MIN_NAME[(p + 4) % 12], "m"), sid(MIN_NAME[(p + 3) % 12], "m")]
    else:
        ans = relative(s)
        wrong = [parallel(s), sid(MAJ_NAME[(p + 7) % 12], "M"), sid(MAJ_NAME[(p - 3) % 12], "M")]
    opts = rng.shuffle([ans] + wrong)
    return {"type": "Q-06", "scale": s, "options": opts, "answer": ans, "same_home": wrong[0], "key": ("Q-06", s)}


REL_KINDS = ["rel", "par", "oth4", "oth2"]


def q_pair(sM, rel_kind):  # Q-07
    p = pc(root_of(sM))
    other = {"rel": relative(sM), "par": parallel(sM),
             "oth4": sid(MIN_NAME[(p + 4) % 12], "m"), "oth2": sid(MIN_NAME[(p + 2) % 12], "m")}[rel_kind]
    ans = {"rel": 0, "par": 1, "oth4": 2, "oth2": 2}[rel_kind]
    return {"type": "Q-07", "pair": [sM, other], "options": ["L-22", "L-23", "L-24"], "answer": ans,
            "key": ("Q-07", sM, rel_kind)}


def melody(cells, length, must, rng):
    """메아리 가락 (R-45)."""
    cells = sorted(cells)
    for _ in range(50):
        i = rng.int(len(cells))
        seq = [i]
        rep = False
        while len(seq) < length:
            cand, w = [], []
            for d, wt in ((-1, 3), (1, 3), (-2, 1), (2, 1), (0, 0 if rep else 1)):
                j = seq[-1] + d
                if 0 <= j < len(cells) and wt > 0:
                    cand.append(j)
                    w.append(wt)
            j = rng.wpick(cand, w)
            rep = (j == seq[-1])
            seq.append(j)
        notes = [cells[i] for i in seq]
        if len(set(notes)) >= 2 and all(m in notes for m in must):
            return notes
    notes = [cells[i % len(cells)] for i in range(length)]  # 물러날 자리
    for k, m in enumerate(must):
        notes[k] = m
    return notes


def q_echo(s, cells, length, must, rng):  # Q-09
    return {"type": "Q-09", "scale": s, "cells": sorted(cells), "answer": melody(cells, length, must, rng),
            "key": ("Q-09", s, tuple(sorted(cells)), length)}


def q_hidden_chord(sM, quality, rng):  # Q-10
    v = rng.pick(["B1", "B2"] if quality == "M" else ["A1", "A2"])
    fc = forest_cells(v)
    ans = sorted([fc["도"], fc["미"], fc["솔"]] if quality == "M" else [fc["라"], fc["도"], fc["미"]])
    root = root_of(sM) if quality == "M" else root_of(relative(sM)) + "m"
    return {"type": "Q-10", "set": sM, "quality": quality, "variant": v, "stand": sorted(fc.values()),
            "answer": ans, "chord": pretty(root), "key": ("Q-10", sM, quality)}


def chord_tones(root_pc, quality):
    return [root_pc % 12, (root_pc + (4 if quality == "M" else 3)) % 12, (root_pc + 7) % 12]


def chord_symbol(root_pc, quality):
    return pretty(MAJ_NAME[root_pc % 12]) if quality == "M" else pretty(MIN_NAME[root_pc % 12]) + "m"


def chord_scale(root_pc, quality):
    return sid(MAJ_NAME[root_pc % 12], "M") if quality == "M" else sid(MIN_NAME[root_pc % 12], "m")


def missing_tone(option, root_pc, quality):
    tones = chord_tones(root_pc, quality)
    for name, t in zip(("근음", "3음", "5음"), tones):
        if t not in pcs(option):
            return name, t
    return None


def q_chord_fit(root_pc, quality, rng, progression=None):  # Q-11
    ans = chord_scale(root_pc, quality)
    par = parallel(ans)
    if progression:
        others = [chord_scale(r, q) for r, q in progression if (r % 12, q) != (root_pc % 12, quality)]
        wrong = [par] + others[:2]
    else:
        wrong = [par, chord_scale(root_pc + 7, quality), chord_scale(root_pc + 5, quality)]
    opts = rng.shuffle([ans] + wrong)
    return {"type": "Q-11", "chord": chord_symbol(root_pc, quality), "root": root_pc % 12, "quality": quality,
            "options": opts, "answer": ans, "progression": [chord_symbol(r, q) for r, q in progression] if progression else None,
            "key": ("Q-11", root_pc % 12, quality, bool(progression))}


def q_blue(s):  # Q-12 (s는 마이너 펜타토닉)
    return {"type": "Q-12", "scale": s, "stand": CELLS["m"] + [12], "choices": [1, 2, 4, 6, 8, 9, 11],
            "answer": 6, "key": ("Q-12", s)}


def q_inout(s, inside, rng, avoid=()):  # Q-14
    k = kind_of(s)
    if inside:
        pool = [c for c in CELLS[k][1:] if c not in avoid] or CELLS[k][1:]
        cell = rng.pick(pool)
    else:
        outs = [c for c in outsiders(s) if c not in avoid] or outsiders(s)
        cell = rng.wpick(outs, [3 if c in dropped(s) else 1 for c in outs])
    return {"type": "Q-14", "scale": s, "cell": cell, "options": ["L-20", "L-21"], "answer": 0 if inside else 1,
            "key": ("Q-14", s, cell)}


def q_point(s, naming, rng, avoid=()):  # Q-15
    k = kind_of(s)
    pool = [c for c in CELLS[k] if c not in avoid] or CELLS[k]
    cell = rng.pick(pool)
    what = SOL[k][cell] if naming == "sol" else DEG[k][cell]
    return {"type": "Q-15", "scale": s, "naming": naming, "what": what, "stand": CELLS[k] + [12],
            "answer": [0, 12] if cell == 0 else [cell], "key": ("Q-15", s, naming, cell)}


# ---------- 낱말 줄기 (부록 B). 첫 보기가 정답 ----------
def stem_options(wid, s=None):
    from texts import STEMS
    st = STEMS[wid]
    if "options" in st:
        return list(st["options"])
    r = root_of(s)
    p = pc(r)
    sp = [pretty(x) for x in spell(s)]
    if wid == "W-10":  # 없는 음
        seven = [pretty(x) for x in by_iv(r, SEVEN_IVS["M"])]
        return {"choices_correct": [seven[3], seven[6]], "members": sp}
    if wid == "W-11":  # 검은 막대 수
        n = sum(1 for c in CELLS["M"] if (p + c) % 12 in BLACK)
        return {"n": n}
    if wid == "W-30":  # 숨은 두 화음
        c = lambda rp, q: chord_symbol(rp, q)
        return [f"{c(p, 'M')} · {c(p - 3, 'm')}", f"{c(p, 'M')} · {c(p + 5, 'M')}",
                f"{c(p, 'M')} · {c(p + 7, 'M')}", f"{c(p - 3, 'm')} · {c(p + 2, 'm')}"]
    raise KeyError(wid)


def q_word(wid, rng, s=None):  # Q-08
    o = stem_options(wid, s)
    if wid == "W-10":
        ans = rng.pick(o["choices_correct"])
        wrong = rng.shuffle(o["members"])[:3]
        opts = [ans] + wrong
    elif wid == "W-11":
        n = o["n"]
        cand = [x for x in (n - 2, n - 1, n + 1, n + 2) if 0 <= x <= 5]
        wrong = rng.shuffle(cand)[:3]
        opts = [f"{n}개"] + [f"{x}개" for x in wrong]
        ans = f"{n}개"
    else:
        opts = list(o)
        ans = opts[0]
    opts = rng.shuffle(opts)
    return {"type": "Q-08", "stem": wid, "scale": s, "options": opts, "answer": ans, "key": ("Q-08", wid, s)}


# ---------- 판 (부록 A). 슬롯 = (종류, 설정) ----------
def S(kind, **kw):
    kw["kind"] = kind
    return kw


MISSIONS = [
    ("1-1", "파와 시를 냠냠", [
        S("remove", pool=["C:M"]), S("word", stems=["W-01"]), S("extra", pool=["C:M"], mode="dia"),
        S("word", stems=["W-02", "W-03"]), S("inout2", pool=["C:M"]), S("inout2b")]),
    ("1-2", "다섯 막대 세우기", [
        S("build", pool=["C:M"]), S("point", pool=["C:M"], naming="sol"), S("word", stems=["W-04", "W-05", "W-06"]),
        S("shift", pool=["C:M"], mode="any"), S("point", pool=["C:M"], naming="num"), S("inout", pool=["C:M"])]),
    ("1-3", "메아리 숲", [
        S("echo", pool=["C:M"], cells=[4, 7], length=3, must=[]),
        S("echo", pool=["C:M"], cells=[4, 7, 9], length=3, must=[9]),
        S("echo", pool=["C:M"], cells=[0, 4, 7, 9], length=4, must=[0]),
        S("echo", pool=["C:M"], cells=[0, 2, 4, 7, 9], length=4, must=[2]),
        S("echo", pool=["C:M"], cells=[0, 2, 4, 7, 9, 12], length=4, must=[12]),
        S("echo", pool=["C:M"], cells=[0, 2, 4, 7, 9, 12], length=5, must=[])]),
    ("2-1", "흰 막대 세 조", [
        S("build", pool=["F:M", "G:M"], fresh=True), S("build", pool=["F:M", "G:M"], fresh=True),
        S("word", stems=["W-10"], pool=["F:M", "G:M"]), S("extra", pool=["F:M", "G:M"], mode="dia"),
        S("inout", pool=W3M), S("echo", pool=["F:M", "G:M"], cells="all", length=4, must=[])]),
    ("2-2", "검은 막대의 비밀", [
        S("build", pool=B5M), S("build", pool=["D:M", "Bb:M"]), S("build", pool=["A:M", "Eb:M"]),
        S("word", stems=["W-11", "W-12", "W-14"], pool=B12M), S("shift", pool=B12M, mode="any", fresh=True),
        S("echo", pool=B5M, cells="all", length=4, must=[])]),
    ("2-3", "열두 조 한 바퀴", [
        S("build", pool=["E:M", "Ab:M"]), S("build", pool=["B:M", "Db:M"]), S("build", pool=ALL_M, fresh=True),
        S("shift", pool=ALL_M, mode="any", fresh=True), S("word", stems=["W-10", "W-11", "W-13"], pool=B12M + B34M),
        S("inout", pool=ALL_M, fresh=True), S("extra", pool=ALL_M, mode="any", fresh=True),
        S("echo", pool=ALL_M, cells="all", length=5, must=[], fresh=True)]),
    ("3-1", "라에서 시작", [
        S("remove", pool=["A:m"]), S("build", pool=["A:m"]), S("word", stems=["W-20", "W-21", "W-22"]),
        S("build", pool=["E:m", "D:m"]), S("extra", pool=W3m, mode="dia"),
        S("echo", pool=["A:m"], cells="all", length=4, must=[])]),
    ("3-2", "집 찾기", [
        S("home", pool=W3M, ask="M"), S("home", pool=W3M + B12M, ask="m", fresh=True),
        S("rel", pool=W3M), S("rel", pool=W3m + B12m), S("two", pool=W3M + B12M, fresh=True),
        S("pair", pool=W3M + B12M)]),
    ("3-3", "열두 짝", [
        S("build", pool=B12m), S("build", pool=B34m + B5m), S("home", pool=ALL_M, ask="any"),
        S("rel", pool=ALL_M), S("rel", pool=ALL_m), S("pair", pool=ALL_M),
        S("nameflag", pool=ALL_M + ALL_m, mode="pent"), S("echo", pool=ALL_m, cells="all", length=5, must=[])]),
    ("4-1", "숨은 화음", [
        S("hidden", pool=["C:M"], quality="M"), S("hidden", pool=W3M, quality="m"),
        S("word", stems=["W-30", "W-31"], pool=W3M), S("hidden", pool=B12M, quality="any"),
        S("hidden", pool=B12M + B34M, quality="any", fresh=True),
        S("echo", pool=W3M, cells=[0, 4, 7, 12], length=4, must=[])]),
    ("4-2", "꼭 맞는 다섯 음", [
        S("fit", roots=[0, 5, 7], quality="M"), S("fit", roots=[9, 4, 2], quality="m"),
        S("fit", roots=[2, 10, 9, 3], quality="M"), S("fit", roots=[11, 7, 6, 0], quality="m"),
        S("word", stems=["W-32", "W-33", "W-34"]), S("hidden", pool=ALL_M, quality="any")]),
    ("4-3", "갈아타기", [
        S("prog", keys=[0, 7, 5, 2, 10], quality="M", idx=0), S("prog", idx=1), S("prog", idx=2),
        S("prog", keys=[9, 4, 2], quality="m", idx=0), S("prog", idx=1), S("prog", idx=2)]),
    ("5-1", "파란 막대 끼우기", [
        S("blue", pool=["A:m"]), S("word", stems=["W-40", "W-41"]), S("blue", pool=["E:m", "D:m"]),
        S("inout", pool=BT1), S("word", stems=["W-42", "W-43", "W-44"]),
        S("echo", pool=["A:b"], cells="all", length=4, must=[6])]),
    ("5-2", "블루스 스케일 세우기", [
        S("build", pool=["A:b"]), S("build", pool=["E:b", "D:b"] + BT2), S("build", pool=BT3),
        S("nameflag", pool=BT1 + BT2 + ["A:m", "E:m", "D:m", "G:m", "C:m", "B:m"], mode="blues"),
        S("shift", pool=BT1 + BT2, mode="any"), S("echo", pool=BT1 + ["G:b"], cells="all", length=5, must=[6])]),
    ("5-3", "숲속 음악회", [
        S("build", pool=ALL_M), S("build", pool=ALL_m), S("home", pool=ALL_M, ask="any"), S("rel", pool=ALL_M + ALL_m),
        S("hidden", pool=ALL_M, quality="any"), S("fit", roots=list(range(12)), quality="any"),
        S("build", pool=ALL_b), S("echo", pool=ALL_M + ALL_m + ALL_b, cells="all", length=6, must=[])]),
]
MISSION_IDS = [m[0] for m in MISSIONS]
ORDER = {mid: i + 1 for i, mid in enumerate(MISSION_IDS)}


def fill_slot(slot, rng, ctx):
    """슬롯 하나를 문제로 (R-40~R-44). ctx: used(이 판에서 나온 음계), keys(나온 문제 열쇠), memo."""
    k = slot["kind"]

    def pick_scale(pool):
        if slot.get("fresh"):
            fresh = [s for s in pool if s not in ctx["used"]]
            if fresh:
                pool = fresh
        return rng.pick(pool)

    for _ in range(40):
        if k == "remove":
            q = q_remove(pick_scale(slot["pool"]))
        elif k == "build":
            q = q_build(pick_scale(slot["pool"]))
        elif k == "extra":
            s = pick_scale(slot["pool"])
            q = q_extra(s, slot["mode"], rng, avoid=ctx["memo"].get(("cells", s), ()))
        elif k == "shift":
            q = q_shift(pick_scale(slot["pool"]), slot["mode"], rng)
        elif k == "word":
            wid = rng.pick(slot["stems"])
            from texts import STEMS
            s = pick_scale(slot["pool"]) if STEMS[wid].get("param") else None
            q = q_word(wid, rng, s)
        elif k == "inout2":  # 안·밖 한 쌍의 첫째
            s = pick_scale(slot["pool"])
            first = rng.int(2) == 0
            ctx["memo"]["inout2"] = (s, not first)
            q = q_inout(s, first, rng, avoid=ctx["memo"].get(("cells", s), ()))
        elif k == "inout2b":
            s, inside = ctx["memo"]["inout2"]
            q = q_inout(s, inside, rng, avoid=ctx["memo"].get(("cells", s), ()))
        elif k == "inout":
            s = pick_scale(slot["pool"])
            q = q_inout(s, rng.int(2) == 0, rng, avoid=ctx["memo"].get(("cells", s), ()))
        elif k == "point":
            s = pick_scale(slot["pool"])
            q = q_point(s, slot["naming"], rng, avoid=ctx["memo"].get(("point", s), ()))
        elif k == "echo":
            s = pick_scale(slot["pool"])
            cells = CELLS[kind_of(s)] + [12] if slot["cells"] == "all" else slot["cells"]
            q = q_echo(s, cells, slot["length"], slot["must"], rng)
        elif k == "home":
            ask = slot["ask"] if slot["ask"] != "any" else rng.pick(["M", "m"])
            q = q_find_home(pick_scale(slot["pool"]), ask, rng)
        elif k == "rel":
            q = q_relative(pick_scale(slot["pool"]), rng)
        elif k == "two":
            q = q_two_names(pick_scale(slot["pool"]), rng)
        elif k == "pair":
            q = q_pair(pick_scale(slot["pool"]), rng.pick(REL_KINDS))
        elif k == "nameflag":
            q = q_name_flag(pick_scale(slot["pool"]), slot["mode"], rng)
        elif k == "hidden":
            qual = slot["quality"] if slot["quality"] != "any" else rng.pick(["M", "m"])
            q = q_hidden_chord(pick_scale(slot["pool"]), qual, rng)
        elif k == "fit":
            qual = slot["quality"] if slot["quality"] != "any" else rng.pick(["M", "m"])
            roots = [r for r in slot["roots"] if ("Q-11", r % 12, qual, False) not in ctx["keys"]] or slot["roots"]
            q = q_chord_fit(rng.pick(roots), qual, rng)
        elif k == "prog":
            if slot["idx"] == 0:
                key = rng.pick(slot["keys"])
                ctx["memo"]["prog"] = [(key, slot["quality"]), (key + 5, slot["quality"]), (key + 7, slot["quality"])]
            prog = ctx["memo"]["prog"]
            r, ql = prog[slot["idx"]]
            q = q_chord_fit(r, ql, rng, progression=prog)
            q["key"] = q["key"] + (slot["idx"],)
        elif k == "blue":
            q = q_blue(pick_scale(slot["pool"]))
        else:
            raise KeyError(k)
        if q["key"] not in ctx["keys"]:
            break
    ctx["keys"].add(q["key"])
    s = q.get("scale") or q.get("set")
    if s:
        ctx["used"].add(s)
        if q["type"] in ("Q-03a", "Q-14"):
            c = q["answer"] if q["type"] == "Q-03a" else q["cell"]
            ctx["memo"][("cells", s)] = ctx["memo"].get(("cells", s), ()) + (c,)
        if q["type"] == "Q-15":
            ctx["memo"][("point", s)] = ctx["memo"].get(("point", s), ()) + (q["answer"][0],)
    return q


def make_sheet(mid, attempt=0, base=BASE_SEED):
    rng = Rng(mission_seed(ORDER[mid], attempt, base))
    slots = dict((m[0], m[2]) for m in MISSIONS)[mid]
    ctx = {"used": set(), "keys": set(), "memo": {}}
    out = []
    for i, slot in enumerate(slots):
        q = fill_slot(slot, rng, ctx)
        q["slot"] = f"{mid}#{i + 1}"
        out.append(q)
    return out


def unit_slots(unit):
    out = []
    for mid, _, slots in MISSIONS:
        if mid.startswith(f"{unit}-"):
            for i, sl in enumerate(slots):
                out.append((f"{mid}#{i + 1}", sl))
    return out


LINKED = {"inout2b", "prog"}  # 앞 슬롯에 기대는 슬롯은 복습에서 풀어 쓴다


def make_review(unit, attempt=0, records=None, base=BASE_SEED):
    """복습 판 (R-66): 메아리가 아닌 슬롯 7개(덜 익힌 슬롯 3배, 비복원) + 메아리 1개."""
    records = records or {}
    rng = Rng(mission_seed(100 + unit, attempt, base))
    slots = unit_slots(unit)
    normal = [(sid_, sl) for sid_, sl in slots if sl["kind"] != "echo"]
    echo = [(sid_, sl) for sid_, sl in slots if sl["kind"] == "echo"]
    chosen = []
    pool = list(normal)
    while len(chosen) < 7 and pool:
        w = [1 if records.get(sid_) == "ok" else 3 for sid_, _ in pool]
        it = rng.wpick(pool, w)
        pool.remove(it)
        chosen.append(it)
    def width(sl):
        return len(sl.get("pool") or sl.get("roots") or sl.get("stems") or [0])

    plain = []
    for sid_, sl in chosen:
        sl = dict(sl)
        if sl["kind"] in ("inout2", "inout2b"):
            sl = S("inout", pool=["C:M"])
        if sl["kind"] == "prog":
            if sid_ in ("4-3#1", "4-3#2", "4-3#3"):
                sl = S("fit", roots=[0, 5, 7, 2, 9, 10, 3], quality="M")
            else:
                sl = S("fit", roots=[9, 2, 4, 11, 7], quality="m")
        plain.append((sid_, sl))
    order = sorted(range(len(plain)), key=lambda i: (width(plain[i][1]), i))  # 풀이 좁은 슬롯부터 만든다
    ctx = {"used": set(), "keys": set(), "memo": {}}
    made = {}
    for i in order:
        sid_, sl = plain[i]
        q = fill_slot(sl, rng, ctx)
        q["slot"] = sid_
        made[i] = q
    out = rng.shuffle([made[i] for i in range(len(plain))])  # 만든 뒤에 차례를 섞는다
    sid_, sl = rng.pick(echo)
    q = fill_slot(dict(sl), rng, ctx)
    q["slot"] = sid_
    out.append(q)
    return out


# ---------- 판정 (R-50~R-59) ----------
def has_adjacent(cells):
    c = sorted(set(cells))
    return [(a, b) for a, b in zip(c, c[1:]) if b - a == 1]


def judge(q, ans):
    """돌려주는 값: (결과, 안내 번호, 표시). 결과는 ok / wrong. 점검(check)은 화면이 먼저 거른다."""
    t = q["type"]
    if t == "Q-01":
        if sorted(ans) == q["answer"]:
            return "ok", "T-12", None
        rest = [c for c in q["stand"] if c not in ans]
        return "wrong", "T-30", has_adjacent(rest)
    if t in ("Q-02", "Q-13"):
        if sorted(ans) == q["answer"]:
            return "ok", "T-13" if t == "Q-02" else "T-22", None
        k = kind_of(q["scale"])
        if t == "Q-13":
            if set(CELLS["m"][1:]) <= set(ans):
                return "wrong", "T-35", None
            return "wrong", "T-36", None
        other = "m" if k == "M" else "M"
        if sorted(ans) == CELLS[other][1:]:
            return "wrong", "T-33" if k == "M" else "T-34", None
        adj = has_adjacent(sorted(set(ans) | {0, 12}))
        if adj:
            return "wrong", "T-31", adj
        return "wrong", "T-32", None
    if t in ("Q-03a", "Q-03b"):
        if ans == q["answer"]:
            return "ok", "T-14" if t == "Q-03a" else "T-15", None
        return "wrong", "T-37", None
    if t == "Q-04a":
        return ("ok", "T-11", None) if ans == q["answer"] else ("wrong", "T-40", None)
    if t == "Q-04b":
        return ("ok", "T-11", None) if sorted(ans) == q["answer"] else ("wrong", "T-39", None)
    if t == "Q-05":
        if ans == q["answer"]:
            return "ok", "T-16", None
        return "wrong", "T-41" if q["ask"] == "M" else "T-42", None
    if t == "Q-06":
        if ans == q["answer"]:
            return "ok", "T-17", None
        return "wrong", "T-43" if ans == q["same_home"] else "T-44", None
    if t == "Q-07":
        return ("ok", "T-11", None) if ans == q["answer"] else ("wrong", "T-45", None)
    if t == "Q-08":
        return ("ok", "T-11", None) if ans == q["answer"] else ("wrong", "T-46", None)
    if t == "Q-09":
        for i, (a, b) in enumerate(zip(ans, q["answer"])):
            if a != b:
                return "wrong", "T-47", i + 1
        if len(ans) == len(q["answer"]):
            return "ok", "T-18", None
        return "wrong", "T-47", len(ans) + 1
    if t == "Q-10":
        if sorted(ans) == q["answer"]:
            return "ok", "T-19", None
        if len(set(ans) & set(q["answer"])) == 2:
            return "wrong", "T-48", None
        return "wrong", "T-49" if q["quality"] == "M" else "T-50", None
    if t == "Q-11":
        if ans == q["answer"]:
            return "ok", "T-20", None
        return "wrong", "T-51", missing_tone(ans, q["root"], q["quality"])
    if t == "Q-12":
        return ("ok", "T-21", None) if ans == q["answer"] else ("wrong", "T-52", None)
    if t == "Q-14":
        if ans == q["answer"]:
            return "ok", "T-11", None
        return "wrong", "T-74" if q["answer"] == 0 else "T-75", None
    if t == "Q-15":
        return ("ok", "T-11", None) if ans in q["answer"] else ("wrong", "T-53", None)
    raise KeyError(t)


def attempts_allowed(q):
    return 1 if len(q.get("options", ())) == 2 else 2


def answer_space(q):
    """아무렇게나 답할 때 고를 수 있는 답의 목록 (찍기 확률과 판정 전수 검사에 쓴다)."""
    t = q["type"]
    if t == "Q-01":
        return [list(c) for c in combinations(q["free"], 2)]
    if t in ("Q-02", "Q-13"):
        return [list(c) for c in combinations(range(1, 12), q["need"])]
    if t in ("Q-03a", "Q-03b", "Q-05", "Q-12"):
        return list(q["choices"])
    if t in ("Q-04a", "Q-06", "Q-08", "Q-11"):
        return list(q["options"])
    if t == "Q-04b":
        return [sorted(c) for c in combinations(q["options"], 2)]
    if t in ("Q-07", "Q-14"):
        return list(range(len(q["options"])))
    if t == "Q-10":
        return [list(c) for c in combinations(q["stand"], 3)]
    if t == "Q-15":
        return list(q["stand"])
    if t == "Q-09":
        return None
    raise KeyError(t)


def is_correct(q, a):
    return judge(q, a)[0] == "ok"


def guess_p(q):
    sp = answer_space(q)
    if sp is None:
        return len(q["cells"]) ** -len(q["answer"])
    return sum(1 for a in sp if is_correct(q, a)) / len(sp)


def stars(n_questions, first_ok, used_help):
    """별 (R-62)."""
    st = 1
    if first_ok * 4 >= n_questions * 3:
        st = 2
        if first_ok == n_questions and not used_help:
            st = 3
    return st


def unlocked(stars_by_mission, open_units=0):
    """열린 판과 만나기 (R-64)."""
    out = set()
    for i, mid in enumerate(MISSION_IDS):
        unit = int(mid[0])
        if unit <= open_units or i == 0 or stars_by_mission.get(MISSION_IDS[i - 1], 0) >= 1:
            out.add(mid)
    return out
