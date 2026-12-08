#!/usr/bin/env python3
"""검증 자료 만들기 (설계서 7.6절).

규칙 모형(model.py)과 그 덧붙임(model_ext.py)이 낸 값을 JSON으로 적는다.
참조 엔진(TypeScript)의 시험이 같은 값을 내는지 견준다.
쓰는 법: python3 gen_golden.py [나갈 폴더]
"""
import json
import os
import random
import sys

import model_ext as E
import model as M
import texts as X



def engine_dir():
    """참조 엔진의 폴더. 개발 묶음 안에서는 ../reference-engine이다."""
    for cand in (os.path.join(E.HERE, "..", "reference-engine"),
                 os.path.join(E.HERE, "..", "penta-panda", "docs", "reference-engine")):
        if os.path.isdir(cand):
            return cand
    raise SystemExit("reference-engine 폴더를 찾지 못했다")


OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(engine_dir(), "src", "engine", "__tests__", "golden")
os.makedirs(OUT, exist_ok=True)
COUNT = {}


def dump(name, obj):
    path = os.path.join(OUT, name)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{name:22s} {os.path.getsize(path):8d} bytes")


def strip(qs):
    return [{k: v for k, v in q.items() if k != "key"} for q in qs]


# ---------- 1. 난수 ----------
SEEDS = [20261204, 20262213, 1, 4294967295, 123456789]
streams = []
for s in SEEDS:
    r = M.mulberry32(s)
    streams.append({"seed": s, "values": [int(r() * 4294967296) for _ in range(300)]})
PATTERN = [("int", 2), ("int", 7), ("pick", 5), ("weighted", [3, 3, 1, 1, 1]), ("shuffle", 4), ("weighted", [1, 3]),
           ("shuffle", 7), ("int", 12), ("pick", 2), ("weighted", [1, 1, 1]), ("shuffle", 2), ("int", 1),
           ("weighted", [3, 1, 3, 1, 3, 1, 3]), ("pick", 13), ("shuffle", 12)]
draws = []
for s in (7, 20261204, 4000000000):
    rng = M.Rng(s)
    ops = []
    for n in range(60):
        kind, arg = PATTERN[n % len(PATTERN)]
        if kind == "int":
            ops.append([kind, arg, rng.int(arg)])
        elif kind == "pick":
            ops.append([kind, arg, rng.pick(list(range(arg)))])
        elif kind == "weighted":
            ops.append([kind, arg, rng.wpick(list(range(len(arg))), arg)])
        else:
            ops.append([kind, arg, rng.shuffle(list(range(arg)))])
    draws.append({"seed": s, "ops": ops})
seeds = [[o, a, b, M.mission_seed(o, a, b)] for o in (1, 8, 15, 101, 105) for a in (0, 1, 299, 54321)
         for b in (M.BASE_SEED, 0, 31, 4294967295)]
dump("rng.json", {"streams": streams, "draws": draws, "seeds": seeds})
COUNT["난수"] = sum(len(s["values"]) for s in streams) + sum(len(d["ops"]) for d in draws) + len(seeds)

# ---------- 2. 음계, 창, 이름표, 화음 ----------
ALL = M.ALL_M + M.ALL_m + M.ALL_b
scales = []
for s in ALL:
    k = M.kind_of(s)
    scales.append({
        "id": s, "name": M.scale_name(s), "cells": M.CELLS[k], "spell": [M.pretty(x) for x in M.spell(s)],
        "relative": M.relative(s), "parallel": M.parallel(s), "pcs": sorted(M.pcs(s)),
        "black": sum(1 for p in M.pcs(s) if p in M.BLACK),
        "barNames": [M.bar_name(s, c) for c in range(13)],
        "degree": [M.DEG[k].get(c) for c in range(12)],
        "solfege": [E.sol_of(k, c) for c in range(12)],
        "lines": [M.pretty(M.root_of(s)) + " " + {"M": "메이저", "m": "마이너", "b": "블루스"}[k],
                  "스케일" if k == "b" else "펜타토닉"],
        "home": M.home_window(s),
        "board": E.compact_board(E.scale_board(s)),
        "backing": E.backing_bars(s),
    })
