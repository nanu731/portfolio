import {codes,ledger} from './nba-draft-ledger.js'

// Require a definite holder. A new protection or swap is a proposed term,
// never an assignment of an existing conditional obligation.
const clearRight=([holder,note],team)=>holder===codes[team]&&!/frozen|unverified|forfeited under/i.test(note)
function retained(team,year){
  return !ledger[year]||Object.values(ledger[year][1]).some(row=>row[0]===codes[team])
}
export function draftOptions(sender,receiver,from=1){
  const list=[]
  if(sender===receiver||!market[sender]||!market[receiver])return list
  for(const [key,d] of Object.entries(ledger)){
    const year=Number(key)
    const spare=Object.values(d[1]).filter(row=>row[0]===codes[sender]).length>1
    const safe=spare||retained(sender,year-1)&&retained(sender,year+1)
    for(const [origin,code] of codes.entries()){
      const base=draftFirst(from,{year,origin})
      if(clearRight(d[2][code],sender))list.push({...base,kind:'Second'})
      if(!clearRight(d[1][code],sender))continue
      const prior=market[sender].first
      if(safe||prior?.year===year&&prior.origin===origin){
        list.push(base)
        if(sender===origin)for(const protect of [1,3,5,10])list.push({...base,protect})
      }
      if(sender===origin&&clearRight(d[1][codes[receiver]],receiver)){
        list.push({...base,kind:'Swap',other:20})
      }
    }
  }
  return list
}
export const pickKey=p=>[p.from,p.year,p.origin,p.kind,p.protect].join('-')
export const pickLabel=p=>p.year+' '+codes[p.origin]+' '+(p.kind==='Swap'?'swap':p.kind==='Second'?'second':p.protect?'first · top '+p.protect+' protected':'first · unprotected')
import {move,side,evaluate} from './nba-negotiation.js'
import {contracts,flags,market,former,slots,outForSeason,kicker} from './nba-market.js'

// Conservative screening on listed salaries only. No exceptions, bonuses or waivers.
export function limit(team,out){
  if(market[team].flat)return out
  // https://cbaguide.com/transactions/trades/tpe/ (2026–27 indexed cushion)
  const ordinary=out<=8846000?2*out+250000:out<=35384000?out+9096000:1.25*out+250000
  // Leave headroom below the first apron. Close teams take no extra salary.
  const room=({0:10000000,1:10000000,10:6000000,13:6000000,25:7500000})[team]
  return room?Math.min(ordinary,out+room):ordinary
}
export function blocked(p,count=1){
  if(!p)return 'Choose a rostered player.'
  if(p.tag.includes('TW'))return 'Two-way contract. Finder screens standard contracts only.'
  if(outForSeason.includes(p.key))return 'Reported out for the season. No active workload assumed.'
  const flag=flags[p.key]||''
  if(flag==='Barred')return 'The NBA barred Milwaukee from trading Gary Trent Jr. on December 19.'
  if(flag==='Unconfirmed')return 'Unconfirmed salary guarantee.'
  if(flag==='Bonus')return 'Bonus treatment unresolved for salary matching.'
  if(flag.startsWith('SR'))return 'Signing restriction'+(flag.slice(3).trim()?' through the reported '+flag.slice(3).trim()+' window.':'.')
  if(flag==='PPP')return 'Poison-pill contract needs asymmetric salary matching.'
  if(['1YB','MOS','NTC'].includes(flag))return 'Player consent is unresolved.'
  if(count>1&&/^(AG|AR|Recent)/.test(flag))return 'Recent acquisition. No aggregation assumed.'
  if(!contracts[p.key])return 'Salary or contract term could not be confirmed.'
  if(!contracts[p.key][1]){
    const [, , ,terms,note]=contracts[p.key]
    if(note)return note+' Withheld from offers.'
    if(terms.startsWith('26–27'))return 'Conditional current pay. Confirm the guarantee before matching.'
    return 'Listed contract. Salary and term need independent confirmation.'
  }
  if(contracts[p.key][4].startsWith('Minimum'))return 'Minimum charge. Matching amount or consent needs verification.'
  if(p.key==='Jalen_Green')return 'Base and matching amounts differ.'
  if(p.net===null)return 'No eligible PF1 forecast.'
  if(!p.min||p.mpg<=0)return 'No current workload. Try a manual rotation.'
  return ''
}
// Allow for rounding in both directions, per contract. Incoming high must fit outgoing low.
export const buffer=150000
export function fits(team,out,incoming,outCount,inCount){
  return incoming+inCount*buffer<=limit(team,out-outCount*buffer)
}
export function finderPool(pool){
  for(const key of outForSeason)if(pool[key])pool[key].unavailable=true
  return pool
}
const role=p=>p.pos.split('/')
const positions=['G','F','C']
const depth=(group,pos)=>group.filter(p=>!outForSeason.includes(p.key)&&p.mpg>=15&&p.min>0&&!p.tag.includes('TW')&&role(p).includes(pos)).length
const lead=p=>p.mpg>=30&&contracts[p.key][0]>=35000000
const draftFirst=(from,pick)=>({...pick,from,kind:'First',slot:15,other:20,protect:0,fall:'Expire',
  secondA:pick.year,secondB:Math.min(2033,pick.year+1)})
