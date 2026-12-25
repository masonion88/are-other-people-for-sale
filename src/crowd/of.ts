import { crowd, type Crowd } from './crowd';
import { crowdOf1000 } from './thousand';

export const crowdOf = (total: 100 | 1000, start: number): Crowd => (total === 100 ? crowd(start) : crowdOf1000(start));
