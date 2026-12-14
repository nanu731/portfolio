import {clubs,compare,offers} from './nba-trade-lab.js';
const $=id=>document.getElementById(id);
const signed=n=> Math.abs(n)<.005 ? '0.00' : (n>0?'+':'−')+Math.abs(n).toFixed(2);
const player=id=>clubs.flatMap(c=>c.players).find(p=>p.id===id);
const label=p=>p.id+' · '+p.role;
const names=ids=>ids.map(id=>label(player(id))).join(' + ');
const option=p=>'<option value="'+p.id+'">'+label(p)+'</option>';
let plans=[{},{}], lastOffer='';
const selected=()=>[$('summit').value,$('extra').value].filter(Boolean);
const logo=i=>'<svg aria-hidden="true" viewBox="0 0 56 56" width="54" height="54"><circle cx="28" cy="28" r="27" fill="currentColor"/><g fill="none" stroke="var(--cream)" stroke-width="2.5" stroke-linejoin="round">'+
  (i?'<path d="M7 37 23 13 39 37H7 M29 22 35 15 49 37H39 M16 24l7 3 5-5"/>':
  '<path d="M9 32q5-5 10 0t10 0t10 0t9 0M12 39q4-4 8 0t8 0t8 0t8 0M27 10V27H14zM32 16V27H42z"/>')+'</g></svg>';
