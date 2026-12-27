import { decisionTree } from './goal-line-tree.js';
import {
  factors,
  contributions,
  ranking,
  tippingPoints,
  probability,
  paths,
} from './goal-line-paths.js';

const names = ['Pass first', 'Run then pass', 'Three runs'];
const sequence = ['Pass → Run → Run', 'Run → Pass → Run', 'Run → Run → Run'];
const colors = ['#14532d', '#286789', '#9c3d1e'];
const downs = ['Second down', 'Third down', 'Fourth down'];
const percent = (value, digits = 2) =>
  value > 0 && value < 0.00005 ? '＜0.01%' : (value * 100).toFixed(digits) + '%';
const stepNames = {
  P: 'Pass TD',
  R: 'Run TD',
  I: 'Incomplete',
  B: 'Stopped inbounds',
  S: 'Run stopped',
  F: 'Fumble lost',
  T: 'Turnover',
  C: 'Snap in time',
  X: 'Time expires',
};
const isScore = (node) => node.end !== null && node.end < 3;
const symbol = (node) => (isScore(node) ? '✓' : node.end !== null ? '×' : '↗');

function route(root, id) {
  const steps = [root];
  for (const key of id) {
    const next = steps.at(-1).children.find((n) => n.id.endsWith(key));
    if (!next || next.mass === 0) break;
    steps.push(next);
  }
  return steps;
}

function column(node, chosen) {
  const options = node.children
    .map((child) => {
      const selected = child === chosen;
      const outcome = stepNames[child.id.at(-1)];
      return `<button type="button" data-step="${child.id}" aria-pressed="${selected}"
      class="option ${isScore(child) ? 'touchdown' : child.end !== null ? 'lost' : 'advance'}"
      ${child.mass === 0 ? 'disabled' : ''}>
        <span class="mark" aria-hidden="true">${symbol(child)}</span>
        <span>${outcome}</span><b>${percent(child.chance, 1)}</b>
      </button>`;
    })
    .join('');
  const [down, call] = node.call.split(' · ');
  const heading = call
    ? `${down} down <strong>${call}</strong>`
    : 'Clock <strong>After two stops</strong>';
  return `<div class="lane" role="group" aria-label="${node.call}"><span class="station" aria-hidden="true">${call ? down[0] : '◷'}</span>
    <div class="lane-name">${heading}</div><div class="choices">${options}</div></div>`;
}

function describe(steps) {
  const last = steps.at(-1);
  if (!last.id)
    return ['Second and goal', 'Seattle has one timeout. Choose the result of the first snap.'];
  if (isScore(last)) {
    const notes = {
      ISR: 'The incompletion saves the timeout. Seattle spends it after the third-down stop.',
      SIR: 'Seattle takes its timeout after the first run. The incomplete pass stops the clock again.',
      BSCR: 'Two inbounds stops force Seattle to hurry to the line without a timeout.',
      SBCR: 'The run and the pass both end inbounds. Seattle gets the last snap off in time.',
      SSCR: 'After two stops, Seattle gets a third carry without a timeout.',
    };
    return [
      downs[last.end] + ' touchdown',
      notes[last.id] || 'Seattle scores before using all three downs.',
    ];
  }
  if (last.end !== null) {
    const reason =
      last.end === 3
        ? 'Possession changes hands.'
        : last.end === 4
          ? 'The clock runs out before fourth down.'
          : 'Seattle is out of downs.';
    return ['No touchdown', reason];
  }
  if (last.call === 'Clock')
    return ['No timeouts left', 'Two inbounds stops. Can Seattle snap the ball before time expires?'];
  if (last.id.endsWith('C')) return ['Fourth and goal', 'Seattle gets the snap off. One carry remains.'];
  if (last.id.endsWith('I'))
    return [
      'Clock stopped',
      last.id.length === 1
        ? 'An incompletion keeps the timeout available for third down.'
        : 'An incompletion leaves time for one last run.',
    ];
  if (last.id === 'IS')
    return ['Timeout used', 'The earlier incompletion saved the timeout. Seattle can run once more.'];
  return ['Timeout used', 'Seattle stops the clock. The next inbounds stop could end the game.'];
}

