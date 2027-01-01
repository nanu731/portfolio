// Keep the reviewed project calculators and controls attached to their pages.
const $=(selector,root=document)=>root.querySelector(selector)
const all=(selector,root=document)=>[...root.querySelectorAll(selector)]
const slug=location.pathname.split('/')[2]
const main=$('main')
const intro=main.firstElementChild
const route=$('.study-route',intro)
const title=$('h1',intro)

function fold(label,nodes){
  const items=nodes.filter(Boolean)
  if(!items.length)return
  const box=document.createElement('details')
  box.className='more-study'
  const control=document.createElement('summary')
  control.textContent=label
  items[0].before(box)
  box.append(control,...items)
  return box
}
function observe(el,update){
  if(!el)return
  const observer=new MutationObserver(run)
  function run(){
    observer.disconnect()
    update(el)
    observer.observe(el,{childList:true,subtree:true})
  }
  run()
}
function shorten(text){
  const italic=document.createElement('i')
  const parts=text.split('|')
  italic.textContent=parts[1]
  title.replaceChildren(parts[0],italic)
}
if(route){
  const guide=$('summary',route)
  guide.textContent='Quick guide'
  const menu=$('.std-section-menu',intro)
  if(menu)route.append(menu)
  const jump=$('.ta-jump',intro)
  if(jump)route.append(jump)
  const resources=document.createElement('div')
  resources.className='study-resources'
  resources.append(route)
  const engine=$('.std-engine')||$('#results')
  if(engine)engine.after(resources)
  else intro.append(resources)
}
switch(slug){
case 'nba-shot-selection-analytics':{
  shorten('NBA |shot selection')
  const plot=$('.explorer-plot')
  plot.after($('.compare-entry'))
  const controls=$('.controls-panel')
  $('.view-controls legend',controls).textContent='Court view'
  const status=$('#player-status')
  observe(status,s=>s.classList.toggle('quiet-loaded',/loaded\.$/.test(s.textContent.trim())))
  break
}
case 'nba-player-comparison':{
  shorten('Compare |shot mixes')
  $('.shared-controls + p').textContent='Both courts use the same color and size scales.'
  const area=$('.std-selection-area')
  observe(area,()=>{
    const b=$('.std-selected-row:nth-child(2)',area)
    if(!b)return
    const empty=$('.std-selected-name',b).textContent.trim()==='Choose a player'
    area.classList.toggle('choose-second',empty)
    const button=$('button',b)
    const action=empty?'Choose Player B':'Change player B'
    if(button.textContent.trim()!==action)button.lastChild.textContent=action
  })
  break
}
case 'nba-statistical-twins':{
  $('.std-eyebrow').classList.add('season-scope')
  const map=$('.twins-map')
  const quiz=$('#twin-play')
  if(quiz&&map){
    const actions=document.createElement('div')
    actions.className='twin-actions'
    const results=$('.twins-results')
    results.append($('#profile'))
    results.after(actions)
    $('#stats').open=matchMedia('(min-width:60rem)').matches
    $('#comparison').setAttribute('aria-live','polite')
    actions.append(quiz,map)
    quiz.textContent='Guess the statistical twin'
    const label=$('summary',map)
    const update=()=>label.textContent=map.open?'Close twin map':'View twin map'
    map.addEventListener('toggle',update)
    update()
  }
  break
}
case 'nba-economics':{
  shorten('NBA |Moneyball')
  const filters=$('.mb-filters')
  $('summary',filters).textContent='Salary & time span'
  $('summary',filters).after($('.mb-salary-controls'))
  const pane=document.createElement('div')
  pane.className='b-pay'
  pane.append($('#mb-player-comparison'),$('.mb-examples'))
  $('.mb-chart-layout').prepend(pane)
  const rankings=$('.mb-ranked-link')
  if(rankings)rankings.textContent='Rankings ↓'
  break
}
case 'nba-draft-success':{
  shorten('NBA |draft outcomes')
  const pick=$('.pick-field')
  pick.parentElement.prepend(pick)
  $('.study-lead').textContent='What did picks from 2009–2022 produce in their first four seasons?'
  for(const target of all('[data-reference-pick]')){
    const example=$('.reference-comparison',target)?.children[1]
    if(!example)continue
    fold('Historical example',[example])
    $('h2',target).textContent='Pick '+target.dataset.referencePick+' · Four seasons'
  }
  break
}
case 'nfl-qbs-re-evaluated':{
  shorten('Compare |NFL QBs')
  const exact=$('[data-exact-values]')
  $('summary',exact).textContent='Exact values & sources'
  exact.append($('.radar-detail'))

  break
}
case 'tennis-shots-and-errors':{
  main.classList.add('rally-study')
  const choices=new Map()
  function remember(box,key){
    box.open=choices.get(key)??true
    box.addEventListener('toggle',()=>choices.set(key,box.open))
  }
  observe($('#results'),root=>{
    const timing=$('#timing-comparison',root)?.closest('section')
    if(!timing||timing.dataset.arranged)return
    timing.dataset.arranged='true'
    const play=$('.rally-play',timing)
    if(play)timing.before(play.parentElement===timing?play:play.parentElement)
    const records=$('[data-records]',root)
    const rule=$('[data-count-options]',timing)
    if(rule){
      remember(rule,'count')
      const label=$('label.ta-count-rule',rule)
      if(label) $('.ta-timing',timing)?.before(label)
    }
    const log=records?.querySelector('[data-point-log]')
    if(log){
      timing.after(records)
      const preview=document.createElement('div')
      preview.className='point-sample'
      log.before(preview)
      function refresh(){
        preview.replaceChildren()
        if(log.open)return
        const rows=all('tbody tr',log).filter(r=>r.cells.length===7).slice(0,3)
        if(!rows.length)return
        const heading=document.createElement('h3')
        heading.textContent='Point log preview'
        preview.append(heading)
        for(const {cells} of rows){
          const line=document.createElement('p')
          const number=document.createElement('strong')
          number.textContent='Point '+cells[0].textContent
          line.append(number,' ',cells[1].textContent)
          preview.append(line)
        }
      }
      log.addEventListener('toggle',refresh)
      observe(log,refresh)
    }
    for(const section of all('.ta-analysis > section.ta-section',root)){
      if(section===timing||section===records||section.id==='point-records')continue
      const heading=$('h2',section)
      if(!heading)continue
      const box=fold(heading.textContent,[section])
      box.classList.add('match-detail')
      if(section.querySelector('[data-pick-band]')||heading.textContent.includes('longer points'))remember(box,'length')
      heading.classList.add('quiet-loaded')
    }
  })
  break
}
case 'tennis-point-phases':{
  shorten('Tennis |point stages')
  observe($('#tennis-search-status'),el=>el.classList.toggle('quiet-loaded',/loaded\.$/.test(el.textContent.trim())))
  observe($('#tennis-view'),root=>{
    const coverage=$('.coverage',root)
    if(!coverage||coverage.dataset.arranged)return
    coverage.dataset.arranged='true'
    const section=$('.section',root)
    const counts=section&&$('.counts',section)
    const sample=all(':scope > .stats,:scope > .context,:scope > .coverage-note,:scope > .small:not(.warning)',coverage)
    if(counts&&$('.phase',section)){
      const stats=$('.stats .stat strong',coverage)
      const detail=fold('Sample & exclusions'+(stats?' · '+stats.textContent:''),sample)
      if(detail)detail.classList.add('sample')
      const rule=$('.ending-win-counting-rule',section)
      if(rule){
        const notes=all(':scope > p.small:not(.warning):not(.ending-win-counting-rule)',section)
        const read=fold('How endings are counted',notes)
        if(read)rule.after(read)
      }
    }
  })
  break
}
}
