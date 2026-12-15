import { history2025 } from './nba-par-2025.js';
import { players } from './nba-forecast.js';
import { exchange } from './nba-trade-lab.js';

export function rating(player){
  const row=history2025[player[3]];
  if(!Array.isArray(row))return null;
  const [id,poss,net,se,team]=row;
  if(!Number.isInteger(id)||!Number.isInteger(poss)||poss<250||
      !Number.isFinite(net)||!Number.isFinite(se)||se<=0)return null;
  return {id,poss,net,se,team};
}
export function projection(player){
  const record=players[player[3]];
  if(!Array.isArray(record))return null;
  const [id,games,minutes,lastGames,lastMinutes,prior,role,update,olderMinutes,poss,par]=record;
  if(!Number.isInteger(id)||!games&&!lastGames&&!olderMinutes||
      ![prior,role,update].every(Number.isFinite))return null;
  const mpg=games?minutes/games:lastGames?lastMinutes/lastGames:null;
  return {id,games,minutes,lastGames,lastMinutes,mpg,prior,role,update,poss,par,net:prior+role+update};
}

// Only players with current minutes absorb the difference on a projected roster.
export function rotationGroup(stay,metric){
  const volume=p=>metric===projection?metric(p)?.minutes:metric(p)?.poss;
  return stay.filter(volume).sort((a,b)=>volume(b)-volume(a)||metric(a).id-metric(b).id).slice(0,4);
}

const sum=items=>items.reduce((a,b)=>a+b,0);
const valid=m=>Number.isFinite(m)&&m>=0&&m<=48;

// Unchanged players fill identical minutes on both sides of the subtraction.
// Their ratings are never imputed. Only rows with evidence can change.
function side(team,out,arrivals,minutes,first,metric){
  const row=(p,before,after)=>({player:p,before,after,stat:metric(p)});
  const stay=team.players.filter(p=>!out.includes(p));
  const group=rotationGroup(stay,metric);
  if(group.length!==4||stay.length<=4)return null;
  const leaving=out.map((p,i)=>row(p,minutes[i],0));
  const joining=arrivals.map((p,i)=>row(p,0,minutes[i+out.length]));
  const freed=sum(leaving.map(r=>r.before));
  const balance=freed-sum(joining.map(r=>r.after));
  const fixed=(240-freed-4*24)/(stay.length-4);
  if(!valid(fixed))return null;
  const unchanged=stay.filter(p=>!group.includes(p)).map(p=>row(p,fixed,fixed));

  function calculate(order){
    let remaining=balance;
    const changes=new Map();
    for(const p of order){
      const shift=Math.max(-24,Math.min(24,remaining));
      changes.set(p,shift);
      remaining-=shift;
    }
    const share=order.length===4?0:remaining/(4-order.length);
    const peers=group.map(p=>row(p,24,24+(changes.get(p)??share)));
    const rows=[...leaving,...joining,...peers,...unchanged];
    for(const field of ['before','after']){
      if(rows.some(r=>!valid(r[field]))||Math.abs(sum(rows.map(r=>r[field]))-240)>1e-7)
        throw Error('Invalid rotation');
    }
    const affected=rows.filter(r=>r.before!==r.after);
    const delta=sum(affected.map(r=>(r.after-r.before)*r.stat.net/48));
    if(metric===projection){
      const baseline=sum(affected.map(r=>(r.after-r.before)*(r.stat.prior+r.stat.role)/48));
      return {delta,baseline,rows};
    }
    const stress=sum(affected.map(r=>Math.abs(r.after-r.before)*r.stat.se/48));
    return {delta,stress,rows};
  }
  const lowFirst=[...group].sort((a,b)=>metric(a).net-metric(b).net);
  const priority=group.find(p=>p[3]===first);
  if(first&&!priority)return null;
  const main=calculate(priority?[priority]:[]);
  const extremes=[calculate(lowFirst).delta,calculate([...lowFirst].reverse()).delta];
  return {...main,group,balance,low:Math.min(...extremes),high:Math.max(...extremes)};
}

export function evaluateTrade(teams,picks,plans,first=['',''],metric=rating){
  exchange(teams[0],teams[1],picks[0],picks[1]);
  const keys=teams.flatMap(c=>c.players.map(p=>p[3]));
  if(keys.length!==new Set(keys).size)throw Error('Duplicate roster identity');
  const missing=picks.flat().filter(p=>!metric(p));
  if(missing.length&&metric===projection)return {reason:'No verified NBA minutes since 2024–25 for '+missing.map(p=>p[0]).join(', ')+'. Both team scores are withheld.'};
  if(missing.length)return {reason:'No eligible 2024–25 rating for '+missing.map(p=>p[0]).join(', ')+'. Both scores are withheld. Each traded player needs a verified match with at least 250 possessions.'};
  if(plans.length!==2||!plans.every(ms=>ms.length===picks[0].length+picks[1].length&&
      ms.every(m=>valid(m)&&Number.isInteger(2*m))))
    return {reason:'Enter every workload from 0 to 48 in half-minute steps to compare both teams.'};
  const sides=teams.map((t,i)=>side(t,picks[i],picks[1-i],plans[i],first[i],metric));
  if(sides.some(s=>!s))return {reason:'No supported 240-minute rotation for both teams.'};
  return {sides};
}
