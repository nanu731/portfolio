// Grades describe fit to goals. Finder retains its own ordering.
export const scale={
  A:[90,100,'Meets every goal across the settings tested'],
  B:[80,89,'Meets every goal here, but the result can change'],
  C:[70,79,'Falls short here, but no single requirement fails every test'],
  D:[60,69,'One requirement always falls short or the goals can’t be met together'],
  F:[0,59,'Multiple requirements fall short in every test']
}
export function letterFor(score){
  const band=Object.keys(scale).find(k=>score>=scale[k][0])
  if(band==='F')return band
  const points=score-scale[band][0]
  return band+(points>=7?'+':points<3?'−':'')
}
// Illustrative display rubric. Goal checks decide the band first, so an
// extra pick or minutes can never compensate for missing another target.
function pointsFor(band,terms){
  const distances=new Map()
  for(const t of terms){
    const key=t.name.endsWith(' control')?'Control':t.name
    const unit=key==='Margin'?1:Math.max(1,Math.abs(t.goal))
    const distance=(t.value-t.goal)/unit
    // Each incoming player must qualify. Count the shortest term once.
    distances.set(key,Math.min(distances.get(key)??Infinity,distance))
  }
  const values=[...distances.values()]
  const share=band==='A'||band==='B'
    ?values.reduce((sum,x)=>sum+Math.max(0,x)/(1+Math.max(0,x)),0)/values.length
    :1/(1+values.reduce((sum,x)=>sum+Math.max(0,-x),0))
  const [floor,ceiling]=scale[band]
  const raw=floor+(ceiling-floor)*share
  const score=Number(raw.toFixed(1))
  return {band,raw,score,letter:letterFor(score)}
}
export function grade(r,custom=false){
  const {terms,delta}=r
  const unavailable={band:'—',letter:'—',score:null,raw:null}
  if(!terms.length)return {...unavailable,label:'No goal',why:'Choose a team goal to grade this return.'}
  if(terms.some(t=>t.status==='Unknown'))
    return {...unavailable,label:'Missing terms',why:'The incoming contract length is unknown.'}
  const misses=terms.filter(t=>t.status==='Missed')
  const count=new Set(misses.map(t=>t.name.endsWith(' control')?'Control':t.name)).size
  if(r.conflict&&count<2)return {...pointsFor('D',terms),label:'Goals clash',why:'No tested lineup gives young players enough time while protecting the scoring margin.'}
  const missed=terms.find(t=>t.selected==='Missed')
  const fragile=terms.find(t=>t.status==='Conditional')
  const band=count>1?'F':count?'D':missed?'C':fragile?'B':'A'
  const label={A:'Strong fit',B:'Passes here',C:'Falls short here',D:'Misses a goal',F:'Poor fit'}[band]
  const key=misses[0]||missed||fragile
  const youth=terms.find(t=>t.name==='Young minutes')
  const first=terms.some(t=>t.name==='Net firsts')
  let why
  if(custom){
    const target=key?.name.toLowerCase()
    why=missed?'The selected lineup falls short on '+missed.name.toLowerCase():
      fragile?'The selected lineup meets the targets, but '+target+' can fall short in another scenario':
      'The selected package meets the targets across the tested rotations'
  }else if(!youth){
    const size=Math.abs(delta)
    const amount=size<.5?'less than half a point':size<1?'less than a point':
      'about '+Number(size.toFixed(1))+(Number(size.toFixed(1))===1?' point':' points')
    const uncertain=band==='B'||band==='C'
    const lineup=r.low< -1e-9&&r.high>=-1e-9
    const caveat=uncertain?', but '+(lineup?'a different rotation':'another team projection')+' could flip the result':
      band==='D'?', with a loss in every lineup tested':', meeting the goal in every test'
    why='Their scoring margin '+(size<=1e-9?'holds steady':(delta>0?'improves':'drops')+' by '+amount+' per game')+caveat
  }else if(count>1){
    why='The return falls short on '+[...new Set(misses.map(t=>t.name==='Young minutes'?'playing time for young players':
      t.name==='Net firsts'?'first-round picks':t.name==='Margin'?'scoring margin':'contract length'))].join(' and ')
  }else if(!key){
    const gained='Players 25 and under gain about '+Math.round(r.youth)+' minutes a game'
    why=first?gained+', plus the team nets a first and at least two seasons with each newcomer':
      gained+(delta< -1e-9?', and the scoring margin stays within a point of where it started':' while the team protects its scoring margin')
  }else if(key.name==='Young minutes'){
    why=band==='B'?'Players 25 and under gain enough time here, but a lineup change could leave them short of '+youth.goal+' extra minutes a game':
      'Players 25 and under fall short of the '+youth.goal+' extra minutes per game they want'+(band==='C'?' in this lineup':' in every tested lineup')
  }else if(key.name==='Net firsts'){
    why='They need to come away with one more first-round pick than they send'
  }else if(key.name==='Margin'){
    why=band==='B'?'The scoring margin stays within budget here, but a different lineup or team estimate could push it below the target':
      'The projected scoring margin drops by more than the one point per game they can give up'+(band==='C'?' in this scenario':'')
  }else{
    why=key.name.replace(/ control$/,'')+' brings less than the two seasons they want from each incoming player'
  }
  return {...pointsFor(band,terms),label,why:why+'.'}
}
