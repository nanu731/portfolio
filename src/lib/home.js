const covers = [...document.querySelectorAll('[data-cover]')];
const posters = [...document.querySelectorAll('.cover-stage .poster')];
const model = document.querySelector('#model');
const index = document.querySelector('.index-list');

function showCover() {
  const requested = new URL(location.href).searchParams.get('cover');
  const active = Math.max(0, covers.findIndex(link => link.dataset.cover === requested));
  for (const [i, link] of covers.entries()) {
    const poster = posters[i];
    poster.hidden = false;
    poster.inert = i !== active;
    poster.classList.toggle('before', i < active);
    const heading = poster.querySelector('h1');
    if (i === active) {
      link.setAttribute('aria-current', 'true');
      heading.id = 'featured';
    } else {
      link.removeAttribute('aria-current');
      heading.removeAttribute('id');
    }
  }

  const nba = covers[active].dataset.cover === 'nba';
  const anchor = nba ? document.querySelector('.cover') : index;
  if (anchor.nextElementSibling !== model) anchor.after(model);
  model.querySelector('.directory-link').textContent = nba
    ? 'Project questions ↓' : 'Project questions ↑';
}

for (const link of covers) {
  link.href = '/?cover=' + link.dataset.cover + '#featured';
  link.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hasAttribute('aria-current')) return;
    const url = new URL(location.href);
    url.searchParams.set('cover', link.dataset.cover);
    url.hash = 'featured';
    history.pushState(null, '', url);
    showCover();
  });
}
window.addEventListener('popstate', showCover);
showCover();

