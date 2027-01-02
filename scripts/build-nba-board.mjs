// Run node scripts/build-nba-board.mjs after changing inputs, eligibility or grades.
import {writeFileSync} from 'node:fs'
import * as finder from '../public/nba-finder.js'
import * as marketData from '../public/nba-market.js'
import {catalog,evaluate,side} from '../public/nba-negotiation.js'
import {rosters} from '../public/nba-rosters.js'
import {players} from '../public/nba-forecast.js'
import {ages} from '../public/nba-ages.js'
import {grade} from '../public/nba-grades.js'

// Rank the weaker side first. A better outcome for one club cannot offset
// a worse minimum. Compare the unrounded scores before preferring simpler deals.
export function rankTrades(a,b){
  return b.low-a.low||b.high-a.high||a.size-b.size
}

function topTen(list,row){
  list.push(row)
  list.sort(rankTrades)
  if(list.length>10)list.pop()
}

// Enumerate subsets once per club. All moved players are standard contracts.
// Four peers each start at 24 minutes, leaving 144 for outgoing workloads.
function scanLeague(engine){
  const {pool,market,contracts,blocked,former,slots,depth,positions,lead,side,assignment,
    sumPay,stress,fits,draftOptions,packageHolds,evaluate}=engine
  const roster=Object.values(pool)
  function groupsFor({team,plan}){
    const home=roster.filter(p=>p.team===team)
    const players=home.filter(p=>p.min>=100&&!blocked(p))
    const groups=[]
    const counts=positions.map(pos=>depth(home,pos))
    const rotation=home.filter(p=>!p.unavailable&&p.min&&p.net!==null).sort((x,y)=>y.min-x.min||x.id-y.id)
    const goals=side(team,plan)
    function extend(group,start,minutes){
      for(let i=start;i<players.length;i++){
        const p=players[i],total=minutes+p.mpg
        if(total>144)continue
        const list=group.concat(p),n=list.length
        if(n>1&&list.some(q=>blocked(q,n)))continue
        const give=positions.map(pos=>depth(list,pos))
        const peers=rotation.filter(q=>!list.includes(q)).slice(0,4)
        groups.push({list,n,minutes:total,pay:sumPay(list),cost:sumPay(list)+stress(list),
          net:list.reduce((n,q)=>n+q.mpg*q.net,0),youngTime:list.reduce((n,q)=>n+(q.age<=goals.cap?q.mpg:0),0),
          peerNet:peers.reduce((n,q)=>n+q.net/4,0),peerYouth:peers.filter(q=>q.age<=goals.cap).length/4,
          barred:new Set(list.flatMap(q=>former[q.key]||[])),
          give,need:counts.map((count,j)=>count>0&&give[j]===count),
          core:list.some(q=>q.mpg>=28&&(q.age<=23||q.net>=3.5)),
          young:list.some(q=>q.age<=25&&q.mpg>=28),
          prime:list.some(q=>lead(q)&&q.net>=3.5&&q.age<=30),
          primeReturn:list.some(q=>q.mpg>=26&&q.age<=30&&contracts[q.key][1]>=2),
          starter:list.some(q=>q.age<=26&&q.mpg>=24&&contracts[q.key][1]>=2),
          leads:list.filter(lead),years:Math.min(...list.map(q=>contracts[q.key][1])),
          established:list.some(q=>q.mpg>=24&&q.min>=200&&contracts[q.key][1]>=2)})
        if(!blocked(p,2))extend(list,i+1,total)
      }
    }
    extend([],0,0)
    return {team,plan,groups,goals,count:slots(team,home)}
  }
  // With no priority override the four peers split displaced minutes equally.
  // Reject only clear misses here. The full evaluator decides borderline cases,
  // other rotations, grade bands and every score on the board.
  function possible({margin,youth},a,b){
    const shift=a.minutes-b.minutes
    return (margin===null||(b.net-a.net+shift*a.peerNet)/48>=margin-1e-7)&&
      (youth===null||b.youngTime-a.youngTime+shift*a.peerYouth>=youth-1e-7)
  }
  // A club can initiate an offer with its own core. Never presume that the
  // partner volunteers theirs. A single qualifying direction is sufficient.
  function canInitiate(a,b){
    return !b.core&&(!b.leads.length||a.leads.length)&&(!a.young||b.starter)&&(!a.prime||b.primeReturn)&&
      a.leads.every(p=>b.list.some(q=>q.mpg>=26&&q.min>=200&&
        (contracts[q.key][0]>=.75*contracts[p.key][0]||q.age<=25)))
  }
  const clubs=market.map(groupsFor)
  const standings=()=>({pairs:0,checked:0,qualifying:0,trades:[],matchups:[],singles:[]})
  const league=standings(),byTeam=clubs.map(standings)
  for(const [i,A] of clubs.entries())for(const B of clubs.slice(i+1)){
    const boards=[league,byTeam[A.team],byTeam[B.team]]
    for(const table of boards)table.pairs++
    const rebuildA=A.plan==='Rebuild',rebuildB=B.plan==='Rebuild'
    if(rebuildA&&rebuildB)continue // Both cannot gain a net first.
    // Only Rebuild scores draft rights. Every clear, unprotected first gives
    // the same credit. Collapse equivalent picks and omit unnecessary assets.
    const from=rebuildA?1:0
    const picks=rebuildA||rebuildB?draftOptions(from?B.team:A.team,from?A.team:B.team,from)
      .filter(p=>p.kind==='First'&&!p.protect).slice(0,1):[]
    if((rebuildA||rebuildB)&&!picks.length)continue
    const incoming=B.groups.filter(b=>!b.barred.has(A.team)&&(!rebuildA||b.years>=2)&&(!rebuildB||b.established))
    // Rotation and roster checks use only these two teams. Preserve roster order.
    const pairPool=Object.fromEntries(roster.filter(p=>p.team===A.team||p.team===B.team).map(p=>[p.key,p]))
    let best
    for(const a of A.groups){
      if(a.barred.has(B.team)||(rebuildB&&a.years<2)||(rebuildA&&!a.established))continue
      for(const b of incoming){
        const diff=b.n-a.n
        if(A.count+diff>15||A.count+diff<14||B.count-diff>15||B.count-diff<14)continue
        if(Math.abs(a.minutes-b.minutes)>24)continue
        if(!fits(A.team,a.pay,b.cost,a.n,b.n)||!fits(B.team,b.pay,a.cost,b.n,a.n))continue
        if(!canInitiate(a,b)&&!canInitiate(b,a))continue
        if(a.need.some((missing,j)=>missing&&!b.give[j]||b.need[j]&&!a.give[j]))continue
        for(const table of boards)table.checked++
        if(!possible(A.goals,a,b)||!possible(B.goals,b,a))continue
        const state={sides:[{...A.goals,out:a.list.map(assignment)},
          {...B.goals,out:b.list.map(assignment)}],picks}
        const {reports}=evaluate(pairPool,state)
        if(!reports||reports.some(r=>r.selected!=='Met'))continue
        if(picks.length&&(reports[from].low<1||reports[from].base<=0))continue
        if(packageHolds(pool,state).length)continue
        const scores=reports.map(r=>grade(r).raw)
        if(!scores.every(Number.isFinite))continue
        const row={low:Math.min(...scores),high:Math.max(...scores),size:a.n+b.n+picks.length,state}
        for(const table of boards){
          table.qualifying++
          topTen(table.trades,row)
          if(row.size===2)topTen(table.singles,row)
        }
        if(!best||rankTrades(row,best)<0)best=row
      }
    }
    if(best)for(const table of boards)topTen(table.matchups,best)
  }
  return {...league,byTeam}
}

