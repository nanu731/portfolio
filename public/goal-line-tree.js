const calls = ['PRR', 'RPR', 'RRR'];
const downs = ['2nd', '3rd', '4th'];
// Track each branch as a share of all drives, including terminal failures.
export function decisionTree(plan, rates, risk) {
  function node(id, name, chance, mass, stops, end = null) {
    const n = { id, name, chance, mass: mass * chance, end, children: [] };
    if (end !== null) return n;
    const down = id.replace('C', '').length;
    function add(key, title, rate, stop, outcome = null) {
      n.children.push(node(id + key, title, rate, n.mass, stops + stop, outcome));
    }
    if (stops === 2 && !id.endsWith('C')) {
      n.call = 'Clock';
      add('C', 'Snap in time', rates.C, 0);
      add('X', 'Out of time', 1 - rates.C, 0, 4);
    } else if (calls[plan][down] === 'P') {
      n.call = downs[down] + ' · Pass';
      add('P', 'Pass TD', rates.P, 0, down);
      add('I', 'Incomplete', rates.I, 0);
      add('B', 'Inbounds stop', rates.B, 1);
      add('T', 'Turnover', risk, 0, 3);
    } else {
      n.call = downs[down] + ' · Run';
      add('R', 'Run TD', rates.R, 0, down);
      add('S', 'Run stopped', rates.S, 1, down === 2 ? 5 : null);
      add('F', 'Fumble lost', 2 / 210, 0, 3);
    }
    return n;
  }
  return node('', 'Start', 1, 1, 0);
}
