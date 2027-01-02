import assert from 'node:assert/strict'
import {rosters} from '../public/nba-rosters.js'
import {players} from '../public/nba-forecast.js'
import {ages} from '../public/nba-ages.js'
import {catalog,evaluate,move,side} from '../public/nba-negotiation.js'
import {contracts,flags,tradeRosters,market,former,slots,revisions,kicker} from '../public/nba-market.js'
import {searchOffers,blocked,limit,fits,finderPool} from '../public/nba-finder.js'
const pool=finderPool(catalog({rosters:tradeRosters(rosters),players,ages}))
const all=Object.values(pool)
assert.equal(all.length,526)
assert.equal(market.length,30)
assert.equal(market.filter(t=>t.first).length,17)
assert.equal(pool.Aaron_Gordon.team,12)
assert.equal(pool.Rui_Hachimura.team,7)
assert.equal(rosters[7].players.find(p=>p[3]==='Aaron_Gordon')[0],'Aaron Gordon')
assert.equal(Object.keys(contracts).length,436)
assert.equal(Object.keys(flags).length,68)
assert.ok(Object.keys(contracts).every(id=>pool[id]&&contracts[id][0]>0&&contracts[id][2]>=1&&contracts[id][1]<=contracts[id][2]))
assert.equal(limit(19,20e6),20e6)
assert.equal(limit(8,20e6),29.096e6)
assert.equal(limit(8,40e6),50.25e6)
for(const b of [8846000,35384000]){
  assert.ok(limit(8,b-1)<=limit(8,b)&&limit(8,b)<=limit(8,b+1))
}
assert.ok(!searchOffers(pool,'Zeke_Nnaji').offers.some(o=>o.team===7))
assert.equal(limit(8,5e6),10.25e6)
assert.match(blocked(pool.Stephen_Curry),/signing/i)
assert.match(blocked(pool.Victor_Wembanyama),/poison/i)
assert.match(blocked(pool.Jonathan_Isaac),/consent/i)
assert.match(blocked(pool.Arthur_Kaluma),/two-way/i)
assert.equal(searchOffers(pool,'Stephen_Curry').offers.length,0)

let pairs=0,firsts=0,total=0
for(const id of ['Derrick_White','Josh_Hart','Jayson_Tatum','Luka_Dončić','Tyler_Herro','Anthony_Davis','Austin_Reaves','Sam_Hauser','Jalen_Johnson','Devin_Booker','Jalen_Brunson','Naz_Reid','Nikola_Jokić']){
  for(const plan of ['Contend','Rebuild','Retool']){
    const run=searchOffers(pool,id,{plan})
    if(run.reason){assert.ok(blocked(pool[id]));continue}
    assert.equal(run.clubs.length,29)
    assert.equal(new Set(run.offers.map(o=>o.team)).size,run.offers.length)
    for(const o of run.offers){
      const {sides,picks}=o.state
      assert.equal(sides[0].out[0].key,id)
      assert.notEqual(sides[0].team,o.team)
      assert.equal(sides[1].team,o.team)
      assert.equal(o.reports[1].selected,'Met')
      const replay=evaluate(pool,o.state)
      assert.deepEqual(o.reports.map(r=>[r.delta,r.low,r.high,r.status]),replay.reports.map(r=>[r.delta,r.low,r.high,r.status]))
      for(const i of [0,1]){
        assert.ok(fits(sides[i].team,o.salary[i],o.salary[1-i]+o.bonuses[1-i],sides[i].out.length,sides[1-i].out.length))
        assert.ok(sides[i].out.every(m=>!blocked(pool[m.key],sides[i].out.length)))
      }
      for(const p of picks){
        assert.equal(p.from,1)
        assert.deepEqual({year:p.year,origin:p.origin},market[o.team].first)
        firsts++
      }
      pairs+=Number(sides[1].out.length===2)
      total++
    }
  }
}
assert.ok(firsts&&pairs&&total)
console.log({total,firsts,pairs})

