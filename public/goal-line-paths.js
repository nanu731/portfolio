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
