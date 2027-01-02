// Pass the generated public.json to replay every daily card offline.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,dailyBoard} from '../public/nba-daily.js'
import {resultCards} from '../public/nba-cards.js'
import {rosters} from '../public/nba-rosters.js'

const data=JSON.parse(readFileSync(process.argv[2]))
const {rows,pool}=decode(data)
const teams=rosters.map(r=>r.team)
for(const {state,reports,score} of rows){
  const html=resultCards(state,reports,pool,teams,[])
  assert.ok(html.includes(String(Number(score.toFixed(1)))+"/100"))
  assert.doesNotMatch(html,/NaN|undefined|On hold/)
}
let cache
Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>cache,setItem:(k,v)=>cache=v}})
globalThis.fetch=async()=>{throw Error('offline')}
assert.equal(await dailyBoard(),undefined)
globalThis.fetch=async()=>Response.json(data)
assert.equal((await dailyBoard()).day,data.day)
globalThis.fetch=async()=>Response.json({...data,byTeam:[]})
assert.equal((await dailyBoard()).cached,true)
globalThis.fetch=async()=>Response.json({...data,cutoff:'2026-12-13',day:'2026-12-21'})
assert.equal((await dailyBoard()).day,data.day)
console.log('Daily cards replayed',rows.length,'including team filters, offline, invalid and stale feed checks')
