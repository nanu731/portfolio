// The court is drawn once per opened diagram. The two static routes are illustrative.
const half = `
  <path d="M0 170H190V330H0" fill="#155536" stroke="#123e2c" stroke-width="3"/>
  <path d="M0 190H190V310H0 M53 210a40 40 0 0 1 0 80" fill="none" stroke="#ffefcd" stroke-width="3"/>
  <path d="M0 30H142a237.5 237.5 0 0 1 0 440H0 M190 190a60 60 0 0 1 0 120" fill="none" stroke="#145431" stroke-width="4"/>
  <path d="M190 190a60 60 0 0 0 0 120" fill="none" stroke="#ffefcd" stroke-width="3" stroke-dasharray="10 9"/>
  <path d="M40 220v60" stroke="#fff9ea" stroke-width="7"/>
  <circle cx="53" cy="250" r="9" stroke="#ff9c4d" stroke-width="5" fill="none"/>`;
const court = `<svg viewBox="-14 -14 968 528" aria-hidden="true">
  <rect x="-14" y="-14" width="968" height="528" fill="#12482f"/>
  <rect width="940" height="500" fill="#edd4a6"/>
  ${Array.from({length:10},(_,i)=>`<rect y="${i*50}" width="940" height="25" fill="#fff0cc" opacity=".34"/>`).join('')}
  <path d="M470 0V500" stroke="#145431" stroke-width="3"/>
  <circle cx="470" cy="250" r="78" fill="#f9edcb" stroke="#145431" stroke-width="4"/>
  <image href="/knicks-center.svg" x="393" y="173" width="154" height="154"/>
  ${half}<g transform="translate(940 0) scale(-1 1)">${half}</g>
  <path class="line" fill="none" stroke="#fff9ec" stroke-width="15" stroke-linecap="round"/>
  <path class="line" fill="none" stroke="#94310c" stroke-width="8" stroke-dasharray="14 11"/>
  <path class="line trail" fill="none" stroke="#9d330f" stroke-width="9" stroke-linecap="round" pathLength="100"/>
  <circle class="target" r="16" fill="#fff5da" stroke="#9d330f" stroke-width="7"/>
  <circle class="marker" r="19" fill="#c2410c" stroke="white" stroke-width="6"/>
</svg>`;

function setup(panel:HTMLDetailsElement) {
  const map = panel.querySelector<HTMLElement>('.court-map')!;
  map.innerHTML = court;
  const buttons = panel.querySelectorAll<HTMLButtonElement>('[data-line]');
  const play = panel.querySelector<HTMLButtonElement>('[data-play]')!;
  const range = panel.querySelector<HTMLInputElement>('input')!;
  const caption = panel.querySelector<HTMLElement>('.court-caption')!;
  const trail = map.querySelector<SVGPathElement>('.trail')!;
  const target = map.querySelector<SVGCircleElement>('.target')!;
  const marker = map.querySelector<SVGCircleElement>('.marker')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let length = 0;
  function stop(){
    cancelAnimationFrame(frame);
    frame = 0;
    const atEnd = range.valueAsNumber === 100;
    play.textContent = reduced.matches ? (atEnd ? 'Start' : 'End') : (atEnd ? 'Replay' : 'Play');
  }
  function draw(value:number){
    const {x,y} = trail.getPointAtLength(length*value/100);
    marker.setAttribute('transform',`translate(${x} ${y})`);
    trail.setAttribute('stroke-dasharray',value+' 101');
    range.value = String(Math.round(value));
  }
  function choose(button:HTMLButtonElement){
    buttons.forEach(option => option.setAttribute('aria-pressed',String(option===button)));
    map.querySelectorAll('.line').forEach(line => line.setAttribute('d',button.dataset.line!));
    length = trail.getTotalLength();
    const {x,y} = trail.getPointAtLength(length);
    target.setAttribute('transform',`translate(${x} ${y})`);
    caption.textContent = button.dataset.cue!;
    draw(0);
    stop();
  }
  buttons.forEach(button => button.onclick=()=>choose(button));
  range.oninput=()=>{draw(range.valueAsNumber);stop()};
  play.onclick=()=>{
    if(frame) return stop();
    const start = range.valueAsNumber === 100 ? 0 : range.valueAsNumber;
    if(reduced.matches){
      draw(start===0 && range.valueAsNumber===100 ? 0 : 100);
      stop();
      return;
    }
    const time = performance.now();
    play.textContent='Pause';
    function tick(now:number){
      if(!panel.open || !panel.getClientRects().length || document.hidden) return stop();
      const value = Math.min(100, start + Math.max(0,now-time)/32);
      draw(value);
      if(value===100)stop();
      else frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  };
  reduced.addEventListener('change', stop);
  panel.dataset.ready='';
  choose(buttons[0]);
}
document.querySelectorAll<HTMLDetailsElement>('details[data-court]').forEach(panel=>{
  const init=()=>{ if(panel.open && !panel.hasAttribute('data-ready'))setup(panel) };
  panel.addEventListener('toggle',init);
  init();
});
