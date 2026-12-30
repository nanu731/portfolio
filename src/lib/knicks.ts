import studies from '../data/knicks.json';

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
