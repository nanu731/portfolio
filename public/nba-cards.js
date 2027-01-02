import {codes} from './nba-draft-ledger.js'
import {pickLabel,packageHolds} from './nba-finder.js'
import {goals} from './nba-negotiation.js'
import {grade} from './nba-grades.js'

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const code=s=>codes[s.team]

// Icon-inspired fabric, team trim, optional alternate destination field.
// Uniform references: https://lockervision.nba.com/ and https://teamcolorcodes.com/nba-team-color-codes/
const teamColors={
  ATL:['#E03A3E','#FDB927'], BOS:['#007A33','#FFFFFF'],
  BKN:['#000000','#FFFFFF'], CHA:['#00788C','#1D1160'],
  CHI:['#CE1141','#000000'], CLE:['#860038','#BC945C'],
  DAL:['#00538C','#B8C4CA'], DEN:['#0E2240','#FEC524'],
  DET:['#1D42BA','#C8102E'], GSW:['#1D428A','#FFC72C'],
  HOU:['#CE1141','#C4CED4'], IND:['#002D62','#FDBB30'],
  LAC:['#0A2240','#C8102E'], LAL:['#FDB927','#552583','#552583'],
  MEM:['#12173F','#5D76A9'], MIA:['#000000','#98002E','#98002E'],
  MIL:['#00471B','#EEE1C6'], MIN:['#0C2340','#78BE20'],
  NOP:['#0C2340','#85714D'], NYK:['#006BB6','#F58426'],
  OKC:['#007AC1','#EF3B24'], ORL:['#0077C0','#C4CED4'],
  PHI:['#006BB6','#ED174C'], PHX:['#1D1160','#E56020'],
  POR:['#000000','#E03A3E'], SAC:['#000000','#5A2D81','#5A2D81'],
  SAS:['#000000','#C4CED4','#C4CED4'], TOR:['#CE1141','#A1A1A4'],
  UTA:['#4E008E','#FFFFFF'], WAS:['#E31837','#002B5C']
}
// Prefer white lettering where it clears 4.5:1. Keep true fabric colors intact.
function inkFor(color){
  const [r,g,b]=color.slice(1).match(/../g).map(hex=>{
    const c=parseInt(hex,16)/255
    return c<=.04045?c/12.92:((c+.055)/1.055)**2.4
  })
  return 1.05/(.2126*r+.7152*g+.0722*b+.05)>=4.5?'#FFFFFF':'#000000'
}
export function jersey(p){
  const origin=codes[p.team],[fabric,trim]=teamColors[origin]
  const initials=p.name.split(' ').slice(0,2).map(n=>n[0]).join('')
  const lettering=inkFor(fabric)
  return `<svg class="jersey" aria-hidden="true" viewBox="-2 -5 104 117">
  <path d="M18 6 35 1Q50 22 65 1L82 6Q78 31 96 39L93 106H7L4 39Q22 31 18 6Z" fill="${fabric}" stroke="var(--outline,${fabric})" stroke-linejoin="round" paint-order="stroke" stroke-width="8"/>
  <g fill="none" stroke="${trim}" stroke-width="4"><path d="M21 6Q26 30 5 42M79 6Q74 30 95 42M33 2Q50 28 67 2M7 100H93"/><path stroke="${lettering}" stroke-width="1.6" d="M26 6Q31 34 5 48M74 6Q69 34 95 48M29 3Q50 39 71 3M7 94H93"/></g>
  <g text-anchor="middle" fill="${lettering}"><text x="50" y="45" font-family="var(--mono)" font-weight="600" font-size="15" letter-spacing="2">${origin}</text>
  <text x="50" y="80" font-family="var(--display)" font-weight="800" font-size="33">${esc(initials)}</text></g></svg>`
}
// A square-root scale makes close calls visible without clipping large gaps.
function balance(ds){
  if(ds.length!==2||ds.some(d=>!Number.isFinite(d.raw)))return null
  const diff=ds[1].raw-ds[0].raw,gap=Math.abs(diff)
  if(gap<1e-9)return {travel:0,text:'Even fit'}
  const travel=Math.sign(diff)*44*Math.sqrt(gap/100)
  if(ds[0].score===ds[1].score)return {travel,text:'Near tie'}
  const text=(gap<1?'Slight edge to ':'Edge to ')+code(ds[diff>0?1:0].s)
  return {travel,text}
}
function balanceBar(ds,{travel,text}){
  const sideLabel=d=>`<span>${code(d.s)} <b>${d.score}<span class="out-of">/100</span></b></span>`
  return `<div class="balance ${travel<0?'left':travel>0?'right':'level'}" style="--travel:${travel}%;--reach:${Math.abs(travel)}%">
    <div class="balance-caption">${sideLabel(ds[0])}<strong>${text}</strong>${sideLabel(ds[1])}</div>
    <div class="rail" aria-hidden="true">
      <div class="marks">${'<i></i>'.repeat(21)}</div><div class="gain"></div>
      <div class="position"><div class="ball"></div></div>
    </div></div>`
}
function badge(d){
  const suffix=d.letter.slice(1)
  return `<b class="letter g${d.band}" aria-label="Goal grade ${d.letter}"><span>${d.letter[0]}${suffix?'<sup>'+suffix+'</sup>':''}</span></b>`
}
function arrival(players,s,from,picks){
  const [base,accent,field=base]=teamColors[code(s)]
  const names=players.map(p=>p.name).join(' + ')
  return `<div class="cardArt" style="--field:${field};--stripe:${accent};--caption:${inkFor(field)};--base:${base}">
    ${players.length?`<div class="uniforms">${players.map(jersey).join('')}</div>`:''}
    <div class="arrivals"><small>${code(from)} <span aria-hidden="true">→</span><span class="sr">to</span> ${code(s)}</small>
    <strong>${esc(names||picks||'No return')}</strong>${picks&&names?`<span class="rights">+ ${esc(picks)}</span>`:''}</div></div>`
}

