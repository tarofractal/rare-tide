import { DAILY_QUESTION_COUNT, formatScore, PROMISE, QUESTION_TIME, TITLE, TITLE_PARTS } from './settings.js';
import {
  correctCount, dailyDate, evaluateAnswer, expedition, issue, noAnswer, normalize,
  OUTCOME_TEXT, RARITIES, shareMessage, tierOf, totalScore
} from './quiz.js';
import { BOATS, CATCHES, boatAt, boatImage, catchFor, catchImage, recordedCatch } from './fishing.js';
import { bestScore, collection, discover, finishRun, history, loadOptions, newRun, restoreRun, saveOptions, saveRun } from './history.js';
import { Sound } from './sound.js';
import { FishingScene } from './scene/scene.js';
import { WATERS } from './voyage.js';
import { SHARK_WARNING_TIME } from './scene/sharks.js';

const $ = id => document.getElementById(id);
const game = $('game');
const form = $('answer-form');
const input = $('answer');
const status = $('input-status');
const prompt = $('prompt');
const feedback = $('feedback');
const spotlight = $('spotlight');
const upgrade = $('upgrade');
const dialog = $('dialog');
const options = loadOptions();
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const mouse = window.matchMedia('(pointer: fine)');
const sound = new Sound(options.sound !== false);
const scene = new FishingScene($('world'), showScore);
const previewButtons = RARITIES.map((tier, index) => {
  const button = make('button', 'preview-tier', tier.name);
  button.type = 'button';
  button.setAttribute('aria-pressed', 'false');
  button.style.setProperty('--tier', tier.color);
  button.addEventListener('click', () => previewCatch(index));
  $('preview-tiers').append(button);
  return button;
});
const previewBoats = BOATS.map(boat => {
  const button = make('button', 'preview-boat', boat.name);
  button.type = 'button';
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => previewBoat(boat));
  $('preview-boats').append(button);
  return button;
});
// Deterministic pixel sparks keep every reveal crisp without adding asset requests.
for (let i = 0; i < 38; i++) {
  const spark = make('i');
  const angle = i * 2.39996;
  const radius = 115 + i % 7 * 33;
  spark.style.setProperty('--dx', Math.round(Math.cos(angle) * radius) + 'px');
  spark.style.setProperty('--dy', Math.round(Math.sin(angle) * radius * .7) + 'px');
  spark.style.setProperty('--delay', (i % 6 * 14) + 'ms');
  spark.style.setProperty('--size', (i % 5 ? 4 : 7) + 'px');
  $('catch-particles').append(spark);
}
const shipSteps = BOATS.map(boat => {
  const step = make('span', 'ship-step');
  step.title = boat.name;
  $('ship-steps').append(step);
  return step;
});

let session = null;
let daily = null;
let state = 'title';
let composing = false;
let compositionEndedAt = -Infinity;
let lastRemaining = -1;
let renderedScore = -1;
let renderedShip = '';
let viewportWidth = 0;
let tallViewport = 0;
let demoCatch = 0;
let demoBoat = BOATS[0];

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function showScore(value, boat) {
  const score = Math.floor(value + .00001);
  if (renderedScore === score && renderedShip === boat.id) return;
  const rank = BOATS.indexOf(boat);
  const next = BOATS[rank + 1];
  $('score').textContent = formatScore(score);
  $('ship-progress').hidden = !next;
  if (next) $('ship-progress').value = (score - boat.min) / (next.min - boat.min);
  $('next-ship').textContent = next
    ? next.name + 'まで ' + formatScore(Math.max(0, next.min - score)) + ' pt'
    : '最高ランクに到達';
  if (renderedShip !== boat.id) {
    const sea = WATERS[boat.id];
    $('ship-name').textContent = boat.name;
    $('ship-level').textContent = String(rank + 1).padStart(2, '0') + ' / ' + String(BOATS.length).padStart(2, '0');
    $('ship-portrait').src = boatImage(boat);
    $('next-portrait').hidden = !next;
    if (next) $('next-portrait').src = boatImage(next);
    $('sea-name').textContent = sea.name;
    $('sea-condition').textContent = sea.condition;
    game.dataset.ship = boat.id;
    shipSteps.forEach((step, i) => {
      step.dataset.open = i <= rank;
      step.dataset.current = i === rank;
    });
    renderedShip = boat.id;
  }
  renderedScore = score;
}

