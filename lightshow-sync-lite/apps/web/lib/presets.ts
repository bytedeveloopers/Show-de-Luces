import type { Scene } from '../../packages/shared/src/types';

export const examplePresets: Scene[] = [
  { kind: 'SOLID', color: '#FF0000', name: 'Rojo sólido' },
  { kind: 'BLINK', color: '#00FF00', freqHz: 2, name: 'Verde parpadeo' },
  { kind: 'WAVE', color: '#0000FF', amplitude: 50, frequency: 1, direction: 'lr', name: 'Onda azul' },
];
