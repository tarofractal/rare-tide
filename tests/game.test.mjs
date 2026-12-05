import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QUESTION_PACKS } from '../src/questions.js';
import { dailyDate, evaluateAnswer, expedition, MAX_RUN_SCORE, noAnswer, rarityFor, shareMessage, totalScore } from '../src/quiz.js';
import { DAILY_QUESTION_COUNT, QUESTION_TIME, TITLE } from '../src/settings.js';
import { BOATS, CATCHES, boatAt, boatImage, catchFor, catchImage, recordedCatch } from '../src/fishing.js';
import { catchTiming, catchFrame } from '../src/scene/motion.js';
import { finishRun, history, loadOptions, newRun, restoreRun, saveRun } from '../src/history.js';
import { sharkPressure, wreckTiming, wreckFrame } from '../src/scene/sharks.js';

test('Times on either side of midnight JST select different fixed packs', () => {
  const before = dailyDate(new Date('2026-11-28T14:59:59.000Z'));
  const after = dailyDate(new Date('2026-11-28T15:00:00.000Z'));
  assert.equal(before, '2026-11-28');
  assert.equal(after, '2026-11-29');
  assert.notDeepEqual(expedition(before).questions, expedition(after).questions);
  assert.equal(expedition(before).questions.length, DAILY_QUESTION_COUNT);
  assert.equal(DAILY_QUESTION_COUNT, 8);
  assert.deepEqual(expedition(before), expedition(before));
});

test('Every canonical answer and alias matches exactly one entry, with positive normalized weight', () => {
  assert.deepEqual(QUESTION_PACKS.map(pack => pack.map(q => q.answers.length)),
    [[6, 8, 14, 30, 15, 4, 10, 7], [4, 7, 8, 7, 12, 5, 12, 7], [7, 6, 7, 6, 24, 6, 4, 5]]);
  assert.equal(new Set(QUESTION_PACKS.flat().map(q => q.id)).size, 24);
  for (const q of QUESTION_PACKS.flat()) {
    let probabilitySum = 0;
    for (const item of q.answers) {
      const correct = evaluateAnswer(q, item.name);
      probabilitySum += correct.probability;
      assert.equal(correct.outcome, 'correct', q.id);
      assert.ok(correct.gain >= 50 && correct.gain <= 500);
      for (const name of item.aliases) {
        const alias = evaluateAnswer(q, name);
        assert.equal(alias.canonical, item.name, name);
        assert.equal(alias.gain, correct.gain);
      }
    }
    assert.ok(Math.abs(probabilitySum - 1) < 1e-10);
    assert.ok(q.answers.some(a => evaluateAnswer(q, a.name).gain === 500));
  }
});

test('Japanese text, kana width, suffixes and the one-answer limit', () => {
  const [mountain, , element, station, shogun] = QUESTION_PACKS[0];
  for (const input of ['ワカヤマ', 'ﾜｶﾔﾏ', 'わかやまけん', '「 和歌山県 」。', 'わ か\tや ま']) {
    assert.equal(evaluateAnswer(mountain, input).canonical, '和歌山県');
  }
  for (const input of ['和歌山と山口', '福岡県', 'かわやま']) assert.equal(evaluateAnswer(mountain, input).gain, 0);
  assert.equal(evaluateAnswer(element, ' Ｗ ').canonical, 'タングステン');
  assert.equal(evaluateAnswer(element, 'He').gain, 0);
  assert.equal(evaluateAnswer(station, 'ＪＲ 高輪ＧＷ駅').canonical, '高輪ゲートウェイ');
  assert.equal(evaluateAnswer(station, '大森駅').gain, 0);
  assert.equal(evaluateAnswer(shogun, '德川 家継 将軍').canonical, '徳川家継');
});

test('Information score is monotonic and capped, and zero-gain outcomes stay at zero', () => {
  const levels = [.3, .25, .2, .08, .02, 1e-20].map(rarityFor);
  assert.deepEqual(levels.map(level => level.rarity.points), [50, 100, 200, 350, 500, 500]);
  levels.slice(1).forEach((current, i) => assert.ok(current.bits > levels[i].bits));
  assert.equal(MAX_RUN_SCORE, 4000);
  assert.equal(totalScore(['timeout', 'pass', 'wrong'].map(outcome => noAnswer(outcome))), 0);

});