homes = [{"pc": p, "base": M.base_midi(p), "labels": [M.neutral(M.base_midi(p) + k).split("/") for k in range(13)],
          "rows": ["back" if (M.base_midi(p) + k) % 12 in M.BLACK else "front" for k in range(13)]} for p in range(12)]
forests = []
for s in M.ALL_M:
    for v in ("A1", "A2", "B1", "B2"):
        w = M.forest_window(M.pc(M.root_of(s)), v)
        fc = M.forest_cells(v)
        forests.append({"set": s, "variant": v, "window": w, "cells": fc, "stand": sorted(fc.values()),
                        "labels": [M.neutral(w["base"] + k) for k in range(13)]})
chords = [{"root": r, "quality": ql, "symbol": M.chord_symbol(r, ql), "tones": M.chord_tones(r, ql),
           "spell": E.chord_spell(r, ql), "scale": M.chord_scale(r, ql)} for r in range(12) for ql in ("M", "m")]
freqs = [[m, round(440 * 2 ** ((m - 69) / 12), 4)] for m in (56, 60, 68, 69, 79, 80, 91)]
dump("music.json", {"scales": scales, "homes": homes, "forests": forests, "chords": chords, "freqs": freqs})
COUNT["음계와 창"] = len(scales) * 11 + len(homes) * 2 + len(forests) * 4 + len(chords) * 4 + len(freqs)

# ---------- 3. 문제지 ----------
FULL, HASHED = 10, 300
sheets, sheet_hash = {}, {}
n_sheets = n_q = 0
for mid in M.MISSION_IDS:
    sheets[mid] = []
    sheet_hash[mid] = []
    for att in range(HASHED):
        st = E.sheet_state(mid, att)
        assert strip(st["qs"]) == strip(M.make_sheet(mid, att)), (mid, att)
        pub = [E.public(q) for q in st["qs"]]
        if att < FULL:
            sheets[mid].append(pub)
        sheet_hash[mid].append(E.fp(pub))
        n_sheets += 1
        n_q += len(pub)
other = []
for base in (0, 1, 31, 20270101, 4294967295):
    for mid in M.MISSION_IDS:
        for att in (0, 7):
            other.append([mid, att, base, E.fp([E.public(q) for q in E.sheet_state(mid, att, base)["qs"]])])
dump("sheets.json", {"full": sheets, "hash": sheet_hash, "other": other})
COUNT["문제지"] = n_sheets + len(other)
COUNT["문제"] = n_q

# ---------- 4. 문제마다: 주문, 판정, 공개, 실로폰의 모습 ----------
DETAIL, JHASH = 2, 20


def q_bundle(q):
    """문제 하나에서 견줄 것 전부."""
    tr = []
    for a in E.trials(q):
        j = E.judge_pub(q, a)
        tr.append([a, j, E.judgement_text(q, j)])
    b = {"order": E.order_text(q), "reveal": E.reveal_pub(q), "revealText": E.reveal_text(q), "trials": tr,
         "tries": M.attempts_allowed(q),
         "boards": [E.compact_board(E.board(q, "ask")), E.compact_board(E.board(q, "done"))]}
    if q["type"] == "Q-07":
        b["pairs"] = [E.compact_board(x) for x in E.pair_boards(q)]
    return b


def q_detail(q):
    """사람이 읽을 수 있는 예: 정답 하나와 오답 셋까지."""
    b = q_bundle(q)
    good = [t for t in b["trials"] if t[1]["result"] == "ok"][:1]
    bad = [t for t in b["trials"] if t[1]["result"] == "wrong"][:3]
    b["trials"] = good + bad
    b["answer"] = E.correct_answer(q)
    return b


details, jhash = {}, {}
n_trials = 0
for mid in M.MISSION_IDS:
    details[mid] = []
    jhash[mid] = []
    for att in range(JHASH):
        qs = E.sheet_state(mid, att)["qs"]
        if att < DETAIL:
            details[mid].append([q_detail(q) for q in qs])
        row = []
        for q in qs:
            b = q_bundle(q)
            n_trials += len(b["trials"])
            row.append(E.fp(b))
        jhash[mid].append(row)
dump("questions.json", {"detail": details, "hash": jhash})
COUNT["판정"] = n_trials

