import { create } from "zustand";
import { parseClassLink, type ClassLink } from "../engine";

export type Screen = "home" | "map" | "intro" | "play" | "result" | "notebook" | "playground" | "settings" | "about";
export interface NavData { unit?: number; missionId?: string; inPlay?: boolean; fromMap?: boolean; }
interface NavState {
  screen: Screen;
  data: NavData;
  link: ClassLink;
  initialize: (search: string) => ClassLink;
  go: (screen: Screen, data?: NavData) => void;
}
export const useNav = create<NavState>((set) => ({
  screen: "home", data: {}, link: {},
  initialize: (search) => {
    const link = parseClassLink(search);
    set({ link });
    return link;
  },
  go: (screen, data = {}) => set({ screen, data }),
}));
