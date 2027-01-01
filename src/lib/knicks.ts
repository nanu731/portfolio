import original from '../data/knicks.json';
import priorities from '../data/knicks-priorities.json';
import retired from '../data/knicks-retired.json';

export const isActive = (item: { id:string }) => !retired.includes(item.id);
export const studies = original.filter(isActive);

// Recalculate ties and alternative positions in the published set only.
const grades = (text: string) => text.match(/\d+/g)!.map(Number);
export const rankings = ['PD','TS'].flatMap(track => {
  const pool = priorities.filter(item => item.track === track && isActive(item))
    .map(item => ({...item, values: grades(item.grades)}));
  function positions(weights: number[], changed = '', slot = 0, shift = 0) {
    const scored = pool.map(({id,values}) => {
      const v = values.slice();
      if (id === changed) v[slot] = Math.max(0, Math.min(3, v[slot]+shift));
      return {id, v, score: v.reduce((sum,n,i) => sum+n*weights[i],0)};
    });
    return scored.sort((a,b) => b.score-a.score || b.v[3]-a.v[3] || b.v[2]-a.v[2] || a.id.localeCompare(b.id));
  }
  const weights = [3,3,2,2], ordered = positions(weights);
  const equal = positions([1,1,1,1]), evidence = positions([2,2,2,4]);
  return ordered.map(({id,score},i) => {
    const item = pool.find(row => row.id === id)!;
    const tied = ordered.map((r,j) => r.score === score ? j+1 : 0).filter(Boolean);
    const rankOf = (list:typeof ordered) => list.findIndex(r => r.id === id)+1;
    const alternatives = [rankOf(equal), rankOf(evidence), i+1,
      ...item.values.flatMap((_,j) => [-1,1].map(d => rankOf(positions(weights,id,j,d))))];
    return {...item, rank:i+1,
      status:item.status.split(' · ')[0]+(tied.length>1 ? ' · Tied '+tied[0]+'–'+tied.at(-1) : ''),
      score:'Priority '+score+'/30 · Equal weights #'+rankOf(equal)+' · More weight on evidence #'+rankOf(evidence),
      sensitivity:'Rank range #'+Math.min(...alternatives)+'–'+Math.max(...alternatives)+' when the weights or one grade changes.'};
  });
});

export const sections = [
  { prefix: 'PD', id: 'players', title: 'Player development' },
  { prefix: 'TS', id: 'team', title: 'Team strategy' },
].map(section => ({
  ...section,
  entries: studies.filter(study => study.id.startsWith(section.prefix)),
}));

import decisions from '../data/knicks-decisions.json';
export function takeaway(id: string) {
  const decision = decisions[id as keyof typeof decisions];
  if (!decision?.call.trim() || !decision.why.trim()) throw Error('Missing Knicks takeaway for ' + id);
  return decision;
}

export type Study = typeof studies[number];
export const href = (study: Study) => '/knicks/' + study.id.toLowerCase() + '/';
export const methods = studies.find(study => study.id === '000')!;
