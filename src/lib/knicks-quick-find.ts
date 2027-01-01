import { readerTools } from './knicks-navigation';
// Enhance the server-rendered library. The original disclosures work without JS.
const el = (id: string) => document.getElementById(id)!;
const select = (id: string) => el(id) as HTMLSelectElement;
const box = el('question') as HTMLInputElement;
const collections = el('collection').querySelectorAll('button');
const sort = select('sort');
const jump = select('jump');
const results = el('results');
const template = el('result') as HTMLTemplateElement;
const source = document.querySelector<HTMLElement>('.reader')!;
const reader = document.querySelector<HTMLElement>('.reading')!;
const content = el('article-content');
const groups: Record<string,string> = {
  players:'Player development', team:'Team strategy', reports:'Reports & methods', comparisons:'Comparisons',
};
const pageSize = 5;
const normalize = (value: string) => value.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const rows = Array.from(source.querySelectorAll<HTMLElement>('[data-entry],[data-comparison]'), node => {
  const chart = node.dataset.comparison;
  const id = node.dataset.entry ?? node.querySelector('a')!.id;
  const title = node.querySelector(chart ? 'strong' : '.k-question')!.textContent!.trim();
  const group = node.closest('section')!.id;
  const text = normalize([id, chart, title, node.dataset.theme, node.dataset.topic,
    node.dataset.theme === 'Rebounding' ? 'glass boards' : '',
    ...Array.from(node.querySelectorAll('p,summary,figcaption,td,th,.takeaway'), n => n.textContent)
  ].join(' '));
  return {id, title, node, group, chart, text, rank:Number(node.dataset.rank) || 0};
});
type Row = typeof rows[number];
const defaults = {group:'players', prior:'', query:'', order:'rank', page:0, origin:'', scroll:0};
let state = {...defaults};
const baseTitle = document.title;

function filterRows() {
  const query = normalize(state.query).replace(/\bkat\b|karl anthony towns/g,'towns')
    .replace(/\b(og|jalen|mikal|josh|miles|landry|mitchell) /g,'');
  const filtered = rows.filter(row => {
    if (state.group === 'all' ? row.chart : row.group !== state.group) return false;
    if (!query) return true;
    if (/^comparison \d+$/.test(query)) return row.rank === Number(query.split(' ')[1]);
    if (query === '000') return normalize(row.id) === query;
    if (row.chart && /^\d+$/.test(query)) return row.rank === Number(query);
    if (/^(pd|ts|lpd|lts|p|g|c)\d+$/.test(query)) return normalize(row.chart || row.id).startsWith(query);
    if (query === 'pilot ready') return ['TS47', 'TS54'].includes(row.id);
    return query.split(' ').every(word => word !== 'verified' && row.text.includes(word));
  });
  if (state.order !== 'rank') {
    const key = (r:Row) => state.order === 'az' ? r.title : r.chart || r.id;
    filtered.sort((a,b) => key(a).localeCompare(key(b),'en',{numeric:true}));
  } else if (query) filtered.sort((a,b) => (a.rank || Infinity) - (b.rank || Infinity));
  return filtered;
}

function render() {
  sort.options[2].hidden = state.group === 'reports';
  if (state.group === 'reports' && state.order === 'id') state.order = 'rank';
  const matches = filterRows();
  const count = Math.ceil(matches.length/pageSize);
  state.page = Math.max(0,Math.min(state.page,count-1));
  const searching = !!state.query;
  for (const button of collections) {
    button.hidden = button.value==='all' && !searching;
    button.setAttribute('aria-pressed',String(button.value===state.group));
  }
  sort.options[0].text = state.group === 'reports' ? 'Default' : 'Priority';
  sort.value = state.order;
  if (box.value !== state.query) box.value = state.query;
  box.placeholder = state.group === 'comparisons' ? 'Player, ID or rank' : 'Player, topic or ID';
  box.setAttribute('aria-label',state.group === 'comparisons' ? 'Search comparisons' : 'Search studies and reports');
  el('clear').hidden = !searching;
  const note = matches.length+' result'+(matches.length===1?'':'s')+' · '+(groups[state.group] || 'Studies & reports');
  el('match-count').textContent = note.split(' · ')[0];
  document.querySelector('#controls [role=status]')!.textContent = note+(count ? ', page '+(state.page+1)+' of '+count : '');
  const start = state.page*pageSize;
  results.replaceChildren(...matches.slice(start,start+pageSize).map(row => {
    const link = template.content.firstElementChild!.cloneNode(true) as HTMLAnchorElement;
    link.href = '#'+row.id;
    link.querySelector('small')!.textContent = row.rank ? '#'+row.rank : row.group==='reports' ? '' : row.id;
    const category = link.querySelector<HTMLElement>('.category')!;
    category.textContent = [state.group==='all' && groups[row.group], row.rank && (row.chart || row.id), row.node.dataset.theme].filter(Boolean).join(' · ');
    category.hidden = !category.textContent;
    link.querySelector('.title')!.textContent = row.title;
    return link;
  }));
  if (!matches.length) results.textContent = normalize(state.query)==='verified'
    ? 'No verified changes. Try TS54 for a possible practice test.' : 'No matches here. Try another collection or clear your search.';
  jump.replaceChildren(...Array.from({length:count},(_,i)=>new Option((i+1)+' of '+count,String(i))));
  jump.value = String(state.page);
  jump.closest('nav')!.hidden = count<2;
  (el('previous') as HTMLButtonElement).disabled = !state.page;
  (el('next') as HTMLButtonElement).disabled = state.page+1>=count;
  history.replaceState({list:state},'',location.href.split('#')[0]);
}

