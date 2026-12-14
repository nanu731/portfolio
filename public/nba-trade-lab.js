// Fictional players. The inputs describe a rotation, not measured player ability.
const weights = [38,36,34,32,30,28,24,18];
function club(name,roles,ratings) {
  return {name, players:weights.map((min,i)=>({
    id:name[0]+(i+1), role:roles[i], min, mp:min, impact:ratings[i]
  }))};
}
export const clubs = [
  club('Harbor',['Lead guard','Wing stopper','Roll man','Shot creator','Stretch big','Combo guard','Corner wing','Reserve big'],[4,2,1,1.5,0,-1,-2,-3]),
  club('Summit',['Point forward','Screen setter','Floor spacer','Rim protector','Lead guard','Reserve wing','Playmaker','Backup guard'],[3,3,2,1,0,-1,2,-2])
];

function distribute(rows,budget) {
  const total=rows.reduce((n,p)=>n+p.min,0);
  const capped=rows.filter(p=>budget*p.min>48*total);
  if(capped.length){
    for(const p of capped)p.mp=48;
    distribute(rows.filter(p=>!capped.includes(p)),budget-48*capped.length);
  } else for(const p of rows)p.mp=budget*p.min/total;
}
function side(team,leaving,arrivals,{mp,first,minutes}={}) {
  const rest=team.players.filter(p=>!leaving.includes(p)).map(p=>({...p}));
  const incoming=arrivals.map(p=>({...p,incoming:true}));
  for (const [i,p] of incoming.entries()) {
    p.mp=minutes?.[p.id]??(i===0?mp:null)??p.min;
    if(!Number.isFinite(p.mp)||p.mp<0||p.mp>48)throw Error('Invalid workload');
  }
  const take=incoming.reduce((sum,p)=>sum+p.mp,0);
  distribute(rest,240);
  const priority=rest.find(p=>p.id===first);
  const cut=priority?Math.min(priority.mp,take):0;
  const left=240-(priority?.mp??0);
  for(const p of rest){
    if(p===priority)p.mp-=cut;
    else p.mp*=1-(take-cut)/left;
  }
  const after=[...incoming,...rest];
  const value=rows=>rows.reduce((sum,p)=>sum+p.mp*p.impact,0)/48;
  const keep=value(team.players), deal=value(after);
  return {after,keep,deal,delta:deal-keep};
}
export function compare(id,ids,plans=[]) {
  const [a,b]=clubs;
  const send=a.players.filter(p=>p.id===id);
  const receive=b.players.filter(p=>ids.includes(p.id));
  if(!send.length||!receive.length||receive.length>2||receive.length!==ids.length)
    throw Error('Choose one Harbor player and one or two from Summit.');
  return [side(a,send,receive,plans[0]),side(b,receive,send,plans[1])];
}
export function offers(id) {
  const rows=[];
  const players=clubs[1].players;
  for(const [i,p] of players.entries()){
    for(const q of [null,...players.slice(i+1)]){
      const ids=q?[p.id,q.id]:[p.id];
      const changes=compare(id,ids).map(s=>s.delta);
      rows.push({ids,changes});
    }
  }
  return rows.sort((a,b)=>Math.min(...b.changes)-Math.min(...a.changes));
}

// This branch uses roster facts only. The illustrative ratings above never enter it.
export function exchange(from,to,sent,received){
  const valid=(team,group)=>group.length>=1&&group.length<=2&&new Set(group).size===group.length&&
    group.every(p=>team.players.includes(p));
  if(from===to||!valid(from,sent)||!valid(to,received))throw Error('Choose distinct players from two teams.');
  const rotate=(club,out,arrivals)=>[...arrivals,...club.players.filter(p=>!out.includes(p))];
  return [rotate(from,sent,received),rotate(to,received,sent)];
}
export function roleCounts(rows){
  return ['G','F','C'].map(role=>rows.filter(p=>p[1].includes(role)).length);
}