function setMode(mode) {
  game.dataset.mode = mode;
  const playing = mode === 'play';
  $('title').hidden = mode !== 'title';
  $('mission').hidden = !playing;
  $('ship-status').hidden = !playing && mode !== 'demo';
  $('preview-controls').hidden = mode !== 'demo';
  form.hidden = !playing;
  $('result-banner').hidden = mode !== 'result';
  $('results').hidden = mode !== 'result';
  $('today-marker').textContent = issue(daily.number) + '　' + daily.date.replaceAll('-', '.');
  resizeForKeyboard();
}

function setSound(value) {
  sound.setEnabled(value);
  options.sound = value;
  saveOptions(options);
  $('sound').setAttribute('aria-pressed', value ? 'true' : 'false');
  $('sound').title = value ? 'サウンドをオフ' : 'サウンドをオン';
}

function applyMotion() {
  const reduced = options.reducedMotion ?? motionPreference.matches;
  scene.setReducedMotion(reduced);
  game.dataset.reduced = reduced;
}

function resizeForKeyboard() {
  const vv = window.visualViewport;
  const height = vv?.height ?? window.innerHeight;
  if (vv && vv.scale > 1.08) return;
  if (Math.abs(viewportWidth - window.innerWidth) > 70) {
    viewportWidth = window.innerWidth;
    tallViewport = height;
  }
  tallViewport = Math.max(height, tallViewport);
  const keyboard = !mouse.matches && tallViewport - height > 96;
  document.documentElement.style.setProperty('--visible-height', Math.round(height) + 'px');
  game.dataset.keyboard = keyboard;
}

function intro(focus = false) {
  state = 'title';
  session = null;
  daily = expedition();
  saveRun(null);
  setMode('title');
  scene.setView('title', 0);
  if (focus) $('start').focus({ preventScroll: true });
}

function begin(date) {
  sound.unlock();
  sound.play('ui');
  session = newRun(date);
  daily = expedition(date);
  scene.setView('play', 0);
  setMode('play');
  nextQuestion();
}

function paintProgress(activeIndex) {
  $('progress').replaceChildren(...daily.questions.map((question, i) => {
    const part = make('li');
    if (session.entries[i]) {
      const entry = session.entries[i];
      part.dataset.done = 'true';
      part.style.setProperty('--tier', tierOf(entry).color);
      part.setAttribute('aria-label', '第' + (i + 1) + '問 ' + (entry.outcome === 'correct' ? '正解' : OUTCOME_TEXT[entry.outcome]));
    } else {
      if (activeIndex === i) {
        part.dataset.current = 'true';
        part.setAttribute('aria-current', 'step');
      }
      part.setAttribute('aria-label', '第' + (i + 1) + '問');
    }
    return part;
  }));
}

function lockAnswer(value) {
  frameButtons(value);
  if (value) {
    if (!mouse.matches) input.blur();
    input.readOnly = true;
  } else {
    input.readOnly = false;
  }
}

function frameButtons(locked) {
  $('submit').setAttribute('aria-disabled', String(locked));
  $('pass').setAttribute('aria-disabled', String(locked));
}

function nextQuestion({ resume = false } = {}) {
  state = 'asking';
  clearCatch();
  const index = session.entries.length;
  const question = daily.questions[index];
  if (!resume || session.deadline === null) {
    session.deadline = Date.now() + QUESTION_TIME;
    session.lastWrong = null;
  }
  saveRun(session);
  prompt.textContent = question.prompt;
  $('question-number').textContent = '第' + (index + 1) + '問 / 全' + daily.questions.length + '問';
  $('announcement').textContent = $('question-number').textContent + '。' + question.prompt;
  input.value = '';
  clearInputStatus();
  composing = false;
  compositionEndedAt = -Infinity;
  lockAnswer(false);
  lastRemaining = -1;
  if (mouse.matches && !dialog.open) input.focus({ preventScroll: true });
  if (session.lastWrong !== null && session.lastWrong !== undefined && Date.now() < session.deadline) {
    input.value = session.lastWrong;
    showRetry();
  }
  paintProgress(index);
  tick();
}