# ---------- 5. 복습 판 ----------
REV_FULL, REV_HASHED = 2, 100
reviews = []
n_rev = 0
for unit in E.UNITS:
    ids = [i for i, _ in M.unit_slots(unit)]
    patterns = {
        "none": {},
        "allok": {i: "ok" for i in ids},
        "mixed": {i: ("ok", "miss", "retry")[n % 3] for n, i in enumerate(ids)},
    }
    for name, rec in patterns.items():
        full, hashes = [], []
        for att in range(REV_HASHED):
            st = E.review_state(unit, att, rec)
            assert strip(st["qs"]) == strip(M.make_review(unit, att, rec)), (unit, att, name)
            pub = [E.public(q) for q in st["qs"]]
            assert len(pub) == 8 and pub[-1]["type"] == "Q-09"
            if att < REV_FULL:
                full.append(pub)
            hashes.append(E.fp(pub))
            n_rev += 1
        reviews.append({"unit": unit, "pattern": name, "records": rec, "full": full, "hash": hashes,
                        "bundles": [[E.fp(q_bundle(q)) for q in E.review_state(unit, att, rec)["qs"]] for att in range(4)]})
dump("reviews.json", {"reviews": reviews})
COUNT["복습 문제지"] = n_rev

# ---------- 6. 판 진행과 기록 ----------


def wrongs(q):
    return [a for a in E.trials(q) if E.judge_pub(q, a)["result"] == "wrong"]


def right(q, rnd):
    t = q["type"]
    a = q["answer"]
    if t == "Q-15":
        return rnd.choice(a)
    if t in ("Q-01", "Q-02", "Q-13", "Q-10", "Q-04b"):
        a = list(a)
        rnd.shuffle(a)
        return a
    return a


def play(st, rnd, skill, help_p, quit_p):
    S = E.start_session(st)
    ops = []
    quit_at = rnd.randrange(1, len(st["qs"])) if rnd.random() < quit_p else None
    while S["phase"] != "done":
        q = E.current(S)
        if quit_at is not None and S["phase"] == "main" and S["index"] == quit_at and S["tries"] == 0:
            return S, ops, False
        if q["type"] in ("Q-02", "Q-13") and not S["used_help"] and S["tries"] == 0 and rnd.random() < help_p:
            S["used_help"] = True
            ops.append(["h"])
        ans = right(q, rnd) if rnd.random() < skill else rnd.choice(wrongs(q))
        j, outcome = E.s_answer(S, ans)
        ops.append(["a", ans, outcome, j["guide"], E.fp(j)])
        if outcome != "again":
            notice = E.s_next(S)
            ops.append(["n", notice or "", S["phase"], S["index"]])
    return S, ops, True


CAREERS = [(11, 0.97, 0.05, 0.0, None), (12, 0.86, 0.3, 0.1, None), (13, 0.7, 0.3, 0.1, None),
           (14, 0.5, 0.5, 0.15, None), (15, 0.9, 0.1, 0.05, 31)]
careers = []
n_sessions = n_ops = 0
for seed, skill, help_p, quit_p, link_seed in CAREERS:
    rnd = random.Random(seed)
    link = {"seed": link_seed} if link_seed is not None else {}
    p = E.empty_progress()
    sessions = []
    for _ in range(30):
        open_m = E.unlocked(p)
        open_r = [f"R{u}" for u in E.UNITS if E.review_open(p, u)]
        frontier = [m for m in open_m if p["stars"].get(m, 0) == 0]
        if frontier and rnd.random() < 0.65:
            mid = frontier[-1]
        else:
            mid = rnd.choice(open_m + open_r + open_r)
        st = E.sheet_for(p, mid, link)
        sheet_fp = E.fp([E.public(q) for q in st["qs"]])
        p = E.record_start(p, mid)
        S, ops, finished = play(st, rnd, skill, help_p, quit_p)
        rec = {"mission": mid, "sheet": sheet_fp, "ops": ops, "finished": finished}
        if finished:
            p, summary = E.apply_session(p, S)
            rec.update({"results": S["results"], "retrySlots": S["retry_queue"],
                        "retry": E.fp([E.public(q) for q in S["retry_qs"]]), "usedHelp": S["used_help"],
                        "summary": summary})
        rec["after"] = E.fp(p)
        rec["unlocked"] = E.unlocked(p)
        rec["reviews"] = [u for u in E.UNITS if E.review_open(p, u)]
        sessions.append(rec)
        n_sessions += 1
        n_ops += len(ops)
    careers.append({"link": link, "sessions": sessions, "final": p})