$('harbor').innerHTML=clubs[0].players.map(option).join('');
$('summit').innerHTML=clubs[1].players.map(option).join('');
$('teams').innerHTML=clubs.map((club,i)=>`
<section class="team" aria-labelledby="team${i}">
  <div class="crest">${logo(i)}<div><h2 id="team${i}">${club.name}</h2><small id="score${i}"></small></div>
  <strong id="delta${i}"></strong></div>
  <div class="scale" aria-hidden="true"><span id="lo${i}"></span><svg viewBox="0 0 360 20" preserveAspectRatio="none"><path d="M0 10H360" stroke="var(--std-rule)"/><rect id="bar${i}" y="4" height="12"/><path d="M180 0V20" stroke="var(--green)" stroke-width="2"/></svg><span id="hi${i}"></span></div><p id="gets${i}" class="gets"></p>
  <div class="roleline"><label for="mp${i}" id="who${i}"></label><output id="num${i}" for="mp${i}"></output></div>
  <input type="range" min="0" max="48" id="mp${i}">
  <label for="cut${i}">Who gives up minutes first?</label>
  <select id="cut${i}" aria-label="${club.name} player to give up minutes first"></select>
  <p class="note" id="effect${i}"></p>
  <table><caption>${club.name} rotation · 240 minutes</caption>
  <thead><tr><th>Player</th><th>Impact</th><th>Keep</th><th>Deal</th><th>Shift</th></tr></thead>
  <tbody id="rows${i}"></tbody></table>
</section>`).join('');
function render() {
  const ids=selected(), sides=compare($('harbor').value,ids,plans);
  const limit=Math.max(1,...sides.map(s=>Math.ceil(Math.abs(s.delta))));
  sides.forEach((s,i)=>{
    const club=clubs[i], incoming=s.after.filter(p=>p.incoming);
    const lost=club.players.filter(p=>!s.after.some(q=>q.id===p.id));
    const rows=[...s.after,...lost.map(p=>({...p,mp:0}))];
    const before=p=>p.incoming?0:p.min;
    const cuts=s.after.filter(p=>!p.incoming).sort((a,b)=>(b.min-b.mp)-(a.min-a.mp));
    $('lo'+i).textContent='−'+limit;
    $('hi'+i).textContent='+'+limit;
    const bar=$('bar'+i), width=180*Math.abs(s.delta)/limit;
    bar.setAttribute('width',width);
    bar.setAttribute('x',s.delta<0?180-width:180);
    bar.setAttribute('fill',s.delta<0?'var(--rust)':'var(--green)');
    $('gets'+i).textContent='Receives '+incoming.map(label).join(' + ');
    $('score'+i).textContent='Keep '+signed(s.keep)+' → Deal '+signed(s.deal);
    $('delta'+i).textContent=signed(s.delta);
    $('delta'+i).classList.toggle('down',s.delta<-.005);
    $('who'+i).textContent=incoming[0].id+' minutes for '+club.name;
    $('mp'+i).value=incoming[0].mp;
    $('num'+i).value=incoming[0].mp+' / 48';
    const cut=cuts[0], first=player(plans[i].first);
    const spill=first && s.after.find(p=>p.id===first.id).mp===0;
    $('effect'+i).textContent=(spill?first.id+' reaches zero. ':'')+(cut.mp<=cut.min-.05?
      cut.id+' loses the most time among returning players ('+(cut.min-cut.mp).toFixed(1)+' min).':'No returning player loses time.')+
      (incoming.length>1?' '+incoming[1].id+' stays at '+incoming[1].mp+' minutes.':'');
    $('rows'+i).innerHTML=rows.map(p=>{
      const shift=p.mp-before(p);
      return '<tr><th scope="row">'+p.id+' <span>'+p.role+'</span></th><td>'+signed(p.impact)+'</td><td>'+before(p)+'</td><td>'+p.mp.toFixed(1)+'</td><td class="'+(shift<=-.05?'down':'')+'">'+(Math.abs(shift)<.05?'0.0':(shift>0?'+':'')+shift.toFixed(1))+'</td></tr>';
    }).join('');
  });
  $('announce').textContent=sides.map((s,i)=>clubs[i].name+' change '+signed(s.delta)).join('. ');
}
function lineup() {
  plans=[{},{}];
  clubs.forEach((club,i)=>{
    const outgoing=i?selected():[$('harbor').value];
    $('cut'+i).innerHTML='<option value="">Share across the rotation</option>'+
      club.players.filter(p=>!outgoing.includes(p.id)).map(option).join('');
  });
  render();
}
function refreshExtra(extra=''){
  $('extra').innerHTML='<option value="">None</option>'+clubs[1].players.filter(p=>p.id!==$('summit').value).map(option).join('');
  $('extra').value=extra;
}
function find() {
  const size=Number($('size').value);
  const list=offers($('harbor').value).filter(row=>(!size||row.ids.length===size)&&
    (!$('both').checked||row.changes.every(n=>n>=.005)));
  $('count').textContent=list.length?list.length+' possible returns for '+label(player($('harbor').value))+
    '. Ranked by the smaller team gain.':'No matches. Change the return size or clear the gain filter.';
  $('results').innerHTML=list.map(({ids,changes})=>
    '<tr><th scope="row">'+names(ids)+'</th><td>'+signed(changes[0])+'</td><td>'+signed(changes[1])+
    '</td><td><button data-deal="'+ids.join(',')+'" aria-label="Open '+names(ids)+' in Propose trade">Open</button></td></tr>').join('');
}
function mode(finder) {
  $('finder').hidden=!finder;
  $('proposal').hidden=finder;
  $('returnFields').hidden=finder;
  $('find').setAttribute('aria-pressed',String(finder));
  $('propose').setAttribute('aria-pressed',String(!finder));
  if(finder) {
    find();
    if(lastOffer)$('results').querySelector('[data-deal="'+lastOffer+'"]')?.focus();
  }
}
$('results').onclick=e=>{
  if(!e.target.dataset.deal)return;
  lastOffer=e.target.dataset.deal;
  const [one,two]=lastOffer.split(',');
  $('summit').value=one;
  refreshExtra(two);
  lineup();
  mode(false);
  $('proposalTitle').focus();
};
$('harbor').onchange=()=>{
  lastOffer='';
  lineup();
  if(!$('finder').hidden)find();
};
$('summit').onchange=()=>{refreshExtra();lineup()};
$('extra').onchange=lineup;
$('size').onchange=$('both').onchange=find;
$('find').onclick=()=>mode(true);
$('propose').onclick=()=>mode(false);
for(let i=0;i<2;i++){
  $('mp'+i).oninput=()=>{plans[i].mp=Number($('mp'+i).value);render()};
  $('cut'+i).onchange=()=>{plans[i].first=$('cut'+i).value;render()};
}
function reset(){
  $('harbor').value='H4';
  $('summit').value='S7';
  $('both').checked=false;
  $('size').value='0';
  lastOffer='';
  refreshExtra();
  lineup();
  mode(false);
}
$('reset').onclick=reset;
reset();
$('loading').hidden=true;
$('desk').hidden=false;
