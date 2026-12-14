import assert from 'node:assert/strict';
import { clubs, compare, offers } from '../public/nba-trade-lab.js';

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
