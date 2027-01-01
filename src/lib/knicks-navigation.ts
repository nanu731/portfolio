const reports: Record<string,string[]> = {
  replays: ['Earlier games','Shot decisions','Finals'],
  robinson: ['Rebound split','Finals'],
  'shot-selection': ['Alternatives','Coverage','Limits'],
};

function button(text:string) {
  const control = document.createElement('button');
  control.type='button';
  control.className='kr-action';
  control.textContent=text;
  return control;
}

// Reader fragments already identify studies. Jump inside a study without changing that fragment.
function shortcuts(root:Element, entries:[string,Element|null|undefined][]) {
  const group=document.createElement('div');
  group.className='kr-tools';
  group.setAttribute('role','group');
  group.setAttribute('aria-label','Jump within this study');
  for(const [label,target] of entries){
    if(!(target instanceof HTMLElement))continue;
    const jump=button(label+' ↓');
    jump.onclick=()=>{
      for(let ancestor=target.closest('details');ancestor;ancestor=ancestor.parentElement?.closest('details') ?? null) ancestor.open=true;
      if(!target.matches('summary'))target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    };
    group.append(jump);
  }
  if(group.childElementCount)root.append(group);
}

export function readerTools(content:HTMLElement,id:string) {
  const root=document.querySelector('.kr-reader')!;
  root.replaceChildren();
  if(reports[id]){
    const headings=content.querySelectorAll('.report h2');
    shortcuts(root,reports[id].map((label,i)=>[label,headings[i]]));
    return;
  }
  const heading=(name:string)=>Array.from(content.querySelectorAll('h3')).find(h=>h.textContent===name);
  const chart=content.querySelector('.coach h2');
  if(chart)shortcuts(root,[['Charts',chart],['Limits',heading('What complicates it')||content.querySelector('p.limit')],['Method',heading('Data and method')]]);
  else shortcuts(root,[['Evidence',content.querySelector('.k-evidence')],['Practice test',heading('Possible practice test')],['Ranking',content.querySelector('details.more summary')]]);
}

export function setupKnicks(){
  for(const field of document.querySelectorAll('.coach fieldset')){
    const figures=Array.from(field.querySelectorAll('figure'));
    if(figures.length<2)continue;
    const label='Show all '+figures.length+' charts';
    const control=button(label);
    control.setAttribute('aria-controls',figures.map(f=>f.id).join(' '));
    const toggle=(open:boolean)=>{
      field.classList.toggle('kr-all',open);
      control.textContent=open?'Show selected only':label;
    };
    control.onclick=()=>toggle(!field.classList.contains('kr-all'));
    field.addEventListener('change',()=>toggle(false));
    field.querySelector('.choices')!.after(control);
  }
  const summary=document.querySelector('.k-summary > div');
  if(summary){
    const headings=Array.from(document.querySelectorAll('.k-body h2'));
    shortcuts(summary,[
      [document.querySelector('.coach')?'Compare':'Check the log',headings[0]],
      ['Limits',headings.find(n=>n.textContent==='What complicates it')],
      ['Method',document.querySelector('.k-body > details:not(.court-read) > summary')],
    ]);
  }
  const names=reports[location.pathname.split('/')[2]];
  const links=document.querySelector('.k-intro .k-jumps');
  const report=document.querySelector('.report');
  if(!names||!links||!report)return;
  const nav=document.createElement('nav');
  nav.className='kr-tools';
  nav.setAttribute('aria-label','On this page');
  report.querySelectorAll('h2').forEach((heading,i)=>{
    if(!names[i])return;
    heading.id ||= 'section-'+(i+1);
    heading.tabIndex=-1;
    const link=document.createElement('a');
    link.className='kr-action';
    link.href='#'+heading.id;
    link.textContent=names[i]+' ↓';
    nav.append(link);
  });
  const library=links.querySelector('a')!;
  const above=document.querySelector('.k-intro .k-period')!;
  above.textContent=above.textContent!.replace('Knicks research · ','');
  library.textContent='← Knicks research';
  above.prepend(library,' · ');
  links.replaceWith(nav);
  for(const link of links.querySelectorAll('a'))if(link.pathname===location.pathname)link.remove();
  report.append(links);
}