function tick() {
  if (state !== 'asking') return;
  const remaining = Math.max(0, session.deadline - Date.now());
  scene.setRemaining(remaining);
  const seconds = Math.ceil(remaining / 1000);
  if (lastRemaining !== seconds) {
    $('seconds').textContent = String(seconds).padStart(2, '0');
    $('mission').dataset.urgent = seconds <= 3;
    $('shark-warning').hidden = remaining > SHARK_WARNING_TIME;
    if (seconds > 0 && remaining <= SHARK_WARNING_TIME) sound.play('danger', seconds);
    lastRemaining = seconds;
  }
  $('time-fill').style.transform = 'scaleX(' + remaining / QUESTION_TIME + ')';
  if (!remaining) resolve('timeout');
}

function clearCatch() {
  $('wreck-notice').hidden = true;
  $('catch-cue').hidden = true;
  spotlight.hidden = true;
  upgrade.hidden = true;
  feedback.hidden = true;
  delete game.dataset.spotlight;
  delete game.dataset.phase;
  delete game.dataset.catchQuality;
  delete game.dataset.counted;
  delete game.dataset.tug;
}

function showFeedback(tier, name, gain = 0, item = null, note = '') {
  feedback.style.setProperty('--tier', tier?.color ?? '#d6c6a6');
  feedback.dataset.junk = Boolean(item?.junk);
  $('feedback-tier').textContent = tier?.name ?? '';
  $('feedback-name').textContent = name;
  $('feedback-note').textContent = note;
  $('feedback-gain').textContent = gain ? '+' + gain + ' pt' : '';
  $('feedback-image').hidden = !item;
  if (item) $('feedback-image').src = catchImage(item);
  feedback.hidden = false;
}

function revealCatch(entry, tier, fish, quality, isNew) {
  if (quality < 2) {
    const note = fish.junk ? 'からん……' : isNew ? '図鑑に追加' : '';
    showFeedback(tier, fish.name, entry.gain, fish, note);
  } else {
    spotlight.dataset.rarity = tier.id;
    spotlight.dataset.fish = fish.id;
    spotlight.style.setProperty('--tier', tier.color);
    $('spotlight-tier').textContent = tier.name;
    $('spotlight-name').textContent = fish.name;
    $('spotlight-gain').textContent = '+' + entry.gain + ' pt';
    $('spotlight-answer').textContent = entry.canonical;
    $('spotlight-total').textContent = '航海スコア　' + formatScore(scene.score) + ' pt';
    $('spotlight-fish').src = catchImage(fish);
    $('spotlight-new').hidden = !isNew;
    spotlight.hidden = false;
    game.dataset.spotlight = tier.id;
  }
  $('announcement').textContent = tier.name + '。正解は' + entry.canonical + '。' + fish.name + 'を釣り上げました。' +
    entry.gain + 'ポイント獲得。' + (isNew ? '図鑑に追加しました。' : '');
}

function animateCatch(entry, tier, fish, quality, complete, isNew = false) {
  game.style.setProperty('--catch-color', tier.color);
  game.style.setProperty('--jolt', quality === 4 ? '5px' : '3px');
  game.dataset.catchQuality = quality;
  const cue = $('catch-cue');
  const shout = $('catch-shout');
  const hint = $('catch-hint');
  const straining = quality >= 2 && game.dataset.reduced !== 'true';
  cue.hidden = quality === 0 || !straining && quality >= 2;
  shout.textContent = 'ヒット！';
  hint.textContent = quality >= 2 ? '竿がしなる…' : '';
  sound.play('bite', quality);
  scene.react(entry.gain, fish, quality, {
    onPhase: (phase, timing) => {
      game.dataset.phase = phase;
      if (!straining) return;
      if (phase === 'reel') {
        cue.style.setProperty('--reel-time', timing.reel + 'ms');
        shout.textContent = 'ぐぐっ…';
        hint.textContent = '糸を巻いている…';
      } else if (phase === 'hold') {
        shout.textContent = 'せーの…';
        hint.textContent = '';
      }
    },
    onReel: () => { if (quality > 0) sound.play('reel', quality); },
    onTug: (tug, count) => {
      game.dataset.tug = tug % 2;
      hint.textContent = tug + 1 === count ? 'あと少し…！' : quality === 4 ? 'これは、かなり重い…！' : 'まだ、引いている…';
      sound.play('strain', quality, tug);
    },
    onBreach: () => {
      shout.textContent = 'よいしょ！';
      hint.textContent = '';
      sound.play('breach', quality);
    },
    onReveal: () => {
      cue.hidden = true;
      if (fish.junk) sound.play('junk', quality, fish.id);
      else sound.play('catch', quality);
      revealCatch(entry, tier, fish, quality, isNew);
    },
    onCount: gain => {
      $(quality < 2 ? 'feedback-gain' : 'spotlight-gain').textContent = '+' + formatScore(gain) + ' pt';
      if (quality >= 2) $('spotlight-total').textContent = '航海スコア　' + formatScore(scene.score) + ' pt';
    },
    onTick: fraction => { if (!fish.junk) sound.play('score', quality, fraction); },
    onSettled: () => {
      if (fish.junk) return;
      game.dataset.counted = 'true';
      sound.play('settled', quality);
    },
    onUpgrade: (boat, previous) => {
      sound.play('upgrade', BOATS.indexOf(boat));
      revealUpgrade(boat, previous);
    },
    complete
  });
}

