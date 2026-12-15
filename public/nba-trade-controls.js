import {projection as rating,evaluateTrade,rotationGroup} from './nba-trade-impact.js';
import {rosters} from './nba-rosters.js';
import {clubs,compare,offers,exchange,roleCounts} from './nba-trade-lab.js';
const $=id=>document.getElementById(id);
const logo=i=>'<svg aria-hidden="true" viewBox="0 0 56 56" width="54" height="54"><circle cx="28" cy="28" r="27" fill="currentColor"/><g fill="none" stroke="var(--cream)" stroke-width="2.5" stroke-linejoin="round">'+
  (i?'<path d="M7 37 23 13 39 37H7 M29 22 35 15 49 37H39 M16 24l7 3 5-5"/>':
  '<path d="M9 32q5-5 10 0t10 0t10 0t9 0M12 39q4-4 8 0t8 0t8 0t8 0M27 10V27H14zM32 16V27H42z"/>')+'</g></svg>';
const players=clubs.flatMap(c=>c.players);
const player=id=>players.find(p=>p.id===id);
const signed=n=>Math.abs(n)<.005?'0.00':(n>0?'+':'−')+Math.abs(n).toFixed(2);
const label=p=>p.id+' '+p.role.toLowerCase();
const option=p=>`<option value="${p.id}">${label(p)} · ${p.min} min · ${p.impact>0?'+':''}${p.impact}</option>`;
const opening=()=>({h:'H4',s:['S7'],minutes:{},first:['','']});
let trade=opening(), expanded=false, lastPick='';
const history=[];
const incoming=i=>i?[trade.h]:trade.s;
const staying=i=>clubs[i].players.filter(p=>!incoming(1-i).includes(p.id));
const playing=i=>incoming(i).some(id=>(trade.minutes[id]??player(id).min)>0);
const preset=key=>clubs.map((_,i)=>!playing(i)?trade.first[i]:key==='shared'?'':staying(i).at(key==='top'?0:-1).id);
const results=(first=trade.first)=>compare(trade.h,trade.s,first.map(id=>({first:id,minutes:trade.minutes})));
const same=(a,b)=>a.join()===b.join();
const custom=()=>trade.first.some(Boolean)||Object.keys(trade.minutes).length>0;
const summary=()=>trade.h+' for '+trade.s.join(' + ');
function remember(){
  $('notice').textContent='';
  history.push(structuredClone(trade));
  if(history.length>60)history.shift();
}
function focusOn(id){
  $(id).focus({preventScroll:true});
  $(id).scrollIntoView({block:'start'});
}
$('pair').innerHTML=clubs.map((c,i)=>`<div>${logo(i)}<b>${c.name}</b><strong id="delta${i}"></strong></div>`).join('');
$('teams').innerHTML=clubs.map((c,i)=>`
<section><h3>${c.name} receives</h3>
<div id="sliders${i}"></div>
<label>Give up minutes first on ${c.name}<select id="cut${i}"></select></label>
<p id="effect${i}"></p></section>`).join('');
$('rotations').innerHTML=clubs.map((c,i)=>`
<table><caption>${c.name} · 240 min · <span id="score${i}"></span><span class="largest" id="largest${i}"></span></caption>
<thead><tr><th>Player</th><th>Impact</th><th>Before</th><th>After</th><th>Shift</th></tr></thead>
<tbody id="rows${i}"></tbody></table>`).join('');
$('harbor').innerHTML=$('search').innerHTML=clubs[0].players.map(option).join('');
function render(){
  const sides=results();
  const [a,b]=sides.map(s=>Math.abs(s.delta)<.005?0:Math.sign(s.delta));
  const verdict=a===b?(a>0?'Both teams improve':a<0?'Both teams decline':'Neither team changes'):
    [a,b].map((n,i)=>clubs[i].name+(n===0?' stays level':n>0?' gains':' loses')).join(', ');
  $('verdict').textContent=verdict;
  $('swap').textContent=`Harbor sends ${label(player(trade.h))} for ${trade.s.map(id=>label(player(id))).join(' and ')}.`;
  $('undo').disabled=!history.length;
  $('reset').disabled=JSON.stringify(trade)===JSON.stringify(opening());
  $('minutes').disabled=!custom();
  const active=[0,1].filter(playing);
  for(const key of ['shared','top','bench']){
    const ids=preset(key);
    $(key).disabled=!active.length;
    $(key).setAttribute('aria-pressed',String(!!active.length&&same(ids,trade.first)));
    if(key!=='shared')$(key).querySelector('small').textContent=active.map(i=>ids[i]).join(' & ');
  }
  $('custom').hidden=['shared','top','bench'].some(key=>same(preset(key),trade.first))&&!Object.keys(trade.minutes).length;
  const shared=results(['','']);
  const lesson=[];
  const openingSwap=trade.h==='H4'&&same(trade.s,['S7'])&&!Object.keys(trade.minutes).length;
  $('how').textContent=!active.length?'No incoming players are getting minutes. Adjust minutes to try these options.':
    (active.length===1?'Only '+clubs[active[0]].name+' has arrivals playing. ':'')+
    (openingSwap?'H4 plays 32 minutes and S7 plays 24. Their contributions match, but Harbor has 8 minutes to fill and Summit needs to free up 8. Taking time from a stronger player hurts more.':
    'Each team has 240 minutes. Giving more time to higher-impact players raises its margin.');
  sides.forEach((s,i)=>{
    const club=clubs[i], priority=trade.first[i];
    const rest=s.after.filter(p=>!p.incoming);
    const changes=rest.map(p=>({...p,shift:p.mp-p.min})).sort((a,b)=>a.shift-b.shift);
    const chosen=changes.find(p=>p.id===priority);
    const key=chosen??(changes[0].shift<-.05?changes[0]:changes.at(-1));
    const change=Math.abs(key.shift)<.05?'keeps the same minutes':
      (key.shift<0?'loses ':'gains ')+Math.abs(key.shift).toFixed(1)+' min';
    const effect=label(key)+' '+change+' vs. before.';
    const rating=key.impact>0?'+'+key.impact:key.impact;
    if(!playing(i))lesson.push(club.name+' splits the vacant minutes among teammates.');
    else if(chosen)lesson.push(key.id+' ('+rating+' impact) '+change+'.');
    else lesson.push(effect);
    $('effect'+i).textContent=effect+(chosen?.mp===0?' At zero minutes, any remaining cut goes to teammates.':'');
    $('delta'+i).textContent=signed(s.delta);
    $('delta'+i).classList.toggle('down',s.delta<=-.005);
    $('score'+i).textContent='Margin '+signed(s.keep)+' → '+signed(s.deal);
    $('cut'+i).disabled=!playing(i);
    $('cut'+i).value=priority;
    for(const p of s.after.filter(p=>p.incoming)){
      $('mp'+p.id).value=p.mp;
      $('mp'+p.id).setAttribute('aria-valuetext',p.mp+' minutes');
      $('num'+p.id).textContent=p.mp+' min';
    }
    const lost=incoming(1-i).map(id=>({...player(id),mp:0}));
    const rows=[...s.after,...lost];
    const contribution=p=>(p.mp-(p.incoming?0:p.min))*p.impact/48;
    const largest=Math.max(...rows.map(p=>Math.abs(contribution(p))));
    const leaders=rows.filter(p=>Math.abs(Math.abs(contribution(p))-largest)<1e-9);
    $('largest'+i).textContent=largest<.005?'No individual change at this precision':
      (leaders.length>1?'Tied for largest effect on team margin':'Largest effect on team margin')+' · '+
      leaders.map(p=>label(p)+' '+signed(contribution(p))).join(', ')+' per 100 possessions';
    $('rows'+i).innerHTML=rows.map(p=>{
      const before=p.incoming?0:p.min, shift=p.mp-before;
      return `<tr><th scope="row">${p.id} <span>${p.role}</span></th><td>${signed(p.impact)}</td><td>${before}</td><td>${p.mp.toFixed(1)}</td><td class="${shift<=-.05?'down':''}">${Math.abs(shift)<.05?'0.0':(shift>0?'+':'')+shift.toFixed(1)}</td></tr>`;
    }).join('');
  });
  $('guide').hidden=!active.length;
  $('guide').textContent=active.length===1?'Share across '+clubs[active[0]].name+' teammates or pick one by usual playing time.':
    'Share across teammates or pick one per team by usual playing time.';
  $('comparison').hidden=!active.some(i=>trade.first[i]);
  if(!$('comparison').hidden){
    const diff=active.map(i=>clubs[i].name+' '+signed(sides[i].delta-shared[i].delta));
    $('difference').textContent='With the same arrivals and workloads, your plan changes the margin by '+diff.join(' and ')+' points per 100 possessions compared with sharing.';
  }
  $('lesson').textContent=lesson.join(' ');
  $('announce').textContent=summary()+'. '+verdict+'. '+sides.map((s,i)=>clubs[i].name+' '+signed(s.delta)).join(', ')+'. '+lesson.join(' ');
}
function lineup(){
  $('harbor').value=trade.h;
  for(const [i,id] of ['summit','extra'].entries()){
    $(id).innerHTML=(i?'<option value="">Choose player</option>':'')+
      clubs[1].players.filter(p=>p.id!==trade.s[1-i]).map(option).join('');
    $(id).value=trade.s[i]??'';
  }
  $('second').hidden=trade.s.length===1;
  $('add').hidden=!$('second').hidden;
  $('remove').textContent='Remove second player';
  clubs.forEach((c,i)=>{
    $('cut'+i).innerHTML='<option value="">Share across teammates</option>'+staying(i).map(option).join('');
    $('sliders'+i).innerHTML=incoming(i).map(id=>`
      <div class="line"><label for="mp${id}">${label(player(id))}</label><b id="num${id}"></b></div>
      <input type="range" min="0" max="48" id="mp${id}">`).join('');
    for(const id of incoming(i)){
      const slider=$('mp'+id);
      let editing=false;
      slider.oninput=()=>{
        if(!editing)remember();
        editing=true;
        const value=Number(slider.value);
        if(value===player(id).min)delete trade.minutes[id];
        else trade.minutes[id]=value;
        render();
      };
      slider.onchange=()=>{editing=false};
    }
  });
  render();
}
function changePlayers(h,s){
  remember();
  trade.h=h;
  trade.s=s;
  for(const id of Object.keys(trade.minutes))if(![h,...s].includes(id))delete trade.minutes[id];
  const notes=[];
  trade.first=trade.first.map((id,i)=>{
    if(!id||staying(i).some(p=>p.id===id))return id;
    notes.push(id+' left. '+clubs[i].name+' now shares the adjustment.');
    return '';
  });
  $('notice').textContent=notes.join(' ');
  lineup();
}
$('harbor').onchange=()=>changePlayers($('harbor').value,trade.s);
$('summit').onchange=()=>changePlayers(trade.h,[$('summit').value,...trade.s.slice(1)]);
$('add').onclick=()=>{
  $('add').hidden=true;
  $('second').hidden=false;
  $('remove').textContent='Cancel';
  $('extra').focus();
};
$('extra').onchange=()=>{
  if($('extra').value)changePlayers(trade.h,[trade.s[0],$('extra').value]);
  else $('remove').click();
};
$('remove').onclick=()=>{
  if(trade.s.length>1)changePlayers(trade.h,[trade.s[0]]);
  else lineup();
  $('add').focus();
};
for(const key of ['shared','top','bench']){
  $(key).onclick=()=>{
    if(same(trade.first,preset(key)))return;
    remember();
    trade.first=preset(key);
    render();
  };
}
clubs.forEach((_,i)=>{
  $('cut'+i).onchange=()=>{
    remember();
    trade.first[i]=$('cut'+i).value;
    render();
  };
});
$('minutes').onclick=()=>{
  remember();
  trade.minutes={};
  trade.first=['',''];
  render();
  focusOn('board');
};
$('reset').onclick=()=>{
  remember();
  trade=opening();
  lineup();
  focusOn('board');
};
$('undo').onclick=()=>{
  $('notice').textContent='';
  trade=history.pop();
  lineup();
  if(!history.length)$('board').focus({preventScroll:true});
};
function find(){
  const h=$('search').value, size=Number($('size').value), rank=$('rank').value;
  const options=offers(h);
  const list=options.filter(r=>(!size||r.ids.length===size)&&
    (!$('both').checked||r.changes.every(n=>n>=.005)));
  if(rank!=='fair')list.sort((a,b)=>b.changes[rank]-a.changes[rank]);
  const shown=expanded?list:list.slice(0,4);
  const mine=trade.s.slice().sort();
  const position=h===trade.h?list.findIndex(r=>same(r.ids,mine)):-1;
  $('locate').hidden=position<4;
  $('back').textContent='Adjust minutes · '+summary();
  $('searching').textContent='Harbor offers '+label(player(h));
  $('clear').hidden=!size||!options.some(r=>r.changes.every(n=>n>=.005));
  $('clear').textContent=size===1?'Include two-player swaps':'Include one-player swaps';
  $('count').textContent=list.length?
    `Showing ${shown.length} of ${list.length} for ${h}. `+(rank==='fair'?'Take the lower score in each row. The highest of those comes first.':''):
    `No ${size===1?'one-for-one ':''}swap for ${h} helps both teams at default minutes. Try another Harbor player.`;
  if(h===trade.h&&position===-1)$('count').textContent+=' Your filters hide your current swap.';
  $('empty').hidden=!!list.length;
  $('matches').hidden=!list.length;
  $('more').hidden=list.length<=4;
  $('more').textContent=expanded?'Show top 4':'Show all '+list.length;
  $('results').innerHTML=shown.map(({ids,changes})=>{
    const current=h===trade.h&&same(mine,ids);
    const locked=current&&!custom();
    const names=ids.map(id=>label(player(id))).join(' + ');
    const action=current?'Try default minutes':'Try '+ids.join('+');
    return `<tr data-pick="${ids.join(',')}" tabindex="-1"><th scope="row">${names}${current&&!locked?'<b>Same players · default minutes</b>':''}</th>
      ${changes.map(n=>`<td class="${n<=-.005?'down':''}">${signed(n)}</td>`).join('')}
      <td>${locked?'<b>Current</b>':`<button data-deal="${ids.join(',')}" aria-label="${action} · ${h} for ${names} with original minutes and shared adjustments">${action}</button>`}</td></tr>`;
  }).join('');
}
function mode(finder){
  $('finder').hidden=!finder;
  $('proposal').hidden=finder;
  $('find').parentElement.hidden=finder;
  $('find').textContent=!finder&&$('search').dataset.started?'Trade finder · '+$('search').value:'Trade finder';

  if(!finder)return;
  if(!$('search').dataset.started){
    $('search').value=trade.h;
    expanded=false;
    lastPick='';
  }
  $('search').dataset.started='yes';
  $('current').textContent=summary()+(custom()?' · Custom minutes':' · Default minutes');
  $('currentScore').textContent=results().map((s,i)=>clubs[i].name+' '+signed(s.delta)).join('  /  ')+' · margin change per 100 possessions';
  find();
}
function openOffer(h,s){
  remember();
  trade={...opening(),h,s};
  lastPick=s.join(',');
  lineup();
  mode(false);
  focusOn('board');
}
$('results').onclick=e=>{
  if(e.target.dataset.deal)openOffer($('search').value,e.target.dataset.deal.split(','));
};

