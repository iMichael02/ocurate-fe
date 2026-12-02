// The numbers the timing page reports for one group of detect() durations (ms).

const sorted = (a) => [...a].sort((x, y) => x - y);

export function median(a) {
  const s = sorted(a);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export const percentile = (a, p) => sorted(a)[Math.min(a.length - 1, Math.floor(p * a.length))];

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

export const round = (v) => Math.round(v * 1000) / 1000;

/** Exactly the fields `POST /result` accepts for a group. */
export const summary = (a) => ({
  n: a.length,
  median_ms: round(median(a)),
  p95_ms: round(percentile(a, 0.95)),
  mean_ms: round(mean(a)),
});
