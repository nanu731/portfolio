import assert from 'node:assert/strict';
import { clubs, compare, offers, exchange, roleCounts } from '../public/nba-trade-lab.js';

const near = (x,y) => assert(Math.abs(x-y)<1e-8, x+' vs '+y);
let checks=0;
for (const p of clubs[0].players) {
  const list=offers(p.id);
  assert.equal(list.length,36);
  assert.equal(new Set(list.map(r=>r.ids.join(','))).size,36);
  for(const {ids,changes} of list) {
    for (const [mp,first] of [[null,null],[0,null],[24,0],[48,7]]) {
      const plans=clubs.map(c=>({mp,first:first==null?null:c.players[first].id}));
      const sides=compare(p.id,ids,plans);
      assert.equal(new Set(sides.flatMap(s=>s.after.map(r=>r.id))).size,16);
      for(const [i,s] of sides.entries()){
        near(s.after.reduce((n,r)=>n+r.mp,0),240);
        assert(s.after.every(r=>r.mp>=0 && r.mp<=48+1e-8));
        near(s.after.find(r=>r.incoming).mp,mp??s.after.find(r=>r.incoming).min);
        if(mp===null)near(s.delta,changes[i]);
        const sum=rows=>rows.reduce((t,r)=>t+r.impact*r.mp,0)/48;
        near(s.delta,sum(s.after)-sum(clubs[i].players));
        checks++;
      }
    }
  }
}
for (const ids of [[],['S1','S1'],['S1','S2','S3'],['H1'],['S9']])
  assert.throws(()=>compare('H4',ids));
for (const mp of [-1,49,NaN,Infinity]) assert.throws(()=>compare('H4',['S7'],[{mp},{}]));
console.log(checks,'team rotations checked');
// Independent worked example, rounded to three places.
for(const [first,h,s] of [[null,.103,-.199],[1,-1.590,-1.403],[8,1.644,1.059]]) {
  const plans=clubs.map(c=>({first:first&&c.players[first-1].id}));
  const sides=compare('H4',['S7'],plans);
  assert.deepEqual(sides.map(r=>Number(r.delta.toFixed(3))),[h,s]);
  near(sides[0].keep,176/48);
  near(sides[1].keep,306/48);
}
// Editing the second arrival must leave the first player's workload intact.
for(const p of clubs[0].players) {
  for(const {ids} of offers(p.id).filter(r=>r.ids.length===2)){
    for(const [a,b] of [[0,0],[48,48],[13,47],[48,0]]){
      const minutes={[ids[0]]:a,[ids[1]]:b};
      const plans=[{minutes,first:p.id==='H1'?'H8':'H1'}];
      const [side]=compare(p.id,[...ids].reverse(),plans);
      near(side.after.reduce((total,row)=>total+row.mp,0),240);
      for(const row of side.after){
        if(row.incoming)near(row.mp,minutes[row.id]);
        assert(row.mp>=0&&row.mp<=48+1e-8);
      }
      near(side.delta,compare(p.id,ids,plans)[0].delta);
      checks++;
    }
  }
}
for (const S1 of [-1,49,NaN,Infinity])
  assert.throws(()=>compare('H4',['S7','S1'],[{minutes:{S1}}]));
console.log(checks,'total rotations including two independent workloads');

