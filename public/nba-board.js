import {market} from './nba-market.js'
import {codes} from './nba-draft-ledger.js'
import {side,evaluate} from './nba-negotiation.js'
import {assignment} from './nba-finder.js'
import {resultCards} from './nba-cards.js'
import board from './nba-ranked-trades.js'

export function unpack([score,left,right,picks],pool){
  const sides=[left,right].map(keys=>{
    const team=pool[keys[0]].team
    return {...side(team,market[team].plan),out:keys.map(key=>assignment(pool[key]))}
  })
  return {sides,picks:structuredClone(picks)}
}

export function mountBoard({pool,teams,select,open}){
  const $=id=>document.getElementById(id)
  const tab=document.createElement('button')
  tab.id='boardMode'
  tab.textContent='Leaderboard'
  tab.setAttribute('aria-pressed','false')
  $('assetMode').before(tab)
  const panel=document.createElement('div')
  panel.hidden=true
  panel.id='leagueBoard'
  $('main-content').prepend(panel)
  const options=[[-1,'All teams'],...teams.map((name,i)=>[i,name])]
  panel.innerHTML=`<div class="intro row"><h1>Trade leaderboard</h1><small>Dec 21, 2026 snapshot · Games through Dec 13</small></div>
    <div class="row filters">${select('boardTeam','Filter by team',options,-1)}
      ${select('boardGroup','Rank by',[['trades','Top trades'],['matchups','Best per matchup'],['singles','1 for 1']],'trades')}
      <details><summary>How trades rank</summary>
      <p>Both teams must meet their assumed goals. We rank by the lower unrounded score, then the higher one, then fewer assets. Each team filter ranks its full set of eligible deals.</p>
      <p>We screen two-team packages with at least 100 minutes per player and at most 24 minutes of workload difference. Either club can initiate. Rebuilding teams require a first, so they have no player-only swaps. Equivalent firsts count once. This is a snapshot of hypothetical trades, not actual offers or league approval.</p></details>
    </div><div class="league-layout"><div><div class="row rank-head"><b>Each team sends</b><b>Mutual fit</b></div>
      <div id="rankings"></div></div><div id="rankDetail" aria-live="polite" aria-atomic="true"></div></div>
    <p id="coverage"></p>`
  let rows,current
  function choose(n){
    current=rows[n].state
    for(const button of $('rankings').children)button.setAttribute('aria-pressed',String(+button.dataset.index===n))
    const {reports}=evaluate(pool,current)
    $('rankDetail').innerHTML=`<h2>#${n+1} · ${current.sides.map(s=>codes[s.team]).join(' ⇄ ')}</h2>
      ${resultCards(current,reports,pool,teams)}
      <button class="primary" id="openRank">Open in Build Trade →</button>`
    $('openRank').onclick=()=>open(structuredClone(current))
  }
  function render(){
    const team=+$('boardTeam').value
    const table=team===-1?board.all:board.byTeam[team]
    rows=table[$('boardGroup').value].map(id=>{
      const row=board.rows[id]
      return {score:row[0],state:unpack(row,pool)}
    })
    $('rankings').replaceChildren()
    for(const [n,{state,score}] of rows.entries()){
      const button=document.createElement('button')
      button.dataset.index=n
      const summary=document.createElement('span')
      for(const [i,s] of state.sides.entries()){
        const line=document.createElement('span')
        line.textContent=codes[s.team]+' · '+s.out.map(m=>pool[m.key].name).join(', ')+(state.picks.some(p=>p.from===i)?' + first':'')
        summary.append(line)
      }
      const number=document.createElement('b')
      number.textContent=score.toFixed(1)
      button.append(String(n+1),summary,number)
      button.onclick=()=>choose(n)
      $('rankings').append(button)
    }
    $('rankings').scrollTop=0
    if(rows.length)choose(0)
    else $('rankDetail').textContent='No trades here meet both goals. Try Top trades or choose another team.'
    $('coverage').textContent=table.checked.toLocaleString('en-US')+' eligible packages across '+table.pairs+' team pairings · '+table.qualifying.toLocaleString('en-US')+' met both goals.'
  }
  panel.onchange=render
  tab.onclick=()=>{
    for(const id of ['pairBoard','builder','builderActions','assets','finder'])$(id).hidden=true
    for(const button of tab.parentElement.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button===tab))
    panel.hidden=false
    if(!rows)render()
    history.replaceState(history.state,'','#leaderboard')
  }
  for(const id of ['pairMode','buildMode','assetMode','findMode'])$(id).addEventListener('click',()=>{
    panel.hidden=true
    tab.setAttribute('aria-pressed','false')
  })
  if(location.hash==='#leaderboard')tab.click()
}