dump("sessions.json", {"careers": careers})
COUNT["판 진행(판)"] = n_sessions
COUNT["판 진행(걸음)"] = n_ops

# 별의 표 (R-62)
star_table = [[n, k, h, M.stars(n, k, h)] for n in (6, 8) for k in range(n + 1) for h in (False, True)]

# ---------- 7. 기록 읽기, 열림 ----------
EXAMPLE = {"v": 1, "stars": {"1-1": 3, "1-2": 2}, "plays": {"1-1": 2, "1-2": 1, "R1": 1},
           "slots": {"1-1#1": "ok", "1-1#3": "retry", "1-2#4": "miss"}, "shoots": {"1": True},
           "seen": {"sound": True, "intro": {"1": True}},
           "settings": {"sound": True, "backing": True, "solfege": True, "motion": "auto", "earOnly": False}}
RAW = [
    None, "", "not json", "[]", "null", "12", '{"v":2}', '{"v":"1"}', '{"v":true}', '{}', '{"v":1}',
    json.dumps(EXAMPLE), EXAMPLE,
    {"v": 1, "stars": {"1-1": 0, "1-2": 4, "1-3": "3", "2-1": 2.5, "9-9": 3, "2-2": 2, "2-3": True}},
    {"v": 1, "plays": {"1-1": -1, "1-2": 1.5, "R1": 3, "R9": 2, "1-3": "2", "2-1": 0, "2-2": 12}},
    {"v": 1, "slots": {"1-1#1": "ok", "1-1#7": "ok", "1-1#2": "great", "2-3#8": "miss", "R1#1": "ok", "5-3#8": "retry"}},
    {"v": 1, "shoots": {"1": True, "2": False, "3": 1, "6": True, "5": True}},
    {"v": 1, "seen": {"sound": "yes", "intro": {"1": True, "2": 1, "7": True}}},
    {"v": 1, "seen": {"sound": True, "intro": [1, 2]}},
    {"v": 1, "settings": {"sound": False, "backing": "no", "solfege": False, "motion": "fast", "earOnly": True}},
    {"v": 1, "settings": {"motion": "on"}, "extra": {"anything": 1}},
    {"v": 1, "settings": {"motion": "off", "sound": 0}},
    {"v": 1, "stars": []}, {"v": 1, "stars": {"1-1": 3}, "settings": None}, {"v": 1, "plays": "many"},
    {"v": 1, "stars": {"1-1": 1}, "slots": 3}, [1, 2, 3], 7, True,
    '{"v":1,"stars":{"1-1":3,"1-2":1,"1-3":2,"2-1":1},"plays":{"1-1":5},"shoots":{"1":true}}',
    '{"v":1,"stars":{"1-1":3',
]
reads = [[r, E.read_progress(r)] for r in RAW]
STAR_MAPS = [{}, {"1-1": 1}, {"1-1": 3, "1-2": 1}, {"1-1": 1, "1-2": 1, "1-3": 1}, {"1-2": 3},
             {m: 2 for m in M.MISSION_IDS[:7]}, {m: 1 for m in M.MISSION_IDS[:9]}, {m: 3 for m in M.MISSION_IDS},
             {"2-1": 1, "2-2": 1, "2-3": 1}, {m: 1 for m in M.MISSION_IDS if m != "3-2"}]
opens = []
for sm in STAR_MAPS:
    p = E.empty_progress()
    p["stars"] = dict(sm)
    for ou in range(6):
        opens.append([sm, ou, E.unlocked(p, ou), [u for u in E.UNITS if E.review_open(p, u, ou)]])
dump("progress.json", {"reads": reads, "opens": opens, "stars": star_table, "empty": E.empty_progress()})
COUNT["기록"] = len(reads) + len(opens) + len(star_table)

