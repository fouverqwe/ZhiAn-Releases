function doseNumber(value,unit){
 let raw=String(value??'').trim();
 if(unit&&raw.endsWith(unit))raw=raw.slice(0,-unit.length).trim();
 return /^(?:\d+(?:\.\d{1,6})?|\.\d{1,6})$/.test(raw)&&+raw>0&&+raw<=999999?String(+raw):'';
}
function stockDose(plan,m){
 if(plan.type!=='服药'||!m)return 0;
 if(plan.take)return Number(plan.take);
 return m.count===''?0:Number(doseNumber(plan.dose,m.unit)||0);
}
function planPicker(item){
 const f=sheet.querySelector('form').elements,box=$('#planBox'),pick=f.med,manual=f.name;
 const once=()=>f.type.value==='临时用药',isDrug=()=>once()||f.type.value==='服药';
 const locationOf=m=>String(m.box||'').trim()||'家庭药箱';
 const boxes=[...new Set(db.meds.map(locationOf))],initial=med(item.med);
 box.innerHTML=opts([['','不关联'],...boxes],initial?locationOf(initial):'');
 if(initial&&isDrug())manual.value='';
 function updateDose(reset=false){
  const drug=isDrug(),selected=med(pick.value),linked=drug&&!!box.value;
  if(reset)f.dose.value='';
  $('#doseLabel').textContent=once()?'服用剂量':drug?'单次服用剂量（按药箱单位）':'提醒内容';
  f.dose.required=linked||once();f.dose.inputMode=linked?'decimal':'text';
  f.dose.placeholder=linked?'请输入数量':drug?'如 1 片':'';
  $('#doseUnit').textContent=drug&&selected?selected.unit:'';
  $('#doseNote').textContent=drug&&selected&&selected.count===''?'该药品未设置库存，打卡仅记录服用。':'';
 }
 function refresh(id){
  const single=once(),repeat=$('#repeatFields');
  f.takenAt.form.classList.toggle('halfForm',single);
  f.takenAt.parentElement.hidden=!single;f.takenAt.disabled=!single;
  repeat.hidden=single;repeat.querySelectorAll('input,button,textarea').forEach(el=>el.disabled=single);
  $('#sheet h2').textContent=single?'临时用药':item.id?(item.courseId?'编辑第 '+item.stage+' 阶段':'编辑提醒计划'):'添加日常用药';
  $('#sheet [type=submit]').textContent=single?'保存服用记录':'保存';
  const linked=!!box.value,drug=isDrug();
  const choices=db.meds.filter(m=>locationOf(m)===box.value);
  pick.innerHTML=opts([['','请选择药品'],...choices.map(m=>[m.id,m.name+' / '+m.unit])],id||'');
  pick.parentElement.hidden=!linked;pick.required=linked;
  manual.parentElement.hidden=drug&&linked;manual.disabled=drug&&linked;
  $('#planTitle').textContent=drug?'药品名称':'提醒名称';
  updateDose();
 }
 box.onchange=()=>{if(isDrug())f.dose.value='';refresh('')};
 pick.onchange=()=>{updateDose(isDrug());if(!isDrug()&&!manual.value)manual.value=med(pick.value)?.name||''};
 f.type.onchange=()=>{f.dose.value='';refresh(pick.value)};
 refresh(item.med);
 if(isDrug()){
  box.parentElement.hidden=true;pick.parentElement.hidden=true;pick.required=false;
  medPick.bind(manual,initial,m=>{
   box.value=m?locationOf(m):'';
   pick.innerHTML=opts(m?[[m.id,m.name]]:[['','']],m?.id||'');
   updateDose(true);
  });
 }
 if(initial&&isDrug()){
  const n=doseNumber(item.dose,initial.unit);
  if(item.dose&&(!n||(+item.take>0&&+item.take!==+n))){
   f.dose.value='';$('#doseNote').textContent=`旧剂量：${item.dose}，原扣减：${item.take||0} ${initial.unit}。请核对后填写本次剂量。`;
  }else f.dose.value=n||(+item.take>0?String(item.take):'');
 }
}
function askDelete(g,id){
 const item=db[g]?.find(x=>x.id===id);if(!item)return;
 const blocked=g==='meds'&&db.plans.some(x=>x.med===id);
 const type=g==='plans'?'计划':g==='meds'?'药品':item.type===metricType?'指标记录':'档案记录';
 const info=g==='plans'?[item.who,item.times]:g==='meds'?[item.box,item.spec]:[item.who,item.date,item.value];
 const regenerate=g==='notes'&&item.type==='用药记录'&&item.period&&db.automation?.meds!==false;
  const explain=regenerate?'删除后将按现有计划和打卡重新生成本期汇总。如需保留空缺，请先关闭自动用药汇总。':blocked?'这件药品仍有关联的服药计划':g==='plans'?'删除后将停止提醒。已有打卡记录会保留，之后无法撤销，库存保持不变。':g==='meds'?'将从共享药箱移除此药品及其库存，所有成员都会受到影响。':'只删除这条记录，其他日期的记录会保留。';
 showRecordDialog(blocked?'暂时无法删除':`删除${type}？`,item.name,info,blocked?explain:explain+' 移入垃圾箱后可恢复 30 天。',blocked?null:()=>{
  if(g==='meds'&&db.plans.some(x=>x.med===id))return;
  recycle.put(type+' · '+item.name,{[g]:[item]});db[g]=db[g].filter(x=>x.id!==id);
  const filled=regenerate&&archive.refill(item);
  if(commit()&&filled&&$('#toast').hidden)briefStatus('已重新生成本期用药汇总');
 });
}
// Capture before a menu closes or a submit handler replaces its contents.
const dialogMotion=(()=>{
 let source=null;
 function capture(event){
  const button=event.submitter||event.target.closest?.('button');
  source=button?{event,rect:button.getBoundingClientRect()}:null;
  setTimeout(()=>{if(source?.event===event)source=null},0);
 }
 for(const type of ['click','submit'])window.addEventListener(type,capture,true);
 function open(layer,anchor){
  if(!layer.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const panel=layer.firstElementChild,r=panel.getBoundingClientRect();
  const from=anchor?.getBoundingClientRect()??(source?.event.eventPhase?source.rect:null);
  const valid=from?.width&&from.height&&from.bottom>0&&from.top<innerHeight&&from.right>0&&from.left<innerWidth;
  const dx=valid?from.left+from.width/2-r.left-r.width/2:0;
  const dy=valid?from.top+from.height/2-r.top-r.height/2:0;
  const scale=valid?Math.min(.45,from.width/r.width,from.height/r.height):.88;
  const opts={duration:300,easing:'cubic-bezier(.16,.78,.28,1)',fill:'backwards'};
  panel.animate([{transform:`translate3d(${dx}px,${dy}px,0) scale(${scale})`,opacity:0},{transform:'translate3d(0,0,0) scale(1)',opacity:1}],opts);
  layer.animate([{backgroundColor:'transparent'},{backgroundColor:getComputedStyle(layer).backgroundColor}],opts);
 }
 return {open};
})();
function showRecordDialog(title,name,info,explain,confirmAction,restore=false,confirmLabel='',camera=false,options={}){
 if($('#deleteLayer'))return;
 const layer=document.createElement('div');layer.id='deleteLayer';
 const icon=camera?'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0':restore?'M10 5L4 11L10 17M4 11H14Q21 11 21 19':'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7';
 layer.innerHTML=`<section role="alertdialog" aria-modal="true" aria-labelledby="deleteTitle" aria-describedby="deleteNote"><div class="trashIcon ${restore?'restoreIcon':''}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icon}"/></svg></div><h2 id="deleteTitle">${esc(title)}</h2><div class="deleteItem"><b>${esc(name)}</b><small>${esc(info.filter(Boolean).join(' · '))}</small></div><p id="deleteNote">${esc(explain)}</p><div class="actions"><button class="dismiss">${confirmAction?'取消':'知道了'}</button>${confirmAction?`<button class="${restore?'restoreCheck primary':'erase'}">${esc(confirmLabel||(restore?'确认撤销':'确认删除'))}</button>`:''}</div></section>`;
 if(options.warning)layer.querySelector('path').setAttribute('d','M12 3L2 21H22Z M12 9v5 M12 17v.2');
 layer.onCancel=options.cancel;
 layer.previousOverflow=document.body.style.overflow;
 document.body.append(layer);document.body.style.overflow='hidden';
 dialogMotion.open(layer,options.anchor);
 layer.onclick=e=>{
  if(e.target===layer||e.target.closest('.dismiss'))return dismissDelete();
  if(confirmAction&&e.target.closest('.erase,.restoreCheck')){if(dismissDelete(true))confirmAction()}
 };
 layer.querySelector('.dismiss').focus({preventScroll:true});
}
function dismissDelete(accepted=false){
 const layer=$('#deleteLayer');if(!layer)return false;
 layer.remove();document.body.style.overflow=layer.previousOverflow;
 if(!accepted)layer.onCancel?.();
 return true;
}
function pinOrder(cards){
 const pins=new Map((db.pins||[]).filter(mine).map((p,i)=>[p.key,i]));
 for(const c of cards)c.order=pins.get(c.key)??Infinity;
 return cards.sort((a,b)=>a.order-b.order||a.rank-b.rank||b.date.localeCompare(a.date)).map(c=>c.html.replace('<article ',`<article data-key="${esc(c.key)}" data-pinned="${Number(isFinite(c.order))}" `)).join('');
}
let hold=null;
function cancelHold(){if(hold)clearTimeout(hold.timer);hold=null}
function hidePin(){cancelHold();const panel=$('.pinLayer');if(!panel)return false;panel.parentElement.classList.remove('pinOpen');panel.remove();return true}
function openPin(card){
 if(!card.isConnected)return;
 const panel=document.createElement('div'),pinned=card.dataset.pinned==='1';
 panel.className='pinLayer';panel.innerHTML=`<button type="button" class="primary">${pinned?'取消置顶':'置顶'}</button>`;
 card.classList.add('pinOpen');card.append(panel);
 const button=panel.firstElementChild;
 trendUI.cancelPress();
 // A held touch can synthesize a click on the newly visible button when released.
 let pressed=false;
 button.onpointerdown=()=>{pressed=true};
 button.onpointercancel=()=>{pressed=false};
 button.onclick=e=>{
  e.stopPropagation();if(e.detail&&!pressed)return;
  const key=card.dataset.key;
  db.pins=(db.pins||[]).filter(p=>!mine(p)||p.key!==key);
  if(!pinned)db.pins.unshift({who:person,key});
  hidePin();if(commit()&&!pinned)main.scrollTo(0,0);
 };
}
document.addEventListener('pointerdown',e=>{
 cancelHold();if(e.target.closest('.pinLayer button'))return;
 if(hidePin()||!e.isPrimary||e.button!==0||e.target.closest('button'))return;
 const card=e.target.closest('.trend[data-key]');if(!card)return;
 hold={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{hold=null;openPin(card)},500)};
});
document.addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>9)cancelHold()});
for(const event of ['pointerup','pointercancel','scroll'])document.addEventListener(event,cancelHold,true);
window.addEventListener('blur',cancelHold);
document.addEventListener('contextmenu',e=>{if(e.target.closest('.trend'))e.preventDefault()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')dismissDelete()||hidePin()});