export function resultCards(st,reports,pool,teams,holds=packageHolds(pool,st)){
  if(st.sides.some((s,i)=>!s.out.length&&!st.picks.some(p=>p.from===i))||st.sides.every(s=>!s.out.length))
    return '<p class="notice">Add a return on both sides and at least one player for grades.</p>'
  const linked=st.prerequisite||st.sides.some(side=>side.signing||side.out.some(m=>m.linked))||st.picks.some(p=>p.linked)
  const ds=st.sides.map((s,i)=>{
    const r=reports[i]
    const custom=s.plan==='Explore'||s.signing||s.maxLoss!=null||
      Object.entries(goals[s.plan]).some(([k,v])=>s[k]!==v)
    if(holds.length)return {s,i,r,custom,letter:'—',band:'',score:null,raw:null,label:'On hold',why:'Check the package before comparing goal fit.'}
    return {s,i,r,custom,...grade(r,custom||linked)}
  })
  const tilt=balance(ds)
  const cards=ds.map(d=>{
    const from=st.sides[1-d.i],players=from.out.map(m=>pool[m.key])
    const picks=st.picks.filter(p=>p.from===1-d.i).map(pickLabel).join(' + ')
    const delta=d.r.delta
    const label=delta===0?'0':(delta<0?'−':'+')+(Math.abs(delta)<.005?'&lt;0.01':Number(Math.abs(delta).toFixed(2)))
    return `<div class="team-card">${arrival(players,d.s,from,picks)}
      <div class="verdict">${badge(d)}
        <span class="goal">${code(d.s)} · ${d.custom?'Custom':d.s.plan}</span>
        <h3>${esc(teams[d.s.team])}</h3>
        <p><b>${d.label}</b> · ${esc(d.why)}</p>
        <span class="margin">${label} pts/game · ${d.score===null?'Ungraded':d.score+'/100'}</span>
      </div></div>`
  }).join('')
  return `<div class="trade-result">${holds.length?`<p class="notice">${esc(holds.join(' '))}</p>`:''}${tilt?balanceBar(ds,tilt):''}<div class="team-cards">${cards}</div>
    <details class="grade-guide"><summary>How grades work</summary>
    <p>Grades assume all linked moves go through and measure each team’s goal fit. A meets all targets across the tested settings. B meets them in this lineup. C misses here but could pass. D misses a requirement throughout or has conflicting goals. F misses several throughout.</p>
    <p>Distance from each target sets the score within its band. Plus and minus refine the grade. The ball leans toward the higher unrounded score. A near tie means both display the same score. Margin changes compare scoring with keeping the roster. Picks count toward goals, not as a market valuation.</p>
    </details></div>`
}