function page(index:number) {
  state.page=index;
  render();
  results.querySelector('a')?.focus();
}
function search() {
  if (state.prior) {
    state.group=state.prior;
    state.prior='';
  }
  if (!box.value && state.group==='all') state.group=state.origin || 'players';
  if (box.value && !state.query && state.group!=='comparisons') {
    state.origin=state.group;
    state.group='all';
  }
  state.query=box.value;
  const special = state.query==='000' ? 'reports' :
    /^comparison \d+$/.test(normalize(box.value)) ? 'comparisons' : '';
  if (special && special!==state.group) {
    state.prior=state.group;
    state.group=special;
  }
  state.page=0;
  render();
}
box.addEventListener('input',event=>{if (!(event as InputEvent).isComposing) search()});
box.addEventListener('compositionend',search);
el('clear').onclick=()=>{box.value=''; search(); box.focus()};
for(const collection of collections) collection.onclick=()=>{
  state.prior='';
  if (collection.value==='all' && state.group!=='all') state.origin=state.group;
  state.group=collection.value;
  state.page=0; render();
};
sort.onchange=()=>{state.order=sort.value;state.page=0;render()};
jump.onchange=()=>page(Number(jump.value));
el('previous').onclick=()=>page(state.page-1);
el('next').onclick=()=>page(state.page+1);

