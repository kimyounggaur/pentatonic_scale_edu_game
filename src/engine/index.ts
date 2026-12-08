/**
 * 펜타 판다 규칙 엔진 (설계서 7.4절).
 * 화면을 모르는 순수 함수만 들어 있다. 화면·소리·저장은 이 함수들을 부르기만 하고 규칙을 따로 갖지 않는다.
 */

// 난수
export { BASE_SEED, makeRng, missionSeed, mulberry32, type Rng } from "./rng";

// 음과 음계, 이름표, 창
export {
  BLUES,
  CELLS,
  KIND_NAME,
  MAJOR,
  MINOR,
  SCALES,
  VARIANTS,
  barName,
  baseMidi,
  blackCount,
  cellsOf,
  chordScale,
  chordSpell,
  chordSymbol,
  chordTones,
  degreeName,
  forestCells,
  forestStand,
  forestWindow,
  frequency,
  homeWindow,
  isBlackKey,
  kindOf,
  midiAt,
  neutralLabel,
  neutralName,
  parallel,
  pitchClass,
  pitchClasses,
  pretty,
  relative,
  rootOf,
  scaleId,
  scaleName,
  solfegeName,
  spell,
} from "./music";

// 판
export {
  MISSIONS,
  MISSION_IDS,
  UNITS,
  UNIT_NAMES,
  missionName,
  missionOf,
  missionsOfUnit,
  reviewId,
  reviewUnit,
  type Mission,
} from "./missions";

// 문제
export { makeRetryQuestions, makeReviewSheet, makeSheet, melody, shiftVariants } from "./sheet";

// 판정
export {
  answerSpace,
  attemptsAllowed,
  correctAnswer,
  echoCheck,
  hasAdjacent,
  judge,
  judgementText,
  reveal,
  revealText,
} from "./judge";

// 누르기
export { checkGuide, confirmLabel, needCount, pickLimit, pressBar, toggle, type Press } from "./input";

// 실로폰의 모습
export { boardFor, pairBoards, scaleBoard, type BarView, type Board } from "./board";

// 화면 치수
export {
  ARRANGEMENT,
  FIXED,
  SIZES,
  barBox,
  cellWidth,
  pairXyloHeight,
  playZones,
  setZones,
  usedWidth,
  xyloHeight,
  xyloWidth,
  type Arrangement,
  type BarBox,
  type Zone,
} from "./layout";

// 판 진행
export {
  answer,
  currentQuestion,
  firstOkCount,
  markHelp,
  next,
  stars,
  starsFor,
  startSession,
  type Outcome,
} from "./session";

// 기록
export {
  DEFAULT_SETTINGS,
  SAVE_KEY,
  applySession,
  clearRecords,
  emptyProgress,
  introDue,
  markIntroSeen,
  markSoundSeen,
  readProgress,
  recordStart,
  reviewOpen,
  sheetFor,
  shootCount,
  starThreshold,
  totalStars,
  unlocked,
  withSettings,
  type Summary,
} from "./progress";

// 수업
export { parseClassLink } from "./classlink";

// 글
export {
  fill,
  guideTemplate,
  introScript,
  label,
  notebookCards,
  optionLabel,
  orderParts,
  orderText,
  placeholders,
  relationText,
  scaleNameLines,
  stem,
  stemIds,
  text,
  type Intro,
  type IntroStep,
  type NotebookCard,
  type Stem,
} from "./texts";

// 표에 없는 화면의 글과 낭독기용 말
export {
  APP_NAME,
  APP_TAGLINE,
  FRAME_SPEECH,
  barSpeech,
  countText,
  dotsSpeech,
  introTitle,
  retryBadge,
  starConditions,
  starTotalText,
  starsSpeech,
} from "./ui";

// 소리 계획
export {
  backingBars,
  backingPlan,
  clashPlan,
  echoPlan,
  homeMidi,
  lowMidis,
  windPlan,
  type BackingBar,
  type BackingEvent,
  type ClashEvent,
  type NoteEvent,
} from "./plans";

export type * from "./types";
