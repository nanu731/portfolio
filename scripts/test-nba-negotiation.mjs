import {rosters} from '../public/nba-rosters.js'
import {players} from '../public/nba-forecast.js'
import {ages} from '../public/nba-ages.js'
import {catalog,move,side,sample,evaluate} from '../public/nba-negotiation.js'
const data={rosters,players,ages}
import {draft} from '../public/nba-negotiation.js'
import {evaluateTrade,projection} from '../public/nba-trade-impact.js'
import assert from 'node:assert/strict'
assert.equal(new Set(rosters.flatMap(t=>t.players.map(p=>p[3]))).size,526)
assert.ok(rosters.every(t=>t.players.every(p=>Number.isInteger(ages[p[3]]) && players[p[3]])))
const pool=catalog(data), people=Object.values(pool)
const test=(s,fail)=>evaluate(pool,s,fail)
const start=sample(pool), [a,b]=start.sides
const first={kind:'First',secondA:2028,secondB:2029,from:1,origin:b.team,year:2027,protect:0,slot:10,fall:'Expire'}
const picks=(...p)=>draft(start.sides,p)
const r=test(start).reports
assert.equal(people.length,526)
assert.equal(people.filter(p=>p.net===null).length,13)
assert.deepEqual(r.map(x=>x.delta.toFixed(2)),['-2.33','2.32'])
assert.deepEqual(r.map(x=>x.status),['Missed','Met'])
assert.equal(r[0].youth,32)
assert.equal(r[0].terms.at(-1).status,'Unknown')
assert.equal(r[0].ages[2][1].mean.toFixed(4),(4+r[0].ages[0][1].mean).toFixed(4))
const s=structuredClone(start)
s.picks.push({...first,linked:true})
s.sides[1].out[0].years=2
assert.equal(test(s).reports[0].status,'Met')
assert.equal(test(s,true).reports[0].status,'Missed')
s.sides[1].out[0].years=1
assert.equal(test(s).reports[0].terms.at(-1).short,1)
s.sides[1].out[0].available=25
assert.equal(test(s).reports[0].rows[1].after,8)
assert.equal(test(s).reports[1].rows[0].before,8)
s.sides[1].out[0].available=101
assert.match(test(s).reason,/minutes/)
for(const p of people.filter(p=>p.net===null)){
  const one=side(p.team)
  one.out.push(move(p))
  assert.match(test({sides:[one,p.team===a.team?b:a],picks:[]}).reason,/forecast/)
}
for(const protect of [3,5,20]){
  const prot={...first,protect,slot:protect,fall:'Seconds'}
  const no=picks(prot).rights[0]
  assert.deepEqual([no.min,no.now,no.max,no.seconds],[0,0,1,2])
  assert.equal(picks({...prot,slot:protect+1}).rights[0].now,1)
  const roll={...prot,fall:'Roll'}
  const one=picks(roll).rights[0]
  assert.deepEqual([one.min,one.max,one.now],[1,1,1])
  assert.throws(()=>picks(roll,{...first,year:2028}),/Overlapping/)
  assert.throws(()=>picks({...roll,year:2033}),/2033/)
}
const swap={...first,kind:'Swap',other:15}
assert.equal(picks(swap).rights[0].up,5)
assert.equal(picks({...swap,other:2}).rights[0].up,0)
assert.equal(picks(swap).rights[0].now,0)
assert.throws(()=>picks({...swap,other:10}),/same slot/)
assert.throws(()=>picks(swap,{...first,origin:a.team}),/Overlapping/)
assert.throws(()=>picks({...first,protect:14}),/protection/)
assert.ok(picks(first,{...first,year:2028}).warnings.some(w=>w.includes('Stepien')))
const big=[first,{...first,year:2029},{...first,year:2031},{...first,year:2033},
  {...first,year:2029,origin:11,slot:9},{...swap,year:2028},{...swap,year:2030}]
