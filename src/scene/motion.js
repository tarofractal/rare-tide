export const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const mix = (from, to, value) => from + (to - from) * value;
export const ease = value => value * value * (3 - 2 * value);

const BITE_TIME = [85, 105, 145, 165, 185];
const REEL_TIME = [195, 325, 790, 1140, 1590];
const HOLD_TIME = [0, 0, 115, 155, 200];
const BREACH_TIME = [0, 0, 190, 230, 270];
const REVEAL_TIME = [740, 630, 1260, 1450, 1710];
export const TUG_COUNT = [0, 0, 2, 3, 4];

export function catchTiming(quality, upgraded, reduced = false) {
  return {
    bite: reduced ? 0 : BITE_TIME[quality],
    reel: reduced ? 95 : REEL_TIME[quality],
    hold: reduced ? 0 : HOLD_TIME[quality],
    breach: reduced ? 0 : BREACH_TIME[quality],
    reveal: reduced ? Math.min(REVEAL_TIME[quality], 1250) : REVEAL_TIME[quality],
    countDelay: reduced ? 40 : quality < 2 ? 40 : 210,
    count: reduced ? 160 : 210 + quality * 65,
    upgrade: upgraded ? reduced ? 650 : 1480 : 0
  };
}

export function catchFrame(elapsed, timing, start, gain) {
  const hookedAt = timing.bite;
  const heldAt = hookedAt + timing.reel;
  const breachAt = heldAt + timing.hold;
  const revealAt = breachAt + timing.breach;
  const upgradeAt = revealAt + timing.reveal;
  const doneAt = upgradeAt + timing.upgrade;
  if (elapsed < hookedAt) {
    return { phase: 'bite', progress: elapsed / timing.bite, score: start };
  }
  if (elapsed < heldAt) {
    const progress = ease(clamp((elapsed - hookedAt) / timing.reel));
    return { phase: 'reel', progress, score: start };
  }
  if (elapsed < breachAt) {
    return { phase: 'hold', progress: (elapsed - heldAt) / timing.hold, score: start };
  }
  if (elapsed < revealAt) {
    return { phase: 'breach', progress: (elapsed - breachAt) / timing.breach, score: start };
  }
  if (elapsed < upgradeAt) {
    const progress = (elapsed - revealAt) / timing.reveal;
    const counted = ease(clamp((elapsed - revealAt - timing.countDelay) / timing.count));
    return { phase: 'reveal', progress, score: mix(start, start + gain, counted) };
  }
  if (elapsed < doneAt) {
    return { phase: 'upgrade', progress: (elapsed - upgradeAt) / timing.upgrade, score: start + gain };
  }
  return { phase: 'done', progress: 1, score: start + gain };
}

export function reelPose(phase, progress, quality) {
  if (phase === 'bite') return { strain: Math.sin(progress * Math.PI) * (.22 + quality * .17), pull: 0, stance: 1 };
  if (phase === 'hold') return { strain: .98, pull: .85, stance: 1 };
  if (phase === 'breach') return { strain: (1 - progress) * .5, pull: .85 + progress * .15, stance: 2 };
  if (phase !== 'reel') return { strain: 0, pull: 0, stance: 0 };
  if (quality < 2) return { strain: .3 * (1 - progress), pull: progress, stance: progress > .55 ? 2 : 1 };
  const tug = Math.sin(progress * TUG_COUNT[quality] * Math.PI);
  const strain = .41 + .54 * tug ** 2;
  return { strain, pull: clamp(progress * .85 - tug ** 2 * .085), stance: Math.abs(tug) > .62 ? 1 : 2 };
}
