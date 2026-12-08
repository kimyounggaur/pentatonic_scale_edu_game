/**
 * 기록과 설정의 저장소 (설계서 12.1절, 13.3절, R-72).
 * 기기의 저장소(localStorage)에 열쇠 `penta-panda-v1` 하나로, 12.1절의 모양 그대로 적는다.
 * 규칙은 엔진에 있고, 이 저장소는 엔진을 부르고 결과를 맡아 두고 기기에 적는 일만 한다.
 */
import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import {
  SAVE_KEY,
  applySession,
  clearRecords,
  emptyProgress,
  markIntroSeen,
  markSoundSeen,
  readProgress,
  recordStart,
  withSettings,
  type Progress,
  type Session,
  type Settings,
  type Summary,
} from "../engine";

interface SaveState {
  progress: Progress;
  /** 기기의 기록을 읽었는가. 읽기 전에는 처음 화면의 주 단추를 비워 둔다 (13.3절) */
  ready: boolean;
  /** 판을 시작했다고 적는다. 도중에 나가도 다음 회차는 하나 올라간다 */
  startMission: (missionId: string) => void;
  /** 끝난 판을 적고 결과 화면에 보일 것을 돌려준다 */
  finishMission: (session: Session) => Summary;
  seeIntro: (unit: number) => void;
  seeSoundNotice: () => void;
  changeSettings: (patch: Partial<Settings>) => void;
  /** 기록 지우기. 설정은 남는다 */
  clear: () => void;
}

type Saved = Pick<SaveState, "progress">;

/**
 * 읽을 때는 엔진의 readProgress가 모양을 살핀다(깨진 글이면 빈 기록).
 * 저장할 수 없는 환경(사생활 보호 모드 등)에서는 알리지 않고 기록 없이 진행한다.
 */
const storage: PersistStorage<Saved> = {
  getItem: (name) => {
    try {
      const raw = window.localStorage.getItem(name);
      return raw === null ? null : { state: { progress: readProgress(raw) }, version: 1 };
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, JSON.stringify(value.state.progress));
    } catch {
      // 저장할 수 없는 환경
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // 저장할 수 없는 환경
    }
  },
};

export const useSave = create<SaveState>()(
  persist(
    (set, get) => ({
      progress: emptyProgress(),
      ready: false,
      startMission: (missionId) => set({ progress: recordStart(get().progress, missionId) }),
      finishMission: (session) => {
        const done = applySession(get().progress, session);
        set({ progress: done.progress });
        return done.summary;
      },
      seeIntro: (unit) => set({ progress: markIntroSeen(get().progress, unit) }),
      seeSoundNotice: () => set({ progress: markSoundSeen(get().progress) }),
      changeSettings: (patch) => set({ progress: withSettings(get().progress, patch) }),
      clear: () => set({ progress: clearRecords(get().progress) }),
    }),
    {
      name: SAVE_KEY,
      version: 1,
      storage,
      partialize: (state): Saved => ({ progress: state.progress }),
      // 정적 내보내기는 화면을 미리 그려 둔다. 그때는 기기의 기록이 없으므로 읽는 시점을 화면이 뜬 뒤로 미룬다
      skipHydration: true,
    },
  ),
);

/** 화면이 처음 그려진 뒤에 한 번 부른다(useEffect 안에서). 기기의 기록을 읽고 ready를 켠다 */
export function loadSave(): void {
  void Promise.resolve(useSave.persist.rehydrate()).finally(() => {
    useSave.setState({ ready: true });
  });
}
