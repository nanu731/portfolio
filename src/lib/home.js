const covers = [...document.querySelectorAll('[data-cover]')];
const requested = new URL(location.href).searchParams.get('cover');
const sport = covers.some((a) => a.dataset.cover === requested)
  ? requested
  : 'nba';
for (const link of covers) {
  link.href = '/?cover=' + link.dataset.cover + '#featured';
  if (link.dataset.cover === sport) link.setAttribute('aria-current', 'page');
}
for (const poster of document.querySelectorAll('.poster')) {
  if (poster.dataset.sport !== sport) poster.remove();
  else {
    poster.hidden = false;
    poster.querySelector('h1').id = 'featured';
  }
}
if (sport !== 'nba') {
  document.querySelector('.index-list').after(document.querySelector('#model'));
  document.querySelector('.directory-link').textContent = 'Project questions ↑';
}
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
  shares.hidden = false;
  function update() {
    syncCoverLinks();
    const selected = shares.querySelector(':checked').value;
    const row = [...document.querySelectorAll('.plot tbody tr')].find(
      (r) => r.cells[0].textContent === selected + '%',
    );
    document.querySelector('#gain strong').textContent =
      row.cells[1].textContent;
    document.querySelector('#gain p').firstChild.textContent =
      'At ' + selected + '% shifted · Middle 90%: ';
    document.querySelector('#gain span').textContent =
      row.cells[2].textContent + ' points';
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
  const count = directory.querySelector('.filter-count');
  const refresh = () => {
    const n = directory.querySelectorAll('[data-study]:not([hidden])').length;
    count.classList.toggle('unfiltered', n === 8);
    count.textContent = n === 8 ? 'All eight questions' : n + ' of 8 questions';
  };
  const observer = new MutationObserver(refresh);
  observer.observe(directory.querySelector('ul'), {
    attributes: true,
    attributeFilter: ['hidden'],
    subtree: true,
  });
  window.addEventListener('pageshow', refresh);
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