// A short-term margin improvement alone cannot justify surrendering a young starter.
for(const id of ['Stephon_Castle','Dylan_Harper','Scottie_Barnes']){
  for(const offer of searchOffers(pool,id,{plan:'Contend'}).offers){
    assert.ok(offer.state.sides[1].out.some(m=>pool[m.key].age<=26&&m.keep>=24&&m.years>=2))
  }
}
assert.match(searchOffers(pool,'Paolo_Banchero').reason,/100/)
assert.equal(searchOffers(pool,'Paolo_Banchero',{thin:true}).reason,undefined)
const dallas=searchOffers(pool,'Onyeka_Okongwu',{plan:'Rebuild'}).offers.find(o=>o.team===6)
// Atlanta cannot reacquire Risacher from Dallas this season, even with a first.
assert.ok(!dallas?.state.sides[1].out.some(m=>m.key==='Zaccharie_Risacher'))
assert.ok(former.Zaccharie_Risacher.includes(0))
assert.equal(slots(11,all.filter(p=>p.team===11)),15)
assert.equal(market[16].first,null)
assert.equal(new Set(revisions).size,30)
assert.match(blocked(pool['Gary_Trent_Jr.']),/barred/)
assert.match(blocked(pool.Goga_Bitadze),/out for the season/)
assert.equal(blocked(pool.Cooper_Flagg),'')
assert.deepEqual(contracts.Cooper_Flagg.slice(0,3),[14500000,2,3])
assert.deepEqual(contracts.Daniel_Gafford.slice(0,3),[17300000,3,3])
assert.deepEqual(contracts['Trayce_Jackson-Davis'].slice(0,3),[2400000,1,1])
assert.equal(Object.values(contracts).filter(c=>c[1]>0).length,400)
for(const p of all){
  const c=contracts[p.key]
  assert.equal(Boolean(c),!p.tag.includes('TW'),p.name)
  if(c&&!c[1])assert.ok(blocked(p)&&!searchOffers(pool,p.key).offers.length,p.name)
}
assert.match(blocked(pool.Klay_Thompson),/Bonus/)
assert.match(blocked(pool['Olivier-Maxence_Prosper']),/guarantee/)
assert.match(blocked(pool.Tolu_Smith),/1\/15/)
assert.equal(fits(19,20e6,19.7e6,1,1),true)
assert.equal(fits(19,20e6,19.7e6+1,1,1),false)
assert.equal(fits(19,20e6,19.7e6,1,2),false)
assert.equal(limit(13,20e6),26e6)
const white=searchOffers(pool,'Derrick_White',{plan:'Rebuild',needPick:true,both:true})
assert.ok(white.offers.length)
assert.ok(white.offers.every(o=>o.state.picks[0].from===1&&o.tier>0))

// Only an explicit opt-in can send the seller's first to a rebuilding team.
const wagler=searchOffers(pool,'Keaton_Wagler',{plan:'Contend',sendFirst:true})
assert.ok(wagler.offers.some(o=>o.team===18&&o.state.picks[0]?.from===0))
assert.ok(!searchOffers(pool,'Keaton_Wagler',{plan:'Contend'}).offers.some(o=>o.state.picks[0]?.from===0))
const filtered=searchOffers(pool,'Josh_Hart',{plan:'Contend',maxAge:30,position:'G',min:0,both:true})
assert.ok(filtered.offers.length)
for(const o of filtered.offers){
  const group=o.state.sides[1].out.map(m=>pool[m.key])
  assert.ok(group.every(p=>p.age<=30)&&group.some(p=>p.pos.includes('G')))
  assert.ok(o.reports[0].delta>=0&&o.tier>0)
}
assert.ok(!searchOffers(pool,'Derrick_White',{plan:'Rebuild',plans:{26:'Retool'}}).offers.some(o=>o.team===26))

assert.ok(!white.offers.some(o=>o.team===21))
assert.ok(white.offers.every(o=>o.bonuses[0]>0))

// Exercise the Finder state transitions without a browser or network.
const {mountFinder,plot}=await import('../public/nba-finder-ui.js')
const nodes=new Map()
globalThis.document={querySelector(){return null},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{setAttribute(){},focus(){},scrollIntoView(){}})
  return nodes.get(id)
}}
globalThis.location={hash:''}
globalThis.window={history:{replaceState(){}}}
let picked,loaded
const find=mountFinder({pool,teams:rosters.map(r=>r.team),button:()=>'',select:()=>'',sign:String,fmt:String,
  choose:callback=>callback(picked),open:state=>loaded=state,current:()=>({player:pool.Derrick_White,plan:'Rebuild'})})
const ui=nodes.get('finder')
const click=id=>ui.onclick({target:{id}})
assert.equal(ui.innerHTML,undefined,'Pair mode must not seed a hidden Finder search')
nodes.get('findMode').onclick()
assert.match(ui.innerHTML,/Derrick White/)
ui.onchange({target:{id:'draft',value:'Require'}})
picked=pool.Jayson_Tatum
click('pickTarget')
assert.match(ui.innerHTML,/Jayson Tatum/)
picked=pool.Derrick_White
click('pickTarget')
assert.match(ui.innerHTML,/Derrick White/)
click('loadBid6')
assert.equal(loaded.sides[0].plan,'Rebuild')
assert.equal(loaded.picks[0].origin,13)
assert.deepEqual(evaluate(pool,loaded).reports.map(r=>r.delta),white.offers[0].reports.map(r=>r.delta))
find(pool.Sam_Hauser,'Contend')
assert.match(ui.innerHTML,/0 meet both goals/)
ui.onchange({target:{id:'both',type:'checkbox',checked:true}})
assert.match(ui.innerHTML,/No matching offers/)
assert.match(ui.innerHTML,/on hold/)
find(pool.Derrick_White,'Rebuild')
console.log('Finder same-team changes, goal retention and draft handoff passed')

