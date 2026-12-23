import { CanceledError } from 'axios';

let generation = 0;

export const getSessionGeneration = (): number => generation;
export const advanceSessionGeneration = (): void => {
  generation += 1;
};
export const isCurrentSession = (captured: number): boolean => captured === generation;
export const assertCurrentSession = (captured: number): void => {
  if (!isCurrentSession(captured)) {
    throw new CanceledError('Session changed');
  }
};
