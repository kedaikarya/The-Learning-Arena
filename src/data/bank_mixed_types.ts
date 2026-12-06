import { Question } from '../types';
import { MIXED_PART1_QUESTIONS } from './bank_mixed_part1';
import { MIXED_PART2_QUESTIONS } from './bank_mixed_part2';

export const MIXED_TYPE_QUESTIONS: Question[] = [
  ...MIXED_PART1_QUESTIONS,
  ...MIXED_PART2_QUESTIONS,
];
