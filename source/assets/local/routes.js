'use strict';
// Keep only the last stroke. A pause or reversal must not inherit an earlier fling.
function strokeVelocity(start,at){
 const samples=[[start,at]];
 return (point,time)=>{
  const last=samples[samples.length-1];
  // Touchend often repeats the last coordinate one compositor frame later.
  if(point===last[0]&&time-last[1]<52)time=last[1];
  if(time>last[1])samples.push([point,time]);
  while(samples.length>1&&samples[0][1]<time-100)samples.shift();
  const [x,t]=samples[0];return time-t>=16?(point-x)/(time-t):0;
 };
}
const routes=(()=>{
 const roots=[0,1,2,4],reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const enabled=()=>!reduce.matches&&!!main.animate&&!document.hidden;
 const move=x=>`translate3d(${x}px,0,0)`;
 const host=document.createElement('div');host.inert=true;host.setAttribute('aria-hidden','true');
 host.style.cssText='position:fixed;overflow:hidden;pointer-events:none;display:none;z-index:8';
 const root=host.attachShadow({mode:'closed'});
 for(const link of document.querySelectorAll('link[rel=stylesheet]'))root.append(link.cloneNode());
 const body=document.createElement('body');root.append(body);document.body.append(host);
 let animations=[],finger=null,shown,back=false,full=null,scroll=0,pushing=null;
 const fullPage=i=>i===7||i===8||i===9;
 // Layer changes also cover full forms and the dark original-image viewer.
 let barMode,barFrame=0,barMotion;
 function settleBar(){
  if(!barFrame)return;
  cancelAnimationFrame(barFrame);barFrame=0;phone.pageTone(barMode);
 }
 function syncBar(){
  const motion=barMotion;barMotion=null;
  const mode=$('#scanViewer')?2:fullPage(tab)||(!sheet.hidden&&sheet.querySelector(':scope > form:not(.halfForm)'))?1:0;
  if(mode===barMode)return;
  const old=barMode;settleBar();barMode=mode;
  if(old===undefined||!motion||!phone?.pageTone||(!phone.statusInset&&!phone.barFrame))return phone?.pageTone?.(mode);
  const {a,exit,fade}=motion,el=a.effect.target;
  // System icons have just two contrasts. Switch once at the visual midpoint.
  let icons=old;
  function paint(){
   if(a.playState==='idle'||a.playState==='finished'){barFrame=0;phone.pageTone(mode);return}
   const view=window.visualViewport;
   const edge=fade?0:Math.max(0,Math.min(1,(el.getBoundingClientRect().left-(view?.offsetLeft||0))/(view?.width||innerWidth)));
   const alpha=fade?+getComputedStyle(el).opacity:1;
   const visible=fade?alpha:exit?edge:1-edge;
   if(phone.barFrame)phone.barFrame(exit?mode:old,exit?old:mode,edge,alpha);
   else if(icons!==(visible>=.5?mode:old)){icons=visible>=.5?mode:old;phone.pageTone(icons)}
   barFrame=requestAnimationFrame(paint);
  }
  paint();
 }
 // The shared panel stays in viewport coordinates while the archive fades away.
 const overlay=document.createElement('div');overlay.inert=true;overlay.setAttribute('aria-hidden','true');
 overlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:15;overflow:hidden;display:none';
 const overlayRoot=overlay.attachShadow({mode:'closed'});
 for(const link of document.querySelectorAll('link[rel=stylesheet]'))overlayRoot.append(link.cloneNode());
 const stage=document.createElement('body');overlayRoot.append(stage);document.body.append(overlay);
 let shared=null;
 function preparePanel(source){
  const rect=source.getBoundingClientRect(),view=main.getBoundingClientRect();
  if(rect.bottom<=view.top||rect.top>=view.bottom||!source.querySelector('.graph'))return;
  const hidden=Array.from(body.querySelectorAll('.trend')).find(c=>c.dataset.key===source.dataset.key);
  if(!hidden)return;
  hidden.style.visibility='hidden';
  const copy=source.cloneNode(true);copy.classList.remove('pressed');
  stage.className=db.large?'large':'';stage.style.cssText='position:absolute;inset:0;margin:0;max-width:none;background:transparent';
  overlay.style.display='block';stage.append(copy);
  const left=source.querySelector('.series').scrollLeft;
  const clip=`inset(${Math.max(0,view.top-rect.top)}px 0 ${Math.max(0,rect.bottom-view.bottom)}px 0)`;
  Object.assign(copy.style,{position:'absolute',margin:'0',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',transformOrigin:'0 0',transition:'none'});
  copy.querySelector('.series').scrollLeft=left;
  shared={copy,rect,clip,left};
 }
 function liftPanel(){
  const lift=210,stretch=240,fade=320,stagger=40;
  const panel=main.querySelector('.detailPanel');if(!panel?.querySelector('.series'))return;
  const {copy,rect:a,clip,left}=shared,b=panel.getBoundingClientRect();
  shared.panel=panel;panel.style.visibility='hidden';panel.querySelector('.series').scrollLeft=left;
  const sx=b.width/a.width,sy=b.height/a.height;
  const timing={duration:stretch,delay:lift,easing:'cubic-bezier(.22,.66,.38,1)',fill:'both'};
  const play=(el,frames,options)=>{const a=el.animate(frames,options);animations.push(a);return a};
  barMotion={fade:true,a:play(main,[{opacity:0},{opacity:1}],{duration:lift,fill:'both',easing:'ease-out'})};
  const moveScale=(dx,dy,x,y)=>`translate3d(${dx}px,${dy}px,0) scale(${x},${y})`;
  // Only one graph and one reading are visible throughout. Compensate for the
  // outer stretch so the number can travel left without stretching vertically.
  for(const selector of ['.latest','.graph','.chartDates']){
   const node=copy.querySelector(selector),start=node.getBoundingClientRect(),end=panel.querySelector(selector).getBoundingClientRect();
   if(!start.width||!start.height)continue;
   node.style.transformOrigin='0 0';
   const transform=moveScale((end.left-b.left)/sx-(start.left-a.left),(end.top-b.top)/sy-(start.top-a.top),end.width/start.width/sx,end.height/start.height/sy);
   if(selector==='.graph'){
    // SVG labels and point markers keep their size as the plot gets taller.
    // Only animate visible ones, even for long, horizontally scrollable histories.
    const k=start.height/end.height;
    const plot=node.querySelector('.spark').getBoundingClientRect();
    // Both charts keep fixed pixel padding. Match the line extremes before
    // handing off so the plot, markers and their labels arrive together.
    const target=panel.querySelector('.graph');
    const bounds=graph=>{
     const ys=Array.from(graph.querySelectorAll('.spark line'),line=>+line.getAttribute('y1'));
     return [Math.min(...ys),Math.max(...ys)];
    };
    const [lo,hi]=bounds(node),[toLo,toHi]=bounds(target);
    const scale=hi>lo?k*(toHi-toLo)/(hi-lo):1;
    const shift=toLo*k-lo*scale;
    for(const part of node.querySelectorAll('.spark svg > *')){
     part.style.transformOrigin='0 0';
     play(part,[{transform:'none'},{transform:`translateY(${shift}px) scaleY(${scale})`}],timing);
    }
    const ends=target.querySelectorAll('text,circle');
    const anchor=el=>parseFloat(el.getAttribute(el.tagName==='circle'?'cy':'y'));
    node.querySelectorAll('text,circle').forEach((glyph,i)=>{
     const x=plot.left+plot.width*parseFloat(glyph.getAttribute(glyph.tagName==='circle'?'cx':'x'))/100;
     if(!glyph.closest('.axis')&&(x<start.left-24||x>start.right+24))return;
     const dy=(anchor(ends[i])-anchor(glyph))*k;
     glyph.style.transformOrigin='0 0';
     play(glyph,[{transform:'none'},{transform:`translateY(${dy}px) scaleY(${k})`}],timing);
    });
   }
   animations.push(node.animate([{transform:'none'},{transform}],timing));
  }
  for(const el of copy.querySelectorAll('.trendHead b,.trendLink'))play(el,[{opacity:1},{opacity:0}],{duration:lift,fill:'both'});
  const dx=b.left-a.left,dy=b.top-a.top,open='inset(0px 0px 0px 0px)';
  const flight=play(copy,[
   {transform:'none',clipPath:clip,easing:'cubic-bezier(.25,.6,.43,1)'},
   {transform:moveScale(dx,dy,1,1),clipPath:open,offset:lift/(lift+stretch),easing:timing.easing},
   {transform:moveScale(dx,dy,sx,sy),clipPath:open}
  ],{duration:lift+stretch,fill:'both'});
  flight.onfinish=()=>{if(shared?.copy===copy){panel.style.removeProperty('visibility');overlay.style.display='none'}};
  let last;
  for(const el of main.querySelectorAll('.pageBar,.detailMeta'))last=play(el,[{opacity:0},{opacity:1}],{delay:lift,duration:fade,fill:'both',easing:'ease-in-out'});
  // Only stagger the initial viewport. A long history should scroll immediately.
  let delay=lift+fade;
  for(const row of main.querySelector('.metricRows').children){
   if(row.getBoundingClientRect().top>=innerHeight)break;
   last=play(row,[{opacity:0,transform:'translateY(26px)'},{opacity:1,transform:'translateY(0)'}],{delay,duration:235,fill:'both',easing:'cubic-bezier(.2,.7,.3,1)'});
   delay+=stagger;
  }
  last.onfinish=()=>{if(shared?.copy===copy)clear()};
  return true;
 }
 function pageBar(bar){
  const button=bar?.querySelector('button');
  if(!button||!bar.matches('.row')||!bar.querySelector('h1,h2')||button.querySelector('svg'))return;
  bar.classList.add('pageBar');button.classList.add('barBack');button.setAttribute('aria-label','返回');
  button.innerHTML='<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
 }
 function clear(){
  settleBar();barMotion=null;
  if(shared){if(shared.panel)shared.panel.style.removeProperty('visibility');stage.replaceChildren();overlay.style.display='none';shared=null}
  pushing=null;main.parentElement.classList.remove('entering','returning');
  for(const a of animations)a.cancel();animations=[];finger=null;
  host.style.zIndex='8';host.style.display='none';host.style.transform='';body.replaceChildren();
  main.style.removeProperty('transform');main.style.removeProperty('--route-bottom');main.classList.remove('translating');
 }
 function animate(el,start,end,ms,done){
  const a=el.animate([{transform:move(start)},{transform:move(end)}],{duration:ms,easing:'cubic-bezier(.2,.72,.3,1)',fill:'both'});
  if(done===clear&&(el===sheet||el===main||el===host))barMotion={a,exit:el===host};
  animations.push(a);if(done)a.onfinish=()=>{if(animations.includes(a))done()};
 }
 function place(r,cabinet=false){
  Object.assign(host.style,{display:'block',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  body.className=(db.large?'large ':'')+(cabinet?'cabinetPage':'');
  body.style.cssText='margin:0;height:100%;width:100%;max-width:none;overflow:hidden';
 }
 // Snapshot before replacing the scroller. A full-screen push also covers the two bars.
 function capturePage(whole){
  const r=(whole?document.body:main).getBoundingClientRect();place(r,tab===1);
  body.classList.toggle('metricPage',fullPage(tab));
  const bars=whole&&!fullPage(tab),copy=main.cloneNode(true);
  if(bars){
   const header=$('header').cloneNode(true),selects=document.querySelectorAll('header select');
   header.querySelectorAll('select').forEach((s,i)=>s.value=selects[i].value);body.append(header);
  }
  body.append(copy);if(bars)body.append($('nav').cloneNode(true));
  copy.scrollTop=main.scrollTop;
  for(const id of ['catScroll','results']){const live=main.querySelector('#'+id);if(live)copy.querySelector('#'+id).scrollTop=live.scrollTop}
  const series=main.querySelectorAll('.series');copy.querySelectorAll('.series').forEach((s,i)=>s.scrollLeft=series[i].scrollLeft);
  return r.width;
 }
 function push(next,source){
  if(next===tab||roots.includes(next)||!enabled()||!sheet.hidden)return;
  clear();capturePage(fullPage(next));
  if(source&&tab===2&&next===8)preparePanel(source);
  host.style.zIndex='0';pushing=next;
  main.parentElement.classList.add('entering');
 }
 function before(){
  clear();back=false;
  if(!enabled()||roots.includes(tab)||!sheet.hidden)return;
  back=true;const whole=fullPage(tab),width=capturePage(whole);
  if(!whole)main.parentElement.classList.add('returning');
  animate(host,0,width,whole?160:165,clear);
 }
 function rendered(){try{renderPage()}finally{syncBar()}}
 function renderPage(){
  if(shared?.panel&&!shared.panel.isConnected)clear();
  const prev=shown;shown=tab;
  if(fullPage(tab))pageBar(main.firstElementChild);
  if(back){back=false;return}
  if(prev===undefined||prev===tab)return;
  if(pushing!==tab)clear();
  if(enabled()&&!roots.includes(tab)){
   if(shared&&liftPanel())return;
   animate(main,main.clientWidth,0,175,clear);
  }
 }
 sheet.addEventListener('scroll',()=>{if(full?.isConnected)scroll=sheet.scrollTop},{passive:true});
 function captureSheet(panel,kind,top){
  place({left:0,top:0,width:innerWidth,height:innerHeight});body.style.background='transparent';
  const frame=document.createElement(kind==='drawer'?'div':'section');
  frame.id=kind==='drawer'?'medDrawer':'sheet';
  frame.className=kind==='menu'?'planOverlay':kind==='half'?'halfPage':'';
  const copy=panel.cloneNode(true),selects=panel.querySelectorAll('select');
  copy.querySelectorAll('select').forEach((s,i)=>s.selectedIndex=selects[i].selectedIndex);
  frame.append(copy);body.append(frame);
  (kind==='full'?frame:copy.querySelector('.medChoices')||copy).scrollTop=top;
  return {frame,copy};
 }
 function finishPanel(){if(shared?.panel)clear()}
 for(const event of ['pointerdown','wheel','keydown','focusin'])main.addEventListener(event,finishPanel,{capture:true,passive:true});
 window.addEventListener('resize',finishPanel);
 function layers(prior){try{renderLayers(prior)}finally{syncBar()}}
 function renderLayers(prior){
  const next=sheet.hidden?null:sheet.querySelector(':scope > form:not(.halfForm)');
  if(full===next)return;
  if(next?.id==='scanForm'&&full?.id==='scanForm'){full=next;return}
  const old=full,top=scroll;full=next;scroll=sheet.scrollTop;clear();
  if(!enabled())return;
  if(next){
   if(old||prior){
    if(old)captureSheet(old,'full',top);else captureSheet(prior.panel,prior.kind,prior.top);
    host.style.zIndex='1';
   }
   animate(sheet,innerWidth,0,175,clear);return;
  }
  if(old){captureSheet(old,'full',top);animate(host,0,innerWidth,160,clear)}
 }
 function free(){return roots.includes(tab)&&sheet.hidden&&!$('#deleteLayer')&&!$('#medDrawer')&&!$('.pinLayer')&&!$('.showMenu')}
 function preview(d){
  place(d.r,d.next===1);
  const page=document.createElement('main');body.append(page);
  // Both sliding surfaces end above the nav. Keep the FAB at its full-page Y.
  if(d.tab===1||d.next===1){
   const gap=document.body.getBoundingClientRect().bottom-d.r.bottom;
   (d.tab===1?main:page).style.setProperty('--route-bottom',gap+'px');
  }
  page.innerHTML=d.next===1?storageUI.cabinet(true):d.next===2?notes():d.next===4?settings():home();
  const saved=tabScroll.get(d.next);
  if(saved){page.querySelectorAll('.series').forEach((s,i)=>s.scrollLeft=saved.offsets?.[i]||0);page.scrollTop=saved.top;page.querySelector('#catScroll')?.scrollTo(0,saved.left||0);page.querySelector('#results')?.scrollTo(0,saved.right||0)}
 }
 document.body.addEventListener('touchstart',e=>{
  if(finger||e.touches.length!==1){clear();return}
  if(!free()||e.target.closest('.dragCat')||e.target===document.activeElement&&e.target.matches('input,textarea,[contenteditable]'))return;
  const t=e.touches[0],r=main.getBoundingClientRect();
  
  clear();finger={x:t.clientX,y:t.clientY,id:t.identifier,tab,r,dx:0,velocity:strokeVelocity(t.clientX,e.timeStamp)};
 },{passive:true});
 document.body.addEventListener('touchmove',e=>{
  const d=finger;if(!d)return;
  const t=e.touches[0];if(e.touches.length!==1||!e.cancelable||t.identifier!==d.id||tab!==d.tab)return clear();
  d.velocity(t.clientX,e.timeStamp);
  const dx=t.clientX-d.x,dy=Math.abs(t.clientY-d.y);
  if(!d.dir){
   if(Math.max(Math.abs(dx),dy)<7)return;
   if(Math.abs(dx)<dy*1.4||!free())return clear();
   d.dir=Math.sign(dx);d.next=roots[roots.indexOf(tab)-d.dir];if(d.next===undefined)return clear();
   cancelHold();if(enabled()){main.classList.add('translating');preview(d)}
  }
  e.preventDefault();d.dx=d.dir*Math.min(d.r.width,Math.max(0,d.dir*dx));
  if(enabled()){main.style.transform=move(d.dx);host.style.transform=move(d.dx-d.dir*d.r.width)}
 },{passive:false});
 document.body.addEventListener('touchend',e=>{
  const d=finger;finger=null;if(!d?.dir)return;
  if(e.cancelable)e.preventDefault();
  if(!free()||d.tab!==tab)return clear();
  const v=d.dir*d.velocity(e.changedTouches[0]?.clientX??d.x+d.dx,e.timeStamp);
  const distance=Math.abs(d.dx),width=d.r.width;
  const ok=v>-.45&&(distance>=Math.min(110,width*.27)||distance>=48&&v>=.65);
  const to=ok?d.dir*width:0;
  const ms=Math.round(Math.max(85,Math.min(205,95+115*Math.abs(to-d.dx)/width-30*Math.max(0,ok?v:-v))));
  const finish=()=>{clear();if(ok&&free()&&tab===d.tab)switchSection(d.next)};
  if(!enabled())return finish();
  animate(main,d.dx,to,ms);animate(host,d.dx-d.dir*d.r.width,to-d.dir*d.r.width,ms,finish);
 },{passive:false});
 document.body.addEventListener('touchcancel',()=>{if(finger)clear()});
 document.addEventListener('pointerdown',()=>{if(animations.length&&host.style.display==='block')clear()},true);
 window.addEventListener('blur',clear);window.addEventListener('resize',clear);
 reduce.addEventListener?.('change',clear);
 function recede(prior,opts){
  captureSheet(prior.panel,prior.kind,prior.top);
  host.style.zIndex='1';
  const a=host.animate([{opacity:1},{opacity:0}],opts);
  animations.push(a);a.onfinish=()=>{if(animations.includes(a))clear()};
 }
 function drop(panel,kind,top){
  if(!enabled())return;
  clear();const {frame,copy}=captureSheet(panel,kind,top);host.style.zIndex='10001';
  const opts={duration:205,easing:'cubic-bezier(.32,0,.62,1)',fill:'both'};
  const a=copy.animate([{transform:'none'},{transform:'translateY(102%)'}],opts);
  const fade=frame.animate([{backgroundColor:getComputedStyle(frame).backgroundColor},{backgroundColor:'transparent'}],opts);
  animations.push(a,fade);a.onfinish=()=>{if(animations.includes(a))clear()};
 }
 return {fullPage,push,before,rendered,layers,clear,drop,recede,pageBar,hasFull:()=>!!full};
})();
