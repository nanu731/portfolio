import { charts } from '../data/coach';
import studies from '../data/knicks.json';
import { isActive } from './knicks';
import omissions from '../data/knicks-omissions.json';

// Editorial judgments per named view: decision relevance, potential impact, support.
// 1 = limited, 2 = moderate, 3 = high. Support concerns the descriptive contrast.
const grades: Record<string, Record<string, [number, number, number]>> = {
  PD01: {'Equal games':[2,2,2], 'Pool shots':[1,2,1]},
  PD02: {'2 sec':[3,2,2], '1 sec':[2,2,1], '3 sec':[2,2,2]},
  PD03: {'Within 5 ft':[2,3,2], 'Within 1 ft':[2,2,1], 'Over 1 to 5 ft':[3,3,2]},
  PD04: {'Teammates':[2,3,2], 'Include Hart':[3,3,2]},
  PD05: {'Broad peers':[1,2,2], 'Assist leaders':[2,2,2]},
  PD06: {'Towns':[2,1,1], 'Peers':[1,1,2]},
  PD07: {'5–14 ft':[2,3,2], '7–12 ft':[3,3,2]},
  PD08: {'Any substitution':[1,1,1], 'Bridges leaves':[2,2,1]},
  PD09: {'8 seconds':[2,2,1], '6 seconds':[1,2,1]},
  PD10: {'Whole period':[1,1,1], 'No substitutions':[2,1,1]},
  PD11: {'Turnovers':[2,3,2], 'Total cost':[3,3,2], 'Per mistake':[2,3,1]},
  PD12: {'All opponents':[2,2,2], 'Leave one out':[3,2,2]},
  PD13: {'Personalized':[3,2,1], 'Even':[2,1,2], 'Later games':[3,2,2]},
  PD14: {'Trips':[2,2,2], 'Attempts':[3,2,2]},
  PD15: {'First jumper':[2,1,1], 'Second jumper':[1,1,1]},
  TS01: {'Make rate':[1,3,2], 'Shot value':[3,3,2]},
  TS02: {'All pairs':[1,2,1], 'Separate labels':[2,2,2]},
  TS03: {'7 sec':[3,3,1], '6 sec':[2,3,1], '8 sec':[2,3,1]},
  TS04: {'Whole period':[1,2,2], 'Same lineup':[3,2,3]},
  TS05: {'All distances':[1,2,1], 'Within 5 ft':[2,2,2]},
  TS06: {'Three frequency':[2,2,3], 'Shot value':[3,2,3]},
  TS07: {'All misses':[3,3,2], 'Player boards':[2,3,1]},
  TS08: {'8 seconds':[3,3,2], '6 seconds':[2,3,2]},
  TS09: {'Include heaves':[1,2,1], 'Exclude heaves':[3,2,1]},
  TS10: {'Two or more makes':[2,2,2], 'Exactly two':[2,2,1]},
  TS11: {'All shooters':[2,2,2], 'Match shooters':[3,2,2]},
  TS12: {'Foul number':[3,2,2], 'Game clock':[2,2,2]},
  TS13: {'Threes':[2,3,2], 'At the rim':[2,3,2], 'Turnovers':[2,3,1]},
  TS14: {'Original order':[2,2,2], 'Reverse ties':[1,2,2]},
  TS15: {'Two-shot return':[2,2,1], 'Prior attempts':[1,1,2]},
};

export const comparisons = studies.filter(s => s.id !== '000').flatMap(({id, title}) =>
  charts[id][1].map(([choice, , , , read], index) => {
    const [relevance, impact, support] = grades[id][choice];
    return { id, title, index, choice, read, relevance, impact, support,
      score: 2 * relevance + 2 * impact + support };
  })
).sort((a,b) => b.score - a.score || b.support - a.support || b.relevance - a.relevance ||
  a.id.localeCompare(b.id) || a.index - b.index)
// The original public fragment stays attached to its study even when positions change.
.map((view,i) => ({ ...view, bookmark:i+1 }))
.filter(isActive)
.map((view,i) => ({ ...view, rank:i+1 }));

export const changed = comparisons.filter(({id,index}) =>
  omissions[(id+'-'+index) as keyof typeof omissions] > 0).length;