// Each team sees its origins, incoming rights and standard contracts exactly once.
const {assetRows,pickContext}=await import('../public/nba-assets.js')
const {codes,ledger}=await import('../public/nba-draft-ledger.js')
let viewed=0
for(const [team,code] of codes.entries()){
  const rows=assetRows({pool,team,tab:'contracts'})
  assert.equal(rows.length,all.filter(p=>p.team===team&&!p.tag.includes('TW')).length)
  viewed+=rows.length
  for(const year of Object.keys(ledger))for(const round of [1,2]){
    const expected=Object.entries(ledger[year][round]).filter(([from,[to]])=>from===code||to.split('/').includes(code))
    const picks=assetRows({pool,team,year:Number(year),round,tab:'picks'})
    assert.equal(picks.length,expected.length)
    for(const [origin] of expected)assert.equal(picks.filter(p=>p.includes('From '+origin+'<')).length,1)
  }
}
assert.equal(viewed,436)
for(const id in flags)if(flags[id]==='DRSO'){
  assert.equal(contracts[id][2],1)
  assert.match(contracts[id][3],/declined/)
}
assert.match(pickContext({year:2032,origin:16,kind:'First'},16),/Forfeited/)
nodes.get('assetMode').onclick()
assert.ok(ui.hidden&&nodes.get('builder').hidden&&!nodes.get('assets').hidden)
nodes.get('assets').onchange({target:{id:'assetTab',value:'contracts'}})
assert.match(nodes.get('assets').innerHTML,/Derrick White/)
nodes.get('assets').onclick({target:{dataset:{player:'Jayson_Tatum'}}})
assert.ok(!ui.hidden&&nodes.get('assets').hidden)
assert.match(ui.innerHTML,/Jayson Tatum/)
console.log('All 436 team entries, 420 team/year/round views and Finder navigation verified')
import {pickKey,packageHolds} from '../public/nba-finder.js'
for(const right of ['1-2027-8-Second-0','1-2029-13-First-0','1-2031-6-Swap-0','1-2032-6-First-1']){
  const run=searchOffers(pool,'Derrick_White',{partner:right.includes('Second')?8:6,plan:'Contend',right})
  assert.equal(run.offers.length,1)
  const state=run.offers[0].state
  assert.equal(pickKey(state.picks[0]),right)
  assert.deepEqual(evaluate(pool,state).reports,run.offers[0].reports)
}
for(const right of ['1-2029-10-Second-0','1-2032-16-First-0','1-2029-17-First-0','1-2032-6-First-14']){
  assert.equal(searchOffers(pool,'Derrick_White',{partner:6,plan:'Contend',right}).offers.length,0)
}

assert.equal(searchOffers(pool,'Derrick_White',{right:1}).offers.length,0)
assert.equal(contracts.Victor_Wembanyama[2],6)
assert.equal(contracts.Jaylon_Tyson[1],2)
assert.ok(blocked(pool.Jevon_Carter)&&blocked(pool.Jordan_McLaughlin))

// The builder may score a hypothetical package but must keep its holds visible.
const pair=(a,b)=>({sides:[a,b].map(p=>({...side(p.team),out:[move(p)]})),picks:[]})
const fox=pool["De'Aaron_Fox"]
const current=pair(pool.Jayson_Tatum,fox)
const pin=structuredClone(current)
const holds=st=>packageHolds(pool,st).join(' ')
assert.equal(holds(pin),'')
current.sides[0].out=[move(pool.Sam_Hauser)]
assert.match(holds(current),/BOS exceeds/)
assert.equal(holds(pin),'')
for(const key of ['Ajay_Mitchell','Ariel_Hukporti','Goga_Bitadze','Gary_Trent_Jr.']){
  const scenario=pair(pool[key],fox)
  assert.match(holds(scenario),/out for the season|barred/)
  scenario.sides[0].out[0].available=0
  assert.equal(evaluate(pool,scenario).reports[0].rows[0].before,0)
}
const terms={from:0,origin:1,year:2031,kind:'First',protect:10,slot:10,fall:'Roll'}
current.sides=structuredClone(pin.sides)
current.picks=[terms]
assert.match(holds(current),/Selected fallback · BOS 2032 First · Frozen/)
terms.slot=11
assert.match(holds(current),/Possible fallback · BOS 2032 First · Frozen/)
Object.assign(terms,{fall:'Seconds',secondA:2031,secondB:2032})
assert.match(holds(current),/Possible fallback · BOS 2031 Second/)
assert.doesNotMatch(holds(current),/2032 Second/)
terms.fall='Expire'
assert.equal(holds(current),'')
assert.deepEqual(pin,pair(pool.Jayson_Tatum,fox))

