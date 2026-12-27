import { paths, factors, contributions, probability, ranking } from './goal-line-paths.js';

const downs = ['2nd', '3rd', '4th'];
const pct = (value, digits = 2) => (100 * value).toFixed(digits) + '%';
const names = {
  R: 'Run TD', S: 'Run stopped', P: 'Pass TD',
  I: 'Incomplete', B: 'Pass play stopped inbounds', C: 'Fourth-down snap after two stops', T: 'Pass turnover risk',
};
const sum = values => values.reduce((a, b) => a + b, 0);
const why = [
  'An incompletion saves the timeout. Even if the next run is stopped, Seattle can run again.',
  'Scoring on the first run avoids the risk of throwing. An incomplete pass on third still leaves one carry.',
  'Two stops use up the timeout and leave the clock running. A third carry depends on getting the snap off.',
];

function inputs(plan, risk) {
  return `<details class="rates"><summary>Where the rates come from</summary>
    <p>2014 NFL regular season, all downs from the opponent’s one. The model reuses these rates on every down, even after lost yards.</p>
    <p>Two of 210 runs lost possession. The model counts the 86 remaining non-scoring runs as inbounds stops.
    ${plan === 2 ? 'Pass risk has no effect on three runs.' : `The 106 pass plays include sacks. The four other pass plays were three sacks and one completion, all for losses. All four count as inbounds stops. No pass turnovers were observed. T = ${pct(risk, 0)} is the assumed turnover risk per pass, taken from incompletions.`}</p>
    <p>C applies only after two inbounds stops. A turnover or expired clock contributes zero. The result measures the chance of a touchdown. A Patriots response is outside the model.</p>
    <a href="https://github.com/nflverse/nflverse-data/releases/tag/pbp">nflverse play-by-play</a> · <a href="https://github.com/nanu731/run-the-ball">Model and counts</a></details>`;
}

function equation(path, rates) {
  const keys = [...path];
  return `<div class="work"><b>${keys.map(k => names[k]).join(' → ')}</b>
    <span>${keys.join(' × ')} ≈ ${keys.map(k => rates[k].toFixed(4)).join(' × ')} ≈ ${pct(probability(path, rates))}</span></div>`;
}

function explainLeader({ scores, best, next, gap }, clock, risk) {
  const reasons = [
    'At zero assumed pass turnover risk, throwing first avoids losing the ball on a run before the pass. An incompletion saves the timeout for two runs.',
    `With ${pct(risk, 0)} turnover risk per pass, running first limits the throw to the 41% of drives where the run is stopped and Seattle keeps possession. An incompletion still leaves a final carry.`,
    `With a ${pct(clock, 0)} chance of getting the last snap after two stops, Seattle can usually try a third carry. That extra chance outweighs the clock benefit of throwing at ${pct(risk, 0)} pass turnover risk.`,
  ];
  const margin = gap.toFixed(gap < 0.01 ? 3 : 2);
  return `${plans[best]} leads at ${pct(scores[best], gap < 0.1 ? 3 : 1)}, ${margin} percentage ${Number(margin) === 1 ? 'point' : 'points'} ahead of ${plans[next]}. ${reasons[best]}`;
}

function render(plan, rates, risk, best) {
  const values = {
    R: '122 / 210', S: '86 / 210', P: '61 / 106', B: '4 / 106',
    I: '41 / 106 − T', T: pct(risk, 0), C: pct(clock, 0),
  };
  const symbols = `<dl class="symbols">${[...(plan === 2 ? 'RSC' : 'RSPBITC')].map(key =>
      `<div><dt><b>${key}</b> · ${names[key]}</dt><dd>${values[key]}</dd></div>`).join('')}</dl>`;
  return visual(plan, rates, best) + symbols + inputs(plan, risk);
}

