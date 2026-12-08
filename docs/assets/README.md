# 바탕 파일

앱에 그대로 가져다 놓는 파일이다. 어느 단계에서 어디에 놓는지는 `../01_프롬프트설계서.md`의 지시문에 적혀 있다.

| 파일 | 놓는 곳 | 단계 | 확인한 것 |
|---|---|---|---|
| `app/globals.css` | `src/app/globals.css` | 3 | 시험 설치한 앱에서 빌드. 색과 글꼴의 변수가 모두 나온다 |
| `app/layout.tsx` | `src/app/layout.tsx` | 3 | 빌드한 앱을 브라우저로 열어 네 글꼴이 불러와진다 |
| `fonts/noto-music-flat-sharp.woff2` | `public/fonts/` | 3 | ♭과 ♯이 이 글꼴로 그려진다 |
| `audio/tuning.ts` | `src/audio/` | 5 | 소리와 빠르기의 값. 폰에서 듣고 이 파일만 고친다 |
| `audio/synth.ts` | `src/audio/` | 5 | 시안의 소리 코드와 같은 최댓값을 낸다(브라우저에서 여섯 경우) |
| `audio/player.ts` | `src/audio/` | 5 | 타입 검사와 형식 검사. 소리가 실제로 나는지는 사람이 들어야 한다 |
| `store/save.ts`, `store/save.test.ts` | `src/store/` | 7 | 시험 5개. 빌드한 앱을 브라우저로 열어 읽기, 쓰기, 새로 고침, 깨진 글을 확인했다 |

`store/save.ts`는 엔진을 상대 경로(`../engine`)로 부른다. `src/store/`에 그대로 놓아야 한다. `audio/`의 세 파일은 서로만 부른다.
