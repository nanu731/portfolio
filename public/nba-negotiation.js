// Pure scenario calculations. No fitted parameters or inferred team objectives.
export const goals={
  Contend:{margin:0,youth:null,firsts:null,years:null,cap:25},
  Retool:{margin:-1,youth:10,firsts:null,years:null,cap:25},
  Rebuild:{margin:null,youth:15,firsts:1,years:2,cap:25},
  Explore:{margin:null,youth:null,firsts:null,years:null,cap:25}
}
export function catalog({rosters,players,ages}){
  return Object.fromEntries(rosters.flatMap(({players:list},team)=>list.map(([name,pos,tag,key])=>{
    const [id,games,min,g0,m0,prior,role,update,m1]=players[key]
    const mpg=games?min/games:g0?m0/g0:0
    const rated=Number.isInteger(id)&&!!(games||g0||m1)&&[prior,role,update].every(Number.isFinite)
    return [key,{key,name,pos,tag,team,age:ages[key],min,games,id,prior,role,update,
      base:rated?prior+role:null,net:rated?prior+role+update:null,
      mpg:Math.min(48,Math.round(mpg*2)/2)}]
  })))
}
export function move(p){
  return {key:p.key,keep:p.mpg,get:p.mpg,available:100,years:null,linked:false}
}
export function side(team,plan='Explore'){
  return {team,plan,...goals[plan],out:[],priority:''}
}
export function sample(pool){
  const sides=[side(1,'Rebuild'),side(13,'Contend')]
  sides[0].out.push(move(pool.Derrick_White))
  sides[1].out.push(move(pool.Walker_Kessler))
  return {sides,picks:[]}
}
const total=arr=>arr.reduce((a,b)=>a+b,0)
export const inRange=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
export const validStep=(x,a,b,step=1)=>inRange(x,a,b)&&Math.abs(x/step-Math.round(x/step))<=1e-7
const whole=(x,a,b)=>Number.isInteger(x)&&inRange(x,a,b)
function check(ok,reason){if(!ok)throw Error(reason)}
export function draft(sides,picks){
  const seconds=new Set(), used=new Set(), slots=new Set(), warnings=[]
  const rights=sides.map(()=>({min:0,max:0,now:0,seconds:0,swaps:0,up:0,lost:0,worst:0}))
  function claim(origin,year,slot){
    check(whole(origin,0,29)&&whole(year,2027,2033),'Use an origin and a draft from 2027 to 2033, including any rollover.')
    const id=origin+'-'+year
    check(!used.has(id),'Overlapping '+year+' firsts. Resolve ownership and earlier swap priority or remove a claim.')
    used.add(id)
    if(slot!==undefined){
      check(whole(slot,1,30),'Enter a slot from 1 to 30.')
      const key=year+'-'+slot
      check(!slots.has(key),'Two picks cannot have the same slot in '+year+'. Change one slot.')
      slots.add(key)
    }
  }
  const branches=picks.map(p=>{
    const {from,origin,year,slot,protect,other,kind,fall}=p
    check(from===0||from===1,'Choose the sending side.')
    const give=rights[from],get=rights[1-from]
    if(kind==='Second'){
      const id=origin+'-'+year
      check(whole(origin,0,29)&&whole(year,2027,2033)&&!seconds.has(id),'Choose a unique second from 2027 to 2033.')
      seconds.add(id);give.seconds--;get.seconds++
      return {text:year+' second conveys',alt:'Unprotected second. Check prior rights.'}
    }
    check(whole(slot,1,30)&& (kind!=='Swap'||whole(other,1,30)),'Enter every slot from 1 to 30.')
    claim(origin,year,slot)
    if(origin!==sides[from].team)warnings.push(year+' outside first. Trace the full chain of ownership.')
    if(year===2033)warnings.push('2033 first. Check second-apron freeze and release history.')
    if(kind==='Swap'){
      claim(sides[1-from].team,year,other)
      get.swaps++;give.worst+=29
      const gain=Math.max(0,other-slot)
      get.up+=gain;give.up-=gain;give.lost+=gain
      return {text:gain?'Exercise · move up '+gain+' slots':'Decline · keep own first',alt:'Better slot only. No extra first.'}
    }
    check(kind==='First'&&whole(protect,0,29)&&!(protect>=12&&protect<=15),'Choose a valid protection outside top 12–15.')
    check(!protect||['Roll','Seconds','Expire'].includes(fall),'Specify the fallback.')
    const roll=protect>0&&fall==='Roll'
    if(roll){
      claim(origin,year+1)
      if(year===2032)warnings.push('2033 rollover. Check second-apron freeze.')
    }
    if(protect&&fall==='Seconds'){
      for(const y of [p.secondA,p.secondB]){
        const id=origin+'-'+y
        check(whole(y,year,2033)&&!seconds.has(id),'Choose two distinct, unclaimed fallback seconds from the origin, no earlier than the protected pick.')
        seconds.add(id)
      }
    }
    const held=slot<=protect
    const fallback=roll?'Unprotected '+(year+1)+' first':fall==='Seconds'?'Seconds in '+p.secondA+' and '+p.secondB:'No return'
    const floor=Number(!protect||roll),scenario=Number(!held||roll)
    get.min+=floor;get.max++;get.now+=scenario
    give.min--;give.max-=floor;give.now-=scenario
    if(held&&fall==='Seconds'){get.seconds+=2;give.seconds-=2}
    return {text:held?fallback:year+' first conveys',alt:protect?'1–'+protect+' → '+fallback+' · '+(protect+1)+'–30 → first conveys':'No protection'}
  })
  sides.forEach((_,i)=>{
    // Distinct draft positions. Allocate the tightest deadlines first.
    // Outgoing picks can miss at the low slots, incoming picks can
    // convey at the high slots. Their assigned slots cannot overlap.
    for(let year=2027;year<=2033;year++){
      const uncertain=picks.filter(p=>p.year===year&&p.kind==='First'&&p.protect&&p.fall!=='Roll')
      const losses=uncertain.filter(p=>p.from===i).map(p=>p.protect)
      const gains=uncertain.filter(p=>p.from!==i).map(p=>30-p.protect)
      const excess=limits=>limits.length-limits.sort((a,b)=>a-b).reduce((n,x)=>n+(n<x),0)
      const adjustment=excess(losses)+excess(gains)
      rights[i].max-=adjustment
      rights[1-i].min+=adjustment
    }
    // Only adjacent years on distinct obligations warrant a package warning.
    const years=picks.filter(p=>p.from===i&&p.kind==='First').map(p=>[p.year,...(p.protect&&p.fall==='Roll'?[p.year+1]:[])])
    if(years.some((a,j)=>years.slice(j+1).some(b=>a.some(y=>b.some(z=>Math.abs(y-z)===1)))))
      warnings.push('Side '+(i+1)+' may send consecutive firsts. Verify retained firsts in every branch under Stepien.')
  })
  return {rights,branches,warnings:[...new Set(warnings)]}
}
function rotation(pool,a,b){
  const row=(m,out)=>{
    const p=pool[m.key],minutes=(out?m.keep:m.get)*m.available/100
    return {p,before:out?minutes:0,after:out?0:minutes}
  }
  const moved=[...a.out.map(m=>row(m,true)),...b.out.map(m=>row(m,false))]
  const stay=Object.values(pool).filter(p=>p.team===a.team&&!p.unavailable&&!a.out.some(m=>m.key===p.key))
  const group=stay.filter(p=>p.min&&p.net!==null).sort((x,y)=>y.min-x.min||x.id-y.id).slice(0,4)
  const fixed=stay.filter(p=>!group.includes(p))
  const freed=total(moved.map(r=>r.before)),balance=freed-total(moved.map(r=>r.after))
  const each=(240-freed-96)/fixed.length
  check(group.length===4&&inRange(each,0,48)&&Math.abs(balance)<=96,'Cannot balance 240 minutes. Reduce the package workloads or bring the two totals closer.')
  const unchanged=fixed.map(p=>({p,before:each,after:each}))
  function calc(order){
    let rest=balance
    const shifts={}
    for(const p of order){shifts[p.key]=Math.min(24,Math.max(-24,rest));rest-=shifts[p.key]}
    const peers=group.map(p=>({p,before:24,after:24+(shifts[p.key]??rest/(4-order.length))}))
    const rows=[...moved,...peers,...unchanged]
    for(const f of ['before','after'])check(rows.every(r=>inRange(r[f],0,48))&&Math.abs(total(rows.map(r=>r[f]))-240)<1e-7,'Invalid minutes.')
    const sum=(fn)=>total(rows.filter(r=>r.before!==r.after).map(({p,after,before})=>fn(p)*(after-before)))
    return {rows,delta:sum(p=>p.net)/48,base:sum(p=>p.base)/48,youth:sum(p=>Number(p.age<=a.cap))}
  }
  const selected=group.find(p=>p.key===a.priority)
  const main=calc(selected?[selected]:[])
  const span=fn=>{
    const order=group.slice().sort((x,y)=>fn(x)-fn(y))
    return [calc(order),calc(order.reverse())]
  }
  const margins=span(p=>p.net).map(s=>s.delta)
  const youth=span(p=>p.age<=a.cap).map(s=>s.youth)
  // For each feasible number of young minutes, give the best ratings
  // first priority within each age band (reverse when removing time).
  // The optimum is at a breakpoint or exactly on the requested floor.
  function ceiling(field){
    let joint=null
  if(a.youth!=null&&a.margin!=null&&Math.max(...youth)>=a.youth-1e-9){
    const direction=Math.sign(balance)
    const best=group.slice().sort((x,y)=>direction*(y[field]-x[field]))
    const free=sumYoung=>Math.max(0,(a.youth-optimum.youth)*direction+sumYoung)
    const young=best.filter(p=>p.age<=a.cap),old=best.filter(p=>p.age>a.cap)
    const optimum=calc(best)
    joint=field==='net'?optimum.delta:optimum.base
    if(optimum.youth<a.youth-1e-9){
      const shifted=total(optimum.rows.filter(x=>young.includes(x.p)).map(x=>Math.abs(x.after-x.before)))
      const needed=free(shifted)
      const gain=(arr,n)=>total(arr.map((p,j)=>Math.min(24,Math.max(0,n-24*j))*p[field]*direction/48))
      joint+=gain(young,needed)+gain(old,Math.abs(balance)-needed)-gain(young,shifted)-gain(old,Math.abs(balance)-shifted)
    }
  }
    return joint
  }
  const joint=ceiling('net'),jointBase=ceiling('base')
  const baseSpan=span(p=>p.base).map(s=>s.base)
  const ages=[0,2,4].map(t=>['before','after'].map(f=>{
    const weighted=fn=>total(main.rows.map(r=>r[f]*fn(r.p.age+t)))/240
    return {mean:weighted(n=>n),older:100*weighted(n=>n>=30),senior:100*weighted(n=>n>=35)}
  }))
  return {...main,joint,jointBase,baseSpan,group,balance,ages,low:Math.min(...margins),high:Math.max(...margins),
    youngLow:Math.min(...youth),youngHigh:Math.max(...youth),priority:selected?.key||''}
}
export function evaluate(pool,state,failed=false){
  try{
    if((failed===true||failed==='prerequisite')&&state.prerequisite)return {reason:'Prerequisite failed. The entire package is blocked. Keep both rosters.'}
    const active=x=>!(failed===true||failed==='linked')||!x.linked
    const sides=state.sides.map(s=>({...s,out:s.out.filter(active)}))
    check(sides.length===2&&sides[0].team!==sides[1].team,'Choose two different teams.')
    const picks=state.picks.filter(active)
    const d=draft(sides,picks)
    const seen=new Set()
    for(const s of sides){
      check(whole(s.team,0,29)&&whole(s.cap,18,40)&&
        (s.margin===null||validStep(s.margin,-50,50,.1))&&(s.youth===null||validStep(s.youth,-240,240,.5))&&
        (s.maxLoss==null||whole(s.maxLoss,0,203))&&(s.firsts===null||whole(s.firsts,-20,20))&&(s.years===null||whole(s.years,1,6)),'Check goal limits or clear an optional floor.')
      for(const m of s.out){
        const p=pool[m.key]
        check(p&&p.team===s.team&&!seen.has(p.id),'Check duplicate or wrong-team players.')
        check(p.net!==null,p.name+' has no supported forecast. Remove the player to compare margins.')
        seen.add(p.id)
        check([m.keep,m.get].every(n=>validStep(n,0,48,.5))&&validStep(m.available,0,100)&&
          (m.years===null||whole(m.years,1,6)),'Check '+p.name+' minutes (0–48 in halves), availability (0–100%) and control (1–6 seasons).')
      }
    }
    const reports=sides.map((s,i)=>{
      const other=sides[1-i],r=rotation(pool,s,other),terms=[],rights=d.rights[i]
      function floor(name,goal,value,low=value,high=value,alt=value){
        if(goal===null)return
        const flips=alt!==null&&((alt>=goal-1e-9)!==(value>=goal-1e-9))
        const status=value===null?'Unknown':flips?'Conditional':high<goal-1e-9?'Missed':low<goal-1e-9?'Conditional':'Met'
        const selected=value===null?'Unknown':value>=goal-1e-9?'Met':'Missed'
        terms.push({name,goal,value,status,selected,low,high,short:value===null?null:Math.max(0,goal-value),
          flips})
      }
      floor('Margin',s.margin,r.delta,Math.min(r.low,...r.baseSpan),Math.max(r.high,...r.baseSpan),r.base)
      floor('Young minutes',s.youth,r.youth,r.youngLow,r.youngHigh)
      floor('Net firsts',s.firsts,rights.now,rights.min,rights.max)
      if(s.signing)floor('Outside signing',1,failed===true||failed==='signing'+i?0:1)
      if(s.maxLoss!=null)floor('Swap budget',0,s.maxLoss-rights.lost,s.maxLoss-rights.worst,s.maxLoss)
      const conflict=r.joint!==null&&Math.max(r.joint,r.jointBase)<s.margin-1e-9&&Math.max(r.high,...r.baseSpan)>=s.margin-1e-9
      if(!other.out.length)floor('Control',s.years,0)
      for(const m of other.out)floor(pool[m.key].name+' control',s.years,m.years)
      const status=conflict?'Missed':['Missed','Unknown','Conditional','Met'].find(label=>terms.some(t=>t.status===label))||'Open'
      const selected=['Missed','Unknown','Met'].find(label=>terms.some(t=>t.selected===label))||'Open'
      return {...r,conflict,terms,rights,status,selected}
    })
    const impossible=sides.every(s=>s.firsts!=null)&&sides[0].firsts+sides[1].firsts>0
    if(impossible)d.warnings.push('Net firsts must balance. These two minimums cannot both be met.')
    return {...d,reports,impossible,active:{sides,picks}}
  }catch(e){return {reason:e.message}}
}