function syncCoverLinks() {
  const current = new URL(location.href);
  for (const link of document.querySelectorAll('.home .cover a[href^="/?"]')) {
    const url = new URL(link.href);
    for (const key of ['share', 'range', 'outcome']) {
      if (current.searchParams.has(key))
        url.searchParams.set(key, current.searchParams.get(key));
      else url.searchParams.delete(key);
    }
    link.setAttribute('href', url.pathname + url.search + url.hash);
  }
}
const distance = document.querySelector('#distance');
if (distance) {
  const dots = [...document.querySelectorAll('.court .makes,.court .misses')];
  const caption = document.querySelector('.caption');
  const desc = document.querySelector('#shot-detail');

  const labels = [...document.querySelectorAll('figure label')];
  for (const p of dots) p.dataset.all = p.getAttribute('d');
  distance.hidden = false;
  function update(near, save = true) {
    for (const [i, button] of [...distance.children].entries())
      button.setAttribute('aria-pressed', Boolean(i) === near);
    for (const p of dots)
      p.setAttribute('d', near ? p.dataset.near : p.dataset.all);
    const size = (key) =>
      document
        .querySelector('.court .' + key)
        .getAttribute('d')
        .split('M').length - 1;
    const made = size('makes'),
      missed = size('misses'),
      all = made + missed;
    labels[0].lastChild.textContent = 'All ' + all;
    labels[1].lastChild.textContent = made + ' makes';
    labels[2].lastChild.textContent = missed + ' misses';
    const outcome = document.querySelector('[name=outcome]:checked').value;
    if (save) {
      const url = new URL(location.href);
      if (near) url.searchParams.set('range', 'near');
      else url.searchParams.delete('range');
      if (outcome !== 'all') url.searchParams.set('outcome', outcome);
      else url.searchParams.delete('outcome');
      history.replaceState(history.state, '', url);
    }
    syncCoverLinks();
    const count =
      outcome === 'made'
        ? made + ' makes'
        : outcome === 'missed'
          ? missed + ' misses'
          : all + ' attempts';
    caption.textContent =
      (near ? 'Within five feet' : 'All distances') +
      ' · ' +
      count +
      '. Marks can overlap.';
    const key =
      outcome === 'made'
        ? 'Green circles mark makes.'
        : outcome === 'missed'
          ? 'Rust crosses mark misses.'
          : 'Green circles mark makes. Rust crosses mark misses.';
    desc.textContent =
      caption.textContent +
      ' ' +
      key +
      ' The basket is at the bottom. Of ' +
      all +
      ' attempts in this range, ' +
      made +
      ' were made and ' +
      missed +
      ' missed.';
  }
  function restoreCourt() {
    const params = new URL(location.href).searchParams;
    const radios = [...document.querySelectorAll('figure input')];
    const active =
      radios.find((r) => r.value === params.get('outcome')) || radios[0];
    active.checked = true;
    update(params.get('range') === 'near', false);
  }
  window.addEventListener('pageshow', restoreCourt);
  window.addEventListener('popstate', restoreCourt);
  restoreCourt();
  for (const [i, b] of [...distance.children].entries())
    b.onclick = () => update(Boolean(i));
  document.querySelector('figure fieldset').onchange = () =>
    update(distance.lastElementChild.getAttribute('aria-pressed') === 'true');
}
const shares = document.querySelector('#shares');
if (shares) {
  const nba = document.querySelector('.poster[data-sport=nba]'),
    data = Array.from(document.querySelectorAll('#model details tbody tr')).map((r) =>
      [...r.cells].map((c) => c.textContent),
    ),
    radios = Array.from(document.querySelectorAll('#shares input'));

  nba.classList.add('j-feature');
  const panel = document.createElement('div');
  panel.className = 'j-curve';
  panel.innerHTML =
    '<div class="j-title">LeBron James · 2025–26</div><output aria-live="polite"></output><div class="j-curve-bars" aria-hidden="true"></div><label for="j-shift">Share of shots shifted</label><input type="range" min="0" max="25" step="5" id="j-shift"><div class="j-ticks" aria-hidden="true"></div>';
  const range = panel.querySelector('input');
  for (const r of data) {
    const bar = document.createElement('i');
    bar.style.height = Math.max(1, (Number(r[1]) / Number(data.at(-1)[1])) * 100) + '%';
    panel.querySelector('.j-curve-bars').append(bar);
    const tick = document.createElement('span');
    tick.textContent = r[0];
    panel.querySelector('.j-ticks').append(tick);
  }
  const paint = (i) => {
    range.value = i * 5;
    range.setAttribute('aria-valuetext', data[i][0]);
    const out = panel.querySelector('output');
    out.innerHTML = '<strong></strong> estimated extra points per game<small></small>';
    out.querySelector('strong').textContent = '+' + data[i][1];
    out.querySelector('small').textContent =
      data[i][0] + ' shifted · Middle 90% of estimates ' + data[i][2] + ' PPG';
    Array.from(panel.querySelectorAll('i')).forEach((bar, j) => bar.classList.toggle('j-on', i === j));
  };
  range.oninput = () => {
    const i = Number(range.value) / 5;
    radios[i].click();
  };

  nba.append(panel);
  shares.hidden = false;
  function update() {
    syncCoverLinks();
    const selected = shares.querySelector(':checked').value;
    paint(radios.findIndex((r) => r.checked));
    const row = [...document.querySelectorAll('.plot tbody tr')].find(
      (r) => r.cells[0].textContent === selected + '%',
    );
    document.querySelector('#gain strong').textContent =
      row.cells[1].textContent;
    document.querySelector('#gain p').firstChild.textContent =
      'At ' + selected + '% shifted · Middle 90%: ';
    document.querySelector('#gain span').textContent =
      row.cells[2].textContent + ' PPG';
    for (const dot of document.querySelectorAll('[data-dot]'))
      dot.classList.toggle('on', dot.dataset.dot === selected);
  }
  function restore() {
    const value = new URL(location.href).searchParams.get('share');
    const radios = [...shares.querySelectorAll('input')];
    (radios.find((r) => r.value === value) || radios.at(-1)).checked = true;
    update();
  }
  shares.onchange = () => {
    const url = new URL(location.href);
    url.searchParams.set('share', shares.querySelector(':checked').value);
    history.replaceState(history.state, '', url);
    update();
  };
  window.addEventListener('pageshow', restore);
  window.addEventListener('popstate', restore);
  restore();
}
const directory = document.querySelector('.index-list');
if (directory) {
  for (const details of directory.querySelectorAll('details')) {
    const id = 'method-' + details.closest('[data-study]').dataset.study;
    try {
      details.open = sessionStorage.getItem(id) === 'open';
    } catch {}
    details.ontoggle = () => {
      try {
        sessionStorage.setItem(id, details.open ? 'open' : 'closed');
      } catch {}
    };
  }
}
