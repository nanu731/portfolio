import {resultCards,jersey} from './nba-cards.js'
import {mountBoard} from './nba-board.js'
import {pickContext} from './nba-assets.js'
import {finderPool,blocked,fits,packageHolds,searchOffers} from './nba-finder.js'
import {mountFinder} from './nba-finder-ui.js'
import {codes} from './nba-draft-ledger.js'
import {market,tradeRosters,contracts,kicker,former} from './nba-market.js'
import {rosters as snapshot} from './nba-rosters.js'
import {players} from './nba-forecast.js'
import {ages} from './nba-ages.js'
import {catalog,goals,move,side,evaluate,validStep} from './nba-negotiation.js'
const rosters=tradeRosters(snapshot)
const data={rosters,players,ages}
const $=id=>document.getElementById(id),pool=finderPool(catalog(data)),teams=data.rosters.map(r=>r.team)
function example(){
  const player=pool.Ty_Jerome
  return searchOffers(pool,player.key,{plan:market[player.team].plan}).offers[0].state
}
let state=example(),pinned=null,history=[],editing
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const fmt=(n,k=2)=>n==null?'—':Number(n.toFixed(k)).toString()
const precise=n=>n!=null&&n!==0&&Math.abs(n)<.005?(n>0?'+':'−')+'<0.01':fmt(n)
const sign=n=>(n>=.005?'+':'')+precise(n)
const labelGoal=(r,s)=>r.status==='Unknown'?'Control unknown':r.status==='Open'?'No goals set':(s.plan==='Explore'?'Custom':s.plan)+' goal '+r.status.toLowerCase()
const badge=(r,s)=>`<span class="tag ${r.status}">${labelGoal(r,s)}</span>`
const button=(id,label,cl='',who='')=>`<button ${who?'aria-label="'+label+' '+esc(who)+'"':''} id="${id}" class="${cl}">${label}</button>`
const options=(items,val)=>items.map(x=>{
  const [v,l]=Array.isArray(x)?x:[x,x]
  return `<option value="${v}" ${v===val?'selected':''}>${esc(l)}</option>`
}).join('')
const select=(id,label,items,val,cl='')=>`<label class="${cl}">${label}<select name="${id}" id="${id}">${options(items,val)}</select></label>`
function num(id,name,v,min,max,step=1){
  const required=/-(keep|get|available|cap|slot|other|secondA|secondB)$/.test(id)
  const invalid=v==null?required:!validStep(v,min,max,step)
  return `<label>${name}<input type="number" inputmode="decimal" autocomplete="off" name="${id}" id="${id}" value="${v??''}" min="${min}" max="${max}" step="${step}" placeholder="${required?'Required':'Unset'}" ${invalid?'aria-invalid="true" aria-describedby="err'+id+'"':''}>${invalid?`<small class="Missed" id="err${id}">Enter ${min}–${max} in steps of ${step}.</small>`:''}</label>`
}
const linked=(id,x)=>`<label class="actions"><input type="checkbox" id="${id}-linked" ${x.linked?'checked':''}>Depends on a follow-up</label>`
const names=s=>s.out.map(m=>pool[m.key].name).join(', ')||'No players'
const short=s=>teams[s.team].split(' ').at(-1)
const teamList=teams.map((t,i)=>[i,t])
const hint=p=>p.net===null?'No forecast':!p.min?'Older data only':p.min<100?'Thin sample · '+p.min+' min':p.min+' min this season'
function playerCard(m,i,j){
  const p=pool[m.key],id='m'+i+'-'+j
  return `<div class="item"><div class="row"><div><b>${p.name}</b><small>${p.pos} ${p.tag} · Age ${p.age} · ${hint(p)}</small></div>
  <div class="actions">${button('shop'+i+'-'+j,'Find Offers','', 'for '+p.name)}${button('replace'+i+'-'+j,'Change','',p.name)}${button('remove'+i+'-'+j,'Remove','flat',p.name)}</div></div>
  ${p.unavailable&&m.available>0?button('absent'+i+'-'+j,'Test 0% availability','flat',p.name):''}
  <label class="actions tight"><input type="checkbox" id="${id}-linked" aria-label="Link player ${p.name}" ${m.linked?'checked':''}>Link player to a follow-up</label>
  <details id="role${i}-${j}" class="tight"><summary aria-label="Edit ${p.name} minutes, availability and control, ${m.keep} to ${m.get} minutes, ${m.available}% available, ${m.years?m.years+' seasons':'control unknown'}">${m.keep} → ${m.get} min · ${m.available}% available · ${m.years?m.years+' yr':'Control unknown'}${m.linked?' · Linked':''}</summary>
  <div class="fields">${num(id+'-keep','If kept · min',m.keep,0,48,.5)}${num(id+'-get','If traded · min',m.get,0,48,.5)}${num(id+'-available','Available %',m.available,0,100)}${num(id+'-years','Control · seasons',m.years,1,6)}</div>
  <p>Set your own assumptions. Count this season as one. Leave control blank if unknown.</p>
  ${[m.keep,m.get].every(v=>validStep(v,0,48,.5))&&validStep(m.available,0,100)?`<div class="metric"><b>Effective minutes per game</b><p>Keep ${fmt(m.keep*m.available/100)} · Trade ${fmt(m.get*m.available/100)}</p><small>Availability scales both roles. ${p.net===null?'No supported rating.':'PF1 '+sign(p.net)+' points per 48. The full team change also depends on who fills the remaining minutes.'}</small></div>`:'<p class="notice">Correct the highlighted workload to restore both projections.</p>'}</details></div>`
}
function term(t,i){
  const unit=t.name==='Margin'?' pts':t.name==='Young minutes'?' min':t.name==='Net firsts'?(t.short===1?' first':' firsts'):t.name==='Swap budget'?' slots':t.name==='Outside signing'?' signing':' yr'
  const fix=t.short===null?'Set control in the other team’s player row':t.short>1e-9?'Needs '+(t.short<.005?'&lt;0.01':fmt(t.short))+unit+' more':'Met'
  return `<div class="term"><div class="row"><b>${t.name==='Swap budget'?'Swap slots left':t.name} · ${precise(t.value)} / ${fmt(t.goal)}</b>${t.short===null?button('control'+(1-i)+'-'+state.sides[1-i].out.findIndex(m=>t.name===pool[m.key].name+' control'),'Set seasons','flat','for '+t.name.replace(/ control$/,'')):t.name==='Net firsts'&&t.short>0?`<a href="#draftRights">${fix}</a>`:`<span class="${t.selected}">${fix}</span>`}</div>
  ${t.status==='Conditional'?`<small>Conditional · ${precise(t.low)} to ${precise(t.high)} across ${['Net firsts','Swap budget'].includes(t.name)?'draft branches':'rotations or model assumptions'}</small>`:''}
  ${t.flips?'<small>Result flips without the early team update.</small>':''}</div>`
}
function analysis(r,i){
  const line=(field,f)=>r.ages.map((pair,k)=>`<tr><td>${['Now','Year 3','Year 5'][k]}</td>${pair.map(x=>`<td>${fmt(x[field],1)}${f}</td>`).join('')}</tr>`).join('')
  return `<details id="audit${i}"><summary aria-label="Check minutes, age and sensitivity for ${teams[state.sides[i].team]}">Check minutes, age &amp; sensitivity</summary><div class="pad">
  ${select('s'+i+'-priority','Who takes the minute change first?', [['','Split evenly'],...r.group.map(p=>[p.key,p.name])],r.priority)}
  <p class="tight">${r.rows.filter(x=>r.group.includes(x.p)&&Math.abs(x.after-x.before)>1e-8).map(x=>x.p.name+' '+sign(x.after-x.before)+' min').join(' · ')||'No returning player changes minutes'}. Without the early team update the margin change is ${sign(r.base)}.</p>
  <h3 class="sp">Age at fixed minutes · years 1, 3 and 5</h3>
  ${[['mean','Minute-weighted age',''],['older','Age 30+ share','%'],['senior','Age 35+ share','%']].map(([field,name,f])=>`<table class="sp"><thead><tr><th>${name}</th><th>Keep</th><th>Trade</th></tr></thead><tbody>${line(field,f)}</tbody></table>`).join('')}
  <p>Assumes everyone stays at the same minutes. This measures age exposure only.</p>
  <h3 class="sp">How each player changes the margin</h3>
  <p>PF1 is our projection in points per 48 minutes at an assumed 100 possessions per game. Add prior, role and early team update. Multiply by the change in minutes ÷ 48 to get points per game.</p>
  <details id="parts${i}"><summary>Show contributions · ${sign(r.delta)} pts/game</summary>
  ${r.rows.filter(x=>x.before!==x.after).map(x=>`<div class="item"><b>${x.p.name} · ${sign((x.after-x.before)*x.p.net/48)} pts/game</b><small>Prior ${sign(x.p.prior)} · Role ${sign(x.p.role)} · Update ${sign(x.p.update)} · Minutes ${sign(x.after-x.before)}</small></div>`).join('')||'<p>No minutes changed.</p>'}</details>
  <table class="sp"><caption>Minutes per game · 240 each way</caption><thead><tr><th>Player</th><th>Keep</th><th>Trade</th><th>PF1 / 48</th></tr></thead><tbody>
  ${r.rows.map(x=>`<tr><td>${x.p.name}<small>${x.p.age} · ${hint(x.p)}</small></td><td>${fmt(x.before)}</td><td>${fmt(x.after)}</td><td>${fmt(x.p.net)}</td></tr>`).join('')}</tbody></table>
  <p>Rounded values may not sum exactly. Unrated players cannot move.</p>
</div></details>`
}
function panel(s,i,r,out){
  const id='s'+i+'-',other=state.sides[1-i]
  return `<article id="side${i}" aria-label="${teams[s.team]}"><div class="pad">
  <div class="row">${select(id+'team','Team '+(i+1),teamList.filter(([v])=>v!==other.team),s.team,'team')}${select(id+'plan','Assumed goal',Object.keys(goals),s.plan,'plan')}</div>
  </div>
  <div class="pad divider"><div class="row"><h3>${short(s)} send</h3>${button('add'+i,'+ Add player','primary','from '+teams[s.team])}</div>
  ${s.out.map((m,j)=>playerCard(m,i,j)).join('')||'<p>No players selected</p>'}
  <div class="sp"><span class="label">${short(s)} receive</span>${names(other)}${state.picks.map((p,j)=>p.from===i?'':' · '+(out.branches?.[j]?.text||'Unresolved '+p.year+' '+p.kind)).join('')}</div></div>
  <div class="pad divider outcome">${r?`<div class="metric"><div class="row"><span class="label">Margin change vs keeping roster</span>${badge(r,s)}</div>
  <div class="row"><strong class="score ${r.delta<0?'down':'up'}">${sign(r.delta)}</strong><span>points / game</span></div>
  <p>${r.status!==r.selected?`Selected · ${r.selected} / `:""}Rotation range ${sign(r.low)} to ${sign(r.high)}${r.low<0&&r.high>0?' · Sign can flip':''}</p></div>
  <div class="sp row"><h3>What’s needed</h3><small>Offer / minimum</small></div>
  ${r.conflict?`<p class="notice">At your young minutes floor, margin tops out at ${sign(r.joint)} (without update ${sign(r.jointBase)}). Both goals cannot hold.</p>`:''}${r.terms.map(t=>term(t,i)).join('')||'<p>No minimums set. Choose a goal or add your own.</p>'}
  <p class="tight">Age ≤${s.cap} minutes ${sign(r.youth)} · Net firsts ${sign(r.rights.now)}${r.rights.seconds?' · Seconds '+sign(r.rights.seconds):''}${r.rights.up?' · Swap slots '+sign(r.rights.up):''}</p>`:'<p class="notice sp">Both scores withheld until the offer is corrected.</p>'}</div>
  <details id="goals${i}"><summary aria-label="Edit minimums for ${teams[s.team]}">Edit minimums</summary><div class="pad"><p>Examples only. Clear a field to skip it. Changing the goal replaces these floors.</p>
  <div class="fields">${num(id+'margin','Points / game',s.margin,-50,50,.1)}${num(id+'cap','Young through age',s.cap,18,40)}${num(id+'youth','Young min change',s.youth,-240,240,.5)}${num(id+'firsts','Net firsts',s.firsts,-20,20)}${num(id+'years','Control each · yr',s.years,1,6)}${num(id+'maxLoss','Max swap loss · slots',s.maxLoss,0,203)}</div></div></details>
  ${r?analysis(r,i):''}</article>`
}
function draftCard(p,j,result){
  const id='p'+j+'-',first=p.kind==='First',swap=p.kind==='Swap'
  return `<div class="item"><div class="row"><b>${short(state.sides[p.from])} → ${short(state.sides[1-p.from])}</b>${button('drop'+j,'Remove','flat',p.year+' '+p.kind+' from '+short(state.sides[p.from]))}</div>
  <div class="fields">
  ${select(id+'from','Sends',state.sides.map((s,i)=>[i,short(s)]),p.from)}
  ${select(id+'kind','Right',['First','Swap','Second'],p.kind)}
  ${select(id+'origin','Pick origin',teamList,p.origin,'origin')}
  ${select(id+'year','Draft',[2027,2028,2029,2030,2031,2032,2033],p.year)}
  ${first||swap?num(id+'slot','Test slot',p.slot,1,30):''}
  ${swap?num(id+'other','Receiver’s own slot',p.other,1,30):''}
  ${first?select(id+'protect','Protection',Array.from({length:30},(_,n)=>n).filter(n=>n<12||n>15).map(n=>[n,n?'Top '+n:'None']),p.protect):''}
  ${first&&p.protect&&p.year===2033?'<p class="notice">If protected, this pick expires. The ledger ends in 2033, so neither a rollover nor two distinct fallback years fit.</p>':first&&p.protect?select(id+'fall','If protected',[['Expire','Expires'],['Roll','Next year first'],['Seconds','Two seconds']],p.fall):''}
  ${first&&p.protect&&p.fall==='Seconds'?num(id+'secondA','First fallback year',p.secondA,p.year,2033)+num(id+'secondB','Second fallback year',p.secondB,p.year,2033):''}
  </div>${pickContext(p,state.sides[p.from].team)}${linked('p'+j,p)}
  ${result?`<div class="metric"><b>${result.text}</b>${swap?`<small>${short(state.sides[1-p.from])} #${p.other} → #${Math.min(p.slot,p.other)} · ${short(state.sides[p.from])} #${p.slot} → #${Math.max(p.slot,p.other)}</small>`:''}<small>${result.alt}</small></div>`:''}</div>`
}
function scenarioDetail(r){
  return r.terms.filter(t=>t.status!=='Met').map(t=>`<small>${t.name} minimum ${fmt(t.goal)} · <span class="range">${t.value==null?'Unknown':t.low===t.high?precise(t.value):precise(t.low)+' to '+precise(t.high)}</span></small>`).join('')
}
function evidence(out,withHolds=true){
  if(!out.reports)return ''
  const st=out.active
  const holds=withHolds?packageHolds(pool,st):[]
  const thin=st.sides.flatMap(s=>s.out.map(m=>pool[m.key])).filter(p=>p.min<100)
  const sensitive=out.reports.flatMap((r,i)=>Math.min(r.low,...r.baseSpan)<-1e-9&&Math.max(r.high,...r.baseSpan)>1e-9?[codes[st.sides[i].team]]:[])
  const notes=[
    holds.length?'On hold · Scores and goals are hypothetical. '+holds.join(' '):'',
    thin.length?'Thin sample · '+thin.map(p=>p.name+' ('+p.min+' current minutes)').join(', ')+'.':'',
    sensitive.length?sensitive.join(' and ')+' can switch between gain and loss with different rotations or without the early team update.':''
  ].filter(Boolean)
  return notes.length?'<p class="notice">'+esc(notes.join(' '))+'</p>':''
}
function summaryRow(st,out,current){
  return st.sides.map((s,i)=>{
    const r=out.reports?.[i]
    const live=current?.reports?.[state.sides.findIndex(x=>x.team===s.team)]
    return `<div><b>${short(s)} ${r?sign(r.delta)+' · '+labelGoal(r,s):'—'}</b>${current?`<p>${r&&live?'Current vs pin '+sign(live.delta-r.delta)+' pts/game':'No same-team comparison'}</p><small>Net firsts ${sign(r.rights.now)} → ${sign(live?.rights.now)} · Swap slots ${sign(r.rights.up)} → ${sign(live?.rights.up)}</small>`:''}<small>${s.plan} · Sends ${names(s)}${st.picks.filter(p=>p.from===i).map(p=>' · '+codes[p.origin]+' '+p.year+' '+p.kind+(p.kind==='Second'?'':' #'+p.slot)+(p.kind==='Swap'?' vs #'+p.other:p.kind==='First'&&p.protect?' top '+p.protect+' → '+(p.fall==='Seconds'?p.secondA+' + '+p.secondB+' seconds':p.fall):'')).join('')}</small></div>`
  }).join('')
}
function render(message='',target){
  const old=document.activeElement,focus=target||old?.id,summary=old?.tagName==='SUMMARY'?old.parentElement.id:null
  const opens=[...document.querySelectorAll('#app details[open]')].map(el=>el.id)
  const out=evaluate(pool,state),fail=evaluate(pool,state,true),saved=pinned&&evaluate(pool,pinned)
  const extended=state.prerequisite||state.sides.some(s=>s.signing||s.out.some(m=>m.linked))||state.picks.some(p=>p.linked)
  $('app').innerHTML=`${out.reason?'<section class="notice" role="alert">'+esc(out.reason)+'</section>':''}
  <a class="skip" href="#${state.sides[0].out.length?'replace0-0':'add0'}">Skip to player choices</a>
  <nav class="strip" aria-label="Jump to offer details">${state.sides.map((s,i)=>{const r=out.reports?.[i];return `<a href="#side${i}"><span>${short(s)} ${r?sign(r.delta):'—'}</span> ${r?badge(r,s):''}</a>`}).join('')}${pinned?'<a href="#comparison">Pin ↑</a>':''}<a href="#draftRights">Draft rights ↓</a></nav>
  ${out.reports?resultCards(state,out.reports,pool,teams):''}
  ${evidence(out,false)}
  ${pinned?`<section id="comparison"><div class="row"><h3>Pinned offer</h3><div class="actions">${button('restore','Restore')}${button('unpin','Unpin')}</div></div>${evidence(saved)}<div class="grid">${summaryRow(pinned,saved,out)}</div></section>`:''}
  ${out.reports&&state.sides.every(s=>s.margin!=null)&&!['net','base'].some(k=>out.reports.every((r,i)=>(k==='net'?r.joint??r.high:r.jointBase??Math.max(...r.baseSpan))>=state.sides[i].margin-1e-9))?'<p class="notice">Neither version of the model clears both teams’ margin minimums together. Try different workloads or terms.</p>':''}
  <div class="grid">${state.sides.map((s,i)=>panel(s,i,out.reports?.[i],out)).join('')}</div>
  <section class="sp" id="draftRights"><div class="row"><h2>Draft rights</h2>${button('pick','+ Add pick or swap')}</div>
  ${state.picks.some(p=>p.kind==='Second'&&p.origin!==state.sides[p.from].team)?'<p class="notice">Outside second. Verify its chain of ownership.</p>':''}
  <p>Test a draft position. A swap improves a slot only when exercised. It never adds a pick.</p>
  ${state.picks.some(p=>p.kind==='First')?`<p class="tight">Top 12–15 protections, including top 14, are unavailable for newly traded picks under the <a href="https://pr.nba.com/nba-board-of-governors-approves-new-draft-lottery-system-to-address-tanking/">NBA’s 2026 rule change</a>. Top 10 keeps slots 1–10 with the sender.</p>`:''}
  ${state.picks.map((p,j)=>draftCard(p,j,out.branches?.[j])).join('')}
  ${state.picks.length?`<p class="sp">Hypothetical ownership. Draft extremes are separate stress tests. They may not occur together. Check existing obligations, earlier swaps, retained firsts in consecutive drafts and frozen picks. Enter both fallback years for the same origin.</p>`:''}
  ${out.reports&&state.picks.some(p=>p.kind==='Swap')?`<p class="tight">A slot near the top can matter more than a late one. The swap budget counts places moved, not pick value.</p>`:''}
  ${(out.warnings||[]).map(w=>`<p class="notice tight">${w}</p>`).join('')}</section>
  <section><details id="linked" ${extended?'open':''}><summary>What if a linked move fails?</summary>
  <p>Mark dependent players or picks above. If the follow-up fails, those pieces drop out together. For a required signing, test the condition only. No player value is assumed.</p>
  <label class="actions"><input type="checkbox" id="prerequisite" ${state.prerequisite?'checked':''}>Block the entire offer if the prerequisite fails</label>
  ${state.sides.map((s,i)=>`<label class="actions"><input type="checkbox" id="s${i}-signing" ${s.signing?'checked':''}>${short(s)} require an outside signing</label>`).join('')}
  ${extended?`<h3 class="sp">If all linked conditions fail</h3>${fail.reason?esc(fail.reason):`${evidence(fail)}<div class="grid">${summaryRow(fail.active,fail)}</div>`}`:''}
  ${extended?['linked','signing0','signing1'].map((mode,n)=>{
    if(n?!state.sides[n-1].signing:!state.picks.some(p=>p.linked)&&!state.sides.some(s=>s.out.some(m=>m.linked)))return ''
    const scenario=evaluate(pool,state,mode)
    return `<div class="item"><h3>${n?short(state.sides[n-1])+' signing fails alone':'Only linked pieces fall away'}</h3>${evidence(scenario)}<div class="grid tight">${scenario.reason||scenario.reports.map((r,i)=>`<div><b>${short(state.sides[i])} ${sign(r.delta)}</b> · ${labelGoal(r,state.sides[i])}${scenarioDetail(r)}</div>`).join('')}</div></div>`
  }).join(''):''}
  </details></section>
  <p>Scenario only · “Met” applies to entered minimums. Ownership, salary matching, health, fit and acceptance are unverified.</p>`
  for(const control of $('app').querySelectorAll('select,input')){
    const article=control.closest('article'),row=control.closest('.item')
    control.name=control.id
    const name=control.parentElement.firstChild.textContent.trim()
    if(name&&!control.hasAttribute('aria-label')){
      const context=[article?.getAttribute('aria-label'),row?.querySelector('b')?.textContent].filter(Boolean)
      if(context.length)control.setAttribute('aria-label',name+' · '+context.join(' · '))
    }
  }
  opens.forEach(id=>{if($(id))$(id).open=true})
  $('undo').disabled=!history.length
  $('pin').disabled=!!out.reason
  $('pin').textContent=pinned?'Replace pin':'Pin offer'
  const firstInvalid=$('app').querySelector('[aria-invalid=true]')
  if(out.reason&&firstInvalid){
    const label=firstInvalid.parentElement.firstChild.textContent
    const entry=firstInvalid.id.match(/^m(\d+)-(\d+)-/)
    const player=entry?pool[state.sides[+entry[1]].out[+entry[2]].key].name+' · ':''
    $('app').querySelector('[role=alert]').textContent=player+label+' · '+$('err'+firstInvalid.id).textContent+' Both scores withheld.'
  }
  const describe=result=>result.reason||result.reports.map((r,i)=>short(state.sides[i])+' '+sign(r.delta)+' '+labelGoal(r,state.sides[i])).join(' / ')
  if(message)$('status').textContent=message+(out.reason?' · Scores withheld.':' · '+describe(out)+(extended?' · If conditions fail · '+describe(fail):''))
  rotation()
  if(summary&&$(summary)&&!target)$(summary).querySelector('summary').focus({preventScroll:true})
  if(focus&&$(focus))$(focus).focus({preventScroll:!target})
}
function change(fn,msg,target,defer=false){
  history.push({snapshot:structuredClone(state),focus:target||document.activeElement?.id})
  fn()
  if(defer)setTimeout(()=>render(msg,target),0)
  else render(msg,target)
}
$('undo').onclick=()=>{if(history.length){const last=history.pop();state=last.snapshot;render('Undone',history.length?'undo':null);if(!history.length){const field=$(last.focus);(field&&field.offsetWidth&&field.id!=='reset'?field:$('s0-team')).focus()}}}
$('reset').onclick=()=>change(()=>state=example(),'Example restored')
$('pin').onclick=()=>{if(evaluate(pool,state).reason)return render('Check the offer before pinning')
  pinned=structuredClone(state);render('Offer pinned for comparison','restore')}