$('clear').onclick=()=>{
  $('size').value='0';
  expanded=false;
  find();
  $('size').focus();
};
$('allow').onclick=()=>{
  $('both').checked=false;
  expanded=false;
  find();
  $('both').focus();
};
for(const id of ['search','size','both','rank']){
  $(id).onchange=()=>{expanded=false;lastPick='';find()};
}
$('locate').onclick=()=>{
  expanded=true;
  find();
  lastPick=trade.s.slice().sort().join(',');
  const row=$('results').querySelector(`[data-pick="${lastPick}"]`);
  (row.querySelector('button')??row).focus();
  row.scrollIntoView({block:'center'});
};
$('more').onclick=()=>{
  expanded=!expanded;
  find();
  const rows=$('results').rows;
  const index=expanded?4:0;
  (rows[index].querySelector('button')??rows[index]).focus();
};
$('find').onclick=()=>{
  mode(true);
  const last=$('results').querySelector(`[data-pick="${lastPick}"]`);
  if(last)(last.querySelector('button')??last).focus();
  else {
    $('search').focus({preventScroll:true});
    $('finder').scrollIntoView({block:'start'});
  }
};
$('back').onclick=()=>{
  mode(false);
  $('tune').open=true;
  focusOn('adjust');
};
$('myTrade').onclick=()=>{mode(false);focusOn('board')};
// Keep the column labels directly below the comparison even when the text wraps.
new ResizeObserver(([entry])=>{
  $('matches').style.setProperty('--offset',entry.target.offsetHeight+'px');
}).observe($('finder').querySelector('.board'));
lineup();
mode(false);
function startRosters(){
  const byKey=new Map(rosters.flatMap(c=>c.players.map(p=>[p[3],p])));
  const byTeam=new Map(rosters.map(c=>[c.team,c]));
  const roles=['Guard','Forward','Center'];
  const position=p=>p[1].split('/').map(code=>roles['GFC'.indexOf(code)]).join('/');
  const status=p=>p[2]==='(TW)'?' · Two-way':p[2]==='(GL)'?' · G League assignment':'';
  const title=p=>p[0]+' · '+position(p)+status(p);
  function reference(p){
    const r=rating(p);
    if(!r)return 'No NBA minutes in the three-season window';
    if(!r.mpg)return '2024–25 evidence only · 24 min assumed';
    return (r.games?'2026–27':'2025–26 only')+' · '+r.mpg.toFixed(1)+' min/game in '+(r.games||r.lastGames)+' games';
  }
  const coverage=p=>!rating(p)?'No estimate':!rating(p).games?'Prior only':rating(p).minutes<100?'Under 100 min':'This season';
  const pickLabel=p=>title(p)+(coverage(p)==='This season'?'':' · '+coverage(p));
  const sample=()=>['Boston Celtics','Los Angeles Lakers'].map((team,i)=>{
    const squad=byTeam.get(team).players;
    const first=squad.find(p=>p[0]===(i?'Walker Kessler':'Derrick White'))??squad[0];
    return {team,keys:[first[3]]};
  });
  let deal=sample(), page=0, lastPlan, editing;
  const past=[], limit=5;
  const picks=i=>deal[i].keys.map(key=>byKey.get(key));
  function defaultMinutes(){
    return [...picks(0),...picks(1),...picks(1),...picks(0)].map(p=>
      Math.min(48,Math.round((rating(p)?.mpg??24)*2)/2));
  }
  const names=i=>picks(i).map(p=>p[0]).join(' + ');
  const options=(values,selected)=>values.map(([key,name])=>new Option(name,key,false,key===selected));
  const snapshot=()=>({deal:structuredClone(deal),priorities:[0,1].map(i=>$('priority'+i).value),
    values:Array.from($('minutesFields').querySelectorAll('input'),e=>e.value)});
  const keep=(state=snapshot())=>{
    past.push(state);
    $('reverseEdit').disabled=false;
    if(past.length>50)past.shift();
  };
  function setDeal(i,team,keys){
    if(team===deal[i].team&&same(keys,deal[i].keys))return;
    keep();
    deal[i]={team,keys};
    refresh();
  }
  function plan(i){
    const fields=Array.from($('plan'+i).querySelectorAll('input'));
    const entered=fields.every(e=>e.value!==''&&e.validity.valid);
    const diff=fields.reduce((n,e,k)=>n+Number(e.value)*(k<picks(i).length?1:-1),0);
    $('remaining'+i).textContent=!entered?'Enter all minutes from 0 to 48 in half-minute steps.':
      diff===0?'No minutes left to redistribute.':
      'Teammates need to '+(diff>0?'fill ':'give up ')+Math.abs(diff)+' min per game.';
  }
  function score(){
    const teams=deal.map(d=>byTeam.get(d.team));
    const plans=[0,1].map(i=>Array.from($('plan'+i).querySelectorAll('input'),el=>el.valueAsNumber));
    const first=[0,1].map(i=>$('priority'+i).value);
    $('impactScores').replaceChildren();
    $('contributions').replaceChildren();
    $('warning').textContent='';
    for(const i of [0,1])$('subtotal'+i).textContent='';
    let comparison;
    try{
      comparison=evaluateTrade(teams,[picks(0),picks(1)],plans,first,rating);
    }catch{
      comparison={reason:'Unable to verify both rotations. Both scores are withheld.'};
    }
    const start=defaultMinutes();
    const customized=first.some(Boolean)||plans.flat().some((v,i)=>v!==start[i]);
    $('evenMinutes').disabled=!first.some(Boolean)&&plans.flat().every(v=>v===24);
    $('pastMinutes').disabled=!customized;
    $('startOver').disabled=!customized&&JSON.stringify(deal)===JSON.stringify(sample());
    $('impactDetail').hidden=!!comparison.reason;
    if(comparison.reason){
      $('impactScores').textContent=comparison.reason;
      $('warning').textContent=plans.flat().some(m=>!Number.isInteger(2*m)||m<0||m>48)?'Check the minute entries below.':'Roster changes still appear below.';
      return;
    }
    const {sides}=comparison;
    $('impactScores').innerHTML=sides.map((s,i)=>`<section><b>${teams[i].team}</b>
      <strong class="${s.delta<-.005?'down':''}">${signed(s.delta)}</strong>
      <small>Gets ${picks(1-i).map((p,j)=>p[0]+' · '+plans[i][picks(i).length+j]+' min').join(' + ')}</small></section>`).join('');
    sides.forEach((s,i)=>{
      $('subtotal'+i).textContent=teams[i].team+' · '+signed(s.delta)+' points per game';
    });
    const flags=[];
    if(sides.some(s=>s.low<0&&s.high>0))flags.push('Changing which teammates adjust can reverse the result.');
    if(sides.some(s=>s.baseline*s.delta<0))flags.push('The early-season adjustment changes the direction of a score.');
    const prior=picks(0).concat(picks(1)).filter(p=>!rating(p).games);
    const thin=picks(0).concat(picks(1)).filter(p=>rating(p).games&&rating(p).minutes<100);
    if(prior.length)flags.push('No current minutes for '+prior.map(p=>p[0]).join(', ')+'. Earlier seasons only.');
    if(thin.length)flags.push('Under 100 minutes this season for '+thin.map(p=>p[0]).join(', ')+'.');
    if(!sides.some(s=>s.rows.some(r=>r.before!==r.after)))flags.push('No minutes changed.');
    const limited=picks(0).concat(picks(1)).filter(p=>rating(p).prior===0);
    if(limited.length)flags.push('Role and team results alone drive the estimate for '+limited.map(p=>p[0]).join(', ')+'.');
    flags.push('Experimental. The historical test covers team margins. Individual trade effects remain unverified.');
    $('warning').textContent=flags.join(' ');
    $('contributions').innerHTML=sides.map((s,i)=>{
      const rows=s.rows.filter(r=>r.before!==r.after);
      const fixed=240-rows.reduce((n,r)=>n+r.before,0);
      return `<section><h3>${teams[i].team}</h3>
        <table><caption>Projected change · points per game</caption><thead><tr><th>Player</th><th>Δ Min</th><th>Model</th><th>Effect</th></tr></thead><tbody>
        ${rows.map(r=>`<tr><th scope="row">${r.player[0]}<small>${reference(r.player)}</small><small>Prior ${signed(r.stat.prior)} · Role ${signed(r.stat.role)} · Team update ${signed(r.stat.update)}</small><small>${r.stat.poss?'Current Par ± '+signed(r.stat.par)+' over '+r.stat.poss.toLocaleString('en-US')+' possessions':'Current Par ± unavailable'}</small></th>
        <td>${signed(r.after-r.before)}</td><td>${signed(r.stat.net)}</td><td>${signed((r.after-r.before)*r.stat.net/48)}</td></tr>`).join('')}
        </tbody></table><p>${fixed} of 240 minutes belong to players outside this table and stay fixed.</p>
        <p>${s.balance?'Range across the four teammates, lowest vs. highest rating first · '+signed(s.low)+' to '+signed(s.high):'No teammate adjustment needed.'}</p>
        <p>Same minutes without the team update · ${signed(s.baseline)}</p></section>`;
    }).join('');
  }
  function refresh(values=defaultMinutes(),priorities=[]){
    const teams=deal.map(d=>byTeam.get(d.team));
    const after=exchange(...teams,picks(0),picks(1));
    $('reverseEdit').disabled=!past.length;
    $('sendNames').textContent=names(0);
    const lines=[];
    teams.forEach((team,i)=>{
      $('club'+i).replaceChildren(...options(rosters.filter(c=>c!==teams[1-i]).map(c=>[c.team,c.team]),team.team));
      $('stamp'+i).textContent='Community list updated '+team.updated;
      $('stamp'+i).href='https://en.wikipedia.org/?oldid='+team.revision;
      const keys=deal[i].keys;
      const available=j=>team.players.filter(p=>p[3]!==keys[1-j]).map(p=>[p[3],pickLabel(p)]);
      $('out'+i).replaceChildren(...options(available(0),keys[0]));
      $('also'+i).replaceChildren(new Option('No second player',''),...options(available(1),keys[1]));
      $('also'+i).value=keys[1]??'';
      $('secondLine'+i).hidden=keys.length===1;
      $('addReal'+i).hidden=keys.length===2;
      const before=roleCounts(team.players), now=roleCounts(after[i]);
      const changes=now.flatMap((n,j)=>n===before[j]?[]:[roles[j]+'s '+before[j]+' → '+n]);
      const tw=after[i].filter(p=>p[2]==='(TW)').length;
        lines.push(`<section><h3>${team.team}</h3><p>Gets <b>${names(1-i)}</b></p>
        <p>${changes.join(' · ')||'Position counts stay the same.'}</p>
        <small>${team.players.length} → ${after[i].length} players · ${tw} two-way</small>
        ${tw>3||after[i].length-tw>15?'<p class="down">Check roster space before assuming this swap works.</p>':''}</section>`);
      $('list'+i).innerHTML=`<h3>${team.team}</h3><p>Out · ${names(i)}</p><ol>${after[i].map(p=>
        `<li>${picks(1-i).includes(p)?'<b>In · </b>':''}${title(p)}</li>`).join('')}</ol>`;
      const peers=rotationGroup(team.players.filter(p=>!keys.includes(p[3])),rating);
      $('plan'+i).innerHTML=`<h3>${team.team}</h3>`+[i,1-i].map((side,k)=>picks(side).map(p=>
        `<label>${k?'After':'Before'} · ${p[0]}<input type="number" min="0" max="48" step="0.5" inputmode="decimal" placeholder="Minutes"><small>${reference(p)}</small></label>`).join('')).join('')+
        `<label>Adjust first on ${team.team}<select id="priority${i}"><option value="">Share across four teammates</option></select></label>
        <p id="remaining${i}"></p><b id="subtotal${i}"></b>`;
      $('priority'+i).append(...options(peers.map(p=>[p[3],p[0]]),priorities[i]));
    });
    $('realResult').innerHTML=lines.join('');
    $('minutesFields').querySelectorAll('input').forEach((e,k)=>{e.value=values[k]??'24'});
    plan(0);
    plan(1);
    lastPlan=snapshot();
    editing=null;
    score();
    if(!$('playerSearch').hidden)search();
  }
  for(const i of [0,1]){
    $('partners').insertAdjacentHTML('beforeend',`<section>
      <label>Team ${i+1}<select id="club${i}"></select></label>
      <label>Team ${i+1} sends<select id="out${i}"></select></label>
      <button class="link" id="addReal${i}">Add a second player</button>
      <div id="secondLine${i}" hidden><label>Second player from team ${i+1}<select id="also${i}"></select></label>
      <button class="link" id="removeReal${i}">Remove second player</button></div>
      <small><a id="stamp${i}"></a></small></section>`);
    $('realTables').insertAdjacentHTML('beforeend',`<section id="list${i}"></section>`);
    $('minutesFields').insertAdjacentHTML('beforeend',`<section id="plan${i}"></section>`);
    $('plan'+i).addEventListener('focusout',()=>{editing=null});
    $('plan'+i).oninput=e=>{
      if(editing!==e.target)keep(lastPlan);
      editing=e.target.tagName==='INPUT'?e.target:null;
      lastPlan=snapshot();
      plan(i);
      score();
    };
    $('club'+i).onchange=e=>{
      const team=byTeam.get(e.target.value);
      setDeal(i,team.team,[(team.players.find(p=>rating(p)&&!p[2])??team.players[0])[3]]);
      $('out'+i).focus();
    };
    $('out'+i).onchange=e=>setDeal(i,deal[i].team,[e.target.value,...deal[i].keys.slice(1)]);
    $('addReal'+i).onclick=()=>{
      $('secondLine'+i).hidden=false;
      $('addReal'+i).hidden=true;
      $('also'+i).focus();
    };
    $('also'+i).onchange=e=>{
      setDeal(i,deal[i].team,[deal[i].keys[0],e.target.value].filter(Boolean));
      if(deal[i].keys.length===1)$('addReal'+i).focus();
    };
    $('removeReal'+i).onclick=()=>{
      if(deal[i].keys.length===2)setDeal(i,deal[i].team,[deal[i].keys[0]]);
      $('secondLine'+i).hidden=true;
      $('addReal'+i).hidden=false;
      $('addReal'+i).focus();
    };
  }
  const clean=s=>s.toLowerCase().replaceAll('đ','d').normalize('NFD').replace(/\p{Mark}/gu,'').replace(/[^a-z0-9]/g,'');
  function search(){
    const term=clean($('findName').value),role=$('findPosition').value;
    const rows=rosters.filter(c=>c.team!==deal[0].team).flatMap(c=>c.players
      .filter(p=>(!$('ratedOnly').checked||rating(p))&&p[1].includes(role)&&clean(p[0]+' '+c.team).includes(term))
      .map(p=>({team:c.team,p}))).sort((a,b)=>a.p[0].localeCompare(b.p[0],'en'));
    page=Math.min(page,Math.max(0,Math.ceil(rows.length/limit)-1));
    const start=page*limit;
    $('hitCount').textContent=rows.length?`${start+1}–${Math.min(start+limit,rows.length)} of ${rows.length} · Alphabetical, all teams except ${deal[0].team}`:
      `No matches outside ${deal[0].team}. Try another name or clear filters.`;
    $('prevHits').disabled=!page;
    $('nextHits').disabled=start+limit>=rows.length;
    $('realHits').replaceChildren();
    for(const {team,p} of rows.slice(start,start+limit)){
      const row=document.createElement('div');
      row.className='line';
      row.innerHTML=`<div><b>${p[0]}</b><small>${team} · ${position(p)}${status(p)} · ${coverage(p)}</small></div>`;
      const button=document.createElement('button');
      button.disabled=deal[1].keys.length===1&&deal[1].keys.includes(p[3]);
      button.textContent=button.disabled?'Selected':'Try';
      button.setAttribute('aria-label',button.textContent+' '+p[0]+' from '+team);
      button.onclick=()=>{
        toggle(false);
        setDeal(1,team,[p[3]]);
        focusOn('realHeading');
      };
      row.append(button);
      $('realHits').append(row);
    }
  }
  function toggle(show){
    $('openSearch').setAttribute('aria-expanded',String(show));
    $('openSearch').textContent=show?'Close finder':'Trade finder';
    $('playerSearch').hidden=!show;
    if(show){search();$('findName').focus()}
  }
  $('openSearch').onclick=()=>toggle($('playerSearch').hidden);
  $('ratedOnly').onchange=$('findName').oninput=$('findPosition').onchange=()=>{page=0;search()};
  $('clearHits').onclick=()=>{
    $('ratedOnly').checked=false;
    $('findName').value='';
    $('findPosition').value='';
    page=0;
    search();
    $('findName').focus();
  };
  function turnPage(step){
    page+=step;
    search();
    ($('realHits').querySelector('button:enabled')??$('findName')).focus();
  }
  $('prevHits').onclick=()=>turnPage(-1);
  $('nextHits').onclick=()=>turnPage(1);
  $('pastMinutes').onclick=()=>{keep();refresh()};
  $('evenMinutes').onclick=()=>{keep();refresh(defaultMinutes().map(()=>24))};
  $('startOver').onclick=()=>{keep();deal=sample();toggle(false);refresh();focusOn('realHeading')};
  $('reverseEdit').onclick=()=>{
    const previous=past.pop();
    deal=previous.deal;
    toggle(false);
    refresh(previous.values,previous.priorities);
    focusOn('realHeading');
  };
  refresh();
}
startRosters();
$('loading').hidden=true;
$('desk').hidden=false;
