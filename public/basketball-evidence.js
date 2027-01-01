(() => {
  const key = location.pathname.match(/^\/projects\/nba-([a-z-]+)\/?$/)?.[1];
  if (!key) return;
  const get = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const watch = (node, fn) => {
    new MutationObserver(fn).observe(node, {childList:true, subtree:true});
    fn();
  };
  function trade() {
    const out = get('#outcome');
    const pin = el('button','Pin swap','b-pin');
    pin.type = 'button';
    get('#rewind').before(pin);
    const saved = el('section','','b-saved');
    saved.setAttribute('aria-live','polite');
    saved.hidden = true;
    out.after(saved);
    const update = () => {
      pin.disabled = saved.hidden && !get('.score',out);
      pin.textContent = saved.hidden ? 'Pin swap' : 'Unpin swap';
      pin.setAttribute('aria-pressed',String(!saved.hidden));
    };
    pin.onclick = () => {
      saved.hidden = !saved.hidden;
      saved.replaceChildren();
      if (!saved.hidden) {
        saved.append(el('h2','Pinned swap · modeled margin change in points per game'));
        all('.score > div',out).forEach((score,i) => {
          const row = el('div');
          row.append(el('span',get('#send'+i+' strong').textContent), el('b',score.textContent));
          saved.append(row);
        });
        all('p',out).slice(1).forEach(p => saved.append(el('p',p.textContent)));
      }
      update();
    };
    watch(out, update);
  }
  function shots(compare) {
    const engines = all('spatial-shot-explorer');
    const result = el('div','','b-gains');
    const shortcut = !compare && el('a','Compare players →','b-compare');
    if (shortcut) get('.season-control').after(shortcut);
    result.setAttribute('role','status');
    const link = get('.compare-action');
    const panel = compare ? get('.shared-controls') : get('.controls-panel');
    if (compare) panel.after(result);
    else panel.append(result);
    const render = () => {
      const rows = [];
      for (const engine of engines) {
        const player = engine.currentPlayer;
        if (!compare) {
          link.href = '/projects/nba-player-comparison/' + (player ? '?' + new URLSearchParams({player:player.player_id,season:player.season}) : '');
          shortcut.href = link.href;
          shortcut.hidden = !player;
        }
        if (!player) continue;
        const row = el('div','','b-gain');
        if (compare) row.append(el('strong',player.player_name));
        if (player.relocation_available) {
          const value = get('[data-season-gain]',engine).textContent;
          const range = get('[data-season-interval]',engine).textContent;
          const actual = get('[data-actual-share]',engine).textContent.split('%')[0];
          row.append(el('b',value),el('span','90% range '+range),el('small',actual+'% moved'));
        } else row.append(el('span',get('[data-unavailable-title]',engine).textContent));
        rows.push(row);
      }
      result.hidden = !rows.length || (compare ? rows.length < 2 : !engines[0].currentPlayer?.relocation_available);
      result.replaceChildren(el('p','Estimated change in points per game'), ...rows);
      if (compare && !result.hidden) result.append(el('p','Each estimate assumes the same shooting ability after the shift.'));
    };
    for (const e of engines) {
      watch(get('[data-status]',e),render);
      watch(get('[data-season-gain]',e),render);
    }
    if (!compare) return;
    const params = new URLSearchParams(location.search);
    const id = params.get('player'), season = params.get('season');
    const [first] = engines;
    const input = get('#comparison-season');
    const clear = () => {
      const url = new URL(location.href);
      url.searchParams.delete('player');
      url.searchParams.delete('season');
      history.replaceState(history.state,'',url);
    };
    if (!id) return;
    const restore = () => {
      if (!engines.every(e=>e.dataset.comparisonReady==='true')) return;
      document.removeEventListener('comparison-rendered',restore);
      if (!first.catalog?.get(id)?.seasons.some(s=>s.season===season && s.analysis_available)) {
        get('[data-comparison-status]').textContent = 'That player and season are unavailable. Choose Player A to change the default.';
        clear();
        return;
      }
      first.deliberatePlayerId = id;
      input.value = season;
      input.dispatchEvent(new Event('change',{bubbles:true}));
      get('[data-comparison-status]').textContent = 'Player A carries over from shot selection. Choose Player B to compare at 0%.';
      get('[data-comparison-reset]').addEventListener('click',clear);
      input.addEventListener('change',clear);
      first.addEventListener('comparison-select', e=>queueMicrotask(()=>{if(!e.defaultPrevented) clear()}));
    };
    document.addEventListener('comparison-rendered',restore);
    restore();
  }
  if (key === 'trade-lab') {
    if (get('#outcome')) trade();
    else {
      const observer = new MutationObserver(() => {
        if (!get('#outcome')) return;
        observer.disconnect();
        trade();
      });
      observer.observe(get('#main-content'), { childList: true, subtree: true });
    }
  }
  if (key === 'player-comparison' || key === 'shot-selection-analytics') {
    document.addEventListener('DOMContentLoaded', () => shots(key === 'player-comparison'));
  }
})();