// Draw connectors between the actual button centers after fonts and text wrap.
function drawLines(turf) {
  const svg = turf.querySelector('svg');
  const box = turf.getBoundingClientRect();
  if (!box.width) return;
  const vertical = getComputedStyle(turf.querySelector('.lanes')).flexDirection === 'column';
  const point = (el, exit) => {
    const r = el.getBoundingClientRect();
    return vertical
      ? [r.left - box.left + r.width / 2, (exit ? r.bottom : r.top) - box.top]
      : [(exit ? r.right : r.left) - box.left, r.top - box.top + r.height / 2];
  };
  const lines = [];
  function connect([x, y], [u, v], hot, finish = false) {
    const mid = (x + u) / 2;
    const d = vertical
      ? `M${x} ${y} V${(v + y) / 2} H${u} V${v}`
      : `M${x} ${y} C${mid} ${y} ${mid} ${v} ${u} ${v}`;
    const path =
      `<path d="${d}" class="${hot ? 'lit' : ''}"/>` +
      (finish ? `<circle cx="${u}" cy="${v}" r="5"/>` : '');
    if (hot) lines.push(path);
    else lines.unshift(path);
  }
  const lanes = [...turf.querySelectorAll('.lane')];
  if (vertical) {
    const stations = lanes.map((lane) => lane.querySelector('.station'));
    stations.slice(1).forEach((el, i) => connect(point(stations[i], true), point(el, false), true));
    if (turf.querySelector('.touchdown[aria-pressed=true]')) {
      const start = point(stations.at(-1), true);
      const goal = turf.querySelector('.end-zone').getBoundingClientRect().top - box.top;
      connect(start, [start[0], goal], true, true);
    }
    svg.innerHTML = lines.join('');
    return;
  }
  lanes.forEach((lane, i) => {
    const pick = lane.querySelector('[aria-pressed=true]');
    if (!pick) return;
    const next = lanes[i + 1];
    if (next) {
      for (const option of next.querySelectorAll('button')) {
        connect(point(pick, true), point(option, false), option.ariaPressed === 'true');
      }
    } else if (pick.classList.contains('touchdown')) {
      const start = point(pick, true);
      connect(
        start,
        [turf.querySelector('.end-zone').getBoundingClientRect().left - box.left, start[1]],
        true,
        true,
      );
    }
  });
  svg.innerHTML = lines.join('');
}

function verdict(rank, clock, risk) {
  const { best, next, gap } = rank;
  const reasons = [
    'At zero assumed turnover risk on a pass, Seattle can throw before risking a lost fumble. An incompletion preserves the timeout for two carries.',
    `At ${risk}% pass risk, running first limits the throw to the 41% of drives where the run is stopped and Seattle keeps possession. An incompletion on third still leaves a carry.`,
    `After two inbounds stops, Seattle gets the third carry ${clock}% of the time. That extra chance outweighs the clock benefit of throwing at ${risk}% pass risk.`,
  ];
  const margin = gap.toFixed(gap < 0.1 ? 3 : 2);
  return `<strong>${names[best]} leads by ${margin} percentage ${Number(margin) === 1 ? 'point' : 'points'} over ${names[next].toLowerCase()}.</strong>
    <p>${reasons[best]}</p>`;
}