function selectPreview(panel) {
  if (state !== 'preview') return;
  const isRoute = panel === 'route';
  $('preview-effects').setAttribute('aria-pressed', String(!isRoute));
  $('preview-route').setAttribute('aria-pressed', String(isRoute));
  $('preview-tiers').hidden = isRoute;
  $('preview-boats').hidden = !isRoute;
  if (isRoute) previewBoat(demoBoat);
  else {
    scene.setView('play', 0);
    $('preview-status').textContent = 'レア度を選ぶと釣り上げます。';
  }
}

function previewBoat(boat) {
  scene.setView('play', boat.min);
  demoBoat = boat;
  previewBoats.forEach((button, i) => button.setAttribute('aria-pressed', String(boat === BOATS[i])));
  $('preview-status').textContent = boat.name + ' · ' + WATERS[boat.id].name + ' · ' + formatScore(boat.min) + ' pt';
}

function openPreview() {
  sound.unlock();
  state = 'preview';
  clearCatch();
  setMode('demo');
  $('preview-effects').disabled = false;
  $('preview-route').disabled = false;
  previewButtons.forEach(button => { button.disabled = false; });
  selectPreview('effects');
  previewButtons[4].focus({ preventScroll: true });
}

function previewCatch(index) {
  if (state !== 'preview') return;
  sound.unlock();
  clearCatch();
  scene.setView('play', 0);
  state = 'previewing';
  $('preview-effects').disabled = true;
  $('preview-route').disabled = true;
  previewButtons.forEach((button, i) => {
    button.disabled = true;
    button.setAttribute('aria-pressed', String(i === index));
  });
  const tier = RARITIES[index];
  const samples = ['りんご', 'グァバ', 'フェイジョア', 'サポジラ', 'マラン'];
  const entry = { outcome: 'correct', canonical: samples[index], rarity: tier.id, gain: tier.points };
  const sampleNumber = index === 0 ? demoCatch++ : 0;
  $('preview-status').textContent = tier.name + ' の演出';
  animateCatch(entry, tier, catchFor(entry, sampleNumber), index, () => {
    clearCatch();
    state = 'preview';
    $('preview-effects').disabled = false;
    $('preview-route').disabled = false;
    previewButtons.forEach(button => { button.disabled = false; });
    $('preview-status').textContent = index === 0 ? 'COMMONをもう一度押すと、もう一つの釣果が見られます。' : '別のレア度も試せます。';
  });
}

function revealUpgrade(boat, previous) {
  clearCatch();
  game.dataset.phase = 'upgrade';
  $('upgrade-ship').src = boatImage(boat);
  $('upgrade-name').textContent = previous.name + ' → ' + boat.name;
  $('upgrade-sea').textContent = WATERS[boat.id].name;
  upgrade.hidden = false;
  $('announcement').textContent = '船が' + boat.name + 'になりました。' + WATERS[boat.id].name + 'に到着。';
}

function clearInputStatus() {
  input.removeAttribute('aria-invalid');
  delete form.dataset.feedback;
  status.textContent = '';
}

