import {market} from './nba-market.js'
import {side} from './nba-negotiation.js'
import {grade} from './nba-grades.js'

const url='https://gist.githubusercontent.com/nanu731/7fef0910dbc6ca5cc0961245be6b9f34/raw/public.json'
const key='trade-lab-ranking-v1'
const team=t=>Number.isInteger(t)&&t>=0&&t<30
function check(ok){
  if(!ok)throw Error('Incomplete daily leaderboard')
}

export function decode(data){
  const {schema,day,cutoff,all,byTeam,rows}=data
  check(schema===1&&[day,cutoff].every(d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))))
  check(day>=cutoff&&cutoff>='2026-12-13'&&byTeam.length===30&&all.trades.length)
  const pool=Object.create(null)
  const trades=rows.map(([score,clubs,rights,reports])=>{
    check(clubs.length===2&&clubs[0][0]!==clubs[1][0]&&reports.length===2&&rights.length<=1)
    const sides=clubs.map(([t,players])=>{
      check(team(t)&&players.length)
      const s=side(t,market[t].plan)
      s.out=players.map(([key,name])=>{
        check(typeof key==='string'&&typeof name==='string'&&name.trim()&&(!pool[key]||pool[key].team===t))
        pool[key]={name,team:t,key}
        return {key}
      })
      return s
    })
    const picks=rights.map(([origin,year,from])=>{
      check(team(origin)&&Number.isInteger(year)&&[0,1].includes(from))
      return {origin,year,from,kind:'First',slot:15,other:20,protect:0,fall:'Expire',secondA:year,secondB:Math.min(2033,year+1)}
    })
    const scores=reports.map(r=>{
      check([r.delta,r.low,r.high,r.youth].every(Number.isFinite))
      return grade(r).raw
    })
    check(Number.isFinite(score)&&score>=80&&Math.abs(Math.min(...scores)-score)<1e-7)
    return {score,state:{sides,picks},reports}
  })
  for(const [i,table] of [all,...byTeam].entries()){
    check(table.pairs===(i?29:435)&&Number.isInteger(table.checked)&&Number.isInteger(table.qualifying)&&table.checked>=table.qualifying)
    for(const list of [table.trades,table.matchups,table.singles]){
      check(Array.isArray(list)&&list.length<=10)
      for(const id of list)check(Number.isInteger(id)&&trades[id]&&(!i||trades[id].state.sides.some(s=>s.team===i-1)))
    }
  }
  return {day,cutoff,all,byTeam,pool,rows:trades}
}

export async function dailyBoard(){
  let cached
  try{cached=decode(JSON.parse(localStorage.getItem(key)))}catch{}
  try{
    const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
    check(res.ok)
    const data=await res.json(),fresh=decode(data)
    check(!cached||fresh.day>=cached.day&&fresh.cutoff>=cached.cutoff)
    try{localStorage.setItem(key,JSON.stringify(data))}catch{}
    return fresh
  }catch{
    if(cached)return {...cached,cached:true}
  }
}