const normalize=x=>x.trim().normalize('NFD').replace(/[\u0300-\u036f'’.-]/g,'').toLowerCase()
function matches(p,query){
  const code=codes.indexOf(query.toUpperCase())
  return code>=0?p.team===code:normalize(p.name+' '+teams[p.team]).includes(query)
}
let finderPick
function browse(){
  if(!editing){
    const query=normalize($('search').value.trim())
    const list=Object.values(pool).filter(p=>matches(p,query))
    $('count').textContent=list.length===1?'1 player · Press Enter to select':list.length?list.length+' players · Search by name or team':'No matches. Try another name or team.'
    $('list').innerHTML=list.map(p=>`<button data-key="${esc(p.key)}">${esc(p.name)}<small>${teams[p.team]} · ${p.pos} ${p.tag} · Age ${p.age} · ${blocked(p)||hint(p)}</small></button>`).join('')
    $('list').scrollTop=0
    return
  }
  const [i,j]=editing,s=state.sides[i]
  const list=Object.values(pool).filter(p=>p.team===s.team&&!s.out.some((m,n)=>n!==j&&m.key===p.key)&&normalize(p.name).includes(normalize($('search').value.trim())))
  $('count').textContent=list.length===1?'1 player · Press Enter to select':list.length?list.length+' players · Age and current minutes':'No matches. Try another name.'
  $('list').innerHTML=list.map(p=>`<button data-key="${esc(p.key)}">${p.name} ${s.out[j]?.key===p.key?' · Selected':''}<small>${p.pos} ${p.tag} · Age ${p.age} · ${blocked(p)||hint(p)}</small></button>`).join('')
}
// Keep the identity above the focused button visible below the sticky summary.
$('app').addEventListener('focusin',e=>{
  if(e.target.id.startsWith('replace')){
    const card=e.target.closest('.item')
    if(card.getBoundingClientRect().top<document.querySelector('.strip').getBoundingClientRect().bottom)
      card.scrollIntoView({block:'start'})
  }
})
$('close').onclick=()=>$('picker').close()
$('search').oninput=browse
$('search').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&$('list').children.length===1){e.preventDefault();$('list').firstElementChild.click()}
}
$('list').onclick=e=>{
  const key=e.target.closest('button')?.dataset.key
  if(!key)return
  if(!editing){$('picker').close();finderPick(pool[key]);return}
  const [i,j]=editing
  $('picker').close()
  const s=state.sides[i]
  if(s.out[j]?.key===key)return
  change(()=>{
    s.out[j]={...move(pool[key]),years:contracts[key]?.[1]||null}
    if(s.priority===key)s.priority=''
  },pool[key].name+' selected','replace'+i+'-'+j)
}
$('app').onclick=e=>{
  const id=e.target.id
  if(id?.startsWith('absent')){
    const [i,j]=id.slice(6).split('-').map(Number)
    return change(()=>state.sides[i].out[j].available=0,'Testing zero availability','replace'+i+'-'+j)
  }
  if(id?.startsWith('shop')){
    const [i,j]=id.slice(4).split('-').map(Number),s=state.sides[i]
    return find(pool[s.out[j].key],s.plan)
  }
  if(id?.startsWith('control')){
    const idx=id.slice(7)
    $('role'+idx).open=true
    const years=$('m'+idx+'-years')
    years.focus({preventScroll:true})
    years.closest('.item').scrollIntoView({block:'start'})
    return
  }
  if(id==='restore')change(()=>state=structuredClone(pinned),'Pinned offer restored')
  if(id==='unpin'){pinned=null;render('Pin removed','pin')}
  if(id==='pick')change(()=>{
    const from=state.sides[0].firsts>0?1:0,origin=state.sides[from].team
    const year=[2027,2029,2031,2033,2028,2030,2032].find(y=>!state.picks.some(p=>p.year===y&&p.origin===origin))||2027
    state.picks.push({from,origin,year,secondA:year,secondB:year===2033?null:year+1,kind:'First',slot:10,other:20,protect:0,fall:'Expire'})
  },'Draft right added','p'+state.picks.length+'-from')
  const cmd=id?.match(/^(add|replace|remove|drop)(\d+)(?:-(\d+))?$/)
  if(!cmd)return
  const [,act,n,k]=cmd,i=+n,s=state.sides[i]
  if(act==='drop')return change(()=>state.picks.splice(i,1),'Draft right removed','pick')
  if(act==='remove')return change(()=>{s.out.splice(+k,1)},'Player removed','add'+i)
  editing=[i,k===undefined?s.out.length:+k]
  $('picktitle').textContent=teams[s.team]
  $('search').value=''
  browse();$('picker').showModal();$('search').focus()
}
$('app').onchange=e=>{
  const el=e.target,[prefix,...tail]=el.id.split('-'),[key]=tail.slice(-1),idx=+prefix.slice(1)
  const v=el.type==='checkbox'?el.checked:el.value===''?null:isNaN(+el.value)?el.value:+el.value
  if(el.id==='prerequisite')return change(()=>state.prerequisite=v,'Dependency updated')
  const s=state.sides[idx]
  change(()=>{
    if(prefix[0]==='p'){
      const p=state.picks[idx]
      if(key==='year'){
        p.secondA=v
        p.secondB=v===2033?null:v+1
        if(v===2033)p.fall='Expire'
      }
      if(key==='from')p.origin=state.sides[v].team
      p[key]=v
    }else if(prefix[0]==='m')s.out[+tail[0]][key]=v
    else if(key==='team'){state.sides[idx]=side(v);state.picks=[]}
    else if(key==='plan')Object.assign(s,{plan:v,...goals[v],maxLoss:null})
    else s[key]=v
  },key==='team'?'Team changed. Its outgoing players and all draft rights cleared. Undo to restore.':'Offer updated',el.tagName==='SELECT'?el.id:null,el.type==='number')
}
let pair=[pool.Jayson_Tatum,pool["De'Aaron_Fox"]]
const find=mountFinder({pool,teams,select,button,sign,fmt,
  choose:onChoose=>{
    editing=null
    finderPick=onChoose
    $('picktitle').textContent='Choose Player'
    $('search').value=''
    browse()
    $('picker').showModal()
    if(!matchMedia('(pointer: coarse)').matches)$('search').focus()
  },
  open:offer=>change(()=>state=offer,'Offer opened. Undo to restore your trade.','s0-team'),
  current:()=>$('pairBoard')&&!$('pairBoard').hidden?{player:pair[0],plan:$('pairPlan0').value}:({player:pool[state.sides[0].out[0]?.key]||pool.Derrick_White,plan:state.sides[0].out.length?state.sides[0].plan:undefined})
})
render()

