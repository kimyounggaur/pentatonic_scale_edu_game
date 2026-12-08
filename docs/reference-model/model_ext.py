#!/usr/bin/env python3
"""펜타 판다 — 규칙 모형의 덧붙임.

규칙 모형(design/model.py)은 설계서 v1.0을 만들 때 쓴 것이라 문제지와 판정까지만 들어 있다.
이 파일은 그 위에 설계서 7.3~7.5절, 12장, 10장이 정한 나머지를 파이썬으로 따로 적은 것이다:
자료의 모양(7.3절), 다시 풀기(R-61), 실로폰의 모습(9장, R-08, R-09), 판 진행(7.5절),
기록과 열림(R-62~R-67, 12.1절), 수업 링크(R-70), 소리 계획(10.4, 10.5절).
참조 엔진(TypeScript)과 견줄 검증 자료를 gen_golden.py가 이 파일로 만든다.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
for cand in (os.path.join(HERE, "..", "..", "design"), HERE):
    if os.path.exists(os.path.join(cand, "model.py")):
        sys.path.insert(0, cand)
        break
import model as M  # noqa: E402
import texts as X  # noqa: E402

PH = re.compile(r"\{(\w+)\}")


# ---------- 자료의 모양 (7.3절) ----------
def window_of(q):
    t = q["type"]
    if t in ("Q-07", "Q-08"):
        return None
    if "set" in q:
        return M.forest_window(M.pc(M.root_of(q["set"])), q["variant"])
    if t == "Q-11":
        return {"base": M.base_midi(q["root"]), "kind": "home"}
    return M.home_window(q["scale"])


def stand_of(q):
    t = q["type"]
    if t in ("Q-07", "Q-08"):
        return None
    if "stand" in q:
        return list(q["stand"])
    if t == "Q-06":
        return M.CELLS[M.kind_of(q["scale"])] + [12]
    if t == "Q-09":
        return list(q["cells"])
    if t == "Q-11":
        return [0, 4 if q["quality"] == "M" else 3, 7]
    if t == "Q-14":
        return [0, 12]
    raise KeyError(t)


ORDER_BY_TYPE = {v[0]: k for k, v in X.ORDERS.items()}


def order_template(q):
    if q["type"] == "Q-08":
        return X.STEMS[q["stem"]]["text"]
    return X.ORDERS[ORDER_BY_TYPE[q["type"]]][1]


def order_of(q):
    t = q["type"]
    cand = {}
    if q.get("scale"):
        cand["name"] = M.scale_name(q["scale"])
    if t == "Q-07":
        cand["name"], cand["name2"] = [M.scale_name(s) for s in q["pair"]]
    if t == "Q-05":
        cand["kind"] = M.KIND_KO[q["ask"]]
    if t == "Q-06":
        cand["kind"] = M.KIND_KO["m" if M.kind_of(q["scale"]) == "M" else "M"]
    if t == "Q-10":
        cand["quality"] = "메이저" if q["quality"] == "M" else "마이너"
    if t == "Q-11":
        cand["chord"] = q["chord"]
    if t == "Q-15":
        cand["what"] = q["what"] if q["naming"] == "num" else f"'{q['what']}'"
    return {"id": ORDER_BY_TYPE[t], "vars": {k: cand[k] for k in PH.findall(order_template(q))}}


RENAME = {"home_cell": "homeCell", "same_home": "sameHome"}
DROP = {"key", "variant", "stand"}


def public(q):
    """규칙 모형의 문제를 7.3절의 모양으로."""
    out = {}
    for k, v in q.items():
        if k in DROP or v is None:
            continue
        out[RENAME.get(k, k)] = list(v) if isinstance(v, tuple) else v
    w = window_of(q)
    if w is not None:
        out["window"] = w
        out["stand"] = stand_of(q)
    out["order"] = order_of(q)
    return out


def order_text(q):
    return order_template(q).format(**order_of(q)["vars"])


# ---------- 문제지와 다시 풀기 (R-40~R-49, R-61, R-66) ----------
def sheet_state(mid, attempt=0, base=M.BASE_SEED):
    rng = M.Rng(M.mission_seed(M.ORDER[mid], attempt, base))
    slots = dict((m[0], m[2]) for m in M.MISSIONS)[mid]
    ctx = {"used": set(), "keys": set(), "memo": {}}
    qs = []
    for i, slot in enumerate(slots):
        q = M.fill_slot(slot, rng, ctx)
        q["slot"] = f"{mid}#{i + 1}"
        qs.append(q)
    return {"mid": mid, "attempt": attempt, "base": base, "qs": qs, "slots": list(slots), "rng": rng, "ctx": ctx}


def review_state(unit, attempt=0, records=None, base=M.BASE_SEED):
    records = records or {}
    rng = M.Rng(M.mission_seed(100 + unit, attempt, base))
    slots = M.unit_slots(unit)
    normal = [(i, sl) for i, sl in slots if sl["kind"] != "echo"]
    echo = [(i, sl) for i, sl in slots if sl["kind"] == "echo"]
    chosen = []
    pool = list(normal)
    while len(chosen) < 7 and pool:
        w = [1 if records.get(i) == "ok" else 3 for i, _ in pool]
        it = rng.wpick(pool, w)
        pool.remove(it)
        chosen.append(it)

    def width(sl):
        return len(sl.get("pool") or sl.get("roots") or sl.get("stems") or [0])

    plain = []
    for i, sl in chosen:
        sl = dict(sl)
        if sl["kind"] in ("inout2", "inout2b"):
            sl = M.S("inout", pool=["C:M"])
        if sl["kind"] == "prog":
            if i in ("4-3#1", "4-3#2", "4-3#3"):
                sl = M.S("fit", roots=[0, 5, 7, 2, 9, 10, 3], quality="M")
            else:
                sl = M.S("fit", roots=[9, 2, 4, 11, 7], quality="m")
        plain.append((i, sl))
    order = sorted(range(len(plain)), key=lambda n: (width(plain[n][1]), n))
    ctx = {"used": set(), "keys": set(), "memo": {}}
    made = {}
    for n in order:
        i, sl = plain[n]
        q = M.fill_slot(sl, rng, ctx)
        q["slot"] = i
        made[n] = q
    perm = rng.shuffle(list(range(len(plain))))
    qs = [made[n] for n in perm]
    sl_out = [plain[n][1] for n in perm]
    i, sl = rng.pick(echo)
    q = M.fill_slot(dict(sl), rng, ctx)
    q["slot"] = i
    qs.append(q)
    sl_out.append(dict(sl))
    return {"mid": f"R{unit}", "attempt": attempt, "base": base, "qs": qs, "slots": sl_out, "rng": rng, "ctx": ctx}


def retry_questions(st, indexes):
    """다시 풀기 (R-61): 본 문제를 만든 난수를 이어서 같은 슬롯으로."""
    out = []
    for n in indexes:
        q = M.fill_slot(dict(st["slots"][n]), st["rng"], st["ctx"])
        q["slot"] = st["qs"][n]["slot"]
        q["retry"] = True
        out.append(q)
    return out


# ---------- 판정과 문장 (R-50~R-58) ----------
def chord_spell(root_pc, quality):
    name = (M.MAJ_NAME if quality == "M" else M.MIN_NAME)[root_pc % 12]
    return [M.pretty(x) for x in M.by_iv(name, [(0, 0), (2, 4 if quality == "M" else 3), (4, 7)])]


def guide_vars(code, q, mark=None):
    v = {}
    s = q.get("scale")
    if code == "T-47":
        v["n"] = str(mark)
    if code == "T-51":
        deg, _tone = mark
        v["deg"] = deg
        v["bar"] = dict(zip(("근음", "3음", "5음"), chord_spell(q["root"], q["quality"])))[deg]
    if code in ("T-14", "T-62", "T-63"):
        v["bar"] = M.bar_name(s, q["answer"])
    if code == "T-15":
        v["dir"] = "왼쪽" if q["home_cell"] < q["answer"] else "오른쪽"
    if code in ("T-16", "T-66"):
        v["bar"] = M.neutral(window_of(q)["base"] + q["answer"])
    if code in ("T-19", "T-71"):
        v["chord"] = q["chord"]
    if code == "T-60":
        v["a"], v["b"] = [M.bar_name(s, c) for c in q["answer"]]
    if code in ("T-64", "T-67", "T-72"):
        v["name"] = M.scale_name(q["answer"])
    if code == "T-65":
        v["name"], v["name2"] = [M.scale_name(a) for a in q["answer"]]
    if code == "T-68":
        v["rel"] = X.REL_TEXT[q["answer"]]
    if code == "T-69":
        v["opt"] = q["answer"]
    if code == "T-74":
        v["bar"] = M.bar_name(s, q["cell"])
        v["deg"] = M.DEG[M.kind_of(s)].get(q["cell"], "")
    if code == "T-75":
        v["bar"] = M.bar_name(s, q["cell"])
    if code == "T-76":
        v["what"] = q["what"] if q["naming"] == "num" else f"'{q['what']}'"
    need = PH.findall(X.T[code][1])
    assert sorted(need) == sorted(v), (code, need, v)
    return v


def judge_pub(q, ans):
    res, code, mark = M.judge(q, ans)
    j = {"result": res, "guide": code}
    v = guide_vars(code, q, mark)
    if v:
        j["vars"] = v
    if code in ("T-30", "T-31"):
        j["marks"] = [list(p) for p in mark]
    if code == "T-47":
        j["wrongAt"] = mark
    return j


REVEAL = {"Q-01": "T-60", "Q-02": "T-61", "Q-13": "T-61", "Q-03a": "T-62", "Q-03b": "T-63", "Q-04a": "T-64",
          "Q-04b": "T-65", "Q-05": "T-66", "Q-06": "T-67", "Q-07": "T-68", "Q-08": "T-69", "Q-09": "T-70",
          "Q-10": "T-71", "Q-11": "T-72", "Q-12": "T-73", "Q-15": "T-76"}


def reveal_pub(q):
    t = q["type"]
    code = ("T-74" if q["answer"] == 0 else "T-75") if t == "Q-14" else REVEAL[t]
    r = {"guide": code}
    v = guide_vars(code, q)
    if v:
        r["vars"] = v
    if t == "Q-08":
        r["note"] = X.STEMS[q["stem"]]["note"]
    return r


def judgement_text(q, j):
    s = X.T[j["guide"]][1].format(**j.get("vars", {}))
    if j["result"] == "ok" and q["type"] == "Q-08":
        s += " " + X.STEMS[q["stem"]]["note"]
    return s


def reveal_text(q):
    r = reveal_pub(q)
    s = X.T[r["guide"]][1].format(**r.get("vars", {}))
    return s + (" " + r["note"] if "note" in r else "")


def correct_answer(q):
    return q["answer"][0] if q["type"] == "Q-15" else q["answer"]


def echo_trials(q):
    """메아리의 답 공간 대신 쓰는 시도들: 정답, 자리마다 틀린 음, 도중까지만 친 것."""
    a = q["answer"]
    out = [list(a)]
    for i in range(len(a)):
        for c in q["cells"]:
            if c != a[i]:
                out.append(list(a[:i]) + [c])
    for i in range(len(a)):
        out.append(list(a[:i]))
    out.append(list(a) + [a[0]])
    return out


def trials(q):
    sp = M.answer_space(q)
    return echo_trials(q) if sp is None else sp


# ---------- 실로폰의 모습 (9.2~9.4절, R-08, R-09) ----------
NAMED = {"Q-01", "Q-02", "Q-13", "Q-03a", "Q-03b", "Q-06", "Q-12", "Q-14", "Q-11"}


def empty_board(win, mode):
    bars = []
    for k in range(13):
        midi = win["base"] + k
        bars.append({"cell": k, "midi": midi, "row": "back" if midi % 12 in M.BLACK else "front", "up": False,
                     "label": M.neutral(midi).split("/"), "solfege": None, "degree": None,
                     "flag": False, "lock": False, "glow": False, "blink": False, "blue": False})
    return {"window": win, "mode": mode, "bars": bars}


def sol_of(kind, cell):
    return M.SOL["m" if kind == "b" else kind].get(cell % 12)


def deg_of(kind, cell):
    d = M.DEG[kind].get(cell % 12)
    return d.replace("음", "") if d else None


def board(q, phase):
    t = q["type"]
    if t in ("Q-07", "Q-08"):
        return None
    done = phase == "done"
    win = window_of(q)
    forest = win["kind"] == "forest"
    b = empty_board(win, "play" if t in ("Q-09", "Q-15") else "set")
    bars = b["bars"]
    s = q["answer"] if t == "Q-11" else q.get("scale")
    scale_cells = (M.CELLS[M.kind_of(s)] + [12]) if s else []
    stand = stand_of(q)
    # 서 있는 막대: 판정 뒤에는 정답의 모습
    if not done:
        up = stand
    elif t in ("Q-01", "Q-03a", "Q-03b", "Q-11", "Q-14"):
        up = scale_cells
    elif t in ("Q-02", "Q-13"):
        up = [0, 12] + q["answer"]
    elif t == "Q-12":
        up = stand + [6]
    else:
        up = stand
    for c in up:
        bars[c]["up"] = True
    # 깃발
    flags = [] if forest else [0, 12]
    if t in ("Q-09", "Q-11"):
        flags = [c for c in flags if bars[c]["up"]]
    if done and t == "Q-05":
        flags = [q["answer"]]
    if done and t == "Q-06":
        flags = [9 if M.kind_of(s) == "M" else 3]
    for c in flags:
        bars[c]["flag"] = True
    # 표시
    if not done:
        if t == "Q-01":
            for c in q["locked"]:
                bars[c]["lock"] = True
        if t == "Q-14":
            bars[q["cell"]]["blink"] = True
        if t == "Q-11":
            for c in up:
                bars[c]["glow"] = True
    else:
        glow = {"Q-03a": lambda: [q["answer"]], "Q-03b": lambda: [q["home_cell"]], "Q-05": lambda: [q["answer"]],
                "Q-10": lambda: q["answer"], "Q-11": lambda: stand, "Q-14": lambda: [q["cell"]],
                "Q-15": lambda: q["answer"]}.get(t, lambda: [])()
        for c in glow:
            bars[c]["glow"] = True
    # 이름표와 계이름
    lab = M.sid(M.root_of(s), "b") if (t == "Q-12" and done) else s
    lab_kind = M.kind_of(lab) if lab else None
    for bar in bars:
        k = bar["cell"]
        if t == "Q-15" and not done:
            bar["label"] = []
            continue
        in_scale = (not forest) and lab is not None and (k % 12) in M.CELLS[lab_kind]
        if done and in_scale and bar["up"]:
            bar["label"] = [M.bar_name(lab, k)]
            bar["solfege"] = sol_of(lab_kind, k)
            bar["degree"] = deg_of(lab_kind, k)
        elif (not done) and (not forest) and s and k in (0, 12) and t in NAMED:
            bar["label"] = [M.pretty(M.root_of(s))]
    if lab_kind == "b" and bars[6]["up"] and (done or t == "Q-09"):
        bars[6]["blue"] = True
    if forest and done:
        for name, c in M.forest_cells(win["variant"]).items():
            bars[c]["solfege"] = name
    return b


def pair_boards(q):
    first = q["pair"][0]
    out = []
    for cur in q["pair"]:
        b = empty_board(M.home_window(first), "set")
        kind = M.kind_of(cur)
        off = (M.pc(M.root_of(cur)) - M.pc(M.root_of(first))) % 12
        for c in M.CELLS[kind]:
            at = (off + c) % 12
            for cell in ([0, 12] if at == 0 else [at]):
                bar = b["bars"][cell]
                bar["up"] = True
                bar["label"] = [M.bar_name(cur, c)]
                bar["solfege"] = sol_of(kind, c)
                bar["degree"] = deg_of(kind, c)
        for cell in ([0, 12] if off == 0 else [off]):
            b["bars"][cell]["flag"] = True
        b["caption"] = M.scale_name(cur)
        out.append(b)
    return out


def scale_board(s, mode="play"):
    b = empty_board(M.home_window(s), mode)
    kind = M.kind_of(s)
    for c in M.CELLS[kind] + [12]:
        bar = b["bars"][c]
        bar["up"] = True
        bar["label"] = [M.bar_name(s, c)]
        bar["solfege"] = sol_of(kind, c)
        bar["degree"] = deg_of(kind, c)
    b["bars"][0]["flag"] = True
    b["bars"][12]["flag"] = True
    if kind == "b":
        b["bars"][6]["blue"] = True
    return b


def compact_board(b):
    """검증 자료에 적는 짧은 모양: [창의 첫 음, 모드, 막대 13개([이름표, 계이름, 번호, 표시 비트]), 붙인 이름]."""
    if b is None:
        return None
    rows = []
    for bar in b["bars"]:
        bits = (1 if bar["up"] else 0) | (2 if bar["flag"] else 0) | (4 if bar["lock"] else 0) | \
               (8 if bar["glow"] else 0) | (16 if bar["blink"] else 0) | (32 if bar["blue"] else 0) | \
               (64 if bar["row"] == "back" else 0)
        rows.append(["/".join(bar["label"]), bar["solfege"] or "", bar["degree"] or "", bits])
    return [b["window"]["base"], b["window"]["kind"] + (":" + b["window"]["variant"] if "variant" in b["window"] else ""),
            b["mode"], rows, b.get("caption", "")]


# ---------- 판 진행 (R-60~R-62, 7.5절) ----------
def start_session(st):
    return {"st": st, "mid": st["mid"], "qs": st["qs"], "retry_qs": [], "index": 0, "tries": 0, "waiting": False,
            "results": [], "retry_queue": [], "phase": "main", "used_help": False}


def current(S):
    if S["phase"] == "main":
        return S["qs"][S["index"]]
    if S["phase"] == "retry":
        return S["retry_qs"][S["index"]]
    return None


def s_answer(S, ans):
    q = current(S)
    assert q is not None and not S["waiting"]
    j = judge_pub(q, ans)
    S["tries"] += 1
    if j["result"] == "wrong" and S["tries"] < M.attempts_allowed(q):
        return j, "again"
    S["waiting"] = True
    ok = j["result"] == "ok"
    if S["phase"] == "main":
        S["results"].append(("ok" if S["tries"] == 1 else "retry") if ok else "miss")
        if not ok and len(S["retry_queue"]) < 2:
            S["retry_queue"].append(q["slot"])
    return j, ("ok" if ok else "reveal")


def s_next(S):
    assert S["waiting"]
    S["tries"] = 0
    S["waiting"] = False
    if S["phase"] == "main":
        if S["index"] + 1 < len(S["qs"]):
            S["index"] += 1
            return None
        if S["retry_queue"]:
            idx = [[q["slot"] for q in S["qs"]].index(sl) for sl in S["retry_queue"]]
            S["retry_qs"] = retry_questions(S["st"], idx)
            S["phase"] = "retry"
            S["index"] = 0
            return "T-81"
        S["phase"] = "done"
        return None
    if S["index"] + 1 < len(S["retry_qs"]):
        S["index"] += 1
        return None
    S["phase"] = "done"
    return None


def first_ok(S):
    return sum(1 for r in S["results"] if r == "ok")


# ---------- 기록과 열림 (R-62~R-67, R-70, 12.1절) ----------
UNITS = [1, 2, 3, 4, 5]
DEFAULT_SETTINGS = {"sound": True, "backing": True, "solfege": True, "motion": "auto", "earOnly": False}


def empty_progress():
    return {"v": 1, "stars": {}, "plays": {}, "slots": {}, "shoots": {},
            "seen": {"sound": False, "intro": {}}, "settings": dict(DEFAULT_SETTINGS)}


def unlocked(p, open_units=0):
    got = M.unlocked(p["stars"], open_units)
    return [m for m in M.MISSION_IDS if m in got]


def unit_missions(unit):
    return [m for m in M.MISSION_IDS if m.startswith(f"{unit}-")]


def review_open(p, unit, open_units=0):
    return unit <= open_units or all(p["stars"].get(m, 0) >= 1 for m in unit_missions(unit))


def review_unit(mid):
    return int(mid[1]) if re.fullmatch(r"R[1-5]", mid) else None


def sheet_for(p, mid, link=None):
    link = link or {}
    attempt = 0 if "seed" in link else p["plays"].get(mid, 0)
    base = link.get("seed", M.BASE_SEED)
    u = review_unit(mid)
    return review_state(u, attempt, p["slots"], base) if u else sheet_state(mid, attempt, base)


def record_start(p, mid):
    p = json.loads(json.dumps(p))
    p["plays"][mid] = p["plays"].get(mid, 0) + 1
    return p


def apply_session(p, S):
    assert S["phase"] == "done"
    before = unlocked(p)
    rev_before = [u for u in UNITS if review_open(p, u)]
    n = json.loads(json.dumps(p))
    for q, r in zip(S["qs"], S["results"]):
        n["slots"][q["slot"]] = r
    u = review_unit(S["mid"])
    total = len(S["qs"])
    fo = first_ok(S)
    got = 0
    shoot = shoot_new = False
    if u:
        shoot = fo >= 6
        shoot_new = shoot and not p["shoots"].get(str(u))
        if shoot:
            n["shoots"][str(u)] = True
    else:
        got = M.stars(total, fo, S["used_help"])
        n["stars"][S["mid"]] = max(p["stars"].get(S["mid"], 0), got)
    opened = [m for m in unlocked(n) if m not in before]
    unit_opened = None
    if opened and opened[0].endswith("-1"):
        unit_opened = int(opened[0][0])
    rev_opened = [x for x in UNITS if review_open(n, x) and x not in rev_before]
    summary = {"missionId": S["mid"], "review": bool(u), "total": total, "firstOk": fo,
               "threshold": -(-total * 3 // 4), "stars": got, "best": 0 if u else n["stars"][S["mid"]],
               "opened": opened, "unitOpened": unit_opened, "reviewOpened": rev_opened[0] if rev_opened else None,
               "shoot": shoot, "shootNew": shoot_new}
    return n, summary


SLOT_IDS = [f"{m[0]}#{i + 1}" for m in M.MISSIONS for i in range(len(m[2]))]
PLAY_IDS = M.MISSION_IDS + [f"R{u}" for u in UNITS]


def read_progress(raw):
    out = empty_progress()
    data = raw
    if isinstance(raw, str):
        try:
            data = json.loads(raw)
        except ValueError:
            return out
    if not isinstance(data, dict) or data.get("v") != 1 or isinstance(data.get("v"), bool):
        return out
    parts = {}
    for key in ("stars", "plays", "slots", "shoots", "seen", "settings"):
        if key in data:
            if not isinstance(data[key], dict):
                return out
            parts[key] = data[key]
        else:
            parts[key] = {}

    def is_int(x):
        return isinstance(x, int) and not isinstance(x, bool) or (isinstance(x, float) and x.is_integer())

    for m in M.MISSION_IDS:
        v = parts["stars"].get(m)
        if is_int(v) and v in (1, 2, 3):
            out["stars"][m] = int(v)
    for m in PLAY_IDS:
        v = parts["plays"].get(m)
        if is_int(v) and v >= 0:
            out["plays"][m] = int(v)
    for s in SLOT_IDS:
        v = parts["slots"].get(s)
        if isinstance(v, str) and v in ("ok", "retry", "miss"):
            out["slots"][s] = v
    for u in UNITS:
        if parts["shoots"].get(str(u)) is True:
            out["shoots"][str(u)] = True
    if parts["seen"].get("sound") is True:
        out["seen"]["sound"] = True
    intro = parts["seen"].get("intro")
    if isinstance(intro, dict):
        for u in UNITS:
            if intro.get(str(u)) is True:
                out["seen"]["intro"][str(u)] = True
    st = parts["settings"]
    for k in ("sound", "backing", "solfege", "earOnly"):
        if isinstance(st.get(k), bool):
            out["settings"][k] = st[k]
    if st.get("motion") in ("auto", "on", "off"):
        out["settings"]["motion"] = st["motion"]
    return out


# ---------- 수업 링크 (R-70) ----------
def parse_class_link(search):
    out = {}
    seen = set()
    body = search[1:] if search.startswith("?") else search
    for part in body.split("&"):
        if not part:
            continue
        key, eq, value = part.partition("=")
        if key in seen:
            continue
        seen.add(key)
        if key == "open" and re.fullmatch(r"[1-5]", value):
            out["open"] = int(value)
        elif key == "seed" and re.fullmatch(r"[0-9]{1,10}", value) and int(value) <= 4294967295:
            out["seed"] = int(value)
        elif key == "sound" and value == "off":
            out["soundOff"] = True
        elif key == "stage" and value in M.MISSION_IDS:
            out["stage"] = value
    return out


# ---------- 소리 계획 (10.4, 10.5절) ----------
def echo_plan(q, gap=0.6):
    base = window_of(q)["base"]
    return [{"at": i * gap, "cell": c, "midi": base + c} for i, c in enumerate(q["answer"])]


def wind_plan(win, up, rnd, count=8, gap=0.18, lead=0.08):
    out = []
    last = -1
    for i in range(count):
        pool = [c for c in up if c != last] or list(up)
        if not pool:
            break
        cell = pool[int(rnd() * len(pool))]
        last = cell
        out.append({"at": lead + i * gap, "cell": cell, "midi": win["base"] + cell})
    return out


def clash_plan(win, pairs, gap=0.5):
    if not pairs:
        return []
    out = []
    for i in (0, 1):
        a, b = pairs[i % len(pairs)]
        out.append({"at": i * gap, "cells": [a, b], "midis": [win["base"] + a, win["base"] + b]})
    return out


def backing_bars(s):
    root = M.root_of(s)
    kind = M.kind_of(s)
    low = M.base_midi(M.pc(root)) - 12

    def bar(letters, semis, minor, seventh):
        r = low + semis % 12
        tones = [r, r + (3 if minor else 4), r + 7]
        if seventh:
            tones.append(r + 10)
        name = M.pretty(M.by_iv(root, [(letters, semis)])[0])
        fifth = r + 7
        if fifth > low + 12:
            fifth -= 12
        return {"symbol": name + ("m" if minor else "") + ("7" if seventh else ""), "root": r, "fifth": fifth, "tones": tones}

    if kind == "M":
        return [bar(0, 0, False, False), bar(5, 9, True, False), bar(3, 5, False, False), bar(0, 0, False, False)]
    if kind == "m":
        return [bar(0, 0, True, False), bar(3, 5, True, False), bar(0, 0, True, False), bar(0, 0, True, False)]
    i7, iv7, v7 = bar(0, 0, False, True), bar(3, 5, False, True), bar(4, 7, False, True)
    return [i7, i7, i7, i7, iv7, iv7, i7, i7, v7, iv7, i7, i7]


def backing_plan(s, beat=0.6):
    bars = backing_bars(s)
    ev = []
    for i, b in enumerate(bars):
        t = i * 4 * beat
        ev.append({"at": t, "bar": i, "beat": 1, "kind": "drum", "midis": [b["root"]], "symbol": b["symbol"]})
        ev.append({"at": t + beat, "bar": i, "beat": 2, "kind": "chord", "midis": b["tones"], "symbol": b["symbol"]})
        ev.append({"at": t + 2 * beat, "bar": i, "beat": 3, "kind": "drum", "midis": [b["fifth"]], "symbol": b["symbol"]})
        ev.append({"at": t + 3 * beat, "bar": i, "beat": 4, "kind": "chord", "midis": b["tones"], "symbol": b["symbol"]})
    return {"bars": bars, "events": ev, "length": len(bars) * 4 * beat}


# ---------- 지문 ----------
def canon(obj):
    """열쇠를 차례로 늘어놓고 빈칸을 없앤 JSON 글."""
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def fnv(text):
    """FNV-1a 32비트 (UTF-8 바이트). 여덟 자리 16진수."""
    h = 0x811C9DC5
    for b in text.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def fp(obj):
    return fnv(canon(obj))