import { rosters } from '../public/nba-rosters.js';
assert.equal(new Set(rosters.map(t=>t.team)).size,30);
assert.equal(new Set(rosters.map(t=>t.revision)).size,30);
const all=rosters.flatMap(t=>t.players);
assert.equal(all.length,526);
assert.equal(new Set(all.map(p=>p[3])).size,526);
assert.equal(all.filter(p=>p[2]==='(TW)').length,90);
assert(all.every(([name,pos,flag,key])=>name&&key&&['G','F','C','G/F','F/C'].includes(pos)&&
  ['','(TW)','(GL)'].includes(flag)&&!/[<>&"]/.test(name+key)));
for(const club of rosters){
  assert([17,18].includes(club.players.length));
  assert.equal(club.players.filter(p=>p[2]==='(TW)').length,3);
  assert(/^\d+$/.test(club.revision));
  assert(!isNaN(Date.parse(club.updated)));
}
const [left,right]=rosters;
for(const picks of [[],[left.players[0],left.players[0]],right.players.slice(0,1),left.players.slice(0,3)])
  assert.throws(()=>exchange(left,right,picks,[right.players[0]]));
assert.throws(()=>exchange(left,left,[left.players[0]],[left.players[1]]));
assert.deepEqual(roleCounts([['A','G/F'],['B','F/C'],['C','C']]),[1,2,2]);
let trades=0;
for(const a of rosters)for(const b of rosters)if(a!==b){
  for(const n of [1,2])for(const m of [1,2]){
    const outgoing=a.players.slice(0,n),incoming=b.players.slice(-m);
    const [afterA,afterB]=exchange(a,b,outgoing,incoming);
    assert.equal(afterA.length,a.players.length-n+m);
    assert.equal(afterB.length,b.players.length-m+n);
    assert.deepEqual(new Set([...afterA,...afterB]),new Set([...a.players,...b.players]));
    assert(outgoing.every(p=>afterB.includes(p))&&incoming.every(p=>afterA.includes(p)));
    trades++;
  }
}
console.log(all.length,'roster entries and',trades,'two-team package checks passed');

import {history2025,workloads2024} from '../public/nba-par-2025.js';
import {rating,evaluateTrade} from '../public/nba-trade-impact.js';
const covered=all.filter(rating);
assert.equal(covered.length,351);
assert.equal(new Set(covered.map(p=>rating(p).id)).size,351);
assert.equal(Object.keys(history2025).length,covered.length);
assert(covered.every(p=>/^[A-Z/]+$/.test(rating(p).team)));
const teams=['Boston Celtics','Los Angeles Lakers'].map(name=>rosters.find(c=>c.team===name));
const pair=['Derrick White','Walker Kessler'].map(name=>[all.find(p=>p[0]===name)]);
const run=(a,b,first)=>evaluateTrade(teams,pair,[a,b],first);
const equal=run([24,24],[24,24]).sides;
near(equal[0].delta,-1.445);
near(equal[1].delta,1.445);
near(equal[0].stress,3.25);
for(const result of run([0,0],[0,0]).sides){
  near(result.delta,0);
  near(result.stress,0);
}
const altered=run([24,32],[24,24]).sides[0];
near(altered.delta,-1.919583333333);
near(altered.stress,4.358333333333);
near(altered.low,-1.955);
near(altered.high,-1.876666666667);
near(run([24,32],[24,24],['Jayson_Tatum','']).sides[0].delta,altered.high);
assert(run([24,32],[24,24],['unknown','']).reason);
for(const bad of [-1,.25,49,NaN,Infinity,'',null])assert(run([24,bad],[24,24]).reason);
assert(run([24],[24,24]).reason);
const unknown=teams[0].players.find(p=>!rating(p));
assert(evaluateTrade(teams,[[unknown],pair[1]],[[24,24],[24,24]]).reason);
let scenarios=0;
for(const a of rosters)for(const b of rosters)if(a!==b){
  for(const n of [1,2])for(const m of [1,2]){
    const selected=[a.players.filter(rating).slice(0,n),b.players.filter(rating).slice(-m)];
    for(const [x,y] of [[0,48],[48,0],[23.5,31]]){
      const plan=selected.map((ps,i)=>[...ps.map(()=>x),...selected[1-i].map(()=>y)]);
      const result=evaluateTrade([a,b],selected,plan);
      for(const s of result.sides){
        const rated=s.rows.filter(r=>r.stat);
        assert(s.rows.every(r=>r.stat||r.before===r.after));
        for(const key of ['before','after']){
          near(s.rows.reduce((t,r)=>t+r[key],0),240);
          assert(s.rows.every(r=>r[key]>=0&&r[key]<=48));
        }
        const score=key=>rated.reduce((t,r)=>t+r.stat.net*r[key],0)/48;
        near(s.delta,score('after')-score('before'));
        assert(s.low<=s.delta+1e-9&&s.high>=s.delta-1e-9&&s.stress>=0);
        scenarios++;
      }
    }
  }
}
console.log(scenarios,'team impact scenarios, independent examples and abstentions passed');

// Optional replay with LUMA's pinned 2023-24.csv.gz, linked in nba-par-2025.js.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
function reconstruct(path){
  const raw=readFileSync(path);
  assert.equal(createHash('sha256').update(raw).digest('hex'),'1ecbb0185fd26f45e70d785768410ff51e339a902987f48e4e414b379a11260d');
  const games=new Map(), players=new Map();
  const [header,...lines]=gunzipSync(raw).toString().trim().split(/\r?\n/);
  assert.equal(lines.length,36342);
  assert.equal(header.split(',')[12],'seconds');
  for(const line of lines){
    const cells=line.split(',').map(Number);
    const [game,order]=cells,ids=cells.slice(2,12),ticks=Math.round(cells[12]*10);
    const state=games.get(game)??{count:0,elapsed:0,sides:new Map()};
    assert.equal(order,state.count++);
    near(10*cells[13],state.elapsed);
    near(10*cells[12],ticks);
    assert(ticks>=0);
    assert.equal(new Set(ids).size,10);
    ids.forEach((id,i)=>{
      assert(Number.isInteger(id)&&id>0);
      if(state.sides.has(id))assert.equal(state.sides.get(id),i<5);
      state.sides.set(id,i<5);
      if(!ticks)return;
      const log=players.get(id)??new Map();
      log.set(game,(log.get(game)??0)+ticks);
      players.set(id,log);
    });
    state.elapsed+=ticks;
    games.set(game,state);
  }
  assert.equal(games.size,1230);
  const off=[];
  for(const [game,{elapsed}] of games){
    const ot=Math.max(0,Math.round((elapsed-28800)/3000));
    const diff=elapsed-28800-3000*ot;
    if(diff)off.push([game,diff]);
  }
  assert.deepEqual(off,[[22300214,10],[22300666,10],[22300898,-10]]);
  return Object.fromEntries(covered.map(p=>rating(p).id).filter(id=>players.has(id)).map(id=>{
    const log=players.get(id);
    return [id,[[...log.values()].reduce((a,b)=>a+b,0),log.size]];
  }));
}
assert.equal(Object.keys(workloads2024).length,301);
assert.deepEqual(workloads2024[1628401],[1428686,73]);
assert.deepEqual(workloads2024[1631117],[895855,64]);
const ratedIds=new Set(covered.map(p=>rating(p).id));
for(const [id,[ticks,games]] of Object.entries(workloads2024)){
  assert(ratedIds.has(Number(id))&&Number.isInteger(games)&&games>0);
  assert(Number.isInteger(ticks)&&ticks>0&&ticks/(600*games)<=48);
}
if(process.argv[2]){
  assert.deepEqual(reconstruct(process.argv[2]),workloads2024);
  console.log('Replayed all 301 workloads from 36,342 lineup stints');
}

import {players} from '../public/nba-forecast.js';
import {projection} from '../public/nba-trade-impact.js';
assert.equal(Object.keys(players).length,526);
assert.equal(new Set(all.map(p=>players[p[3]][0])).size,526);
assert.equal(all.filter(projection).length,513);
assert.equal(all.filter(p=>projection(p)?.games).length,487);
assert.equal(all.filter(p=>projection(p)?.poss).length,407);
const livePair=pair.map(([p])=>projection(p));
near(livePair[0].net,5.852587304);
near(livePair[1].net,2.239601414);
const live=(picks,plan)=>evaluateTrade(teams,picks,plan,undefined,projection);
const sample=live(pair,[[24,24],[24,24]]).sides;
near(sample[0].delta,(2.239601414-5.852587304)/2);
near(sample[0].baseline,(1.919229956-5.610225852)/2);
near(sample[0].delta,-sample[1].delta);
assert(live(pair,[[24,49],[24,24]]).reason);
let comparisons=0;
for(const a of rosters)for(const b of rosters)if(a!==b){
  for(const [n,m] of [[1,1],[1,2],[2,1],[2,2]]){
    const ps=[a.players.filter(projection).slice(0,n),b.players.filter(projection).slice(-m)];
    for(const [x,y] of [[48,0],[0,48],[25.5,30]]){
      const plans=ps.map((out,i)=>[...out.map(()=>x),...ps[1-i].map(()=>y)]);
      for(const s of evaluateTrade([a,b],ps,plans,undefined,projection).sides){
        assert(s.group.every(p=>projection(p).minutes>0));
        assert(s.rows.every(r=>r.stat||r.before===r.after));
        assert(Number.isFinite(s.baseline)&&s.low<=s.delta+1e-9&&s.high>=s.delta-1e-9);
        const total=k=>s.rows.filter(r=>r.stat).reduce((v,r)=>v+r[k]*r.stat.net/48,0);
        near(s.delta,total('after')-total('before'));
        for(const k of ['before','after']){
          near(s.rows.reduce((v,r)=>v+r[k],0),240);
          assert(s.rows.every(r=>r[k]>=0&&r[k]<=48));
        }
        comparisons++;
      }
    }
  }
}
for(const t of rosters)for(const p of t.players){
  const other=rosters.find(a=>a!==t);
  const result=evaluateTrade([t,other],[[p],[other.players.find(projection)]],[[24,24],[24,24]],undefined,projection);
  assert.equal(!!result.sides,!!projection(p));
}
console.log(comparisons,'forecast scenarios and all 526 eligibility decisions passed');