function showRetry() {
  form.dataset.feedback = 'wrong';
  input.setAttribute('aria-invalid', 'true');
  status.textContent = '不正解。時間内ならもう一度答えられます。';
  if (!dialog.open && (mouse.matches || document.activeElement === input)) input.select();
}

function advance() {
  if (session.entries.length >= daily.questions.length) showResults();
  else nextQuestion();
}

function resolve(action) {
  if (state !== 'asking') return;
  if (Date.now() >= session.deadline) action = 'timeout';
  const value = input.value;
  if (action === 'submit' && !normalize(value)) {
    input.setAttribute('aria-invalid', 'true');
    status.textContent = '答えを入力してください。';
    input.focus({ preventScroll: true });
    return;
  }
  const question = daily.questions[session.entries.length];
  const entry = action === 'submit' ? evaluateAnswer(question, value)
    : noAnswer(action, action === 'timeout' ? session.lastWrong ?? value : '');
  if (entry.outcome === 'wrong') {
    session.lastWrong = entry.entered;
    saveRun(session);
    if (!dialog.open) input.focus({ preventScroll: true });
    showRetry();
    sound.play('wrong');
    scene.miss();
    return;
  }
  state = 'feedback';
  const fish = catchFor(entry, session.entries.length);
  if (entry.wrecked) entry.lostScore = totalScore(session.entries);
  session.entries.push({ ...entry, question: question.id, ...(fish && { catchId: fish.id }) });
  session.deadline = null;
  session.lastWrong = null;
  saveRun(session);
  lockAnswer(true);
  clearInputStatus();
  status.textContent = fish ? '引き上げ中…' : OUTCOME_TEXT[entry.outcome];
  const tier = tierOf(entry);
  const quality = RARITIES.indexOf(tier);
  paintProgress(-1);
  scene.setRemaining(null);
  $('shark-warning').hidden = true;
  if (entry.wrecked) {
    if (dialog.open) dialog.close();
    status.textContent = 'サメが船に襲いかかる…！';
    scene.wreck({
      onPhase: phase => { game.dataset.phase = 'wreck-' + phase; },
      onImpact: () => {
        sound.play('wreck');
        $('wreck-loss').textContent = entry.lostScore
          ? formatScore(entry.lostScore) + ' pt を失った…' : '時間切れ。船が沈んでしまった…';
        $('wreck-notice').hidden = false;
        status.textContent = 'スコアは0 pt。いかだから再出発。';
        $('announcement').textContent = '時間切れ。サメに船を壊されました。スコアは0ポイント。いかだから再出発します。';
      },
      complete: advance
    });
    return;
  }
  if (!fish) {
    sound.play('ui');
    showFeedback(null, OUTCOME_TEXT[entry.outcome]);
    $('announcement').textContent = OUTCOME_TEXT[entry.outcome] + '。次の問題に進みます。';
    setTimeout(advance, 460);
    return;
  }
  animateCatch(entry, tier, fish, quality, advance, discover(fish.id));
}

function playUrl() {
  const url = new URL(location.href);
  url.hash = '';
  url.search = '';
  return /^https?:$/.test(url.protocol) ? url.href : '';
}

function renderResultsList() {
  const lastWreck = session.entries.findLastIndex(entry => entry.wrecked);
  $('result-list').replaceChildren(...session.entries.map((entry, index) => {
    const tier = tierOf(entry);
    const fish = recordedCatch(entry, index);
    const row = make('li', 'result-row');
    const entered = entry.entered || '—';
    row.title = entered === '—' ? daily.questions[index].prompt : daily.questions[index].prompt + '\n' + entered;
    row.style.setProperty('--tier', tier.color);
    row.dataset.lost = index < lastWreck;
    row.dataset.wrecked = Boolean(entry.wrecked);
    row.append(
      make('span', 'result-no', String(index + 1).padStart(2, '0')),
      make('span', 'submitted-answer', fish?.name ?? '—'),
      make('span', 'result-answer', entered),
      make('span', 'result-tier', entry.wrecked ? '船が沈没' : entry.outcome === 'correct' ? tier.name : OUTCOME_TEXT[entry.outcome]),
      make('span', 'gain', entry.wrecked ? '−' + formatScore(entry.lostScore ?? 0) + ' pt' : '+' + entry.gain + ' pt')
    );
    return row;
  }));
}