# ---------- 8. 수업 링크 ----------
LINKS = ["", "?", "?open=3", "?seed=31", "?sound=off", "?stage=2-3", "?open=2&seed=31&sound=off", "open=5&stage=5-3",
         "?open=0", "?open=6", "?open=2.5", "?open=03", "?open=", "?open", "?seed=0", "?seed=4294967295",
         "?seed=4294967296", "?seed=-1", "?seed=007", "?seed=12345678901", "?seed=1e3", "?sound=on", "?sound=OFF",
         "?stage=6-1", "?stage=R1", "?stage=1-1&stage=2-2", "?open=9&open=2", "?foo=bar&open=4&&sound=off&x",
         "?seed=31&open=1&stage=1-2&sound=off", "?Open=3&SEED=5", "?stage=2-3=4", "?open=3#top"]
dump("links.json", {"links": [[s, E.parse_class_link(s)] for s in LINKS]})
COUNT["수업 링크"] = len(LINKS)

# ---------- 9. 소리 계획 ----------
echoes = []
for mid in ("1-3", "2-3", "3-3", "5-1", "5-3"):
    for att in (0, 1, 2):
        q = E.sheet_state(mid, att)["qs"][-1]
        assert q["type"] == "Q-09"
        echoes.append({"mission": mid, "attempt": att, "plan": E.echo_plan(q), "fast": E.echo_plan(q, 0.45)})
winds = []
for base, up, seed in ((72, [0, 2, 4, 7, 9, 12], 1), (68, [0, 2, 4, 5, 7, 9, 11, 12], 2), (79, [0, 12], 3),
                       (75, [5], 4), (70, [], 5), (72, [0, 3, 5, 6, 7, 10, 12], 20261204)):
    win = {"base": base, "kind": "home"}
    winds.append({"window": win, "up": up, "seed": seed, "plan": E.wind_plan(win, up, M.mulberry32(seed)),
                  "short": E.wind_plan(win, up, M.mulberry32(seed), 3, 0.25, 0)})
clashes = []
for base, pairs in ((72, [[4, 5]]), (72, [[4, 5], [11, 12]]), (68, []), (77, [[0, 1], [6, 7], [11, 12]])):
    win = {"base": base, "kind": "home"}
    clashes.append({"window": win, "pairs": pairs, "plan": E.clash_plan(win, pairs)})
backs = [{"scale": s, "plan": E.backing_plan(s)} for s in ("C:M", "F#:M", "Db:M", "A:m", "D#:m", "A:b", "Bb:b")]
dump("plans.json", {"echoes": echoes, "winds": winds, "clashes": clashes, "backings": backs})
COUNT["소리 계획"] = len(echoes) * 2 + len(winds) * 2 + len(clashes) + len(backs) + len(scales)

# ---------- 10. 글 ----------
text_data = {
    "orders": {k: {"type": v[0], "text": v[1]} for k, v in X.ORDERS.items()},
    "guides": {k: {"when": v[0], "text": v[1]} for k, v in X.T.items()},
    "labels": X.L,
    "relations": [X.REL_TEXT[0], X.REL_TEXT[1], X.REL_TEXT[2]],
    "stems": X.STEMS,
    "intros": {str(k): {"title": v[0], "steps": [{"who": s[0], "line": s[1], "screen": s[2], "todo": s[3]} for s in v[1]]}
               for k, v in X.INTRO.items()},
    "notebook": [{"id": n[0], "title": n[1], "lines": n[2]} for n in X.NOTEBOOK],
}
missions = [{"id": m[0], "order": i + 1, "unit": int(m[0][0]), "name": m[1], "slots": len(m[2]),
             "kinds": [sl["kind"] for sl in m[2]]} for i, m in enumerate(M.MISSIONS)]
dump("texts.json", {"hash": E.fp(text_data), "parts": {k: E.fp(v) for k, v in text_data.items()},
                    "counts": {k: len(v) for k, v in text_data.items()}, "missions": missions,
                    "samples": {"T-13": X.T["T-13"][1], "L-08": X.L["L-08"], "O-02": X.ORDERS["O-02"][1]}})
COUNT["글"] = sum(len(v) for v in text_data.values()) + len(missions)

print(json.dumps(COUNT, ensure_ascii=False))
