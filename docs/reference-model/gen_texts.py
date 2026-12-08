#!/usr/bin/env python3
"""글 자료(design/texts.py)를 참조 엔진의 texts.data.ts로 뽑는다."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
for cand in (os.path.join(HERE, "..", "..", "design"), HERE):
    if os.path.exists(os.path.join(cand, "texts.py")):
        sys.path.insert(0, cand)
        break
import texts as X  # noqa: E402


def engine_dir():
    """참조 엔진의 폴더. 개발 묶음 안에서는 ../reference-engine이다."""
    for cand in (os.path.join(HERE, "..", "reference-engine"),
                 os.path.join(HERE, "..", "penta-panda", "docs", "reference-engine")):
        if os.path.isdir(cand):
            return cand
    raise SystemExit("reference-engine 폴더를 찾지 못했다")


data = {
    "orders": {k: {"type": v[0], "text": v[1]} for k, v in X.ORDERS.items()},
    "guides": {k: {"when": v[0], "text": v[1]} for k, v in X.T.items()},
    "labels": X.L,
    "relations": [X.REL_TEXT[0], X.REL_TEXT[1], X.REL_TEXT[2]],
    "stems": X.STEMS,
    "intros": {str(k): {"title": v[0], "steps": [{"who": s[0], "line": s[1], "screen": s[2], "todo": s[3]} for s in v[1]]}
               for k, v in X.INTRO.items()},
    "notebook": [{"id": n[0], "title": n[1], "lines": n[2]} for n in X.NOTEBOOK],
}
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(engine_dir(), "src", "engine", "texts.data.ts")
body = json.dumps(data, ensure_ascii=False, indent=2)
head = ("/**\n * 화면의 글 (설계서 11장, 부록 B·D).\n"
        " * 규칙 모형의 글 자료에서 만든 파일이다. 글을 고치려면 설계서의 표와 함께 고친다.\n */\n")
open(out, "w", encoding="utf-8").write(head + "export const TEXT_DATA = " + body + ";\n")
print("texts.data.ts", os.path.getsize(out), "bytes",
      {k: len(v) for k, v in data.items()})