export function attachBreakdown(chart) {
  const panel = document.createElement('dialog');
  panel.className = 'math-panel compare';
  panel.id = 'math-panel';
  panel.setAttribute('aria-labelledby', 'math-title');
  panel.innerHTML = '<header><h3 id="math-title"></h3><button type="button">Close</button></header><p class="leader-note" role="status"></p><div class="math-body"></div>';
  chart.append(panel);
  const body = panel.querySelector('.math-body');
  body.addEventListener('toggle', event => {
    const selected = event.target;
    if (!selected.matches('.branch')) return;
    const branches = [...body.querySelectorAll('.branch')];
    if (selected.open) branches.forEach(b => { if (b !== selected) b.open = false; });
    const index = branches.findIndex(b => b.open);
    body.querySelectorAll('[data-group]').forEach(group => {
      group.setAttribute('opacity', index < 0 || index === Number(group.dataset.group) ? 1 : .13);
    });
  }, true);
  // Move the original controls so slider events still reach the chart.
  const controls = chart.querySelector('.controls');
  const reset = controls.querySelector('button');
  const home = document.createComment('Calculator controls');
  const header = panel.querySelector('header');
  const labels = [...controls.querySelectorAll('label')];
  const originals = labels.map(label => label.textContent);
  const shortLabels = ['4th down after two stops', 'Turnover per pass'];
  const resetText = reset.textContent;
  const rows = [...chart.querySelectorAll('.plan')];
  let active = -1;
  let opener;

  body.addEventListener('click', event => {
    const choice = event.target.closest('button[data-plan]');
    if (!choice) return;
    const next = Number(choice.dataset.plan);
    if (next === active) return;
    active = next;
    refresh();
    body.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  });

  function refresh() {
    const clock = chart.querySelector('#clock').valueAsNumber / 100;
    const risk = chart.querySelector('#risk').valueAsNumber / 100;
    const rates = factors(clock, risk);
    const rank = ranking(rates);
    const explanation = explainLeader(rank, clock, risk);
    chart.querySelector('.result').textContent = explanation;
    const note = panel.querySelector('.leader-note');
    if (note.textContent !== explanation) note.textContent = explanation;
    rows.forEach((row, i) => {
      const leading = i === rank.best;
      row.classList.toggle('leading', leading);
      row.querySelector('.best-tag').hidden = !leading;
      const name = row.querySelector('strong').textContent;
      const value = pct(rank.scores[i], 1);
      const button = row.querySelector('.math-toggle');
      button.setAttribute('aria-label', value + ' · ' + name + (leading ? ' · Highest touchdown chance' : ''));
      button.setAttribute('aria-expanded', String(active >= 0 && button === opener));
      if (i === active) panel.querySelector('h3').textContent = name + ' · ' + value;
    });
    if (active < 0) return;
    // Keep the reader's place while the calculations change underneath.
    const expanded = [...body.querySelectorAll('details')].map(item => item.open);
    const top = panel.scrollTop;
    body.innerHTML = render(active, rates, risk, rank.best);
    body.querySelectorAll('details').forEach((item, i) => {
      item.open = expanded[i] ?? false;
    });
    panel.scrollTop = top;
  }

  function close() {
    if (active < 0) return;
    const trigger = opener;
    active = -1;
    panel.close();
    home.replaceWith(controls);
    labels.forEach((label, i) => label.textContent = originals[i]);
    reset.textContent = resetText;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }

  rows.forEach((row, i) => {
    const value = row.querySelector('.numeric');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'math-toggle';
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-haspopup', 'dialog');
    value.replaceWith(button);
    button.append(value);
    button.insertAdjacentHTML('beforeend', '<span hidden class="best-tag">Best</span>');
    button.addEventListener('click', () => {
      if (active === i) return close();
      opener = button;
      active = i;
      body.replaceChildren();
      controls.before(home);
      header.append(controls);
      labels.forEach((label, j) => label.textContent = shortLabels[j]);
      reset.textContent = 'Reset';
      refresh();
      panel.showModal();
      panel.scrollTop = 0;
    });
  });
  chart.querySelector('h2').insertAdjacentHTML('afterend', '<p class="math-hint">Select a percentage to see the math.</p>');
  panel.querySelector('button').addEventListener('click', close);
  panel.addEventListener('cancel', event => { event.preventDefault(); close(); });
  chart.addEventListener('input', refresh);
  reset.addEventListener('click', refresh);
  refresh();
}

const plans = ['Pass → Run → Run', 'Run → Pass → Run', 'Run → Run → Run'];
const paints = ['#105638', '#237d86', '#b96716', '#c6b799'];
const perThousand = chance => Math.round(1000 * chance);

function strip(parts) {
  let x = 0;
  const bars = parts.map((n, i) => {
    const left = x;
    x += n;
    return `<rect data-group="${i}" x="${left*100}%" width="${n*100}%" height="100%" fill="${paints[i]}"/>`;
  });
  return `<svg class="band-count" aria-hidden="true" width="100%" height="18">${bars.join('')}</svg>`;
}

function visual(plan, rates, best) {
  const parts = contributions(plan, rates);
  const total = sum(parts);
  const count = perThousand(total);
  const detail = (title, group, color, intro) => `<details class="branch shade-${color}">
    <summary>${title}</summary><div class="branch-body">${intro}
      ${group.map(path => equation(path, rates)).join('')}</div></details>`;
  const graphic = `
      ${plans.map((name,i) => {
        const other = contributions(i,rates);
        const diff = 1000 * (sum(other)-total);
        return `<button type="button" data-plan="${i}" aria-pressed="${plan === i}" class="compare-plan ${best===i?'leading':''} ${plan===i?'chosen':''}"><span><strong>${name}</strong><b>${pct(sum(other), 1)} · ${perThousand(sum(other))} TD</b></span>
          ${strip(other)}<small>${best===i?'<span class="best-tag">Best</span> ':''}${i===plan?'Selected plan':Math.abs(diff)<.05?'Within 0.05 TD of selected plan':Math.abs(diff).toFixed(1)+(diff>0?' more':' fewer')+' than selected'}</small></button>`;
      }).join('')}
      <p>Sand shows drives without a touchdown. Select a down to compare how often each plan scores on that play.</p>
      ${parts.map((n,i)=>detail(`<span>${downs[i]} down</span><b>${perThousand(n)} TD</b>`,paths[plan][i],i,
        plans.map((name,j)=>`<div class="split"><span>${name}</span><b>${pct(contributions(j,rates)[i])}</b></div>`).join('')+
        '<p>Selected plan</p>')).join('')}`;
  return `<div class="viz-hero"><strong>≈ ${count}</strong> touchdowns in 1,000 drives</div>
    <p class="fine">Touchdown chances on second, third and fourth down</p>
    <div class="total">${parts.map(n=>pct(n)).join(' + ')} ≈ <strong>${pct(total,1)}</strong></div>
    <p class="fine">Select a plan to see its math.</p>
    ${graphic}<p>${why[plan]}</p>
    <p class="fine">Expected counts and differences use unrounded rates. Displayed counts may differ by one after rounding.</p>
    <p>Multiply along a path and add the scoring paths. A touchdown counts as 1 and every other outcome as 0. The average is the chance of a touchdown.</p>`;
}
