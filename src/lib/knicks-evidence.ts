import rankings from '../data/knicks-priorities.json';
import type { Study } from './knicks';

// A published ranking carries the two original counts when there is no long-form study.
function ranked(id: string) {
  const source = rankings.find(row => row.id === id)!.evidence;
  const common = source.match(/coverage (\d+) vs (\d+) of (\d+)/);
  const rates = source.match(/(\d+\.\d+) vs (\d+\.\d+) per 100/);
  const pair = common ? [common[1]+'/'+common[3], common[2]+'/'+common[3]]
    : rates ? [rates[1]+'%', rates[2]+'%'] : source.match(/\d+\/\d+/g);
  if (pair?.length !== 2) throw Error('Check ranked comparison for '+id);
  return pair;
}

// Upper bounds for native units. Shares use the entire 0–100% scale.
const scales: Record<string, number> = {
  PD01: 15, PD11: 25, PD12: 1, PD14: 4, TS01: 2, TS04: 400, TS10: 2, TS12: 1, TS15: 1,
};

export function evidence(id: string, study?: Study) {
  const comparison = study ? study.comparison.map(row => row[1]) : ranked(id);
  const signed = id === 'PD01';
  const high = scales[id] ?? 100;
  const low = signed ? -high : 0;

  const rows = comparison.map(raw => {
    const input = raw.replaceAll(',', '').replace('−','-').trim();
    const counts = input.match(/^(\d+)\s*\/\s*(\d+)$/);
    const value = counts ? 100 * Number(counts[1]) / Number(counts[2]) : Number(input.replace(/%| pp$/, ''));
    if (!Number.isFinite(value) || value < low || value > high ||
        (!scales[id] && !counts && !input.endsWith('%'))) throw Error('Check scale for '+id);
    const count = counts && counts.slice(1).map(n => Number(n).toLocaleString('en-US')).join(' of ');
    const text = counts ? value.toFixed(1)+'%' : raw;
    return { count, text, value, hits: counts && +counts[1], total: counts && +counts[2] };
  });
  return { rows, high, unit: signed ? ' pp' : scales[id] ? '' : '%' };
}
