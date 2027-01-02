import D from '../data/knicks-ppp.json';
// Only public summaries. Coverage keeps opponent scores and possessions fixed.
const root=document.querySelector('[data-evidence="PPP"]')
const $=id=>root.querySelector('#'+id), rates=D.shots, zones=['0–4 ft','5–9 ft','10–15 ft','16+ ft two','Corner three','Arc three']
function pct(x){return (100*x).toFixed(1)+'%'}
function num(x){return x==null?'–':Number(x).toFixed(3)}
const names=Object.keys(D.tracking).sort()
for(let n of names)$('player').add(new Option(n,n))
$('player').value='Karl-Anthony Towns'
function row(name,width,desc,mark){
return '<div class="row"><span>'+name+'</span><div class="track"><i style="width:'+width+'%"></i>'+(mark?'<b style="left:'+mark+'%"></b>':'')+'</div><span>'+desc+'</span></div>'}
$('wins').innerHTML=[['Under 110',3,12],['110 to under 120',4,9],['120 to under 130',5,5],['130 or more',3,3]].map(([l,w,n])=>row(l,w/n*100,w+' of '+n+' wins')).join('')

// Keep the shot budget conditional on the observed free throws and attempts.
function render(){
const target=+$('goal').value, cut=(target*2781/100-464)/2541, n=$('player').value, U=rates.filter(x=>x.name===n), goal=D.goals[target-100], flags=goal.covered,count=l=>l.filter(Boolean).length
$('val').textContent=target
$('score').innerHTML='<h3>'+count(flags)+' of 29 scores covered</h3>'+count(flags.slice(0,19))+' of the first 19 · '+count(flags.slice(19))+' of the last 10'
$('tiles').innerHTML=[flags.slice(0,19),flags.slice(19)].map(group=>'<div>'+group.map(ok=>ok?'<span class="hit">✓</span>':'<span>–</span>').join('')+'</div>').join('')
$('observed').textContent=goal.played?'New York won '+goal.wins+' of '+goal.played+' games at or above '+target+'.':'No games reached '+target+'.'
$('budget').innerHTML='<strong>'+num(cut)+'</strong>field points per shot<br><br>'+pct(cut/3)+' on threes · '+pct(cut/2)+' on twos'
$('warning').textContent='That average would reach your goal in '+goal.reached+' of 29 games at each game’s actual volume.'
let eligible=rates.filter(x=>x.n>=60).sort((a,b)=>a.rate-b.rate), clear=eligible.filter(x=>x.h*x.value/x.n>=cut), c=clear[0]
$('short').textContent=c?clear.length+' of '+eligible.length+' high-volume locations cleared the line. The closest above it was '+c.name+' · '+c.zone+' at '+num(c.rate)+'. These are past results.':'None of the 16 high-volume locations cleared the line.'
$('playername').textContent=n
const lookup=i=>U.find(x=>x.zone===zones[i]), label=i=>lookup(i)?num(lookup(i).rate)+(lookup(i).n<60?'*':''):'–'
$('court').innerHTML='<svg aria-hidden="true" viewBox="0 0 400 310"><path d="M8 8H392V302H8Z" fill="#e7daba" stroke="#104829"/><path d="M31 8V115 A182 182 0 0 0 369 115V8 M138 8V155H262V8 M138 155A62 62 0 0 0 262 155" fill="none" stroke="white" stroke-width="3"/><circle cx="200" cy="48" r="9" fill="none" stroke="#943913" stroke-width="4"/><path d="M176 35H224 M20 51H40 M20 51L26 45 M20 51L26 57 M20 65V94 M380 65V94" stroke="#104829" stroke-width="3"/>'+[[200,76],[200,117],[200,166],[200,203],[79,53],[200,268]].map(([x,y],i)=>'<text x="'+x+'" y="'+y+'">'+(i===4?'Corners':zones[i])+'<tspan x="'+x+'" dy="16">'+label(i)+'</tspan></text>').join('')+'</svg>'
$('bars').innerHTML=zones.map((z,i)=>{let r=lookup(i);return row(z,r?r.rate/3*100:0,label(i)+(r?'<small>'+r.h+' of '+r.n+'</small>':''),cut/3*100)}).join('')
$('forecast').innerHTML='<table><thead><tr><th>Shot</th><th>Team</th><th>Blend</th><th>Actual</th></tr></thead><tbody>'+D.prediction.filter(r=>r[0]===n).map(r=>'<tr><td>'+r[1]+'</td><td>'+num(r[3])+'</td><td>'+num(r[4])+'</td><td>'+num(r[6])+'</td></tr>').join('')+'</tbody></table>'
let tr=D.tracking[n]
$('release').innerHTML='<h3>How he took threes</h3>'+['CATCH_SHOOT','PULL_UP'].map((k,i)=>{let t=tr[k];return t&&t[1]?row(i?'Pull-up':'Catch-and-shoot',t[0]/t[1]*100,num(3*t[0]/t[1])+(t[1]<60?'*':'')+'<small>'+t[0]+' of '+t[1]+'</small>',cut/3*100):''}).join('')+'<small>'+ (tr.total[1]?(tr.unknown?tr.unknown[1]+' other attempts. ':'')+'All locations combined, including overtime.':'No recorded threes.')+'</small>'
$('list').innerHTML='<table><thead><tr><th>Player / shot</th><th>Makes</th><th>Points / shot</th></tr></thead><tbody>'+eligible.reverse().map(r=>'<tr><td>'+r.name+'<small>'+r.zone+'</small></td><td>'+r.h+'/'+r.n+'</td><td>'+num(r.rate)+'<small>'+(r.h*r.value/r.n>=cut?'Above or level':'Below')+'</small></td></tr>').join('')+'</tbody></table>'
$('splits').innerHTML=U.length?U.map(r=>'<p><b>'+r.zone+' · '+num(r.rate)+'</b><br>First 19 · '+num(r.first[2])+' / Last 10 · '+num(r.last[2])+'<small>2024–25 · '+num(r.earlier[2])+' / 2025–26 · '+num(r.prior[2])+'<br>Current range · '+(r.n>=60?r.cluster.map(num).join(' to '):'Too few shots')+'</small></p>').join(''):'No attempts in this set.'
}

// A separate hypothetical pass, independent of the team goal.
function scenario(){
let p=+$('pass').value/100,r=+$('risk').value/100,v=p*(1-r)
$('pv').textContent=p.toFixed(2);
$('rv').textContent=pct(r)
$('scenario').innerHTML='<strong>'+num(v)+'</strong>expected points from passing<p>A shot that ends the trip needs '+pct(v/3)+' from three or '+pct(v/2)+' from two to match that pass.</p>'
}
$('goal').oninput=render;
$('player').onchange=render;
$('pass').oninput=scenario;
$('risk').oninput=scenario;render();scenario()
root.querySelector('.simulation').hidden=false