// The source table remains authoritative for both the minutes and their labels.
function rotation(){
  for(const link of document.querySelectorAll('.strip a[href^="#side"] span:first-child')){
    if(link.textContent.includes('—'))continue
    const units=document.createElement('small')
    units.className='units'
    units.textContent=' Δ pts/game'
    link.append(units)
  }
  for(const table of document.querySelectorAll('#app table:has(caption)')){
    if(!table.caption.textContent.startsWith('Minutes per game'))continue
    const box=document.createElement('div')
    box.className='minutes-line'
    box.innerHTML='<p>Minutes per game · ○ Keep · ● Trade</p>'
    for(const row of table.tBodies[0].rows){
      const from=Number(row.cells[1].textContent),to=Number(row.cells[2].textContent)
      if(!Number.isFinite(from+to)||from===to)continue
      const name=esc(row.cells[0].firstChild.textContent)
      box.insertAdjacentHTML('beforeend',`<div>${name} · ${from} → ${to}<svg viewBox="0 0 252 16" aria-hidden="true"><path d="M6 8H246" stroke="currentColor" opacity=".25"/><path d="M${6+from*5} 8H${6+to*5}" stroke="currentColor" stroke-width="3"/><circle cx="${6+from*5}" cy="8" r="5" fill="var(--paper)" stroke="currentColor" stroke-width="2"/><circle cx="${6+to*5}" cy="8" r="4" fill="var(--rust)"/></svg></div>`)
    }
    if(box.children.length>1){box.insertAdjacentHTML('beforeend','<small>Scale 0–48 minutes. Only players with changed minutes appear above.</small>');table.before(box)}
  }
}
$('picker').addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();$('picker').close()}
})

