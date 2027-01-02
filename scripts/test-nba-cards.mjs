import assert from 'node:assert/strict'
import {rosters} from '../public/nba-rosters.js'
import {players} from '../public/nba-forecast.js'
import {ages} from '../public/nba-ages.js'
import {tradeRosters,market} from '../public/nba-market.js'
import {codes} from '../public/nba-draft-ledger.js'
import {catalog,evaluate,side} from '../public/nba-negotiation.js'
import {finderPool,packageHolds,searchOffers,assignment} from '../public/nba-finder.js'
import {grade} from '../public/nba-grades.js'
import {resultCards,jersey} from '../public/nba-cards.js'
import {unpack} from '../public/nba-board.js'
import board from '../public/nba-ranked-trades.js'

const pool=finderPool(catalog({rosters:tradeRosters(rosters),players,ages}))
const teams=rosters.map(t=>t.team)
function render(st){
  const {reports}=evaluate(pool,st)
  return resultCards(st,reports,pool,teams)
}
assert.equal(board.byTeam.length,30)
assert.equal(board.all.pairs,435)
assert.equal(board.all.checked,1115091)
assert.equal(board.all.qualifying,13016)
let count=0
for(const [n,table] of [board.all,...board.byTeam].entries()){
  for(const group of ['trades','matchups','singles']){
    let previous=Infinity
    const pairs=new Set()
    for(const id of table[group]){
      const row=board.rows[id],state=unpack(row,pool)
      const pair=state.sides.map(s=>s.team)
      if(n)assert.ok(pair.includes(n-1))
      if(group==='matchups')assert.ok(!pairs.has(pair.join()))
      pairs.add(pair.join())
      if(group==='singles')assert.equal(state.sides.flatMap(s=>s.out).length+state.picks.length,2)
      assert.deepEqual(packageHolds(pool,state),[])
      const {reports}=evaluate(pool,state)
      assert.ok(reports.every(r=>r.selected==='Met'))
      const low=Math.min(...reports.map(r=>grade(r).raw))
      assert.equal(row[0],+low.toFixed(1))
      assert.ok(low<=previous)
      previous=low
      const html=render(state)
      assert.doesNotMatch(html,/undefined|NaN|On hold/)
      const cards=html.split('<div class="team-card">').slice(1)
      assert.equal(cards.length,2)
      for(const [i,card] of cards.entries()){
        assert.ok(card.includes(teams[pair[i]]))
        for(const m of state.sides[1-i].out)assert.ok(card.includes(jersey(pool[m.key])))
      }
      for(const s of state.sides)s.out.length=0
      assert.ok(unpack(row,pool).sides.every(s=>s.out.length))
      count++
    }
  }
}
const swap={picks:[],sides:[pool.Jayson_Tatum,pool["De'Aaron_Fox"]].map(p=>({...side(p.team,market[p.team].plan),out:[assignment(p)]}))}
const html=render(swap)
assert.match(html,/Edge to SAS/)
assert.match(html,/--field:#007A33;[^]*?fill="#000000"[^]*?De'Aaron Fox[^]*?--field:#C4CED4;[^]*?fill="#007A33"[^]*?Jayson Tatum/)
const held=searchOffers(pool,'Jayson_Tatum',{plan:'Contend'}).offers.find(o=>codes[o.team]==='SAS').state
held.sides[0].margin=1
assert.match(render(held),/13 standard contracts[^]*?Goal grade —[^]*?BOS · Custom/)
assert.doesNotMatch(render(held),/class="balance /)
const first=unpack(board.rows[board.all.trades[0]],pool)
first.sides[0].signing=true
assert.match(render(first),/across the tested rotations/)
const conflict={conflict:true,terms:['Net firsts','Control'].map(name=>({name,goal:1,value:0,status:'Missed',selected:'Missed'}))}
assert.equal(grade(conflict,true).band,'F')
for(const goal of [-10,0,10]){
 const result=grade({terms:[{name:'Young minutes',goal,value:0,status:'Met',selected:'Met'}]},true)
 assert.ok(Number.isFinite(result.score))
}
console.log('Card replay passed',count,'ranked placements and all team filters')
