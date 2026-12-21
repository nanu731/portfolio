import assert from 'node:assert/strict'
import {ledger,codes} from '../public/nba-draft-ledger.js'
import {market} from '../public/nba-market.js'
assert.equal(new Set(codes).size,30)
assert.deepEqual(Object.keys(ledger),['2027','2028','2029','2030','2031','2032','2033'])
let total=0,shared=0,forfeited=0,frozen=0
for(const year of Object.values(ledger)){
  for(const round of [1,2]){
    assert.deepEqual(Object.keys(year[round]),codes)
    for(const [origin,[to,terms,refs]] of Object.entries(year[round])){
      total++
      const clubs=to.split('/')
      assert.equal(clubs.length,new Set(clubs).size)
      assert.ok(to==='VOID'||clubs.every(t=>codes.includes(t)))
      assert.ok(origin===to||terms.trim())
      assert.ok(new Set(refs).size>=2)
      for(const i of refs)assert.equal(new URL(year.sources[i]).protocol,'https:')
      if(clubs.length>1)shared++
      if(to==='VOID')forfeited++
      if(/frozen/i.test(terms))frozen++
    }
  }
}
assert.equal(total,420)
assert.equal(forfeited,7)
assert.equal(frozen,4)
for(const {team,first} of market){
  if(!first)continue
  const [holder,terms]=ledger[first.year][1][codes[first.origin]]
  assert.equal(holder,codes[team])
  assert.doesNotMatch(terms,/frozen|forfeit|swap|unverified/i)
}
assert.match(ledger[2027][1].MIA[1],/1–14/)
assert.equal(ledger[2029][1].IND[0],'VOID')
assert.equal(ledger[2031][1].MIA[0],'MIL')
assert.equal(ledger[2031][1].MIL[0],'VOID')
assert.match(ledger[2029][1].MIN[1],/unverified/)
assert.match(ledger[2030][1].MIN[1],/2–3/)
assert.equal(ledger[2032][2].SAC[0],'LAC')
// Independently enumerate all slot orders of the linked 2032 second-round trades.
const pool=['MEM','PHI','UTA','NOP','PHX','HOU']
const destinations=pool.map(()=>new Set())
let cases=0
function check(order,remaining){
  if(remaining.length){
    for(const o of remaining)check([...order,o],remaining.filter(x=>x!==o))
    return
  }
  const sort=(a,b)=>order.indexOf(a)-order.indexOf(b)
  const [first,phi]=['MEM','PHI'].sort(sort)
  const [next,was]=[first,'UTA'].sort(sort)
  const [mem,other]=[next,'NOP'].sort(sort)
  const [chi,later]=['HOU','PHX'].sort(sort)
  const [phx,nop]=[later,other].sort(sort)
  const winners={MEM:mem,PHI:phi,WAS:was,CHI:chi,PHX:phx,NOP:nop}
  assert.equal(new Set(Object.values(winners)).size,6)
  for(const [club,pick] of Object.entries(winners))destinations[pool.indexOf(pick)].add(club)
  cases++
}
check([],pool)
assert.equal(cases,720)
pool.forEach((team,i)=>assert.deepEqual(destinations[i],new Set(ledger[2032][2][team][0].split('/'))))
console.log({total,shared,forfeited,frozen,cases})
import {draftOptions,pickKey} from '../public/nba-finder.js'
const rights=new Set(),swaps=new Set()
for(let a=0;a<30;a++)for(let b=0;b<30;b++){
  const list=draftOptions(a,b)
  assert.equal(new Set(list.map(pickKey)).size,list.length)
  for(const p of list){
    const d=ledger[p.year]
    const [holder,note]=d[p.kind==='Second'?2:1][codes[p.origin]]
    assert.equal(holder,codes[a])
    assert.doesNotMatch(note,/frozen|unverified/i)
    if(p.kind==='Swap'){
      assert.equal(p.origin,a)
      assert.equal(d[1][codes[b]][0],codes[b])
      assert.doesNotMatch(d[1][codes[b]][1],/frozen/i)
      swaps.add([a,b,p.year].join('-'))
    }else rights.add(pickKey(p))
    if(p.protect)assert.ok(p.origin===a&&p.fall==='Expire'&&p.protect<=10)
  }
}
console.log('Distinct pick terms',rights.size,'directed swap scenarios',swaps.size)
assert.equal(ledger[2029][2].HOU[0],'MEM')