function showResults({ restored = false } = {}) {
  state = 'result';
  clearCatch();
  setMode('result');
  const score = totalScore(session.entries);
  const boat = boatAt(score);
  const result = finishRun(session);
  scene.setView('result', score);
  if (!restored && score >= BOATS[3].min) sound.play('win');
  $('final-score').textContent = formatScore(score);
  $('final-ship').textContent = boat.name;
  $('final-sea').textContent = WATERS[boat.id].name;
  const next = BOATS[BOATS.indexOf(boat) + 1];
  $('result-next').textContent = next ? next.name + 'まであと ' + formatScore(next.min - score) + ' pt' : '全6つの航路に到達';
  $('result-collection').textContent = '図鑑 ' + collection().size + ' / ' + CATCHES.length;
  $('correct-count').textContent = correctCount(session.entries) + ' / ' + daily.questions.length + ' 問';
  $('best-score').textContent = formatScore(bestScore()) + ' pt';
  $('new-best').hidden = !result.record;
  $('share-status').hidden = true;
  $('line-share').href = 'https://social-plugins.line.me/lineit/share?' + new URLSearchParams({
    url: playUrl(), text: shareMessage(session, TITLE, '')
  });
  $('x-share').href = 'https://twitter.com/intent/tweet?' + new URLSearchParams({
    text: shareMessage(session, TITLE, playUrl())
  });
  renderResultsList();
  $('announcement').textContent = '航海終了。スコア' + formatScore(score) + 'ポイント。' + boat.name + 'に到達しました。';
  if (!restored && mouse.matches && !dialog.open) $('copy').focus({ preventScroll: true });
}

function openDialog(title, content) {
  $('dialog-title').textContent = title;
  $('dialog-content').replaceChildren(...content);
  if (!dialog.open) dialog.showModal();
}

function showHelp() {
  const bullets = make('ol', 'rarities');
  for (const tier of RARITIES) {
    const row = make('li');
    row.style.setProperty('--tier', tier.color);
    row.append(make('span', '', tier.name), make('strong', '', '+' + tier.points + ' pt'));
    bullets.append(row);
  }
  openDialog('遊び方', [
    make('p', '', '1日' + DAILY_QUESTION_COUNT + '問、1問20秒。答えを1つ入力して「釣る」かEnterで確定します。'),
    make('p', '', 'ありふれた正解では空き缶やブーツが釣れます。珍しい答えほど大物がかかり、引き上げに時間がかかります。'),
    make('p', '', 'スコアが上がると船が進化して、次の海へ。初めて釣ったものは図鑑に記録されます。'),
    make('p', '', '残り8秒でサメが接近。時間切れになると船を壊され、そこまでのスコアが0になります。次の問題はいかだから再出発です。'),
    make('p', '', '不正解でも、時間内なら何度でも答え直せます。パスすると次の問題に進みます。'),
    bullets,
    make('p', 'note', 'レア度はデモ用の仮の回答確率から計算しています。実際のプレイヤーの回答頻度は使用していません。')
  ]);
}

function showCollection() {
  const found = collection();
  const book = make('ul', 'collection-grid');
  for (const item of CATCHES) {
    const card = make('li');
    const unlocked = found.has(item.id);
    card.dataset.unlocked = unlocked;
    if (unlocked) {
      const portrait = make('img');
      portrait.src = catchImage(item);
      portrait.alt = '';
      card.append(portrait, make('span', '', item.name));
    } else {
      card.append(make('span', 'collection-mark', '？'), make('span', '', '未発見'));
    }
    book.append(card);
  }
  openDialog('釣果図鑑', [make('p', '', found.size + ' / ' + CATCHES.length + ' 種を発見'), book]);
}

function showHistory() {
  const attempts = history();
  const content = [];
  if (attempts.length) {
    content.push(make('p', '', '自己ベスト　' + formatScore(bestScore()) + ' pt'));
    const list = make('ol', 'history-block');
    for (const attempt of attempts.slice(0, 20)) {
      const row = make('li');
      row.append(make('span', '', attempt.date.replaceAll('-', '.') + '　' + attempt.correct + '問正解'),
        make('strong', '', formatScore(attempt.score) + ' pt'));
      list.append(row);
    }
    content.push(list);
  } else {
    content.push(make('p', '', '航海の記録はまだありません。'));
  }
  openDialog('過去の成績', content);
}

