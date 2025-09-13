import { create } from 'zustand';
import type { Scene, Cue } from '../../packages/shared/src/types';

export const useStore = create<{
  scene: Scene | null;
  cue: Cue | null;
  setScene: (scene: Scene) => void;
  setCue: (cue: Cue) => void;
}>(set => ({
  scene: null,
  cue: null,
  setScene: scene => set({ scene }),
  setCue: cue => set({ cue }),
}));
