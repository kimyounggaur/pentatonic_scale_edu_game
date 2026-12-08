<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->


## 펜타 판다 작업 규칙

이 프로젝트는 펜타토닉 스케일을 배우는 모바일 게임 웹앱 「펜타 판다」다. 개발을 맡긴 사람은 개발자가 아니다. 한국어로 일하고 한국어로 보고한다.

### 기준이 되는 문서

- 설계서: docs/02_상세설계서_v1.1.md. 화면, 규칙, 글, 치수의 기준이다. 절 번호(8.4절)와 번호(R-52, T-31, Q-02, L-08)로 찾는다. 길기 때문에 그 단계에 필요한 절만 읽는다.
- 프롬프트 설계서: docs/01_프롬프트설계서.md. 단계별 지시문이 있다. 사람이 한 단계씩 붙여 넣는다.
- 시안: docs/reference-prototype/src/. 모양과 움직임이 설계서에 적혀 있지 않으면 시안의 것을 따른다. 시안은 구조가 다르므로(한 파일, 프레임워크 없음) 코드를 그대로 옮기지 말고 모양과 수치만 참고한다.
- 설계서와 지시문이 서로 다르거나, 어디에도 없는 것을 정해야 하면 멋대로 정하지 말고 멈추고 물어본다.

### 반드시 지킬 것

1. 엔진은 고치지 않는다. src/engine/ 아래의 파일(시험과 검증 자료 포함)은 docs/reference-engine에서 가져온 것이고, 규칙 모형과 값 하나까지 견주어 놓았다. 시험이 실패하면 엔진이 아니라 방금 만든 코드와 설정을 본다. 엔진을 고쳐야만 한다고 판단되면 고치지 말고 멈추고 까닭을 보고한다. src/audio/의 tuning.ts, synth.ts, player.ts와 src/store/save.ts도 가져온 파일이다. 값을 바꿀 때는 tuning.ts만 고친다.
2. 규칙을 화면에 다시 짓지 않는다. 문제 만들기, 판정, 별, 열림, 회차, 이름표, 누르기 규칙, 치수는 엔진의 함수를 부른다(설계서 7.4절, src/engine/index.ts). 화면 파일에 정답을 가리는 조건문이나 별을 세는 식을 쓰지 않는다.
3. 화면의 글을 직접 적지 않는다. 주문, 안내, 단추, 대본, 수첩, 제목, 낭독기용 말은 엔진의 text, label, orderText, judgementText, revealText, introScript, notebookCards와 ui.ts의 함수에서 꺼낸다. 예외는 견본 화면(/lab)의 글과 정보 화면(S-9)의 글꼴·라이선스 표기뿐이다.
4. 색과 글꼴은 src/app/globals.css의 변수로만 쓴다. 소리의 수치는 src/audio/tuning.ts에만 적는다. 화면 치수는 src/engine/layout.ts의 값을 쓴다.
5. docs/ 폴더는 참고 자료다. 고치지 않는다. 가져다 놓은 파일 가운데 src/engine, src/audio, src/store/save.ts는 내용을 고치지 않는다(tuning.ts의 값만 예외). src/app/globals.css와 layout.tsx는 출발점이다. 필요한 것(움직임, 부품의 모양)을 더해도 되지만, 들어 있는 색과 글꼴의 변수는 바꾸지 않는다.
6. 지금 단계의 일만 한다. 다음 단계의 것을 미리 만들지 않는다. 지시문에 없는 꾸러미를 설치하지 않는다(필요하면 까닭을 말하고 묻는다). 설치된 도구의 버전을 올리지 않는다.
7. 그림은 모두 SVG 도형으로 그린다(설계서 9장). 그림 파일과 소리 파일을 쓰지 않는다. 부품 하나가 그림 하나를 맡게 해서 나중에 바꿀 수 있게 한다(9.8절).
8. 폰 세로 화면이 기준이다(폭 320~480px). 누르는 것은 button 요소로 만들고 높이는 44px 이상으로 한다. 막대는 손가락이 닿는 순간(pointerdown)에 소리를 내고, 소리를 낸 다음에 화면을 다시 그린다.
9. 서버 기능을 쓰지 않는다. 정적 내보내기(output: 'export')로 빌드되어야 한다. 브라우저에만 있는 것(window, localStorage, AudioContext)은 화면이 뜬 뒤에만 쓴다. 앱은 한 장(src/app/page.tsx)이고, 화면은 nav 저장소의 상태로 바꾼다. 주소는 바뀌지 않는다.

### 단계를 마칠 때

1. npm run check를 돌린다(시험, 타입 검사, 형식 검사, 정적 빌드). 통과할 때까지 고친다. 세 번 고쳐도 통과하지 못하면 멈추고 보고한다. 검사를 끄거나, 시험을 지우거나, 엔진을 고쳐서 통과시키지 않는다.
2. git 커밋을 한다. 메시지는 "N단계: 한 일"의 형식으로 한국어로 쓴다. 원격 저장소에 올리는 일(push)은 사람이 한다.
3. 아래의 다섯 줄로 보고한다. 쉬운 말로 쓰고, 내부 용어와 로그를 길게 늘어놓지 않는다.
   - 만든 것: 무엇이 생겼고 어디서 볼 수 있는지
   - 확인한 것: npm run check의 결과(시험 통과 수)와 그 밖에 직접 돌려 본 것
   - 직접 확인하실 것: 사람이 눈과 귀로 봐야 하는 것. 어디를 열어 무엇을 누르는지 차례로
   - 설계서와 다르게 한 것: 없으면 "없음"
   - 하지 못한 것과 확인하지 못한 것: 없으면 "없음"

### 알아 둘 것

- 견본 화면은 http://localhost:3000/lab 이다(npm run dev). 부품과 소리를 눈과 귀로 확인하는 곳이다. 21단계 전까지는 배포한 주소에서도 열린다.
- 엔진, 소리, 저장소 파일은 서로를 상대 경로로 부른다. 화면 파일은 "@/engine"처럼 별칭을 써도 된다.
- 효과(useEffect) 안에서 useState의 set 함수를 곧바로 부르면 형식 검사에 걸린다.
- SVG 요소에 CSS로 transform을 주면 그 요소의 transform 속성이 무시된다. 움직이는 도형은 g 요소로 한 번 감싼다.
- 연출을 건너뛰게 한 바로 그 누르기의 click만 삼킨다. 건너뛴 뒤 얼마 동안 모든 click을 삼키면 곧바로 누른 [다음]이 먹힌다.
- Tailwind의 색 변수는 globals.css에 @theme static으로 적혀 있어서 SVG의 fill과 stroke에 var(--color-forest)처럼 바로 쓸 수 있다.
- display를 정한 요소에는 hidden 속성이 듣지 않는다. globals.css에 [hidden] 규칙이 들어 있다.