test('Score sharing redacts both raw and canonical answers', () => {
  const run = { date: '2026-11-28', entries: [evaluateAnswer(QUESTION_PACKS[0][0], 'ワカヤマ'), noAnswer('wrong', '秘密')] };
  const text = shareMessage(run, TITLE, 'https://example.com/');
  assert.match(text, /#001\n🟨⬛/u);
  assert.match(text, /500 pt/u);
  assert.match(text, /木造船/u);
  assert.match(text, /https:\/\/example.com\/$/u);
  assert.doesNotMatch(text, /ワカヤマ|和歌山県|秘密/u);
});

test('The draft retains the real deadline and recording a finished run is idempotent', () => {
  const run = newRun('2026-11-28', 21_000);
  assert.equal(run.deadline, 41_000);
  const oldRun = { ...run };
  delete oldRun.lastWrong;
  saveRun(oldRun);
  assert.deepEqual(restoreRun(), run);
  run.lastWrong = '未知の答え';
  saveRun(run);
  assert.deepEqual(restoreRun(), run);
  run.entries = [evaluateAnswer(QUESTION_PACKS[0][0], '和歌山県'), ...Array.from({ length: DAILY_QUESTION_COUNT - 1 }, () => noAnswer('pass'))];
  run.deadline = null;
  const result = finishRun(run);
  assert.equal(result.score, 500);
  assert.equal(finishRun(run), result);
  assert.equal(history().filter(r => r.date === run.date).length, 1);
});


test('Every correct rarity has a catch and all three legendary catches appear in a perfect run', () => {
  for (const questions of QUESTION_PACKS) {
    const legendary = questions.map((question, index) => {
      const entry = question.answers.map(a => evaluateAnswer(question, a.name)).find(result => result.gain === 500);
      return catchFor(entry, index).name;
    });
    assert.deepEqual(new Set(legendary), new Set(['シーラカンス', 'リュウグウノツカイ', 'シロナガスクジラ']));
  }
  const ordinaryAnswer = evaluateAnswer(QUESTION_PACKS[0][0], '山梨県');
  assert.equal(ordinaryAnswer.gain, 50);
  assert.equal(catchFor(ordinaryAnswer, 0).name, '空き缶');
  assert.equal(catchFor(ordinaryAnswer, 1).name, 'ブーツ');
  assert.equal(recordedCatch(ordinaryAnswer, 0).name, 'アジ');
  assert.equal(recordedCatch({ ...ordinaryAnswer, catchId: 'old-boot' }, 0).name, 'ブーツ');
  assert.equal(catchFor(noAnswer('pass'), 0), null);
  assert.equal(catchFor(noAnswer('timeout'), 3), null);
});

test('Six progressively larger vessels unlock in order at score boundaries', () => {
  const names = ['いかだ', '木造船', 'ヨット', '漁船', '豪華客船', '戦艦'];
  assert.deepEqual(BOATS.map(b => b.name), names);
  assert.equal(boatAt(0), BOATS[0]);
  for (const [index, boat] of BOATS.entries()) {
    assert.equal(boatAt(boat.min), boat);
    if (index) {
      assert.equal(boatAt(boat.min - 1), BOATS[index - 1]);
      assert.ok(boat.width > BOATS[index - 1].width);
    }
    if (index < BOATS.length - 1) assert.ok(boatAt(boat.min + 500).min <= BOATS[index + 1].min);
  }
  assert.equal(boatAt(MAX_RUN_SCORE), BOATS.at(-1));
});

test('Rare catches hold their score until the reveal, count up, then upgrade the ship', () => {
  const standard = catchTiming(0, false);
  const large = catchTiming(4, true);
  assert.ok(large.reel > standard.reel * 7);
  for (let quality = 1; quality < 5; quality++) {
    const before = catchTiming(quality - 1, false);
    const after = catchTiming(quality, false);
    assert.ok(after.bite + after.reel + after.hold + after.breach > before.bite + before.reel + before.hold + before.breach);
  }
  assert.equal(standard.upgrade, 0);
  const held = large.bite + large.reel;
  const breach = held + large.hold;
  const shown = breach + large.breach;
  const upgraded = shown + large.reveal;
  const start = 50;
  const at = time => catchFrame(time, large, start, 500);
  assert.deepEqual(at(0), { phase: 'bite', progress: 0, score: 50 });
  assert.deepEqual(at(large.bite + large.reel * .5), { phase: 'reel', progress: .5, score: 50 });
  assert.deepEqual(at(held), { phase: 'hold', progress: 0, score: 50 });
  assert.deepEqual(at(breach), { phase: 'breach', progress: 0, score: 50 });
  assert.deepEqual(at(shown), { phase: 'reveal', progress: 0, score: 50 });
  assert.equal(at(shown + large.countDelay).score, 50);
  assert.equal(at(shown + large.countDelay + large.count / 2).score, 300);
  assert.equal(at(shown + large.countDelay + large.count).score, 550);
  assert.deepEqual(at(upgraded), { phase: 'upgrade', progress: 0, score: 550 });
  assert.deepEqual(at(upgraded + large.upgrade), { phase: 'done', progress: 1, score: 550 });
  assert.equal(catchTiming(4, true, true).bite, 0);
  assert.ok(catchTiming(4, true, true).reveal >= 1000);
  for (const reduced of [false, true]) {
    for (let quality = 0; quality < 5; quality++) {
      const timing = catchTiming(quality, true, reduced);
      const revealAt = timing.bite + timing.reel + timing.hold + timing.breach;
      let previous = start;
      for (let time = 0; time <= revealAt + timing.reveal + timing.upgrade + 30; time += 17) {
        const frame = catchFrame(time, timing, start, 500);
        assert.ok(frame.score >= previous && frame.score <= start + 500);
        if (time < revealAt) assert.equal(frame.score, start);
        previous = frame.score;
      }
      assert.equal(previous, start + 500);
      assert.ok(timing.countDelay + timing.count < timing.reveal);
    }
  }
});

test('The release contains all original boat and catch sprites at their drawing sizes', () => {
  const readSprite = path => readFileSync(new URL('../dist/' + path.slice(2), import.meta.url));
  for (const boat of BOATS) {
    const raster = readSprite(boatImage(boat));
    assert.equal(raster.readUInt32BE(16), boat.width, boat.id);
    assert.equal(raster.readUInt32BE(20), boat.height, boat.id);
  }
  for (const fish of CATCHES) {
    const raster = readSprite(catchImage(fish));
    assert.equal(raster.toString('ascii', 1, 4), 'PNG', fish.id);
    assert.ok(raster.readUInt32BE(16) >= 50, fish.id);
  }
});

test('A separate namespace starts fishing at the raft and reads older sound preferences', () => {
  const previousWindow = globalThis.window;
  const previous = { sound: false, reducedMotion: true };
  globalThis.window = {
    localStorage: {
      'anaguma:history:former': JSON.stringify({ depth: 4000 }),
      getItem: key => key === 'anaguma:settings' ? JSON.stringify(previous) : null
    }
  };
  try {
    assert.deepEqual(loadOptions(), previous);
    assert.ok(history().every(record => typeof record.score === 'number' && record.score !== 4000));
    assert.equal(boatAt(totalScore(newRun('2026-11-29').entries)).name, 'いかだ');
  } finally {
    globalThis.window = previousWindow;
  }
});

test('A shipwreck clears all points earned before it and allows rebuilding after it', () => {
  const gain = points => ({ outcome: 'correct', gain: points, rarity: 'legendary' });
  const entries = [gain(500), gain(350), { ...noAnswer('timeout', '時間切れの答え'), lostScore: 850 }];
  assert.equal(totalScore(entries), 0);
  assert.equal(boatAt(totalScore(entries)).id, 'raft');
  entries.push(gain(200), noAnswer('pass'), gain(500));
  assert.equal(totalScore(entries), 700);
  assert.equal(boatAt(totalScore(entries)).id, 'sailboat');
  entries.push(noAnswer('timeout'));
  assert.equal(totalScore(entries), 0);
  entries.push(gain(100));
  assert.equal(totalScore(entries), 100);
  assert.equal(boatAt(totalScore(entries)).id, 'wooden');
  const run = { ...newRun('2026-12-04'), entries, deadline: null };
  saveRun(run);
  assert.equal(totalScore(restoreRun().entries), 100);
  assert.equal(finishRun(run).score, 100);
  const text = shareMessage(run, TITLE, 'https://example.com/');
  assert.match(text, /100 pt/);
  assert.match(text, /木造船/u);
  assert.equal(totalScore([gain(500), { outcome: 'timeout', gain: 0 }]), 500);
});

test('Restoring a previous 30-second draft caps remaining time once and retains expired deadlines', () => {
  const nativeNow = Date.now;
  try {
    Date.now = () => 100_000;
    assert.equal(QUESTION_TIME, 20_000);
    const oldRun = { ...newRun('2026-12-04'), deadline: 130_000 };
    saveRun(oldRun);
    const restored = restoreRun();
    assert.equal(restored.deadline, 120_000);
    saveRun(restored);
    Date.now = () => 105_000;
    assert.equal(restoreRun().deadline, 120_000);
    Date.now = () => 125_000;
    assert.equal(restoreRun().deadline, 120_000);
  } finally {
    Date.now = nativeNow;
  }
});

test('Sharks approach near zero and both motion modes reach destruction then recovery', () => {
  assert.equal(sharkPressure(Infinity), 0);
  assert.equal(sharkPressure(20_000), 0);
  assert.equal(sharkPressure(8_000), 0);
  assert.equal(sharkPressure(4_000), .5);
  assert.equal(sharkPressure(0), 1);
  assert.equal(sharkPressure(-100), 1);
  for (const reduced of [false, true]) {
    const timing = wreckTiming(reduced);
    let at = 0;
    for (const [phase, duration] of Object.entries(timing)) {
      if (duration) {
        assert.deepEqual(wreckFrame(at, timing), { phase, progress: 0 });
        assert.ok(wreckFrame(at + duration - .1, timing).progress < 1);
      }
      at += duration;
    }
    assert.deepEqual(wreckFrame(at, timing), { phase: 'done', progress: 1 });
  }
});
