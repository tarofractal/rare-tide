import { QUESTION_PACKS } from './questions.js';
import { DAILY_QUESTION_COUNT, formatScore } from './settings.js';
import { boatAt } from './fishing.js';

const dayLength = 86_400_000;
const debut = Date.UTC(2026, 10, 28) / dayLength;
const jstFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'
});

export const SCORING_VERSION = 'prior-1';
export const RARITIES = [
  { id: 'common', name: 'COMMON', color: '#e8ded8', emoji: '⬜', points: 50, minimumBits: 0 },
  { id: 'uncommon', name: 'UNCOMMON', color: '#b5e19a', emoji: '🟩', points: 100, minimumBits: -Math.log2(.28) },
  { id: 'rare', name: 'RARE', color: '#8dd8ed', emoji: '🟦', points: 200, minimumBits: -Math.log2(.22) },
  { id: 'epic', name: 'EPIC', color: '#dcb5fb', emoji: '🟪', points: 350, minimumBits: -Math.log2(.12) },
  { id: 'legendary', name: 'LEGENDARY', color: '#ffd078', emoji: '🟨', points: 500, minimumBits: -Math.log2(.045) }
];
export const MAX_RUN_SCORE = DAILY_QUESTION_COUNT * RARITIES.at(-1).points;
export const MISS = { id: 'miss', color: '#947d8a', emoji: '⬛', points: 0 };
export const OUTCOME_TEXT = { wrong: '不正解', pass: 'パス', timeout: '時間切れ' };

export function dailyDate(now = new Date()) {
  const parts = jstFormatter.formatToParts(now);
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type).value).join('-');
}

export function expedition(date = dailyDate(), questionCount = DAILY_QUESTION_COUNT) {
  const [year, month, day] = date.split('-').map(Number);
  const dayIndex = Date.UTC(year, month - 1, day) / dayLength - debut;
  const packIndex = ((dayIndex % QUESTION_PACKS.length) + QUESTION_PACKS.length) % QUESTION_PACKS.length;
  return { date, number: Math.max(1, dayIndex + 1), questions: QUESTION_PACKS[packIndex].slice(0, questionCount), version: SCORING_VERSION };
}

export const issue = number => '#' + String(number).padStart(3, '0');

export function normalize(value) {
  return String(value).normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/gu, kana => String.fromCharCode(kana.charCodeAt(0) - 0x60))
    .replace(/髙/gu, '高').replace(/德/gu, '徳')
    .replace(/[\s\u200b\u200c\u200d\u2060\ufeff]/gu, '')
    .replace(/^[「『"'“‘（(]+|[」』"'”’）)。．.!！?？]+$/gu, '');
}

function forms(input, { prefix = [], suffix = [] }) {
  const full = normalize(input);
  const candidates = new Set([full]);

  for (const rawPrefix of prefix) {
    const leading = normalize(rawPrefix);
    if (full.startsWith(leading)) candidates.add(full.slice(leading.length));
  }
  for (const form of [...candidates]) {
    for (const rawSuffix of suffix) {
      const trailing = normalize(rawSuffix);
      if (form.endsWith(trailing)) candidates.add(form.slice(0, -trailing.length));
    }
  }
  return candidates;
}

const indexes = new WeakMap();
function getIndex(question) {
  if (indexes.has(question)) return indexes.get(question);
  const names = new Map();
  let sum = 0;
  for (const answer of question.answers) {
    sum += answer.weight;
    for (const name of [answer.name, ...answer.aliases]) {
      const key = normalize(name);
      if (!key || (names.has(key) && names.get(key) !== answer)) throw new Error('答えの別名が重複: ' + question.id);
      names.set(key, answer);
    }
  }
  const index = { names, sum };
  indexes.set(question, index);
  return index;
}

export function rarityFor(probability) {
  const bits = -Math.log2(Math.min(1, Math.max(Number.EPSILON, probability)));
  return { bits, rarity: RARITIES.findLast(tier => bits >= tier.minimumBits) ?? RARITIES[0] };
}

export function evaluateAnswer(question, rawInput) {
  const { names, sum } = getIndex(question);
  for (const key of forms(rawInput, question.affixes)) {
    const match = names.get(key);
    if (match) {
      const probability = match.weight / sum;
      const { rarity, bits } = rarityFor(probability);
      return { outcome: 'correct', entered: rawInput.trim(), canonical: match.name, rarity: rarity.id, gain: rarity.points, probability, bits };
    }
  }
  return noAnswer('wrong', rawInput);
}

export function noAnswer(outcome, entered = '') {
  return { outcome, entered: entered.trim(), canonical: null, rarity: MISS.id, gain: 0, probability: null, bits: null,
    ...(outcome === 'timeout' && { wrecked: true }) };
}

export const tierOf = result => RARITIES.find(tier => result.rarity === tier.id) ?? MISS;
export const totalScore = entries => entries.reduce((total, entry) => entry.wrecked ? 0 : total + entry.gain, 0);
export const correctCount = entries => entries.filter(entry => entry.outcome === 'correct').length;

export function shareMessage(session, name, url) {
  const score = totalScore(session.entries);
  return [
    name + ' ' + issue(expedition(session.date).number),
    session.entries.map(entry => tierOf(entry).emoji).join(''),
    '',
    '航海スコア：' + formatScore(score) + ' pt',
    '到達した船：' + boatAt(score).name,
    '正解数：' + correctCount(session.entries) + '/' + session.entries.length,
    '',
    'あなたはどんな大物を釣れる？',
    url
  ].filter((line, index, list) => line || index !== list.length - 1).join('\n');
}
