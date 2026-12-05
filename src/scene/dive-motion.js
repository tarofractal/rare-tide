export const clamp = (value, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const mix = (from, to, value) => from + (to - from) * value;
export const ease = value => value * value * (3 - 2 * value);

export function diveTiming(quality, reduced = false) {
  return {
    charge: reduced ? 0 : [0, 80, 420, 650, 850][quality],
    hush: reduced ? 0 : [0, 0, 80, 110, 140][quality],
    drop: reduced ? 120 : [270, 390, 700, 920, 1120][quality],
    settle: reduced ? 650 : [580, 380, 620, 750, 900][quality],
    heavy: quality >= 2,
    reduced
  };
}

export function diveFrame(elapsed, timing, start, gain) {
  const dropAt = timing.charge + timing.hush;
  const landAt = dropAt + timing.drop;
  const doneAt = landAt + timing.settle;
  if (elapsed < timing.charge) {
    return { phase: 'charge', progress: elapsed / timing.charge, depth: start };
  }
  if (elapsed < dropAt) {
    return { phase: 'hush', progress: (elapsed - timing.charge) / timing.hush, depth: start };
  }
  if (elapsed < landAt) {
    const progress = clamp((elapsed - dropAt) / timing.drop);
    let travel = ease(progress);
    if (timing.heavy) {
      travel = progress < .55
        ? .5 * (progress / .55) ** 3
        : 1 - .5 * ((1 - progress) / .45) ** 3;
    }
    if (timing.reduced) travel = 1;
    return { phase: 'drop', progress, depth: mix(start, start + gain, travel) };
  }
  if (elapsed < doneAt) {
    return { phase: 'settle', progress: (elapsed - landAt) / timing.settle, depth: start + gain };
  }
  return { phase: 'done', progress: 1, depth: start + gain };
}
