import {market,contracts,flags,revisions} from './nba-market.js'
import {setupAssets} from './nba-assets.js'
import {codes} from './nba-draft-ledger.js'
import {searchOffers,limit,buffer,draftOptions,pickKey,pickLabel} from './nba-finder.js'

const plans=['Contend','Retool','Rebuild']
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',minimumFractionDigits:1,maximumFractionDigits:1})
const cash=n=>money.format(n)
const roleNames={G:'guard',F:'forward',C:'center'}
const purposes={
  Contend:'Hold or improve scoring margin.',
  Retool:'Gain 10 minutes for ages 25 and under while losing at most 1 point per game.',
  Rebuild:'Gain 15 minutes for ages 25 and under, a net first and two screened seasons per incoming player.'
}

export function mountFinder({pool,teams,select,button,sign,fmt,choose,open,current}){
  const $=id=>document.getElementById(id)
  const view=$('finder')
  const guide=document.querySelector('.trade-app .study-route')
  const labels=teams.map((t,i)=>[i,t])
  $('contractSources').innerHTML=teams.map((team,i)=>`<a href="https://fr.wikipedia.org/?oldid=${revisions[i]}#Contrats_des_joueurs">${team}</a>`).join(' ')
  const teamGoals={}
  let selected,preferences,shown=3,run,visible=[],lastBid
  function defaults(player,plan){
    return {plan:plans.includes(plan)?plan:market[player.team].plan,plans:{},partner:-1,draft:'Auto'}
  }
  const showAssets=setupAssets({pool,teams,select,find})
  function mode(find,assets=false){
    $('assets').hidden=!assets
    $('assetMode').setAttribute('aria-pressed',String(assets))
    if(!find||location.hash)window.history.replaceState(window.history.state,'',assets?'#assets':find?'#finder':'#builder')
    if(guide&&!find)$('builder').querySelector('.intro>div').append(guide)
    $('builder').hidden=find||assets
    $('builderActions').hidden=find||assets
    view.hidden=!find
    $('buildMode').setAttribute('aria-pressed',String(!find&&!assets))
    $('findMode').setAttribute('aria-pressed',String(find))
  }
  function find(player,plan,initial=false){
    lastBid=null
    selected=player
    preferences=defaults(player,plan||teamGoals[player.team])
    shown=3
    mode(true)
    refresh(initial?null:'pickTarget',true)
  }
  $('findMode').onclick=()=>{
    if(!selected){const {player,plan}=current();find(player,plan)}
    else {
      mode(true)
      if(guide)view.querySelector('.intro>div').append(guide)
      const previous=lastBid&&$(lastBid)
      if(previous)previous.closest('article').scrollIntoView({block:'start'})
      ;(previous||$('pickTarget')).focus({preventScroll:!!previous})
    }
  }
  $('buildMode').onclick=()=>mode(false)
  $('assetMode').onclick=()=>{
    mode(false,true)
    showAssets((selected||current().player).team)
  }
  if(location.hash==='#assets')$('assetMode').onclick()
  else if(!location.hash||location.hash==='#finder'){
    const {player,plan}=current()
    find(player,plan,true)
  }

  function info(p){
    const contract=contracts[p.key]
    return [p.pos,'Age '+p.age,fmt(p.mpg,1)+' min/game',
      p.tag.includes('TW')?'Two-way':contract?'≈'+cash(contract[0])+(contract[4].startsWith('Minimum')?' listed charge':'')+' · '+contract[2]+' yr listed':'Pay unconfirmed',
      p.min<100?'Thin sample · '+p.min+' min':''].filter(Boolean).join(' · ')
  }
  function purpose(plan,min){
    if(min==null)return purposes[plan]
    const extra=plan==='Retool'?' Gain 10 minutes for ages 25 and under.':plan==='Rebuild'?' '+purposes.Rebuild:''
    return 'Margin floor '+sign(min)+' pts/game.'+extra
  }
  function rotation(r){
    const changes=r.rows.filter(row=>r.group.includes(row.p)&&Math.abs(row.after-row.before)>.001)
    return changes.map(row=>row.p.name+' '+sign(row.after-row.before)+' min').join(' · ')||'No minute change for returning players'
  }
  function takeaway(r){
    const gaps=r.terms.filter(t=>t.selected!=='Met')
    if(gaps.length)return gaps.map(t=>{
      const n=fmt(t.short)
      if(t.name==='Margin')return n+' pts/game short'
      if(t.name==='Young minutes')return n+' young minutes short'
      if(t.name==='Net firsts')return 'Needs a net first'
      return t.name+' short by '+n+' yr'
    }).join(' · ')
    if(r.status!=='Met')return 'Meets the goal only under some assumptions'
    if(r.terms.some(t=>t.name==='Young minutes'))return sign(r.youth)+' min for ages 25 and under'
    return 'Rotation range '+sign(r.low)+' to '+sign(r.high)
  }
  function card(o,index){
    const {sides,picks}=o.state
    const from=sides[0].team,to=sides[1].team
    const incoming=sides[1].out.map(m=>pool[m.key])
    const pick=picks[0]
    const rights=pick?`<div class="draftLine">${pick.from?'':codes[from]+' also send · '}${pickLabel(pick)}<small>${pick.protect?'Expires if protected · Test slot 15':pick.kind==='Swap'?'Test slots 15 and 20 · No additional pick':'Ledger screened'} · Dec 21, 2026</small></div>`:''
    const label=['Falls short for you','Sensitive to assumptions','Both goals hold'][o.tier]
    const {needs}=o
    return `<article class="bid pad" aria-label="Offer from ${teams[to]}">
      <div class="row bidHead"><h3><span class="rank" aria-hidden="true">${String(index+1).padStart(2,'0')}</span>${teams[to]}</h3><span class="tag ${['Missed','Conditional','Met'][o.tier]}">${label}</span></div>
      <div class="bidBody">
        <div><span class="eyebrow">${codes[from]} receive for ${selected.name}</span>
          ${incoming.map(p=>`<div class="returnPlayer"><b>${p.name}</b><small>${info(p)}</small></div>`).join('')}
          ${rights}
        </div>
        <div class="bidScores"><span class="label">Margin change · points per game</span>${o.reports.map((r,i)=>`<div><span class="clubCode" title="${teams[sides[i].team]}">${codes[sides[i].team]} · ${sides[i].plan}</span>
          <strong class="${r.delta<0?'down':'up'}">${sign(r.delta)}</strong>
          <small>${takeaway(r)}</small></div>`).join('')}</div>
      </div>
      <details><summary>Why This Offer?</summary>
        <div class="grid">${o.reports.map((r,i)=>`<div><b>${teams[sides[i].team]}</b>
          <p>${purpose(sides[i].plan,i===0?preferences.min:null)} Young minutes change by ${sign(r.youth)}.</p>
          <p>${rotation(r)}.</p>
          <p>Rotation range ${sign(r.low)} to ${sign(r.high)}. Without the team adjustment ${sign(r.base)}.</p>
          <p>Outgoing ≈${cash(o.salary[i])} · incoming ≈${cash(o.salary[1-i])}. Including rounding${o.bonuses[1-i]?" and a trade bonus allowance":""}, test ${cash(o.salary[1-i]+o.bonuses[1-i]+buffer*sides[1-i].out.length)} against a ${cash(limit(sides[i].team,o.salary[i]-buffer*sides[i].out.length))} limit.</p>
          <p>${market[sides[i].team].note}</p></div>`).join('')}</div>
        <p class="sp">${needs.length?teams[to]+' add '+needs.map(pos=>roleNames[pos]).join(' and ')+' depth where fewer than three regulars were playing 15 minutes.':'No clear shortage at the incoming position. The case rests on the stated goals.'}
        ${o.refill?'The partner would fall to 13 standard contracts and would need a roster addition.':''}
        ${[selected,...incoming].some(p=>flags[p.key]==='DRSO')?'A declined rookie option affects future rights.':''}</p>
        <p>Check availability, guarantees, options, matching, aprons and consent separately. Listed years are a proxy for control.</p>
      </details>
      <div class="row divider"><small>Est. ${codes[from]} base pay change · ${o.salary[1]<o.salary[0]?'−':'+'}${cash(Math.abs(o.salary[1]-o.salary[0]))}</small>
        ${button('loadBid'+to,'Edit Trade','primary','with '+teams[to])}</div>
    </article>`
  }
  function audit(c){
    const reasons=Object.entries(c.rejected).sort((a,b)=>b[1]-a[1])
    return `<div class="item"><div class="row"><b>${teams[c.team]}</b>
      ${select('goalFor'+c.team,'Goal for '+teams[c.team],plans,c.plan)}</div>
      <p>${c.eligible} of ${c.screened} packages cleared the partner and search filters. ${market[c.team].note}</p>
      <small>${reasons.map(([why,n])=>why+' ('+n+')').join(' · ')}</small></div>`
  }
  function results(){
    $('offers').innerHTML=visible.slice(0,shown).map(card).join('')+
      (visible.length>shown?button('moreBids','Show all '+visible.length+' offers'):'')
  }
  function refresh(focus,reset=false){
    const openFilters=!reset&&$('finderFilters')?.open
    const openClubs=!reset&&$('otherGoals')?.open
    const f=preferences
    teamGoals[selected.team]=f.plan
    lastBid=null
    const choices=f.partner<0?[]:[...draftOptions(f.partner,selected.team),...draftOptions(selected.team,f.partner,0)]
    run=searchOffers(pool,selected.key,{...f,needPick:f.draft==='Require',noDraft:f.draft==='None',sendFirst:f.draft==='Send'})
    visible=run.offers.filter(o=>f.partner<0||o.team===f.partner)
    const clubs=run.clubs.filter(c=>f.partner<0||c.team===f.partner)
    const checked=f.partner<0?run.tested:clubs[0]?.screened
    const scope=f.partner<0?'across 29 teams':'with '+teams[f.partner]
    const matches=visible.filter(o=>o.tier>0).length
    const stats=run.reason?'Player unavailable':visible.length?visible.length+' offer'+(visible.length===1?'':'s')+' · '+matches+(matches===1?' meets':' meet')+' both goals':'No matching offers'
    const check=(id,label)=>`<label class="actions"><input type="checkbox" name="${id}" id="${id}" ${f[id]?'checked':''}>${label}</label>`
    const canSend=market[selected.team].first&&f.plan!=='Rebuild'
    const planList=labels.filter(([t])=>t!==selected.team)
    view.innerHTML=`<div class="intro row"><div><h1>Trade Finder</h1>
      <p>Choose a player to compare modeled offers from around the league.</p></div>
      <small>Dec 21, 2026 · Forecast through Dec 13</small></div>
    <div class="marketLayout"><section class="finderSetup">
      <div class="target"><span class="eyebrow">${teams[selected.team]} send</span>
      <h2>${selected.name}</h2><p>${info(selected)}</p>
      ${button('pickTarget','Choose Player','primary')}</div>
      <div class="fields">
        ${select('plan','Your goal',plans,f.plan)}
        ${select('partner','Trade partner',[[-1,'All 29 teams'],...planList],f.partner)}
        ${f.partner>=0?select('right','Test a specific right',[['','Automatic'],...choices.map(p=>[pickKey(p),(p.from?'Receive ':'Send ')+pickLabel(p)])],f.right||''):''}
        ${f.right?'':select('draft','First-round picks',[['Auto','Can receive'],['Require','Must receive'],['None','Players only'],...(canSend?[['Send','Can also send']]:[])],f.draft)}
        ${f.partner>=0?select('partnerPlan','Partner goal',plans,f.plans[f.partner]||market[f.partner].plan):''}
      </div>
      <p class="tight">${f.right?'Proposed terms. Edit test slots in Build Trade. Existing conditional rights stay in Assets.':'Choose a partner to test a first, protection, swap or second.'}</p>
      <p class="goalNote">${purpose(f.plan,f.min)} ${f.draft==='Send'?market[selected.team].note:''}</p>
      ${f.plan==='Rebuild'&&f.draft==='None'?'<p class="notice">Rebuild requires a first. Players only will miss that goal.</p>':''}
      <details id="finderFilters" ${openFilters?'open':''}><summary>More Filters</summary>
        <div class="fields">
          ${select('position','At least one',[['','Any position'],['G','Guard'],['F','Forward'],['C','Center']],f.position||'')}
          ${select('maxAge','Maximum return age',[[0,'No limit'],22,25,28,30,32],f.maxAge||0)}
          ${select('min','Override margin floor', [['','Use goal'],[-3,'−3 pts/game'],[-2,'−2 pts/game'],[-1,'−1 pt/game'],[0,'Break even'],[1,'+1 pt/game']],f.min??'')}
        </div>
        <div class="checks">${check('both','Both goals must be met')}${check('safe','Neither team loses in stress tests')}${check('singles','One player back only')}${check('thin','Include players under 100 minutes')}</div>
      </details>
      ${button('clearBids','Reset Filters','flat')}
    </section><div class="shortlist">
    ${!run.reason&&selected.min<100?'<p class="notice">Thin sample · '+selected.min+' current minutes. All results depend on limited evidence.</p>':''}
    <div class="row"><h2 id="bidSummary" tabindex="-1">${stats}</h2></div>
    ${run.reason?`<p class="notice">${run.reason} Choose a different player or use Build trade to explore manually.</p>`:`
      <p class="tight">${checked.toLocaleString('en-US')} packages checked ${scope} · One return per partner at the selected minutes. ${run.capacity?'':'No open roster spot, so only one-for-one returns.'}</p>
      ${!visible.length?`<p class="notice sp">${f.partner>=0?'Try another right, change the partner goal or choose All 29 teams.':'Open Team Goals below to see why teams passed. Reset Filters to broaden your search.'}</p>`:''}
      ${f.draft==='Send'&&!visible.some(o=>o.state.picks[0]?.from===0)?'<p class="tight">No listed return cleared the screen for sending your first.</p>':''}
      <p class="scopeNote">Assumed team goals · Modeled vs. keeping both rosters · No official bids or legal clearance</p>
      <div id="offers" class="sp"></div>
      <section class="sp"><details id="otherGoals" ${openClubs?'open':''}><summary>Team Goals &amp; Exclusions</summary>
      <p>Edit any team’s assumed goal to rerun the search. Counts give the first reason each package failed. A pass can still miss your goal.</p>
      ${clubs.map(audit).join('')}</details></section>`}
      </div></div>`
    if(guide)view.querySelector('.intro>div').append(guide)
    if(!run.reason)results()
    $('findStatus').textContent=stats+' for '+selected.name
    if(focus)$(focus)?.focus({preventScroll:true})
    if(reset&&focus)view.scrollIntoView({block:'start'})
  }
  view.onclick=e=>{
    const id=e.target.id
    if(id==='pickTarget')choose(p=>{
      if(p.team!==selected.team)return find(p)
      if(p.key===selected.key)return
      selected=p
      shown=3
      refresh('pickTarget',true)
    })
    if(id==='clearBids')find(selected,preferences.plan)
    if(id==='moreBids'){
      const first=visible[shown]
      shown=visible.length
      results()
      $('loadBid'+first.team).focus()
      $('loadBid'+first.team).closest('article').scrollIntoView({block:'start'})
    }
    if(id?.startsWith('loadBid')){
      const bid=visible.find(o=>o.team===Number(id.slice(7)))
      lastBid=id
      mode(false)
      open(structuredClone(bid.state))
      $('buildMode').scrollIntoView({block:'start'})
    }
  }
  view.onchange=e=>{
    const {id,type,checked,value}=e.target
    if(id==='partner')preferences.right=null
    if(id==='right')preferences.draft='Auto'
    if(id==='partnerPlan')preferences.plans[preferences.partner]=value
    else if(id.startsWith('goalFor'))preferences.plans[id.slice(7)]=value
    else preferences[id]=type==='checkbox'?checked:value!==''&&!isNaN(+value)?Number(value):value||null
    if(preferences.plan==='Rebuild'&&preferences.draft==='Send')preferences.draft='Auto'
    shown=3
    refresh(id)
  }
  return find
}
