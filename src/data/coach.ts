// Frozen, reviewed aggregates. Rates retain their numerators and denominators.
type Row = [label: string, value: number, sample?: string];
type View = [choice: string, unit: string, ceiling: number, rows: Row[], read: string];
type Chart = [question: string, views: View[], limit: string];
const rates = (a: string, x: number, n: number, b: string, y: number, m: number): Row[] =>
  [[a, 100*x/n, x+' of '+n], [b, 100*y/m, y+' of '+m]];
const pct = (choice: string, unit: string, rows: Row[], read: string): View =>
  [choice, unit+' (%)', 100, rows, read];
const retry = (s: number,x:number,n:number,y:number,m:number,read:string) =>
  pct(s+' sec','Retries made',rates('Within cutoff',x,n,'Later',y,m),read);
const retreat = (s:number,x:number,y:number,read:string) =>
  pct(s+' sec','Opponent took a quick shot',rates('Second miss',x,48,'First miss',y,661),read);

export const charts: Record<string, Chart> = {
  PD01: ['Does the weighting matter?', [
    ['Equal games','Drop in three-point share (percentage points)',15,[['Bridges',6],['Peer group',11.1]],'The drop was smaller for Bridges across the 14 paired games.'],
    ['Pool shots','Drop in three-point share (percentage points)',15,[['All eligible shots',4.6],['Paired games only',7.6]],'The size changes depending on which games supply the shots.'],
  ],'A shot log misses open catches that ended in a pass.'],
  PD02: ['How fast is a quick putback?', [
    retry(2,10,16,24,36,'Later attempts lead by 4.2 percentage points.'),
    retry(1,8,10,26,42,'The advantage flips on just ten immediate tries.'),
    retry(3,17,25,17,27,'Both groups made 17. Their opportunity counts differ.'),
  ],'One second changes the answer. Let Towns read the traffic.'],
  PD03: ['Where do drives get blocked?', [
    pct('Within 5 ft','Shots blocked',rates('Drives',17,45,'Other shots',9,55),'The raw gap is 21.4 percentage points. Matching distances cuts it to 12.6.'),
    pct('Within 1 ft','Shots blocked',rates('Drives',1,17,'Other shots',3,37),'The direction reverses right beside the basket.'),
    pct('Over 1 to 5 ft','Shots blocked',rates('Drives',16,28,'Other shots',6,18),'Start the gather review here. This band contains 16 of the 17 blocked drives.'),
  ],'These are Anunoby’s attempts. The log cannot show the arriving help defender.'],
  PD04: ['Whose rebounds count?', [
    pct('Teammates','Rebounds secured',rates('Hart on',103,596,'Hart off',107,420),'Teammates recover fewer misses with Hart playing.'),
    pct('Include Hart','Rebounds secured',rates('Hart on',118,596,'Hart off',107,420),'Adding Hart’s 15 recoveries narrows the gap to 5.7 percentage points.'),
  ],'Different lineups may explain the remaining gap.'],
  PD05: ['Who sets the benchmark?', [
    pct('Broad peers','Assists among assists and turnovers',[['Brunson',73.8,'169 of 229'],['Peers',67.4]],'The broad comparison favors Brunson.'),
    pct('Assist leaders','Assists among assists and turnovers',rates('Brunson',169,229,'Leaders',5007,7184),'The narrower comparison allows anything from a 1.7-point deficit to a 9.9-point advantage.'),
  ],'Neither comparison measures actual traps.'],
  PD06: ['Does the pattern repeat elsewhere?', [
    pct('Towns','Second free throws made',rates('First missed',11,13,'First made',32,43),'Only 13 first misses support the apparent bounce back.'),
    pct('Peers','Second free throws made',rates('First missed',1075,1427,'First made',3152,3962),'The larger comparison group moves in the opposite direction.'),
  ],'Keep the routine. A rebound entry separates the attempts after every first miss here.'],
  PD07: ['Does shot distance matter?', [
    pct('5–14 ft','Shots made',rates('Floater',26,72,'Other two',55,121),'The floater trails by 9.3 percentage points.'),
    pct('7–12 ft','Shots made',rates('Floater',16,42,'Other two',31,65),'Narrowing the range still leaves a gap. Check defender depth.'),
  ],'Matching the exact distance mix shrinks the difference relative to peers from 10.7 to 5.6 points.'],
  PD08: ['What breaks a shooting gap?', [
    pct('Any substitution','Next attempts from three',rates('4+ teammate shots',3,5,'1–3 shots',18,40),'Resetting at every substitution leaves only five long gaps.'),
    pct('Bridges leaves','Next attempts from three',rates('4+ teammate shots',21,34,'1–3 shots',37,83),'Following Bridges through teammate changes adds looks with different lineups.'),
  ],'Count open catches before scripting a touch.'],
  PD09: ['How quickly does Anunoby shoot?', [
    pct('8 seconds','First shot by Anunoby',rates('His steal',3,26,'Teammate steal',6,80),'Just three quick shots followed his own steals.'),
    pct('6 seconds','First shot by Anunoby',rates('His steal',3,26,'Teammate steal',4,80),'Shortening the window removes two teammate-steal cases from the numerator.'),
  ],'Thirteen steals failed the lineup check. Keep both outlet options.'],
  PD10: ['Does the same group stay on?', [
    pct('Whole period','Return assists', [['Observed',100*6/87,'6 of 87'],['Shuffled',2.7]],'Three teammates accounted for all six returns.'),
    pct('No substitutions','Return assists',[['Observed',100*3/38,'3 of 38'],['Shuffled',5.7]],'Only three reversals remain with the same players on court.'),
  ],'These baskets can be several trips apart.'],
  PD11: ['Which mistake costs more?', [
    ['Turnovers','Live turnovers',25,[['Bad pass',23],['Lost handle',15]],'Bad passes happened more often.'],
    ['Total cost','Immediate field-goal points',15,[['Bad pass',11],['Lost handle',11]],'Both categories cost the same total.'],
    ['Per mistake','Immediate points per turnover',1,[['Bad pass',11/23,'23 errors'],['Lost handle',11/15,'15 errors']],'Each handle loss cost more on average.'],
  ],'Only the first uninterrupted shot within eight seconds counts. Keep both drills.'],
  PD12: ['How close is the practice decision?', [
    ['All opponents','Excess calls per 36 minutes',0.7,[['Towns vs peers',0.4976],['Review threshold',0.5]],'The unrounded estimate falls just short.'],
    ['Leave one out','Excess calls per 36 minutes',0.7,[['Lowest gap',0.444],['Review threshold',0.5],['Highest gap',0.603]],'Removing a single opponent can move the estimate across the threshold.'],
  ],'Only one of 21 offensive calls was labeled a charge. Review contact type first.'],
  PD13: ['How would 100 reps split?', [
    ['Personalized','Practice shots',100,[['Corner A',21],['Corner B',10],['Elsewhere',69]],'The original mix missed the later distribution by 14.4 percentage points.'],
    ['Even','Practice shots',100,[['Corner A',33],['Corner B',33],['Elsewhere',34]],'The exact equal-thirds benchmark missed by 21.7 points. Reps shown are rounded.'],
    ['Later games','Actual attempts in the final ten games',40,[['Corner A',11],['Corner B',7],['Elsewhere',22]],'Four valid shots outside the corners change which workout looks better.'],
  ],'Court orientation is uncertain. Removing one opponent can reverse the advantage.'],
  PD14: ['Which fouls add up?', [
    ['Trips','Shooting fouls',35,[['One shot',6],['Two shots',26],['Three shots',2]],'Two-shot fouls account for 26 of 34 trips.'],
    ['Attempts','Free throws awarded',60,[['One shot',6],['Two shots',52],['Three shots',6]],'Start with the two-shot trips. They account for 52 of 64 attempts.'],
  ],'Awards measure exposure. They cannot identify the right defensive technique.'],
  PD15: ['Is the first jumper different?', [
    pct('First jumper','Jumpers made',rates('4+ minutes',7,11,'Shorter break',6,21),'Long breaks look better, but matching leaves just six comparable first shots.'),
    pct('Second jumper','Jumpers made',rates('4+ minutes',3,3,'Shorter break',3,8),'Three makes in three tries give little evidence of a sustained edge.'),
  ],'Half the 64 returns had no jumper that period.'],
  TS01: ['Is a putback worth more?', [
    pct('Make rate','Shots made',rates('Rebounder',87,163,'Teammate',48,111),'The rebounder makes a larger share of shots.'),
    ['Shot value','Field-goal points per attempt',1.5,[['Rebounder',1.11,'163 shots'],['Teammate',1.13,'111 shots']],'Counting the extra point on threes erases the advantage.'],
  ],'Keep the kick-out available. These shots exclude free throws.'],
  TS02: ['Do both shots start fresh?', [
    pct('All pairs','Shots made',rates('Second',164,364,'First',155,364),'Every first shot in the 61 same-label pairs missed.'),
    pct('Separate labels','Shots made',rates('Second',136,303,'First',155,303),'Removing those pairs puts the first shot ahead.'),
  ],'Possession labels can mislead. The gap also reverses after lineup checks.'],
  TS03: ['How fast is a counterattack?', [
    retreat(7,9,89,'The second-miss group gives up more quick attempts.'),
    retreat(6,3,52,'At six seconds the second-miss group gives up fewer.'),
    retreat(8,14,140,'At eight seconds the gap grows to eight percentage points.'),
  ],'All three windows use the same 48 and 661 eligible sequences, a subset of the headline sample.'],
  TS04: ['What should count as expected?', [
    ['Whole period','Repeat shooters in 1,731 pairs',400,[['Observed',360],['Expected',258]],'Ignoring substitutions makes repeat shooters look unusually common.'],
    ['Same lineup','Repeat shooters in 1,731 pairs',400,[['Observed',360],['Expected',368]],'Holding the lineup fixed removes the apparent excess.'],
  ],'A repeat shooter can finish different actions.'],
  TS05: ['Are the misses comparable?', [
    pct('All distances','Opponent recoveries',rates('Cut',28,41,'Other',843,1374),'Forty of the 41 cut misses came near the basket.'),
    pct('Within 5 ft','Opponent recoveries',rates('Cut',27,40,'Other',143,287),'The comparison group changes much more than the cutter group.'),
  ],'Check who protected the outlet. Only two peer teams covered every required distance.'],
  TS06: ['Did fewer threes cost points?', [
    pct('Three frequency','Next shots from three',rates('After a three',140,329,'After a two',279,559),'New York took fewer threes after conceding one.'),
    ['Shot value','Field-goal points per attempt',1.5,[['After a three',1.08,'354 points / 329 shots'],['After a two',1,'557 points / 559 shots']],'Those next attempts scored slightly more per shot. Keep the play call.'],
  ],'These are next attempts. In 34 of 888 cases the possession labels skipped ahead.'],
  TS07: ['Which rebounds count?', [
    pct('All misses','Immediate Knicks recoveries',rates('Blocked',39,83,'Other',128,220),'Blocks look harder to recover when every miss counts.'),
    pct('Player boards','Knicks share of player boards',rates('Blocked',39,58,'Other',128,196),'The direction flips after excluding 25 blocks and 24 other misses.'),
  ],'Only opponent misses within five feet count. A named player must rebound on the very next event for an immediate recovery.'],
  TS08: ['How soon is the ball lost?', [
    pct('8 seconds','Opponent steals',rates('After steal',10,198,'After board',22,940),'The 2.7-point gap resembles the league’s 2.0 points.'),
    pct('6 seconds','Opponent steals',rates('After steal',9,198,'After board',17,940),'Shortening the window keeps the same ordering.'),
  ],'The raw rates keep their order, but the comparison with league peers can reverse when one game is left out. The first pass cannot be isolated.'],
  TS09: ['Does the extra shot count?', [
    pct('Include heaves','Another Knicks attempt',rates('29–36 sec',10,20,'22 to under 29',5,11),'The earlier window had a small edge across 31 quarters.'),
    pct('Exclude heaves','Another non-heave attempt',rates('29–36 sec',8,20,'22 to under 29',1,11),'Four of the five later-window returns disappear.'),
  ],'Only 31 qualifying quarters. Grade shot quality before changing the clock target.'],
  TS10: ['How long was the run?', [
    ['Two or more makes','Field-goal points per next shot',1.5,[['Timeout',53/58,'58 shots'],['Other',269/239,'239 shots']],'In 221 of 297 cases New York took a shot between opposing makes.'],
    ['Exactly two','Field-goal points per next shot',1.5,[['Timeout',32/35,'35 shots'],['Other',175/160,'160 shots']],'The difference narrows when longer streaks drop out.'],
  ],'The coach chose when to stop play. This comparison cannot measure a timeout’s effect.'],
  TS11: ['Who recovered the miss?', [
    pct('All shooters','Opponent recoveries',rates('Against NY',7,66,'Elsewhere',237,1994),'New York allowed a slightly smaller share of recoveries.'),
    ['Match shooters','NY advantage in preventing recoveries (percentage points)',10,[['Unmatched',1.28],['Same shooters',6.11]],'Matching shooters widens the apparent advantage across 64 weighted opportunities.'],
  ],'Seven opponent recoveries and five unclassified misses limit the comparison.'],
  TS12: ['Which foul triggered the shots?', [
    ['Foul number','Penalty trips before the final two minutes',8,[['Fifth',3],['Sixth',4],['Seventh',1]],'Five of eight trips came after foul five. Holding later fouls fixed, those five would still draw free throws after removing one earlier foul.'],
    ['Game clock','Penalty attempts after qualifying fourth fouls',20,[['Before final 2 min',16],['Final 2 min',14]],'Late-game fouling follows different incentives. Keep those attempts separate.'],
  ],'These 20 stretches measure exposure. Some awards would still have occurred.'],
  TS13: ['What changes with each wing?', [
    pct('Threes','Three-point share',rates('Bridges',73,170,'Anunoby',67,136),'The Anunoby units took a larger share from three.'),
    pct('At the rim','Rim share',rates('Bridges',59,170,'Anunoby',58,136),'The Anunoby units also took a larger share near the rim.'),
    ['Turnovers','Turnovers per minute',0.4,[['Bridges',0.23,'21 in 90.5 min'],['Anunoby',0.26,'19 in 72.8 min']],'The Bridges units had fewer turnovers per minute.'],
  ],'Brunson off, one wing on. Only three games support matched shot comparisons.'],
  TS14: ['Do ranking ties change the pick?', [
    pct('Original order','Next-game threes covered',rates('By attempts',417,954,'By makes',415,954),'Ranking by attempts covers just two more shots.'),
    pct('Reverse ties','Next-game threes covered',rates('By attempts',433,954,'By makes',423,954),'The ten-shot edge still falls short of the five percentage point target.'),
  ],'The lists picked the same three players in 13 of 24 games under the original rule.'],
  TS15: ['Who projected best at the line?', [
    ['Two-shot return','Estimated points from two attempts',2,[['Anunoby',1.71],['Shamet',1.59],['Brunson',1.59],['Towns',1.55],['Hart',1.38]],'Both rankings favored Anunoby on December 16. Keep multiple receivers available.'],
    ['Prior attempts','Ordinary free throws before that game',160,[['Anunoby',100],['Shamet',41],['Brunson',148],['Towns',123],['Hart',20]],'Shamet and Brunson have similar estimates based on very different samples.'],
  ],'Only one qualifying late trip. The log cannot tell who could get open.'],
};