function renderThresholds(chart, clock, risk) {
  const axes = [
    ['risk', clock, 'Pass turnover risk'],
    ['clock', risk, 'Chance of a fourth-down snap'],
  ];
  const lists = axes.map(([axis, fixed, label]) => {
    const { max, first, crossings } = tippingPoints(axis, fixed);
    const changes = crossings.filter((c) => c.leading);
    const segments = [{ at: 0, after: first }, ...changes];
    const slider = chart.querySelector('#' + axis);
    slider.setAttribute('aria-valuetext', slider.value + '%');
    chart.querySelector('output[for="' + axis + '"]').value = slider.value + '%';
    slider.previousElementSibling.innerHTML =
      segments
        .map(({ at, after }, i) => {
          const end = segments[i + 1]?.at ?? max;
          const x = (100 * at) / max;
          return `<rect x="${x}%" width="${(100 * (end - at)) / max}%" height="100%" fill="${colors[after]}"/>`;
        })
        .join('') +
      changes
        .map(
          (c) =>
            `<line x1="${(100 * c.at) / max}%" x2="${(100 * c.at) / max}%" y1="0" y2="100%" stroke="#fff"/>`,
        )
        .join('');
    chart.querySelector('#' + axis + '-note').innerHTML = changes.length
      ? changes
          .map((c) => `${names[c.before]} → <b>${c.at.toFixed(4)}%</b> → ${names[c.after]}`)
          .join('<br>')
      : `${names[first]} leads across this range.`;
    const held = axis === 'risk' ? 'fourth-down chance' : 'pass risk';
    return `<div><h4>${label}</h4><p>Holding ${held} at ${fixed}%</p>
      <ul>${
        crossings
          .map(
            (c) => `<li>${names[c.after]} overtakes ${names[c.before].toLowerCase()} above
      <b>(${c.fraction.join(' / ')})%</b> ≈ ${c.at.toFixed(4)}%. ${c.leading ? 'The lead changes.' : 'The leader stays the same.'}</li>`,
          )
          .join('') || '<li>No crossover in range.</li>'
      }</ul></div>`;
  });
  chart.querySelector('.pairwise').innerHTML =
    `<p>Each color shows the leading plan. Hold one slider fixed and the three touchdown probabilities follow straight lines as the other slider moves. Their intersections give the exact ties, including those between whole percentage points. Pairs with no crossing in range are omitted.</p><div class="pairs">${lists.join('')}</div>`;
}

function renderProof(plan, rates, risk, score) {
  const values = {
    P: '61/106',
    R: '122/210',
    S: '86/210',
    I: `(41/106 − ${risk}%)`,
    B: '4/106',
    C: percent(rates.C, 0),
  };
  const parts = contributions(plan, rates);
  const lines = paths[plan]
    .map(
      (group, i) => `<div class="proof-row"><h4>${downs[i]} · ${percent(parts[i])}</h4>
    ${group
      .map(
        (
          path,
        ) => `<button type="button" data-trace="${path}" ${probability(path, rates) === 0 ? 'disabled' : ''}>
      <span>${[...path].map((key) => stepNames[key]).join(' → ')}</span>
      <b>${[...path].map((key) => values[key]).join(' × ')} ≈ ${percent(probability(path, rates))}</b>
      <em>${probability(path, rates) > 0 ? 'Trace path ↗' : 'No snap at this setting'}</em></button>`,
      )
      .join('')}</div>`,
    )
    .join('');
  return `<p>For ${sequence[plan]}, multiply along each path and add the touchdown paths. A drive can score only once. A touchdown counts as 1, every other outcome as 0. The expected value is the probability of a touchdown.</p>
    ${lines}<p><b>${parts.map((n) => percent(n)).join(' + ')} ≈ ${percent(score, 1)}</b> · Totals use unrounded values.</p>`;
}

