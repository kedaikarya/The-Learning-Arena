import { Question, QuestionAnswer, QuestionType } from '../types';

export function getQuestionType(question: Question): QuestionType {
  return question.type || 'single_choice';
}

export function getQuestionTypeLabel(type: QuestionType): string {
  if (type === 'fill_blank') return 'Isian Singkat';
  if (type === 'drag_drop') return 'Drag & Drop';
  return 'Pilihan Ganda';
}

function normalizeTextBase(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^[.,;:!?'"`]+|[.,;:!?'"`]+$/g, '');
}

function normalizeNumericFriendly(raw: string): string {
  const base = normalizeTextBase(raw)
    .replace(/^rp\.?\s*/i, '')
    .replace(/\s*(rupiah|buah|ekor|orang|kali|butir|lembar|siswa|anak)$/i, '')
    .trim();

  // Normalize Indonesian thousand separators like 87.500 -> 87500 while preserving decimals like 2,5
  if (/^\d{1,3}(\.\d{3})+$/.test(base)) {
    return base.replace(/\./g, '');
  }
  return base;
}

export function isQuestionAnswered(
  question: Question,
  answer: QuestionAnswer | undefined
): boolean {
  const qType = getQuestionType(question);
  if (qType === 'single_choice') {
    return typeof answer === 'number' && answer >= 0 && answer <= 3;
  }
  if (qType === 'fill_blank') {
    return typeof answer === 'string' && answer.trim().length > 0;
  }
  if (qType === 'drag_drop') {
    if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return false;
    const pairs = question.pairs || [];
    if (pairs.length === 0) return false;
    return pairs.every((pair) => {
      const val = (answer as Record<string, string>)[pair.id];
      return typeof val === 'string' && val.trim().length > 0;
    });
  }
  return false;
}

export function evaluateQuestionAnswer(
  question: Question,
  answer: QuestionAnswer | undefined
): boolean {
  const qType = getQuestionType(question);

  if (qType === 'single_choice') {
    if (typeof answer !== 'number') return false;
    return answer === (question.correctIndex ?? 0);
  }

  if (qType === 'fill_blank') {
    if (typeof answer !== 'string') return false;
    const userBase = normalizeTextBase(answer);
    const userNum = normalizeNumericFriendly(answer);
    if (!userBase) return false;

    const accepted = question.acceptedAnswers || [];
    return accepted.some((candidate) => {
      const candBase = normalizeTextBase(candidate);
      const candNum = normalizeNumericFriendly(candidate);
      return userBase === candBase || (userNum.length > 0 && userNum === candNum);
    });
  }

  if (qType === 'drag_drop') {
    if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return false;
    const pairs = question.pairs || [];
    if (pairs.length === 0) return false;
    const map = answer as Record<string, string>;
    return pairs.every((pair) => map[pair.id] === pair.match);
  }

  return false;
}

export function formatCorrectAnswerDisplay(question: Question): string {
  const qType = getQuestionType(question);
  if (qType === 'single_choice') {
    const idx = question.correctIndex ?? 0;
    const letter = ['A', 'B', 'C', 'D'][idx] || 'A';
    const text = question.options?.[idx] || '';
    return `${letter}. ${text}`;
  }
  if (qType === 'fill_blank') {
    return question.acceptedAnswers?.[0] || '-';
  }
  const pairs = question.pairs || [];
  return pairs.map((p) => `${p.prompt} -> ${p.match}`).join(' · ');
}
