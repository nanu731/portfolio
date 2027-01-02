import {resultCards} from './nba-cards.js'
import {market,contracts,flags,revisions} from './nba-market.js'
import {setupAssets} from './nba-assets.js'
import {codes} from './nba-draft-ledger.js'
import {packageHolds,searchOffers,limit,buffer,draftOptions,pickKey,pickLabel} from './nba-finder.js'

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
  const instructions=guide?.querySelector('ol')
  const original=instructions?.innerHTML
  const teamGoals={}
  let selected,preferences,shown=3,run,visible=[],lastBid
  function defaults(player,plan){
    return {plan:plans.includes(plan)?plan:market[player.team].plan,plans:{},partner:-1,draft:'Auto'}
  }
  const showAssets=setupAssets({pool,teams,select,find})
  function mode(find,assets=false){
    if(instructions)instructions.innerHTML=find?original:'<li>Check what each team sends and what it gets back.</li><li>Pin the offer. Change a player or edit the minimums for one team.</li><li>Compare the new margins and goals with the pinned offer. Undo your change to return.</li>'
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
      if(guide)view.querySelector('.marketLayout').before(guide)
      const previous=lastBid&&$(lastBid)
      if(previous)previous.closest('article').scrollIntoView({block:'start'})
      ;(previous||view.querySelector('.change-target')||$('pickTarget')).focus({preventScroll:!!previous})
    }
  }
  $('buildMode').onclick=()=>mode(false)
  $('assetMode').onclick=()=>{
    mode(false,true)
    showAssets((selected||current().player).team)
  }
  if(location.hash==='#assets')$('assetMode').onclick()
  else if(location.hash==='#finder'){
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
      const n=t.short>0&&t.short<.005?'<0.01':fmt(t.short)
      if(t.name==='Margin')return n+' pts/game short'
      if(t.name==='Young minutes')return n+' young minutes short'
      if(t.name==='Net firsts')return 'Needs a net first'
      return t.name+' short by '+n+' yr'
    }).join(' · ')
    if(r.status!=='Met')return 'Meets the goal only under some assumptions'
    if(r.terms.some(t=>t.name==='Young minutes'))return sign(r.youth)+' min for ages 25 and under'
    return 'Rotation range '+sign(r.low)+' to '+sign(r.high)
  }
  function offerTag(o,code){
    if(o.holds.length)return '<span class="tag Missed">On hold · Check terms</span>'
    const label=[code+' goal missed','Sensitive to assumptions','Both goals hold'][o.tier]
    return `<span class="tag ${['Missed','Conditional','Met'][o.tier]}">${label}</span>`
  }
  function card(o,index){
    const {sides,picks}=o.state
    const from=sides[0].team,to=sides[1].team
    const incoming=sides[1].out.map(m=>pool[m.key])
    const pick=picks[0]
    const rights=pick?`<div class="draftLine">${pick.from?'':codes[from]+' also send · '}${pickLabel(pick)}<small>${pick.protect?'Expires if protected · Test slot 15':pick.kind==='Swap'?'Test slots 15 and 20 · No additional pick':'Ledger screened'} · Dec 21, 2026</small></div>`:''

    const {needs}=o
    return `<article class="bid pad" aria-label="Offer from ${teams[to]}">
      <div class="row bidHead"><h3><span class="rank" aria-hidden="true">${String(index+1).padStart(2,'0')}</span>${teams[to]}</h3>${offerTag(o,codes[from])}</div>
      <div class="bidBody">
        <div><span class="eyebrow">${codes[from]} receive for ${selected.name}</span>
          ${incoming.map(p=>`<div class="returnPlayer"><b>${p.name}</b><small>${info(p)}</small></div>`).join('')}
          ${rights}
          ${o.alternative?`<small>Closer to your youth goal. Compared with ${o.alternative.state.sides[1].out.map(m=>pool[m.key].name).join(' + ')} for the same pick terms, this adds ${fmt(o.reports[0].youth-o.alternative.reports[0].youth)} young minutes and changes your margin by ${sign(o.reports[0].delta-o.alternative.reports[0].delta)} pts/game.</small>`:''}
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
        ${o.refill?'The partner would fall to 13 standard contracts and would need a roster addition. Its cost and impact are not modeled.':''}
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
    const candidates=run.offers.filter(o=>f.partner<0||o.team===f.partner)
      .map(o=>({...o,holds:packageHolds(pool,o.state)}))
    const held=candidates.filter(o=>o.holds.length).length
    visible=f.both?candidates.filter(o=>!o.holds.length):candidates
    const clubs=run.clubs.filter(c=>f.partner<0||c.team===f.partner)
    const checked=f.partner<0?run.tested:clubs[0]?.screened
    const scope=f.partner<0?'across 29 teams':'with '+teams[f.partner]
    const matches=visible.filter(o=>o.tier>0&&!o.holds.length).length
    const stats=run.reason?'Player unavailable':visible.length?visible.length+' offer'+(visible.length===1?'':'s')+' · '+matches+(matches===1?' meets':' meet')+' both goals'+(held&&!f.both?' · '+held+' on hold':''):'No matching offers'
    const check=(id,label)=>`<label class="actions"><input type="checkbox" name="${id}" id="${id}" ${f[id]?'checked':''}>${label}</label>`
    const canSend=market[selected.team].first&&f.plan!=='Rebuild'
    const planList=labels.filter(([t])=>t!==selected.team)
    view.innerHTML=`<div class="intro row"><div><h1>Match Desk</h1>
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
      ${held&&f.both?`<p class="notice">${held} on hold. Clear “Both goals must be met” to inspect them.</p>`:''}
      ${!visible.length?`<p class="notice sp">${f.partner>=0?'Try another right, change the partner goal or choose All 29 teams.':'Open Team Goals below to see why teams passed. Reset Filters to broaden your search.'}</p>`:''}
      ${f.draft==='Send'&&!visible.some(o=>o.state.picks[0]?.from===0)?'<p class="tight">No listed return cleared the screen for sending your first.</p>':''}
      <p class="scopeNote">Assumed team goals · Modeled vs. keeping both rosters · No official bids or legal clearance</p>
      <div id="offers" class="sp"></div>
      <section class="sp"><details id="otherGoals" ${openClubs?'open':''}><summary>Team Goals &amp; Exclusions</summary>
      <p>Edit any team’s assumed goal to rerun the search. Counts give the first reason each package failed. A pass can still miss your goal.</p>
      ${clubs.map(audit).join('')}</details></section>`}
      </div></div>`
    if(guide)view.querySelector('.marketLayout').before(guide)
    if(!run.reason){
      results()
      if(visible.length) mountDesk(visible.map((o,i)=>{
        const {sides,picks}=o.state
        const pick=picks[0]
        const code=codes[sides[0].team]
        return {i,preview:()=>resultCards(o.state,o.reports,pool,teams,o.holds),rank:String(i+1).padStart(2,'0'),id:'loadBid'+o.team,
          players:sides[1].out.map(m=>pool[m.key].name).join(' + '),
          rights:pick?(pick.from?'':code+' also send · ')+pickLabel(pick):'',
          condition:pick?.protect?'Expires if protected · Test slot 15':pick?.kind==='Swap'?'Test slots 15 and 20 · No additional pick':'',
          tag:offerTag(o,code),youthGap:o.reports[0].terms.find(t=>t.name==='Young minutes'&&t.selected==='Missed')?.short,
          sides:o.reports.map((r,j)=>({name:teams[sides[j].team],goal:codes[sides[j].team]+' · '+sides[j].plan,delta:r.delta,label:sign(r.delta),reason:takeaway(r)}))}
      }),selected.name,stats)
    }
    $('findStatus').textContent=stats+' for '+selected.name
    const target=focus==='pickTarget'?document.querySelector('#finder .change-target')||$('pickTarget'):$(focus)
    target?.focus({preventScroll:true})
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

const $ = (selector, root=document) => root.querySelector(selector)
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function rights(o){
  return o.rights?safe(o.rights)+(!o.condition?'':' · '+safe(o.condition)):''
}
let zoom=true, mapOpen=false
export function plot(rows,active){
  const values=rows.flatMap(o=>o.sides.map(s=>s.delta))
  const max=Math.max(1,Math.ceil(Math.max(...values.map(Math.abs))))
  const axes=[0,1].map(i=>{
    const data=rows.map(o=>o.sides[i].delta)
    const lo=zoom?Math.floor(Math.min(...data)*2-0.25)/2:-max
    const hi=zoom?Math.ceil(Math.max(...data)*2+0.25)/2:max
    return {lo,hi,pos:v=>30+240*(v-lo)/(hi-lo)}
  })
  const [x,y]=axes
  const both=rows.filter(o=>o.sides.every(s=>s.delta>0)).length
  return `<div class="chart" tabindex="-1" role="group" aria-label="Both teams’ margin changes">
  <span>${zoom?"Zoomed":"Zero-centered"} · ↑ Partner change · pts/game</span>
  <svg viewBox="-18 0 332 310" aria-hidden="true">
    <path d="M30 30H270V270H30Z M30 90H270M30 150H270M30 210H270M90 30V270M150 30V270M210 30V270" fill="none" stroke="currentColor" opacity=".25"/>
    ${x.lo<=0&&x.hi>=0?`<path d="M${x.pos(0)} 30V270" stroke="currentColor"/>`:''}
    ${y.lo<=0&&y.hi>=0?`<path d="M30 ${300-y.pos(0)}H270" stroke="currentColor"/>`:''}
    <g text-anchor="middle" fill="currentColor">
    ${[0,.5,1].map(f=>`<text x="${30+240*f}" y="293">${x.lo+(x.hi-x.lo)*f}</text><text x="25" text-anchor="end" y="${274-240*f}">${y.lo+(y.hi-y.lo)*f}</text>`).join('')}
    </g>
    ${[...rows.filter(o=>o!==active),active].map(o=>`<g transform="translate(${x.pos(o.sides[0].delta)} ${300-y.pos(o.sides[1].delta)})" data-point="${o.i}"><title>${safe(o.sides[1].name)}</title><circle r="15" fill="transparent"/><circle r="${o===active?12:10}" fill="${o===active?'var(--rust)':'var(--paper)'}" stroke="currentColor" stroke-width="1.5"/><text text-anchor="middle" y="4" fill="${o===active?'var(--paper)':'var(--ink)'}">${o.i+1}</text></g>`).join('')}
  </svg><span>${safe(active.sides[0].name)} · change in pts/game →</span>
  <button id="zoomOffers">${zoom?'Show zero on both axes':'Zoom to offers'}</button>
  <p>${both} of ${rows.length} improve both margins. Counts use unrounded changes. Tiny differences may be negligible. Right means better for your team, up means better for the partner.</p></div>`
}
function spotlight(rows,active){
  const buttons=`<div class="navigator"><button data-step="-1" aria-label="Previous offer">←</button><label>Partner
  <select id="matchup" name="matchup">${rows.map(o=>`<option value="${o.i}" ${active===o?'selected':''}>${o.rank} · ${safe(o.sides[1].name.split(' ').pop())}</option>`).join('')}</select></label><button data-step="1" aria-label="Next offer">→</button></div>`
  return `<div class="spot"><div class="exchange">
   ${rows.length>1?buttons:''}<div aria-live="polite" aria-atomic="true"><div class="row"><h3>${safe(active.sides[1].name)}</h3>${active.tag}</div>
   <p>${safe(active.sides[0].name)} receive <b>${safe(active.players)}</b>${active.rights?' · '+rights(active):''}</p>
   ${active.preview()}</div>
   <button class="primary" data-inspect="${active.i}">Inspect offer ${active.rank} ↓</button>
   </div></div>`
}
function desk(rows,active){
  const list=rows.map(o=>`<button class="choose-bid" data-rank="${o.i}" aria-pressed="${o===active}">
    <span class="ordinal">${o.rank}</span><span><b>${safe(o.sides[1].name)}</b>
    <small>${safe(o.players)}${o.rights?' · '+rights(o):''}${o.youthGap?' · '+safe(o.sides[0].reason):''}</small></span>${o.tag}
  </button>`).join('')
  return `<div class="trade-desk">${spotlight(rows,active)}
  <div class="browse"><div class="row"><h3>${mapOpen?'Trade map':'Ranked offers'}</h3>
  <button id="switch-view" aria-controls="alternatives">${mapOpen?'Ranked index':'View map'}</button></div>
  <div id="alternatives">${mapOpen?plot(rows,active)+'<small>Numbers match the partner list. Use the arrows to reach overlapping points.</small>':'<p class="rank-note">Both goals hold first, then sensitive offers, then missed goals. Fewer missed categories rank higher. With no margin floor, Rebuild favors the smaller youth-only gap within each partner. Across partners it breaks ties by your margin.</p>'+list}</div></div></div>`
}
function inspect(o){
  if(!document.getElementById(o.id))$('#moreBids')?.click()
  const target=document.getElementById(o.id)?.closest('.bid')
  if(!target)return
  const finder = $('#finder')
  $('.return-overview',finder)?.remove()
  const back=document.createElement('button')
  back.className='return-overview flat'
  back.textContent='↑ Back to Match Desk'
  back.onclick=()=>{
    const opener=$('[data-inspect="'+o.i+'"]',finder)
    if(opener){opener.focus({preventScroll:true});opener.scrollIntoView({block:'center'})}
  }
  target.append(back)
  const heading=$('h3',target)
  heading.tabIndex=-1
  heading.focus({preventScroll:true})
  target.scrollIntoView({block:'start'})
}
function mountDesk(rows,player,stats){
  let selected=0
  const setup=$('.finderSetup')
  const summary=$('#bidSummary')
  if(!setup || !summary) return
  summary.textContent='Offer details'
  const block=document.createElement('div')
  block.className='visual'
  block.innerHTML=`<div class="row"><h2>What changes for each side?</h2><span class="mono">${safe(stats)}*</span></div>
  <p class="basis">${safe(rows[0].sides[0].name)} send ${safe(player)} · ${safe($('#plan').value)} · Modeled margin change vs. keeping each roster.</p>
  <div class="display"></div>
  <p class="caution">* Counts both goals at the chosen settings, excluding holds. Hypothetical offers only. No legal clearance.</p>`
  const jump=document.createElement('button')
  jump.className='jump-results'
  jump.textContent='↑ Compare offers'
  jump.onclick=()=>{block.tabIndex=-1;block.focus({preventScroll:true});block.scrollIntoView()}
  $('.target',setup).append(jump)
  const display=$('.display',block)
  const show=()=>{
    display.innerHTML=desk(rows,rows[selected])
  }
  show()
  block.onclick=e=>{
    if(e.target.id==='switch-view'){
      mapOpen=!mapOpen
      show()
      $('#switch-view').focus({preventScroll:true})
      return
    }
    const rank=e.target.closest('[data-rank]')
    if(rank){
      selected=Number(rank.dataset.rank)
      show()
      const heading=$('.exchange h3',display)
      heading.tabIndex=-1
      heading.focus({preventScroll:true})
      if(heading.getBoundingClientRect().top<0)heading.scrollIntoView({block:'start'})
      return
    }
    if(e.target.id==='zoomOffers'){
      zoom=!zoom
      show()
      $('#zoomOffers').focus({preventScroll:true})
      return
    }
    const t=e.target.closest('[data-step],[data-point],[data-inspect]')
    if(!t)return
    if(t.hasAttribute('data-inspect')){inspect(rows[+t.dataset.inspect]);return}
    selected=t.dataset.step?(selected+rows.length+Number(t.dataset.step))%rows.length:+t.dataset.point
    show()
    if(t.hasAttribute('data-point') && matchMedia('(max-width:60rem)').matches){
      $('.exchange h3').scrollIntoView({block:'start'})
    }
    if(t.dataset.step)$(`[data-step="${t.dataset.step}"]`,display).focus({preventScroll:true})
  }
  block.onchange=e=>{
    if(e.target.id!=='matchup')return; e.stopPropagation()
    selected=Number(e.target.value)
    show()
    $('#matchup').focus({preventScroll:true})
  }
    const change=document.createElement('button')
    change.className='change-target'
    change.textContent='Choose Player'
    change.onclick=()=>{
      $('#picker').addEventListener('close',()=>{
        if(change.isConnected)change.focus({preventScroll:true})
      },{once:true})
      $('#pickTarget').click()
    }
    const filters=document.createElement('button')
    filters.className='flat'
    filters.textContent='Filters ↓'
    filters.onclick=()=>{
      $('#plan').focus({preventScroll:true})
      setup.scrollIntoView({block:'start'})
    }
    const actions=document.createElement('div')
    actions.className='actions'
    actions.append(change,filters)
      const indexLink=document.createElement('button')
      indexLink.className='flat map-jump'
      indexLink.textContent='Index & map ↓'
      indexLink.onclick=()=>{
        $('#switch-view').focus({preventScroll:true})
        $('.browse').scrollIntoView({block:'start'})
      }
      actions.append(indexLink)
    block.firstElementChild.append(actions)
    $('.marketLayout').before(block)
  if($('#finder>.study-route'))block.after($('#finder>.study-route'))
}