const pool=finder.finderPool(catalog({rosters:marketData.tradeRosters(rosters),players,ages}))
const league=scanLeague({...finder,...marketData,pool,evaluate,side})
// Store only player keys and draft terms. The browser rebuilds and scores the
// selected offer with the same functions as Build Trade.
const rows=[],known=new Map()
function pack({state,low}){
  const names=state.sides.map(s=>s.out.map(m=>m.key))
  const id=JSON.stringify(names)
  if(!known.has(id)){
    known.set(id,rows.length)
    rows.push([+low.toFixed(1),...names,state.picks])
  }
  return known.get(id)
}
const {byTeam,...all}=league
for(const table of [all,...byTeam]){
  for(const view of ['trades','matchups','singles'])table[view]=table[view].map(pack)
}
const output='// Generated by scripts/build-nba-board.mjs\nexport default '+JSON.stringify({all,byTeam,rows})+'\n'
const dest=new URL('../public/nba-ranked-trades.js',import.meta.url)
if(process.argv.includes('--check')){
  const {readFileSync}=await import('node:fs')
  if(readFileSync(dest,'utf8')!==output)throw Error('Rebuild the leaderboard')
}else writeFileSync(dest,output)
console.log(all.checked,'eligible packages,',all.qualifying,'mutual fits,',rows.length,'distinct ranked offers')