export function attachBreakdown(chart) {
  const get = (selector) => chart.querySelector(selector);
  const turf = get('.turf');
  const plans = [...chart.querySelectorAll('[data-plan]')];
  const clock = get('#clock');
  const risk = get('#risk');
  let plan = 0;
  let path = 'ISR'; // Incomplete pass, stopped run, then a scoring run.
  let root;
  let overall;
  const examples = ['ISR', 'SIR', 'SR'];

  function drawRoute() {
    const steps = route(root, path);
    const last = steps.at(-1);
    const shortened = path !== last.id;
    path = last.id;
    const [title, description] = describe(steps);
    const lanes = steps.filter((step) => step.children.length);
    const group = get('.lanes');
    group.dataset.count = lanes.length;
    group.innerHTML = lanes.map((node, i) => column(node, steps[i + 1])).join('');
    if (lanes.length < 3 && !isScore(last)) {
      const message = last.end !== null ? 'Drive over' : last.call;
      const hint =
        last.end !== null ? 'Choose another outcome or start over.' : 'Choose an outcome to advance.';
      group.insertAdjacentHTML(
        'beforeend',
        `<div class="board-end"><strong>${message}</strong><span>${hint}</span></div>`,
      );
    }
    const product = steps
      .slice(1)
      .map((n) => percent(n.chance))
      .join(' × ');
    const prefix = 'This path (full plan scores ' + percent(overall, 1) + ' of the time)';
    const summary = `<div><strong>${title}</strong><span>${shortened ? 'That path is no longer possible. ' : ''}${description}</span></div>
      <div class="equation"><span>${prefix}</span>
      <b>${steps.length > 2 ? product + ' ≈ ' : ''}<strong>${percent(last.mass)}</strong></b></div>`;
    if (get('.path-summary').innerHTML !== summary) get('.path-summary').innerHTML = summary;
    drawLines(turf);
  }

  function update() {
    const c = clock.valueAsNumber;
    const t = risk.valueAsNumber;
    const rates = factors(c / 100, t / 100);
    const rank = ranking(rates);
    plans.forEach((button, i) => {
      const leading = i === rank.best;
      button.setAttribute('aria-pressed', String(i === plan));
      button.setAttribute('aria-expanded', String(i === plan && !get('.addition').hidden));
      button.setAttribute('aria-controls', 'by-down');
      button.querySelector('strong').textContent = percent(rank.scores[i], 1);
      button.querySelector('.leader').hidden = !leading;
      button.disabled = false;
    });
    const text = verdict(rank, c, t);
    if (get('.verdict').innerHTML !== text) get('.verdict').innerHTML = text;
    renderThresholds(chart, c, t);
    get('.proof').innerHTML = renderProof(plan, rates, t, rank.scores[plan]);
    overall = rank.scores[plan];
    get('.sums').innerHTML =
      contributions(plan, rates)
        .map((n, i) => `<span>${['2nd', '3rd', '4th'][i]} down <b>${percent(n)}</b></span>`)
        .join(' + ') + ` ≈ <strong>${percent(overall, 1)}</strong>`;
    root = decisionTree(plan, rates, t / 100);
    drawRoute();
  }

  chart.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { plan: index, step, trace } = button.dataset;
    if (index !== undefined) {
      const sumRow = get('.addition');
      sumRow.hidden = Number(index) === plan && !sumRow.hidden;
      if (Number(index) === plan) {
        button.setAttribute('aria-expanded', String(!sumRow.hidden));
        return;
      }
      plan = Number(index);
      path = examples[plan];
      update();
    } else if (step) {
      path = step;
      drawRoute();
      get(`[data-step="${step}"]`)?.focus({ preventScroll: true });
    } else if (trace) {
      path = trace;
      drawRoute();
      get('.path-summary').focus({ preventScroll: true });
      get('.chalk').scrollIntoView({ block: 'end' });
    } else if (button.matches('.show-proof')) {
      get('.arithmetic').open = true;
      get('.arithmetic summary').focus({ preventScroll: true });
      get('.arithmetic').scrollIntoView({ block: 'start' });
    } else if (button.matches('.restart')) {
      path = '';
      drawRoute();
    } else if (button.matches('.restore')) {
      clock.value = risk.value = '0';
      update();
    }
  });
  chart.addEventListener('input', update);
  for (const el of chart.querySelectorAll('.interactive, .crossovers, .arithmetic')) el.hidden = false;
  update();
  new ResizeObserver(() => drawLines(turf)).observe(turf);
  document.fonts.ready.then(() => drawLines(turf));
}
