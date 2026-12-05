import { DAILY_QUESTION_COUNT, QUESTION_TIME } from './settings.js';
import { totalScore, correctCount, SCORING_VERSION } from './quiz.js';

const ACTIVE = 'rare-tide:run';
const HISTORY = 'rare-tide:history:';
const OPTIONS = 'rare-tide:settings';
const COLLECTION = 'rare-tide:collection:';
const LEGACY_OPTIONS = 'anaguma:settings';
const storage = kind => {
  const memory = new Map();
  return {
    get(key) {
      try { return memory.has(key) ? memory.get(key) : JSON.parse(window[kind].getItem(key)); }
      catch { return memory.get(key) ?? null; }
    },
    set(key, value) {
      memory.set(key, value);
      try { window[kind].setItem(key, JSON.stringify(value)); } catch { /* Memory fallback. */ }
    },
    keys() {
      try { return new Set([...Object.keys(window[kind]), ...memory.keys()]); }
      catch { return new Set(memory.keys()); }
    }
  };
};

const durable = storage('localStorage');
const draft = storage('sessionStorage');

export function newRun(date, now = Date.now()) {
  return {
    id: globalThis.crypto?.randomUUID?.() ?? now.toString(36) + Math.random().toString(36).slice(2),
    date,
    version: SCORING_VERSION,
    questionCount: DAILY_QUESTION_COUNT,
    entries: [],
    lastWrong: null,
    deadline: now + QUESTION_TIME
  };
}

export function restoreRun() {
  const run = draft.get(ACTIVE);
  const questionCount = run?.questionCount;
  if (!run || run.version !== SCORING_VERSION || !/^\d{4}-\d\d-\d\d$/.test(run.date) ||
      questionCount !== DAILY_QUESTION_COUNT ||
      !Array.isArray(run.entries) || run.entries.length > questionCount ||
      !run.entries.every(entry => entry && Number.isFinite(entry.gain)) ||
      !(run.deadline === null || Number.isFinite(run.deadline)) ||
      !(run.lastWrong == null || typeof run.lastWrong === 'string')) return null;
  const deadline = run.deadline === null ? null : Math.min(run.deadline, Date.now() + QUESTION_TIME);
  return { ...run, questionCount, deadline, lastWrong: run.lastWrong ?? null };
}

export const saveRun = run => draft.set(ACTIVE, run);

export function history() {
  return [...durable.keys()].filter(key => key.startsWith(HISTORY))
    .map(key => durable.get(key)).filter(entry => entry && Number.isFinite(entry.score))
    .sort((first, second) => second.ended - first.ended);
}

export function finishRun(run) {
  const key = HISTORY + run.id;
  const existing = durable.get(key);
  if (existing) return existing;
  const score = totalScore(run.entries);
  const previous = bestScore();
  const record = { date: run.date, score, correct: correctCount(run.entries), count: run.entries.length, ended: Date.now(), record: score > previous };
  durable.set(key, record);
  return record;
}

export const bestScore = () => history().reduce((best, run) => Math.max(best, run.score), 0);
export const loadOptions = () => durable.get(OPTIONS) ?? durable.get('bat-dive:settings') ?? durable.get(LEGACY_OPTIONS) ?? {};
export const saveOptions = options => durable.set(OPTIONS, options);

export function collection() {
  return new Set([...durable.keys()].filter(key => key.startsWith(COLLECTION)).map(key => key.slice(COLLECTION.length)));
}

export function discover(id) {
  const key = COLLECTION + id;
  if (durable.get(key)) return false;
  durable.set(key, true);
  return true;
}
