import rankings from '../data/knicks-priorities.json';
import type { Study } from './knicks';

// The 30 questions added after the original studies have their counts in the
// ranking record. Keep the basketball labels explicit and reuse those counts.
const labels: Record<string, [string, string, string]> = {
  PD19: ['Long twos as a share of shots', 'Brunson', 'Peers'],
  PD36: ['Threes as a share of shots', 'Shamet', 'Peers'],
  PD16: ['Pull-ups as a share of threes', 'Brunson', 'Peers'],
  PD20: ['Drives as a share of shots', 'Towns', 'Peers'],
  PD24: ['Fadeaways as a share of twos', 'Bridges', 'Peers'],
  PD28: ['Corners as a share of threes', 'Anunoby', 'Peers'],
  PD34: ['Live balls as a share of turnovers', 'Hart', 'Peers'],
  PD58: ['Knicks shots within eight seconds · trips reaching a shot', 'After Hart’s defensive rebound', 'After an opponent make'],
  LPD13: ['Towns’s share of team shots · 2025–26', 'Brunson off', 'Brunson on'],
  LPD16: ['McBride’s share of team shots · 2025–26', 'Brunson off', 'Brunson on'],
  PD94: ['Share of contests beyond the arc · 2025–26', 'Brunson', 'Other Knicks'],
  PD97: ['Share of contests beyond the arc · 2025–26', 'Hart', 'Other Knicks'],
  PD98: ['Share of contests beyond the arc · 2025–26', 'Towns', 'Other Knicks'],
  PD105: ['Player secured the ball after a successful team box-out · 2025–26', 'Towns', 'Other Knicks'],
  P20: ['Frames with the nearest defender at least eight feet away · 2025–26', 'Hart', 'Other off-ball Knicks'],
  TS24: ['Offensive rebounds among credited live rebounds', 'Knicks', 'Other teams'],
  TS29: ['Opponent threes from the corner', 'Against New York', 'Against other teams'],
  TS30: ['Opponent shots on drives', 'Against New York', 'Against other teams'],
  TS34: ['Offensive rebounds among credited live rebounds', 'Against New York', 'Against other teams'],
  TS41: ['Knicks rim attempts · trips reaching a shot', 'After a steal', 'After an opponent make'],
  TS47: ['Knicks shots within eight seconds · trips reaching a shot', 'After an offensive rebound', 'After an opponent make'],
  TS54: ['Opponent shots within eight seconds · trips reaching a shot', 'After a steal', 'After a Knicks make'],
  TS55: ['Opponent rim attempts · trips reaching a shot', 'After a defensive rebound', 'After a Knicks make'],
  TS59: ['Opponent dunks at the rim · trips reaching a shot', 'After an offensive rebound', 'After a Knicks make'],
  TS68: ['Next-game drive attempts covered by two names', 'Ranked by drives', 'Ranked by shots'],
  TS72: ['Next-game free throws covered by two names', 'Ranked by free throws', 'Ranked by shots'],
  LTS05: ['Corner threes covered by two predicted shooters · 2025–26', 'Ranked by corner threes', 'Ranked by all threes'],
  G09: ['Opponent attacks with at least two Knicks within six feet of the ball · 2025–26 frames', 'Near the basket', 'Outside'],
  C04: ['Knicks turnovers after an opponent miss · over 30 seconds left · 2025–26', 'After a missed three', 'After a missed two'],
  C15: ['Opponent trips starting with a three · 8–120 seconds left in the fourth · 2025–26', 'Knicks lead by 4–8', 'Score within one'],
};

function ranked(id: string) {
  const [measure, a, b] = labels[id];
  const source = rankings.find(row => row.id === id)!.evidence;
  const common = source.match(/coverage (\d+) vs (\d+) of (\d+)/);
  const rates = source.match(/(\d+\.\d+) vs (\d+\.\d+) per 100/);
  const pair = common ? [common[1]+'/'+common[3], common[2]+'/'+common[3]]
    : rates ? [rates[1]+'%', rates[2]+'%'] : source.match(/\d+\/\d+/g);
  if (pair?.length !== 2) throw Error('Check ranked comparison for '+id);
  return { measure, comparison: [[a,pair[0]], [b,pair[1]]] };
}

// Upper bounds for native units. Shares use the entire 0–100% scale.
const scales: Record<string, number> = {
  PD01: 15, PD11: 25, PD12: 1, PD14: 4, TS01: 2, TS04: 400, TS10: 2, TS12: 1, TS15: 1,
};

export function evidence(id: string, study?: Study) {
  const { measure, comparison } = study ?? ranked(id);
  const signed = id === 'PD01';
  const high = scales[id] ?? 100;
  const low = signed ? -high : 0;
  const axis = (n: number) => 100 * (n - low) / (high - low);
  const rows = comparison.map(([label, raw]) => {
    const input = raw.replaceAll(',', '').replace('−','-').trim();
    const counts = input.match(/^(\d+)\s*\/\s*(\d+)$/);
    const value = counts ? 100 * Number(counts[1]) / Number(counts[2]) : Number(input.replace(/%| pp$/, ''));
    if (!Number.isFinite(value) || value < low || value > high ||
        (!scales[id] && !counts && !input.endsWith('%'))) throw Error('Check scale for '+id);
    const count = counts && counts.slice(1).map(n => Number(n).toLocaleString('en-US')).join(' of ');
    const text = counts ? value.toFixed(1)+'%' : raw;
    return { label, count, text, value, left: axis(Math.min(0,value)), width: Math.abs(axis(value)-axis(0)) };
  });
  const gap = Math.abs(rows[0].value - rows[1].value);
  const unit = signed ? ' pp' : scales[id] ? '' : '%';
  return { measure, rows, low, high, unit, gap: !scales[id] || signed ? gap.toFixed(1) : null };
}
