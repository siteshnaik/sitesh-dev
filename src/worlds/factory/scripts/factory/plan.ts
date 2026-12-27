import { TONE } from './toon';

/** Where everything stands. "wide" suits desktops and sideways tablets, "tall" suits phones and upright tablets. */
export type Job = 'hold' | 'point' | 'file' | 'box' | 'direct' | 'nap' | 'run' | 'idle';
export interface Spot { id: string; x: number; z: number; job: Job }
export interface Plan {
  key: string; w: number; d: number; belt: [number, number][]; stamp: number; hole: [number, number]; holeR: number; kick: number;
  crew: Spot[]; crates: [number, number]; table: [number, number] | null; top: number; front: number;
}

const wide: Plan = {
  key: 'wide', w: 24, d: 10.6, belt: [[-36, -1.1], [36, -1.1]], stamp: 30.2, hole: [4.7, 2.2], holeR: 1.4, kick: 40.7,
  crew: [
    { id: 'linux', x: -8.4, z: -4.1, job: 'hold' }, { id: 'cpp', x: -3.1, z: -4.1, job: 'hold' }, { id: 'php', x: 2.4, z: -4.1, job: 'hold' }, { id: 'sqlite', x: 7.6, z: -4.1, job: 'hold' },
    { id: 'mysql', x: -10, z: 3.1, job: 'file' }, { id: 'laravel', x: -4.4, z: 3, job: 'point' }, { id: 'git', x: -1.5, z: 3.7, job: 'idle' }, { id: 'dns', x: 1.6, z: 3.2, job: 'direct' },
    { id: 'docker', x: 7.9, z: 3.3, job: 'box' }, { id: 'pi', x: -14.6, z: 2.6, job: 'nap' }, { id: 'js', x: -13, z: 4.6, job: 'run' },
  ],
  crates: [10.3, 3.1], table: [-7.4, 3.3], top: 4.5, front: 5.6,
};
const tall = (crew: string[]): Plan => ({
  key: `tall${crew.length}`, w: 11.8, d: 13.4, belt: [[-22, -2.9], [4.3, -2.9], [4.3, 1.5], [-22, 1.5]], stamp: 20, hole: [1.5, -0.7], holeR: 1.15, kick: 23.5,
  crew: ([
    { id: 'linux', x: -3.9, z: -5.5, job: 'hold' }, { id: 'php', x: 0, z: -5.5, job: 'hold' }, { id: 'sqlite', x: 3.9, z: -5.5, job: 'hold' },
    { id: 'mysql', x: -4.5, z: 4.9, job: 'file' }, { id: 'laravel', x: -1.9, z: 5.1, job: 'point' }, { id: 'dns', x: 0.7, z: 4.9, job: 'direct' }, { id: 'docker', x: 3.2, z: 5.1, job: 'box' }, { id: 'pi', x: -3.4, z: 8.4, job: 'nap' },
  ] as Spot[]).filter((c) => crew.includes(c.id)),
  crates: [5, 4.4], table: null, top: 4.5, front: 7,
});

export function planFor(w: number, h: number): Plan {
  if (w / h > 1.75) return w < 560 ? { ...wide, key: 'small', crew: wide.crew.filter((c) => ['linux', 'cpp', 'php', 'sqlite', 'laravel', 'dns', 'docker'].includes(c.id)), table: null } : wide;
  return tall(w < 600 ? ['linux', 'php', 'sqlite', 'mysql', 'laravel', 'dns', 'docker'] : ['linux', 'php', 'sqlite', 'mysql', 'laravel', 'dns', 'docker', 'pi']);
}

export const LOOK: Record<string, { tone: number; square?: boolean; r: number; light?: boolean }> = {
  laravel: { tone: TONE.white, r: 1.12 }, php: { tone: TONE.zing, square: true, r: 1.05 }, mysql: { tone: TONE.pop, r: 1.1 }, docker: { tone: TONE.ink, r: 1.05, light: true },
  linux: { tone: TONE.white, square: true, r: 1.05 }, sqlite: { tone: TONE.zing, r: 1.02 }, js: { tone: TONE.pop, r: 0.95 }, cpp: { tone: TONE.ink, square: true, r: 1.08, light: true },
  dns: { tone: TONE.white, r: 1 }, git: { tone: TONE.zing, r: 0.92 }, pi: { tone: TONE.pop, square: true, r: 0.78 },
};