const assignment=p=>({...move(p),years:contracts[p.key][1]})
// Stress, not a payroll calculation. No waiver assumed. Allow 20% for a reported kicker.
const stress=list=>list.reduce((n,p)=>n+(kicker.has(p.key)?contracts[p.key][0]*.20:0),0)
const sumPay=list=>list.reduce((s,p)=>s+contracts[p.key][0],0)
// Manual trades stay editable even when a Finder prerequisite fails.
// Check every reachable claim, including the branch outside the test slot.
export function packageHolds(pool,{sides,picks}){
  const holds=new Set()
  const groups=sides.map(s=>s.out.map(m=>pool[m.key]))
  for(const [i,{team}] of sides.entries()){
    const outgoing=groups[i],incoming=groups[1-i]
    const retained=Object.values(pool).filter(p=>p.team===team&&!outgoing.includes(p))
    const count=slots(team,[...retained,...incoming])
    if(count>15||count<14)holds.add(codes[team]+' would have '+count+' standard contracts. Check roster moves.')
    for(const p of outgoing){
      const reason=p.unavailable?'Reported out for the season on Dec 21. Availability is hypothetical.':blocked(p,outgoing.length)
      if(reason)holds.add(p.name+' · '+reason)
      if(former[p.key]?.includes(sides[1-i].team))holds.add(p.name+' cannot return to this former team in the model.')
    }
    if(incoming.length&&outgoing.length===0)holds.add(codes[team]+' needs a separate salary exception or cap room.')
    else if(incoming.length&&[...incoming,...outgoing].every(p=>!blocked(p))&&
      !fits(team,sumPay(outgoing),sumPay(incoming)+stress(incoming),outgoing.length,incoming.length))
      holds.add(codes[team]+' exceeds the buffered salary limit.')
  }
  for(const p of picks){
    const sender=sides[p.from].team,receiver=sides[1-p.from].team
    const options=draftOptions(sender,receiver)
    function verify(year,kind,branch){
      const row=ledger[year]?.[kind==='Second'?2:1][codes[p.origin]]
      if(options.some(q=>q.year===year&&q.origin===p.origin&&q.kind===kind))return
      const issue=!row?'Outside ledger.':!clearRight(row,sender)?row[1]||'Not held by '+codes[sender]+'.':'Check retained firsts and swap rights.'
      holds.add(branch+codes[p.origin]+' '+year+' '+kind+' · '+issue)
    }
    verify(p.year,p.kind,'')
    if(p.kind!=='First'||!p.protect)continue
    const branch=p.slot<=p.protect?'Selected fallback · ':'Possible fallback · '
    if(p.fall==='Roll')verify(p.year+1,'First',branch)
    if(p.fall==='Seconds')for(const y of [p.secondA,p.secondB])verify(y,'Second',branch)
  }
  return [...holds]
}
function compare(a,b){
  return b.tier-a.tier||a.misses-b.misses||b.cushion-a.cushion||b.fit-a.fit||a.cost-b.cost||
    b.reports[0].delta-a.reports[0].delta||a.team-b.team
}
function packages(group,pairs){
  const result=group.map(p=>[p])
  if(pairs)group.forEach((p,i)=>group.slice(i+1).forEach(q=>result.push([p,q])))
  return result
}
export function searchOffers(pool,id,opt={}){
  const target=pool[id],reason=blocked(target)
  const clubs=[],offers=[]
  if(opt.right!=null&&typeof opt.right!=='string')return {reason:'Invalid pick selection.',clubs,offers,tested:0}
  if(reason)return {reason,clubs,offers,tested:0}
  if(!opt.thin&&target.min<100)return {reason:'Under 100 current minutes. Enable thin samples in More Filters to explore.',clubs,offers,tested:0}
  const groups=market.map(()=>[])
  for(const p of Object.values(pool))groups[p.team].push(p)
  const home=groups[target.team]
  const capacity=slots(target.team,home)<15
  const seller=side(target.team,opt.plan||market[target.team].plan)
  if(opt.min!=null)seller.margin=opt.min
  seller.out=[assignment(target)]
  const pay=contracts[id][0]
  const homeDepth=positions.map(pos=>depth(home,pos))
  for(const profile of market){
    const team=profile.team
    if(team===target.team)continue
    if(opt.right&&opt.partner!==team)continue
    const requested=opt.right
      ?(opt.right.startsWith('0-')?draftOptions(target.team,team,0):draftOptions(team,target.team)).find(p=>pickKey(p)===opt.right)
      :null
    if(opt.right&&(!requested||opt.noDraft||opt.needPick&&(requested.kind!=='First'||!requested.from)))continue
    const roster=groups[team],plan=opt.plans?.[team]||profile.plan
    const club={team,plan,screened:0,eligible:0,rejected:{},best:null}
    clubs.push(club)
    const reject=why=>{club.rejected[why]=(club.rejected[why]||0)+1}
    const before=positions.map(pos=>depth(roster,pos))
    const usable=roster.filter(p=>!blocked(p))
    // A single outgoing player cannot offset two incoming standard contracts on a full roster.
    const pairs=capacity&&!opt.singles&&(slots(team,roster)>14||!profile.flat)
    // Compare young-minute deficits only within one like-for-like goal.
    const youthOnly=o=>seller.margin==null&&o.misses===1&&o.reports[0].terms.some(t=>t.name==='Young minutes'&&t.selected==='Missed')
    let closest
    for(const incoming of packages(usable,pairs)){
      club.screened++
      if(former[id]?.includes(team)||incoming.some(p=>former[p.key]?.includes(target.team))){reject('Return to prior club');continue}
      if(incoming.some(p=>blocked(p,incoming.length))){reject('Aggregation restriction');continue}
      const back=sumPay(incoming)
      const bonuses=[stress([target]),stress(incoming)]
      if(!fits(target.team,pay,back+bonuses[1],1,incoming.length)||!fits(team,back,pay+bonuses[0],incoming.length,1)){reject('Salary screen');continue}
      if(Math.abs(target.mpg-incoming.reduce((n,p)=>n+p.mpg,0))>24){reject('Over 24 minutes of displacement');continue}
      if(!opt.thin&&incoming.some(p=>p.min<100)){reject('Under 100 current minutes');continue}
      if(opt.position&&!incoming.some(p=>role(p).includes(opt.position))){reject('Position filter');continue}
      if(opt.maxAge&&incoming.some(p=>p.age>opt.maxAge)){reject('Age filter');continue}
      // Never assume another club shops a productive high-minute anchor or a young starter.
      if(incoming.some(p=>p.mpg>=28&&(p.age<=23||p.net>=3.5)||(lead(p)&&!lead(target)))){reject('Protected core');continue}
      if(lead(target)&&!incoming.some(p=>p.mpg>=26&&p.min>=200&&(contracts[p.key][0]>=.75*pay||p.age<=25))){reject('No established lead return');continue}
      // Do not turn a productive young starter into a low-minute veteran on a short-term gain.
      if(target.age<=25&&target.mpg>=28&&!incoming.some(p=>p.age<=26&&p.mpg>=24&&contracts[p.key][1]>=2)){
        reject('No young starter with two listed years');continue
      }
      if(lead(target)&&target.net>=3.5&&target.age<=30&&!incoming.some(p=>p.age<=30&&p.mpg>=26&&contracts[p.key][1]>=2)){
        reject('No prime-age lead with two listed years');continue
      }
      const difference=positions.map(pos=>depth([target],pos)-depth(incoming,pos))
      if(difference.some((v,j)=>before[j]+v<Math.min(1,before[j])||homeDepth[j]-v<Math.min(1,homeDepth[j]))){
        reject('Last rotation option at a position');continue
      }
      const needs=positions.filter((pos,j)=>before[j]<3&&difference[j]>0)
      const buyer=side(team,plan)
      buyer.out=incoming.map(assignment)
      const state={sides:[seller,buyer],picks:[]}
      if(requested){
        state.picks.push({...requested})
      }else if(plan==='Rebuild'){
        if(!opt.sendFirst||!market[seller.team].first||opt.needPick||seller.firsts>0){
          reject('Partner wants a first from you');continue
        }
        state.picks.push(draftFirst(0,market[seller.team].first))
      }
      let result=evaluate(pool,state)
      if(result.reason){reject('Minutes cannot balance');continue}
      let [own,other]=result.reports
      if(other.selected!=='Met'){reject(other.terms.find(t=>t.selected!=='Met')?.name+' below partner minimum');continue}
      // A first requires a substantial basketball upgrade across rotations, or it stays home.
      // Use an unprotected scenario. Slot 15 is a placeholder, never a predicted draft result.
      if(requested?.from===1&&(plan!=='Contend'||other.low<1||other.base<=0||target.mpg<24||target.min<200||contracts[id][1]<2)){
        reject('Too little return for requested right');continue
      }
      if(!requested&&!opt.noDraft&&profile.first&&plan==='Contend'&&other.low>=1&&other.base>0&&
          target.mpg>=24&&target.min>=200&&contracts[id][1]>=2&&
          (opt.needPick||seller.firsts>0||own.delta<=-1)){
        state.picks.push(draftFirst(1,profile.first))
        result=evaluate(pool,state)
        if(result.reason){reject('Draft conflict');continue}
        ;[own,other]=result.reports
      }
      if(opt.needPick&&state.picks[0]?.from!==1){reject('No modeled first');continue}
      if(opt.safe&&result.reports.some(r=>Math.min(r.low,...r.baseSpan)<-1e-9)){
        reject('Downside below zero');continue
      }
      if(opt.both&&own.selected!=='Met'){reject('Your minimums');continue}
      if(state.picks[0]?.from===0&&(own.low<1||own.base<=0||!incoming.some(p=>p.mpg>=24&&p.min>=200&&contracts[p.key][1]>=2))){
        reject('Too little return for your first');continue
      }
      const tier=own.selected!=='Met'?0:result.reports.every(r=>r.status==='Met')?2:1
      const cushion=seller.margin==null?own.delta:buyer.margin==null?own.delta-seller.margin:Math.min(own.delta-seller.margin,other.delta-buyer.margin)
      // Count control once for the entire package. No implicit exchange rate between picks and points.
      const misses=new Set(own.terms.filter(t=>t.selected!=='Met').map(t=>t.name.endsWith(' control')?'Control':t.name)).size
      const offer={team,plan,misses,state,reports:result.reports,bonuses,salary:[pay,back],tier,
        cushion,needs,fit:needs.length,cost:incoming.length+state.picks.length,
        refill:incoming.length>1&&slots(team,roster)===14}
      if(youthOnly(offer)&&(!closest||own.youth>closest.reports[0].youth||
         own.youth===closest.reports[0].youth&&compare(offer,closest)<0))closest=offer
      club.eligible++
      if(!club.best||compare(offer,club.best)<0)club.best=offer
    }
    if(closest&&youthOnly(club.best)&&closest!==club.best){
      closest.alternative=club.best
      club.best=closest
    }
    if(club.best)offers.push(club.best)
  }
  return {clubs,offers:offers.sort(compare),tested:clubs.reduce((n,c)=>n+c.screened,0),capacity}
}

// Shared eligibility rules for the offline league scan.
export {positions,depth,lead,assignment,stress,sumPay}
