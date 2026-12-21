import {codes,ledger} from './nba-draft-ledger.js'
import {contracts,market,revisions} from './nba-market.js'
import {blocked} from './nba-finder.js'

const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function publisher(url){
  const domain=new URL(url).hostname.replace(/^www\./,'')
  return ({
    'prosportstransactions.com':'Pro Sports Transactions','nba.com':'NBA',
    'fr.wikipedia.org':'Wikipédia (FR)','basketball.realgm.com':'RealGM',
    'reedrosenbacher.com':'Reedoball','dunkingwithwolves.com':'Dunking With Wolves',
    'sports.yahoo.com':'Yahoo Sports','ca.sports.yahoo.com':'Yahoo Sports CA',
    'okctopicthunder.com':'OKC Topic Thunder','prod.aws.phillyvoice.com':'PhillyVoice',
    'bulletsforever.com':'Bullets Forever','sactownsports.com':'Sactown Sports',
    'salaryswish.com':'SalarySwish','cbaguide.com':'CBA Guide','denversports.com':'Denver Sports',
    'abc7chicago.com':'ABC7 Chicago','si.com':'Sports Illustrated','kingsherald.com':'The Kings Herald'
  })[domain]||domain
}
function sources(links){
  return '<details><summary>Sources</summary>'+links.map((url,i)=>
    '<a href="'+escape(url)+'">'+(i+1)+'. '+publisher(url)+'</a>'
  ).join(' ')+'</details>'
}
function status(origin,to,note){
  if(to==='VOID')return 'Forfeited'
  if(/frozen/i.test(note))return 'Frozen'
  if(/unverified|verify priority/i.test(note))return 'Priority to verify'
  if(to.includes('/'))return 'Conditional'
  return origin===to?'Retained':'Transferred'
}
export function pickContext(p,sender){
  const origin=codes[p.origin],round=p.kind==='Second'?2:1
  const [to,note]=ledger[p.year][round][origin]
  const label=status(origin,to,note)
  const warn=to!==codes[sender]||label==='Frozen'||p.kind==='Swap'
  const name=to==='VOID'?'Forfeited':to.split('/').join(' / ')
  return '<p class="'+(warn?'notice':'metric')+'"><b>Ledger · '+origin+' '+p.year+' → '+name+
    '</b><br>'+(note||'Original team retains the pick.')+
    (warn?' This entry is hypothetical. Check the exact right before using it.':' Confirm trade restrictions separately.')+'</p>'
}

export function assetRows({pool,team,tab,year,round}){
  const code=codes[team]
  if(tab==='contracts'){
    return Object.values(pool).filter(p=>p.team===team&&contracts[p.key])
      .sort((a,b)=>contracts[b.key][0]-contracts[a.key][0]||a.name.localeCompare(b.name))
      .map(p=>{
        const [band,term,years,conditions,note,extra]=contracts[p.key]
        const reason=blocked(p)
        const end=2026+years
        const urls=['https://fr.wikipedia.org/?oldid='+revisions[team]+'#Contrats_des_joueurs',...extra]
        if(note.startsWith('Minimum'))urls.push('https://cbaguide.com/masterguide/')
        return '<div class="assetLine"><div><b>'+escape(p.name)+'</b><small>'+p.pos+' · '+code+'</small></div>'+
          '<div><b>≈$'+(band/1e6).toFixed(1)+'M</b><small>Listed through '+(end-1)+'–'+String(end).slice(-2)+'</small></div>'+
          '<div>'+(conditions?'<p>'+conditions+'</p>':'')+(note&&!reason.includes(note)?'<p>'+escape(note)+'</p>':'')+
          (reason?'<p class="held">Held · '+escape(reason)+'</p>':'<p>'+term+' screened '+(term===1?'year':'years')+'</p>'+
          '<button class="flat" data-player="'+escape(p.key)+'" aria-label="Find offers for '+escape(p.name)+'">Find offers</button>')+
          '</div>'+sources(urls)+'</div>'
      })
  }
  const rows=[]
  for(const [y,d] of Object.entries(ledger)){
    if(year&&Number(y)!==year)continue
    for(const r of [1,2]){
      if(round&&r!==round)continue
      for(const [origin,[to,note,refs]] of Object.entries(d[r])){
        if(origin!==code&&!to.split('/').includes(code))continue
        const label=status(origin,to,note)
        const auto=r===1&&market.some(t=>t.first?.year===Number(y)&&codes[t.first.origin]===origin)
        rows.push('<div class="assetLine"><div><b>'+y+' · '+(r===1?'1st':'2nd')+'</b><small>From '+origin+'</small></div>'+
          '<div><b>'+(to==='VOID'?'No recipient':to.split('/').join(' / '))+'</b><small class="'+
          (['Retained','Transferred'].includes(label)?'':'held')+'">'+label+'</small></div><div><p>'+
          (note||'Original team retains the pick.')+'</p>'+(auto?'<strong>Default in Finder</strong>':'')+
          '</div>'+sources(refs.map(i=>d.sources[i]))+'</div>')
      }
    }
  }
  return rows
}

export function setupAssets({pool,teams,select,find}){
  const panel=document.getElementById('assets')
  let team,tab='picks',year=0,round=0
  function show(initialTeam,focus){
    team??=initialTeam
    const picks=tab==='picks'
    const rows=assetRows({pool,team,tab,year,round})
    panel.innerHTML='<div class="intro"><h1>Team assets</h1><p>30 teams · 436 standard contracts · 420 original picks · Dec 21, 2026</p></div>'+
      '<section><div class="assetFilters">'+select('assetTeam','Team',teams.map((t,i)=>[i,t]),team)+
      select('assetTab','View',[['picks','Draft picks'],['contracts','Contracts']],tab)+
      (picks?select('assetYear','Draft',[[0,'All drafts'],...Object.keys(ledger).map(Number)],year)+
      select('assetRound','Round',[[0,'Both rounds'],[1,'First'],[2,'Second']],round):'')+'</div>'+
      '<h2 class="sp" role="status">'+escape(teams[team])+' · '+rows.length+(picks?' pick record':' contract')+(rows.length===1?'':'s')+'</h2>'+
      '<p class="assetNote">'+(picks?'Each original pick appears once. Multiple team codes show possible recipients. Earlier means a lower pick number. Finder defaults to 17 reviewed firsts. Select a trade partner to test additional rights. Ownership alone does not establish trade eligibility.':
      '2026–27 salary bands or minimum charges, rounded to $100,000. Listed years include options. Finder excludes uncertain terms. Held players stay visible for research.')+
      '</p>'+rows.join('')+'</section>'
    if(focus)document.getElementById(focus).focus({preventScroll:true})
  }
  panel.onchange=({target:{id,value}})=>{
    if(id==='assetTeam')team=Number(value)
    if(id==='assetTab')tab=value
    if(id==='assetYear')year=Number(value)
    if(id==='assetRound')round=Number(value)
    show(team,id)
  }
  panel.onclick=({target})=>{
    const p=pool[target.dataset.player]
    if(p&&!blocked(p))find(p)
  }
  return show
}