// Reuse the original study or chart in the reader, preserving IDs and radio state.
const moved = new Map<Element,Comment>();
function place(element:Element) {
  const marker=document.createComment('reader');
  element.replaceWith(marker);
  moved.set(element,marker);
  content.append(element);
}
function resetReader() {
  moved.forEach((marker,element)=>marker.replaceWith(element));
  moved.clear();
  content.replaceChildren();
}
function heading(row:Row) {
  const title=reader.querySelector('h1')!;
  title.textContent=row.title.replace(' · ', '\u00a0· ');
  document.title=row.title+' · '+baseTitle;
  const context=el('context');
  const status=el('status');
  const date='Exploratory · Dec 23, 2026';
  context.textContent=[groups[row.group],row.rank && '#'+row.rank,row.group!=='reports' && row.id].filter(Boolean).join(' · ');
  status.textContent=[date,row.node.querySelector('.k-code span')?.textContent].filter(Boolean).join(' · ');
  if (row.chart) {
    const [study,...grades]=row.node.querySelector('small')!.textContent!.split(' · ');
    const score=document.createElement('strong');
    score.className='chart-score';
    score.textContent='Score '+grades.pop();
    context.replaceChildren('Comparison #'+row.rank+' of '+comparisons.length,score);
    const breakdown=document.createElement('span');
    breakdown.className='chart-grades';
    for(const grade of grades){
      const label=document.createElement('span');
      label.textContent=grade;
      breakdown.append(label);
    }
    status.replaceChildren(study+' · '+date,breakdown);
  }
}
const comparisons=rows.filter(row=>row.chart);
const chartFor=(id:string)=>comparisons.find(row=>row.node.querySelector('a')!.hash==='#'+id);
const title=reader.querySelector('h1')!;
function route() {
  resetReader();
  const id=location.hash.slice(1);
  const target=el(id);
  const row=rows.find(r=>r.id.toLowerCase()===id.toLowerCase()) ?? chartFor(id)
    ?? rows.find(r=>target && r.node.contains(target));
  reader.hidden=!row;
  el('directory').hidden=!!row;
  if (!row) {
    document.title=baseTitle;
    state=groups[id]?{...defaults,group:id}:history.state?.list ?? {...defaults};
    const verified=id==='verified';
    // Returning from methods should reveal the evidence switcher even on short screens.
    history.scrollRestoration=verified ? 'manual' : 'auto';
    el('verified').hidden=!verified;
    el('exploratory').hidden=verified;
    el('controls').hidden=verified;
    for(const link of document.querySelectorAll<HTMLAnchorElement>('.evidence-nav a')){
      if((link.hash==='#verified')===verified)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    if (verified) document.title='Verified changes · '+baseTitle;
    else render();
    window.scrollTo({top:verified ? 0 : state.scroll,behavior:'instant'});
    return;
  }
  if (!history.state?.depth) {
    const index=rows.filter(r=>r.group===row.group).indexOf(row);
    state={...defaults,group:row.group,page:Math.floor(index/pageSize)};
  }
  heading(row);
  if (row.chart) {
    const figure=el(row.node.querySelector('a')!.hash.slice(1));
    // Old chart bookmarks target a figure below the takeaway. Open the ranked view at its heading.
    if (id === figure.id) {
      const hash = '#'+row.id;
      history.replaceState(history.state, '', hash);
      // Same-tab navigation can still scroll to the original fragment after popstate.
      requestAnimationFrame(() => {
        if (location.hash === hash) window.scrollTo({top:0, behavior:'instant'});
      });
    }
    const coach=figure.closest('.coach')!;
    place(source.querySelector('[data-takeaway="'+row.chart+'"]')!);
    place(coach);
    const court = source.querySelector('[data-court="'+row.chart+'"]');
    if (court) place(court);
    coach.querySelector<HTMLInputElement>('input[aria-controls="'+figure.id+'"]')!.checked=true;
    place(source.querySelector('.rubric')!);
    const study=document.createElement('a');
    study.href='#'+row.chart;
    study.textContent='Read the full study';
    content.append(study);
  } else {
    place(row.node.querySelector('.preview')!);
  }
  readerTools(content, row.id);
  title.focus({preventScroll:true});
  if (target && content.contains(target) && !row.chart) {
    for(let parent:HTMLElement|null=target;parent && parent!==content;parent=parent.parentElement){
      if(parent instanceof HTMLDetailsElement)parent.open=true;
    }
    target.scrollIntoView();
  } else window.scrollTo(0,0);
}
reader.addEventListener('change',event=>{
  if (!(event.target instanceof HTMLInputElement) || !content.querySelector(':scope > .coach')) return;
  const row=chartFor(event.target.getAttribute('aria-controls') || '');
  if(row){heading(row);history.replaceState(history.state,'','#'+row.id)}
});
function back() {
  if(history.state?.depth && !history.state?.bookmark)history.go(-history.state.depth);
  else {
    history.replaceState({list:state},'',location.href.split('#')[0]);
    route();
    results.querySelector('a')?.focus();
  }
}
document.addEventListener('keydown',e=>{if(e.key==='Escape' && !reader.hidden)back()});
document.addEventListener('click',event=>{
  if (!(event.target instanceof Element) || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link=event.target.closest<HTMLAnchorElement>('.quick-find a[href^="#"],.reading a[href^="#"]');
  if (!link) return;
  event.preventDefault();
  if (link.hash==='#directory')return back();
  if (link.closest('.evidence-nav')) {
    if (link.hasAttribute('aria-current')) return;
    history.pushState({list:state},'',link.hash);
    route();
    return;
  }
  if (reader.hidden) {
    state.scroll=window.scrollY;
    history.replaceState({list:state,focus:link.hash},'',location.href);
  }
  if(location.hash!==link.hash) {
    const bookmark = !reader.hidden && (!history.state?.depth || history.state.bookmark);
    history.pushState({depth:(history.state?.depth||0)+1,bookmark},'',link.hash);
  }
  route();
});
window.addEventListener('popstate',()=>{
  const focus=history.state?.focus;
  route();
  if(location.hash==='#verified') document.querySelector<HTMLAnchorElement>('.evidence-nav [aria-current]')?.focus({preventScroll:true});
  else if(focus)Array.from(results.querySelectorAll('a')).find(a=>a.hash===focus)?.focus({preventScroll:true});
});
source.hidden=true;
route();