function option(label, checked, action) {
  const line = make('label', 'setting-row');
  const check = make('input');
  check.type = 'checkbox';
  check.checked = checked;
  check.addEventListener('change', () => action(check.checked));
  line.append(make('span', '', label), check);
  return line;
}

function showSettings() {
  openDialog('設定', [
    option('サウンド', sound.enabled, setSound),
    option('アニメーションを抑える', options.reducedMotion ?? motionPreference.matches, value => {
      options.reducedMotion = value;
      saveOptions(options);
      applyMotion();
    })
  ]);
}

async function copyScore() {
  const text = shareMessage(session, TITLE, playUrl());
  const shareStatus = $('share-status');
  shareStatus.hidden = false;
  try {
    await navigator.clipboard.writeText(text);
    shareStatus.textContent = '結果をコピーしました。';
  } catch {
    const field = make('textarea');
    field.value = text;
    field.readOnly = true;
    field.rows = 9;
    field.style.width = '100%';
    shareStatus.hidden = true;
    openDialog('結果をコピー', [make('p', '', '下のテキストを選択してコピーできます。'), field]);
    field.focus();
    field.select();
  }
}

function confirmingIME(event) {
  return composing || event.isComposing || event.keyCode === 229 || performance.now() - compositionEndedAt < 85;
}

input.addEventListener('compositionstart', () => { composing = true; });
input.addEventListener('compositionend', () => {
  composing = false;
  compositionEndedAt = performance.now();
});
input.addEventListener('input', () => {
  if (state === 'asking') clearInputStatus();
});
input.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || confirmingIME(event)) return;
  event.preventDefault();
  if (event.repeat) return;
  sound.unlock();
  resolve('submit');
});
form.addEventListener('submit', event => {
  event.preventDefault();
  if (confirmingIME(event)) return;
  sound.unlock();
  resolve('submit');
});

$('submit').addEventListener('click', () => {
  if (composing) return;
  sound.unlock();
  resolve('submit');
});
$('pass').addEventListener('click', () => { sound.unlock(); resolve('pass'); });
$('start').addEventListener('click', () => begin(dailyDate()));
$('help').addEventListener('click', showHelp);
$('records').addEventListener('click', showHistory);
$('collection').addEventListener('click', showCollection);
$('result-collection').addEventListener('click', showCollection);
$('preview').addEventListener('click', openPreview);
$('preview-effects').addEventListener('click', () => selectPreview('effects'));
$('preview-route').addEventListener('click', () => selectPreview('route'));
$('preview-close').addEventListener('click', () => {
  clearCatch();
  intro(true);
});
$('sound').addEventListener('click', () => {
  setSound(!sound.enabled);
  if (sound.enabled) sound.play('ui');
});
$('settings').addEventListener('click', showSettings);
$('copy').addEventListener('click', copyScore);
$('home').addEventListener('click', () => intro(true));
$('retry').addEventListener('click', () => begin(session.date));
motionPreference.addEventListener('change', applyMotion);
window.addEventListener('resize', resizeForKeyboard);
window.visualViewport?.addEventListener('resize', resizeForKeyboard);
window.addEventListener('pageshow', tick);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (state === 'title' && daily.date !== dailyDate()) intro();
  tick();
});
setInterval(tick, 45);
setInterval(() => {
  if (state === 'title' && daily.date !== dailyDate()) intro();
}, 5_000);

document.title = TITLE;
$('brand').textContent = TITLE;
$('title-first').textContent = TITLE_PARTS[0];
$('title-last').textContent = TITLE_PARTS[1];
$('promise').textContent = PROMISE;
$('sound').setAttribute('aria-pressed', String(sound.enabled));
$('sound').title = sound.enabled ? 'サウンドをオフ' : 'サウンドをオン';
applyMotion();
resizeForKeyboard();

session = restoreRun();
if (session) {
  daily = expedition(session.date, session.questionCount);
  if (session.entries.length >= daily.questions.length) {
    showResults({ restored: true });
  } else {
    scene.setView('play', totalScore(session.entries));
    setMode('play');
    nextQuestion({ resume: true });
  }
} else {
  intro();
}