function loadPair(pair){
  $('buildMode').click()
  change(()=>state=pair,'Pair opened. Undo to restore your trade.','s0-team')
}
const salary=p=>contracts[p.key]?.[0]
const money=p=>salary(p)?'$'+Number((salary(p)/1e6).toFixed(2))+'M':'Unlisted'
function screenPair(pair){
  for(const [i,p] of pair.entries()){
    const reason=blocked(p)
    if(reason)return p.name+' · '+reason
    if(former[p.key]?.includes(pair[1-i].team))return p.name+' cannot return to this former team in the model.'
  }
  for(const [i,p] of pair.entries()){
    const q=pair[1-i]
    if(!fits(p.team,salary(p),salary(q)*(kicker.has(q.key)?1.2:1),1,1))
      return codes[p.team]+' exceeds the salary screen. Try a lower salary for '+q.name+'.'
  }
  return ''
}
function start(){
  document.body.classList.add('seventh')
  const tab=document.createElement('button')
  tab.id='pairMode'
  tab.textContent='1 for 1'
  document.querySelector('.trade-app .mode').prepend(tab)
  const board=document.createElement('div')
  board.id='pairBoard'
  $('main-content').prepend(board)
  board.innerHTML=`<div class="swap-heading"><h1>One for one</h1><button id="rewind" disabled>Undo</button></div>
    <div class="court"><button id="send0"></button><span aria-hidden="true">⇄</span><button id="send1"></button></div>
    <div class="pair-plans"></div>
    <div id="outcome" role="status"></div>
    <div class="swap-actions"><button id="extend" class="primary">Open in full builder →</button>
    <details><summary>How this works</summary><p>Choose a player on each side. Each team gives the incoming player his usual minutes. The model redistributes the rest and compares the new scoring margin with keeping the roster.</p>
    <p>The screen checks listed pay, a salary buffer, potential bonuses and selected restrictions. It cannot predict agreement or certify NBA rules. The full builder lets you adjust minutes and add players or picks.</p>
    <p>December 21, 2026 snapshot · Forecast through December 13. Jersey letters are player initials.</p></details></div>
    <dialog id="swapPicker" aria-labelledby="pickHeading"><div class="swap-heading"><h2 id="pickHeading"></h2><button id="swapClose">Close</button></div>
    <label>Player or team<input type="search" name="lookup" id="lookup" autocomplete="off" spellcheck="false" placeholder="Search by name or team…" autofocus></label>
    <label class="check"><input type="checkbox" id="onlyFits"> Show passing swaps only</label>
    <small role="status" id="found"></small><div id="choices"></div></dialog>`
  let editing
  const undo=[]
  const picker=$('swapPicker')
  const plans=market.map(t=>t.plan)
  function scenario(){
    return {picks:[],sides:pair.map(p=>({...side(p.team,plans[p.team]),out:[{...move(p),years:contracts[p.key]?.[1]||null}]}))}
  }
  function draw(){
    const reason=screenPair(pair)
    const offer=scenario()
    const result=reason?null:evaluate(pool,offer)
    const issue=reason||result.reason
    pair.forEach((p,i)=>{
      const button=$('send'+i)
      button.innerHTML=`<span class="send">${teams[p.team]} send</span>${jersey(p)}
        <strong>${p.name}</strong><span class="terms">${p.pos} · ${money(p)}</span>
        <span class="dest">To ${codes[pair[1-i].team]}</span><span class="replace">Change player</span>`
      button.setAttribute('aria-label',`Change player. ${teams[p.team]} send ${p.name} to ${teams[pair[1-i].team]}, ${p.pos}, ${money(p)}`)
    })
    board.querySelector('.pair-plans').innerHTML=pair.map((p,i)=>select('pairPlan'+i,codes[p.team]+' goal',['Contend','Retool','Rebuild'],plans[p.team])).join('')
    $('outcome').innerHTML=issue?`<div class="held"><b>Swap on hold</b><p>${issue}</p></div>`:
      `${resultCards(offer,result.reports,pool,teams)}
      <div class="score">${result.reports.map((r,i)=>`<div>${codes[pair[i].team]} ${sign(r.delta)} pts/game</div>`).join('')}</div>
      <p>Salary screen passed · Approval unknown</p>${evidence(result,false)}`
    $('extend').disabled=!!issue
    $('rewind').disabled=!undo.length
  }

  board.querySelector('.pair-plans').onchange=e=>{
    const {id,value}=e.target
    const team=pair[Number(id.at(-1))].team
    undo.push({pair,team,plan:plans[team],focus:id})
    plans[team]=value
    draw()
    $(id).focus({preventScroll:true})
  }
  const players=Object.values(pool).sort((a,b)=>a.name.localeCompare(b.name))
  const swap=p=>pair.map((q,i)=>i===editing?p:q)
  function list(){
    const query=normalize($('lookup').value.trim())
    const results=players.filter(p=>p.team!==pair[1-editing].team&&p!==pair[editing]&&
      matches(p,query))
      .map(p=>({p,held:!!screenPair(swap(p))}))
      .filter(row=>!$('onlyFits').checked||!row.held)
    if(!query)results.sort((a,b)=>Number(a.held)-Number(b.held))
    $('found').textContent=results.length?results.length+(results.length===1?' match · ':' matches · ')+codes[pair[1-editing].team]+' excluded':'No matches. Try another player or team, or clear the filter.'
    $('choices').innerHTML=results.map(({p,held})=>`<button data-player="${p.key}"><b>${p.name}</b><small>${codes[p.team]} · ${p.pos} · ${money(p)} · ${held?'On hold':'Passes'}</small></button>`).join('')
    $('choices').scrollTop=0
  }
  for(const i of [0,1])$('send'+i).onclick=()=>{
    editing=i
    $('pickHeading').textContent='Replace '+pair[i].name
    $('lookup').value=''
    $('onlyFits').checked=false
    list()
    picker.showModal()
  }
  picker.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();picker.close()}
    if(e.key==='Enter'&&e.target===$('lookup')&&!e.isComposing&&$('choices').childElementCount===1){
      e.preventDefault()
      $('choices').firstElementChild.click()
    }
  }
  $('lookup').oninput=list
  $('onlyFits').onchange=list
  $('swapClose').onclick=()=>picker.close()
  $('choices').onclick=e=>{
    const key=e.target.closest('button')?.dataset.player
    if(!key)return
    undo.push({pair,editing})
    pair=swap(pool[key])
    draw()
    picker.close()
    $('send'+editing).focus({preventScroll:true})
  }
  $('rewind').onclick=()=>{
    const previous=undo.pop()
    pair=previous.pair
    if(previous.plan)plans[previous.team]=previous.plan
    draw()
    $(previous.focus||'send'+previous.editing).focus()
  }
  $('extend').onclick=()=>loadPair(scenario())
  function show(active){
    board.hidden=!active
    tab.setAttribute('aria-pressed',String(active))
    if(active){
      for(const id of ['builder','builderActions','assets','finder'])$(id).hidden=true
      for(const id of ['buildMode','assetMode','findMode'])$(id).setAttribute('aria-pressed','false')
      window.history.replaceState(null,'','#swap')
    }
  }
  tab.onclick=()=>show(true)
  for(const id of ['buildMode','assetMode','findMode'])$(id).addEventListener('click',()=>show(false))
  draw()
  show(!['#finder','#assets','#builder','#leaderboard'].includes(location.hash))
  mountBoard({pool,teams,select,open:loadPair})
}
start()