assert.equal(picks(...big).rights[0].now,5)
assert.equal(picks(...big).rights[0].swaps,2)
assert.throws(()=>picks({...swap,other:undefined}),/slot/)
assert.throws(()=>picks({...first,slot:undefined}),/slot/)
assert.equal(picks(swap).rights[1].up,-5)
assert.equal(picks({...first,protect:10,fall:'Seconds'}).rights[1].seconds,-2)
const second={...first,kind:'Second'}
assert.deepEqual(picks(second,first).rights.map(x=>x.seconds),[1,-1])
assert.throws(()=>picks(second,second),/unique/)
const conditions=structuredClone(start)
conditions.sides[1].maxLoss=4
conditions.sides[1].signing=true
conditions.picks=[swap,{...first,year:2029,slot:10,protect:10,fall:'Expire'}]
let offer=test(conditions)
assert.equal(offer.reports[1].selected,'Missed')
assert.equal(offer.reports[0].terms[1].selected,'Missed')
assert.equal(offer.reports[0].terms[1].status,'Conditional')
conditions.picks[1].slot=11
conditions.sides[1].maxLoss=5
assert.equal(test(conditions).reports[0].terms[1].selected,'Met')
assert.equal(test(conditions).reports[1].selected,'Met')
assert.equal(test(conditions,true).reports[1].status,'Missed')
assert.equal(test(conditions).reports[1].status,'Conditional')
assert.equal(test(conditions,'linked').reports[1].selected,'Met')
assert.equal(test(conditions,'signing1').reports[1].selected,'Missed')
assert.throws(()=>picks({...first,protect:3,fall:'Seconds'},{...second,year:2028}),/second/)
assert.equal(picks({...first,protect:1},{...first,protect:1,origin:4,slot:1}).rights[1].max,-1)
conditions.prerequisite=true
assert.match(test(conditions,true).reason,/blocked/)
const onePlayer=(name,min)=>{
  const p=people.find(p=>p.name===name)
  if(!p)return null
  return {...side(p.team),out:[{...move(p),keep:min,get:min}]}
}
const chi=onePlayer('Nic Claxton',24)
const rw=[onePlayer('Naz Reid',24),onePlayer('Jaylen Wells',24)]
const conflict=test({sides:[{...chi,youth:24,margin:2.4},side(1)],picks:[]}).reports[0]
assert.ok(conflict.conflict&&conflict.status==='Missed')
assert.equal(conflict.joint.toFixed(2),'1.76')
rw.forEach(t=>t.margin=0)
assert.ok(test({sides:rw,picks:[]}).reports.every(t=>t.terms[0].flips&&t.status==='Conditional'))
const lk=onePlayer('Luke Kennard',24)
const alt=test({sides:[{...lk,cap:27,youth:6,margin:1.4},side(lk.team===1?0:1)],picks:[]}).reports[0]
assert.equal(alt.status,'Conditional')
let count=0
for(let i=0;i<30;i++){
  const pair=[side(i),side((i+1)%30)]
  const teams=pair.map(t=>people.filter(p=>p.team===t.team&&p.min))
  for(const [x,y] of [[1,1],[3,1],[3,2],[4,2],[5,1],[0,1],[2,0]]){
    pair.forEach((t,j)=>t.out=teams[j].slice(0,j?y:x).map(p=>({...move(p),keep:18,get:18})))
    const out=test({sides:pair,picks:[]})
    assert.ok(out.reports,out.reason)
    for(const t of out.reports){
      assert.ok(t.low<=t.delta+1e-9&&t.high>=t.delta-1e-9)
      assert.ok(t.youngLow<=t.youth+1e-9&&t.youngHigh>=t.youth-1e-9)
      for(const f of ['before','after']){
        assert.ok(Math.abs(t.rows.reduce((v,row)=>v+row[f],0)-240)<1e-7)
        assert.ok(t.rows.every(row=>row[f]>=0&&row[f]<=48))
      }
      count++
    }
  }
}
console.log(count,'team rotations, 526 dated profiles, 13 exclusions, branch boundaries, swap direction, conflicts, dependency, control & availability passed')

// Compare one deterministic pair for every ordered matchup with the original release.
let n=0,missing=0,worst=0
for(let i=0;i<30;i++){
  const a=data.rosters[i]
  for(let j=0;j<30;j++){
    if(i===j)continue
    const b=data.rosters[j],p=a.players[j%a.players.length],q=b.players[i%b.players.length]
    const one=move(pool[p[3]]),two=move(pool[q[3]])
    const offer={sides:[{...side(i),out:[one]},{...side(j),out:[two]}],picks:[]}
    const baseline=evaluateTrade([a,b],[[p],[q]],[[one.keep,two.get],[two.keep,one.get]],['',''],projection)
    const result=test(offer)
    assert.equal(!!result.reason,!!baseline.reason)
    if(result.reason){missing++;continue}
    for(let t=0;t<=1;t++){
      for(const field of ['delta','low','high']){
        const gap=Math.abs(result.reports[t][field]-baseline.sides[t][field])
        worst=Math.max(gap,worst)
        assert.ok(gap<1e-8)
      }
      n++
    }
  }
}
console.log({teams:n,withheldPairs:missing,worst})
assert.equal(n,1660)
assert.equal(missing,40)

// Builder validity and score eligibility must agree before a pin can be saved.
for(const [key,value,valid] of [['available',50.5,50],['margin',.05,.1],['youth',10.25,10.5]]){
  const state=structuredClone(start)
  const field=key==='available'?state.sides[0].out[0]:state.sides[0]
  field[key]=value
  assert.ok(test(state).reason,key)
  field[key]=valid
  assert.ok(test(state).reports,key)
}