const spurs=searchOffers(pool,'Joel_Embiid',{plan:'Rebuild'}).offers.find(o=>o.team===26)
assert.equal(spurs.reports[0].youth,11)
assert.equal(spurs.alternative.reports[0].youth,5.75)
assert.deepEqual(spurs.state.picks,spurs.alternative.state.picks)
assert.equal(spurs.tier,0)
assert.ok(spurs.reports[0].delta<spurs.alternative.reports[0].delta)
const metrics=(key,team)=>searchOffers(pool,key,{plan:'Contend'}).offers.find(o=>o.team===team).reports
const points=[metrics('Bennedict_Mathurin',6),metrics('Isaac_Okoro',8),[{delta:0},{delta:1}]]
  .map((sides,i)=>({sides,i}))
assert.match(plot(points,points[0]),/1 of 3 improve both margins/)
find(pool.Isaac_Okoro,'Contend')
ui.onchange({target:{id:'partner',value:'8'}})
assert.match(nodes.get('offers').innerHTML,/<0.01 pts\/game short/)

for(const trade of [pair(pool.RayJ_Dennis,fox),pair(fox,pool.RayJ_Dennis)]){
  assert.match(holds(trade),/Two-way/)
  assert.match(holds(trade),/ATL would have 16/)
  assert.match(holds(trade),/SAS would have 13/)
}
assert.doesNotMatch(holds(pair(pool.RayJ_Dennis,pool.Maliq_Brown)),/would have/)
assert.match(holds(pair(pool.Kobe_Brown,fox)),/IND would have 16/)
const linked=structuredClone(pin)
linked.sides[0].out[0].linked=true
for(const failed of [true,'linked']){
  const fallback=evaluate(pool,linked,failed)
  assert.match(holds(fallback.active),/BOS needs a separate salary exception/)
  assert.match(holds(fallback.active),/SAS would have 13/)
}
assert.equal(holds(evaluate(pool,linked).active),'')

// Full snapshot replay. Run with node scripts/test-nba-finder.mjs --stress
if(process.argv.includes('--stress')){
  const counts={searches:0,packages:0,offers:0,swaps:0,signSensitive:0,thin:0}
  for(const p of all)for(const plan of ['Retool','Contend','Rebuild']){
    const safe=plan==='Contend'
    const run=searchOffers(pool,p.key,{thin:true,plan,safe,sendFirst:plan==='Retool'})
    counts.searches++
    counts.packages+=run.tested
    counts.offers+=run.offers.length
    assert.equal(new Set(run.offers.map(o=>o.team)).size,run.offers.length)
    for(const o of run.offers){
      assert.notEqual(o.team,p.team)
      assert.equal(o.reports[1].selected,'Met')
      assert.deepEqual(evaluate(pool,o.state).reports,o.reports)
      if(safe)assert.ok(o.reports.every(r=>Math.min(r.low,...r.baseSpan)>=-1e-9))
      if(o.alternative)assert.deepEqual(o.alternative.state.picks,o.state.picks)
      const reasons=packageHolds(pool,o.state)
      assert.equal(reasons.length,Number(o.refill))
      if(o.refill)assert.match(reasons[0],/13 standard contracts/)
    }
  }
  const eligible=all.filter(p=>!blocked(p))
  const accepts=(p,q)=>!former[p.key]?.includes(q.team)&&
    fits(p.team,contracts[p.key][0],contracts[q.key][0]*(kicker.has(q.key)?1.2:1),1,1)
  for(const [index,p] of eligible.entries())for(const q of eligible.slice(index+1)){
    if(p.team===q.team||!accepts(p,q)||!accepts(q,p))continue
    const forward=pair(p,q)
    assert.equal(holds(forward),'')
    const reports=evaluate(pool,forward).reports
    const reverse=evaluate(pool,pair(q,p)).reports
    for(const [i,r] of reports.entries()){
      assert.ok(Math.abs(r.delta-reverse[1-i].delta)<1e-9)
      for(const key of ['before','after']){
        assert.ok(r.rows.every(row=>row[key]>=0&&row[key]<=48))
        assert.ok(Math.abs(r.rows.reduce((n,row)=>n+row[key],0)-240)<1e-7)
      }
    }
    counts.swaps++
    if(Math.min(p.min,q.min)<100)counts.thin++
    if(reports.some(r=>Math.min(r.low,...r.baseSpan)<-1e-9&&Math.max(r.high,...r.baseSpan)>1e-9))counts.signSensitive++
  }
  assert.ok(counts.swaps&&counts.offers&&counts.packages)
  console.log(counts)
}