{
  const one=(root,q)=>root.querySelector(q)
  function fold(label,nodes,id){
    const box=document.createElement('details')
    box.className='extra'
    if(id)box.id=id
    const title=document.createElement('summary')
    title.textContent=label
    const active=document.activeElement
    const restore=nodes.some(node=>node.contains(active))
    nodes[0].before(box)
    box.append(title,...nodes)
    if(restore){
      box.open=true
      active.focus({preventScroll:true})
    }
    return box
  }
  function watch(id,update){
    const root=$(id)
    const observer=new MutationObserver(run)
    function run(){
      observer.disconnect()
      update(root)
      observer.observe(root,{childList:true})
    }
    run()
  }
  one($('builder'),'h1').textContent='Build a trade'
  $('pin').classList.remove('primary')
  watch('app',app=>{
    for(const [i,side] of [...app.querySelectorAll('article[id^=side]')].entries()){
      const outcome=one(side,'.outcome')
      if(!outcome||one(side,'.extra'))continue
      for(const item of side.querySelectorAll('.item:has([id^=replace])')){
        const role=one(item,'details')
        role.append(one(item,'label.actions'),one(item,'[id^=shop]'))
        const title=one(role,'summary')
        title.textContent='Minutes & terms'+(one(role,'input[type=checkbox]').checked?' · Linked':'')
      }
      const names=[...side.querySelectorAll('.item:has([id^=replace])>.row b')].map(el=>el.textContent)
      const caption=document.createElement('b')
      caption.textContent=names.join(' + ')||'No players'
      one(app,'.strip a[href="#side'+i+'"]').prepend(caption)
      const more=fold('Team breakdown',[outcome,...side.querySelectorAll(':scope > details')],'moreSide'+i)
      const plan=one(side,'.plan')
      const focused=plan.contains(document.activeElement)
      one(more,'summary').after(plan)
      if(focused){more.open=true;one(plan,'select').focus({preventScroll:true})}
      more.open=more.open||!!one(more,'details[open],[aria-invalid=true],.notice')
    }
    const draft=$('draftRights')
    if(draft&&!one(draft,'.item'))one(draft,'p')?.remove()
  })
  watch('assets',panel=>{
    if(!one(panel,'.assetFilters')||one(panel,'.extra'))return
    one(panel,'h1').textContent='Team assets'
    one(panel,'.intro p').textContent='December 21, 2026'
    const picks=!!$('assetYear')
    one(panel,'.assetNote').textContent=picks?'Original picks and possible recipients. Ownership alone doesn’t establish trade eligibility.':'2026–27 pay estimates. Held contracts fall outside the offer search.'
    for(const row of panel.querySelectorAll('.assetLine')){
      const info=row.children[2]
      const action=one(info,'button')
      const held=one(info,'.held')
      if(action)row.append(action)
      const box=fold(held?'Why held?':picks?'Pick terms':'Contract',[info,row.children[3]])
      if(held)box.classList.add('restricted')
    }
  })
  watch('finder',view=>{
    const visual=one(view,'.visual')
    if(!visual||one(view,'.optionsPanel'))return
    one(view,'h1').textContent='Find a trade'
    one(visual,'h2').textContent='Compare offers'
    const layout=one(view,'.marketLayout')
    const panel=fold('Filters & offer details',[layout])
    panel.classList.add('optionsPanel')
    const filter=one(visual,'.actions .flat')
    filter.textContent='Filters'
    filter.addEventListener('click',()=>panel.open=true,true)
    const display=one(visual,'.display')
    filter.addEventListener('click',()=>view.classList.remove('inspecting'),true)
    function simplify(){
      const browse=one(display,'.browse')
      if(!browse||browse.closest(".ranked"))return

      const list=fold('All offers & map',[browse])
      list.classList.add('ranked')

    }
    simplify()
    let expanded=false
    display.addEventListener('toggle',e=>{if(e.target.matches('.ranked'))expanded=e.target.open},true)
    new MutationObserver(()=>{
      simplify()
      if(expanded)one(display,'.ranked').open=true
    }).observe(display,{childList:true})
    one(visual,'.map-jump').remove()
    visual.addEventListener('click',e=>{
      if(e.target.closest('[data-inspect]')){
        panel.open=true
        view.classList.add('inspecting')
      }
    },true)
    view.classList.remove('inspecting')
  })
}

addEventListener('hashchange',()=>{
  const mode={'#leaderboard':'boardMode','#builder':'buildMode','#finder':'findMode','#assets':'assetMode','#swap':'pairMode'}[location.hash]
  if(mode&&$(mode).getAttribute('aria-pressed')!=='true')$(mode).click()
})
