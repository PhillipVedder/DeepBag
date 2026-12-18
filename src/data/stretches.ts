import { Stretch } from '../types';

const DEFAULTS: { id: string; name: string }[] = [
  { id: 'st-hip-openers', name: 'Hip Openers' },
  { id: 'st-high-knees', name: 'High Knees' },
  { id: 'st-ankle-circles', name: 'Ankle Circles' },
  { id: 'st-arm-circles', name: 'Arm Circles' },
];

export const defaultStretches = (): Stretch[] =>
  DEFAULTS.map((s) => ({ ...s, done: false }));
