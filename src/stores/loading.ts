"use client";

import { create } from "zustand";

/**
 * Real loading progress. Every piece of work the chamber needs before it can
 * be shown registers a task with a weight and reports 0..1 as it goes:
 * fonts, the WebGL engine chunk, procedural texture generation and shader
 * compilation. The preloader shows the weighted sum, never a fake timer.
 */
interface Task {
  weight: number;
  progress: number;
}

interface LoadingState {
  tasks: Record<string, Task>;
  register: (id: string, weight: number) => void;
  report: (id: string, progress: number) => void;
  /** Mark a task as not needed (e.g. WebGL unavailable) */
  drop: (id: string) => void;
}

export const useLoading = create<LoadingState>((set) => ({
  tasks: {},
  register: (id, weight) =>
    set((s) => (s.tasks[id] ? s : { tasks: { ...s.tasks, [id]: { weight, progress: 0 } } })),
  report: (id, progress) =>
    set((s) => {
      const t = s.tasks[id];
      if (!t) return { tasks: { ...s.tasks, [id]: { weight: 1, progress } } };
      if (progress <= t.progress) return s;
      return { tasks: { ...s.tasks, [id]: { ...t, progress: Math.min(1, progress) } } };
    }),
  drop: (id) =>
    set((s) => {
      const next = { ...s.tasks };
      delete next[id];
      return { tasks: next };
    }),
}));

export function totalProgress(tasks: Record<string, Task>): number {
  let w = 0;
  let p = 0;
  for (const t of Object.values(tasks)) {
    w += t.weight;
    p += t.weight * t.progress;
  }
  return w === 0 ? 0 : p / w;
}

/** Tasks the chamber registers up front so the bar can't hit 100% early. */
export const LOADING_TASKS = {
  fonts: { id: "fonts", weight: 1 },
  engine: { id: "engine", weight: 2 },
  textures: { id: "textures", weight: 5 },
  shaders: { id: "shaders", weight: 2 },
} as const;
