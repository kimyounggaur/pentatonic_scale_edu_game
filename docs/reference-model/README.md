# 규칙 모형 (파이썬)

참조 엔진과 견줄 검증 자료를 만드는 데 쓴 파일이다. 앱을 만드는 데에는 쓰지 않는다. 규칙이나 화면의 글을 바꿀 때만 쓴다.

| 파일 | 내용 |
|---|---|
| `model.py` | 규칙 모형. 설계서 6장을 파이썬으로 옮긴 것: 난수, 음계, 문제 만들기, 판정, 별, 열림 |
| `texts.py` | 화면의 글 자료 (설계서 11장, 부록 B·D의 표가 여기서 나온다) |
| `model_ext.py` | 모형의 덧붙임: 자료의 모양(7.3절), 다시 풀기, 실로폰의 모습, 판 진행, 기록, 수업 링크, 소리 계획. 참조 엔진과 따로 적은 것이다 |
| `gen_golden.py` | 검증 자료를 만든다 → `../reference-engine/src/engine/__tests__/golden/*.json` |
| `gen_texts.py` | 글 자료를 엔진의 파일로 뽑는다 → `../reference-engine/src/engine/texts.data.ts` |

## 규칙이나 글을 바꿀 때

1. `model.py`(규칙)나 `texts.py`(글)를 고친다. 덧붙임에 든 규칙이면 `model_ext.py`를 고친다.
2. `python3 gen_texts.py` 와 `python3 gen_golden.py` 를 돌린다(파이썬 3.10 이상. 다른 꾸러미는 필요 없다).
3. 참조 엔진(`../reference-engine/src/engine/`)의 같은 곳을 고친다.
4. `../reference-engine`에서 `npm test`가 통과하는지 본다.
5. 설계서의 그 절을 고친다.
6. 고친 `src/engine` 폴더를 앱에 다시 가져다 놓는다.

넷이 늘 함께 가야 한다: 규칙 모형, 검증 자료, 참조 엔진, 설계서. 설계서를 만든 대화에서 하는 것이 안전하다(설계서의 표와 검산도 그 대화의 작업 폴더에 있다).

## 지문

검증 자료의 '지문'은 값을 열쇠의 차례대로 늘어놓고 빈칸을 없앤 JSON 글의 FNV-1a 32비트 값(UTF-8 바이트, 여덟 자리 16진수)이다. 파이썬 쪽은 `model_ext.py`의 `canon`과 `fnv`, 엔진 쪽은 `__tests__/helpers.ts`의 `canon`과 `fnv`가 같은 값을 낸다.
