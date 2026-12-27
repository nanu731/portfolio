// Each row is a mutually exclusive way to score. The final letter scores.
export const paths = [
  [['P'], ['IR', 'BR'], ['ISR', 'BSCR']],
  [['R'], ['SP'], ['SIR', 'SBCR']],
  [['R'], ['SR'], ['SSCR']],
];

export function factors(clock, risk) {
  return {
    R: 122 / 210, S: 86 / 210,
    P: 61 / 106, I: 41 / 106 - risk, B: 4 / 106,
    C: clock,
  };
}

export function probability(path, rates) {
  return [...path].reduce((chance, key) => chance * rates[key], 1);
}

export function contributions(plan, rates) {
  return paths[plan].map(down => down.reduce((sum, path) => sum + probability(path, rates), 0));
}

// Compare full probabilities before rounding for display.
export function ranking(rates) {
  const scores = paths.map((_, plan) =>
    contributions(plan, rates).reduce((total, chance) => total + chance, 0)
  );
  const [best, next] = [0, 1, 2].sort((a, b) => scores[b] - scores[a]);
  return { scores, best, next, gap: (scores[best] - scores[next]) * 100 };
}

// For a fixed whole-percent slider, each plan is linear in the other.
// The endpoints use at most three run factors, one pass factor and one
// whole-percent input. Scaling back to integer counts avoids false ties.
const scale = 210 ** 3 * 106 * 100;

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

export function tippingPoints(axis, fixedPercent) {
  const max = axis === 'clock' ? 100 : 10;
  const scoresAt = x => {
    const args = axis === 'clock' ? [x, fixedPercent] : [fixedPercent, x];
    return ranking(factors(args[0] / 100, args[1] / 100)).scores;
  };
  const start = scoresAt(0).map(n => Math.round(n * scale));
  const end = scoresAt(max).map(n => Math.round(n * scale));
  const crossings = [];
  for (const [a, b] of [[0,1], [0,2], [1,2]]) {
    const left = start[a] - start[b];
    const right = end[a] - end[b];
    if (Math.sign(left) === Math.sign(right)) continue;
    const numerator = max * Math.abs(left);
    const denominator = Math.abs(left - right);
    const divisor = gcd(numerator, denominator);
    const at = numerator / denominator;
    const [before, after] = left > 0 ? [a,b] : [b,a];
    const scores = scoresAt(at);
    const leading = scores[a] >= scores[3-a-b];
    crossings.push({ at, before, after, leading,
      fraction: [numerator / divisor, denominator / divisor] });
  }
  crossings.sort((a,b) => a.at - b.at);
  const first = start.indexOf(Math.max(...start));
  return { max, first, crossings };
}
