'use strict';
const recycle=(()=>{
 const dayMs=86400000,ttl=30*dayMs,keys=['notes','plans','drinks','pins','cycles'];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function put(label,data){
  const row={id:uid(),at:Date.now(),label,...data};(db.trash??=[]).unshift(row);return row;
 }
 function owners(row){return [...keys.flatMap(k=>row[k]||[]),...Object.values(row.done||{})]}
 function member(old,next){
  let group;
  if(next===null){
   const data={member:old,done:Object.fromEntries(Object.entries(db.done).filter(([,v])=>v.who===old))};
   for(const k of keys)data[k]=(db[k]||[]).filter(x=>x.who===old);
   if(Object.hasOwn(db.goals,old))data.goal=db.goals[old];
   group=put('家庭成员 · '+old,data);
  }
  for(const row of db.trash||[]){
   if(row.member||row.ownerDeleted)continue;
   for(const x of owners(row))if(x.who===old){if(group)row.ownerDeleted=group.id;else x.who=next}
  }
 }
 function renameBox(box,cat,next){
  for(const r of db.trash||[]){
   if(!cat&&r.location===box)r.location=next;
   for(const m of r.meds||[])if((m.box||'家庭药箱')===box){if(!cat)m.box=next;else if(m.category===cat)m.category=next}
  }
 }
 function check(ok,msg){if(!ok)throw Error(msg)}
 const priority=r=>r.box?0:r.category?1:r.meds?2:r.member?3:r.mergedId?5:4;
 // V57's editor added strict to saved notes. The background merger never adds it.
 const editedMerge=note=>note.editedAfterMerge??Object.hasOwn(note,'strict');
 // Validate a whole record before mutating the shared draft, including every inventory change.
 function restoreOne(b,r,meds,ids){
  check(!r.ownerDeleted,'请先恢复原家庭成员');
  if(r.member){
   check(!b.people.includes(r.member),'已有同名成员，请先修改现有成员名');
   check(b.people.length<50,'成员已满 50 人');
  }
  if(r.box)check(!b.boxes.some(x=>x.name===r.box.name),'已有同名位置，请先重命名');
  const box=r.category&&b.boxes.find(x=>x.name===r.location);
  if(r.category){
   check(Array.isArray(r.ids||[]),'分类信息不完整');
   check(box,'请先恢复原药箱位置');
   check(!box.categories.includes(r.category),'已有同名分类，请先重命名');
  }
  for(const m of r.meds||[]){
   const home=b.boxes.find(x=>x.name===(m.box||'家庭药箱'));check(home,'请先恢复药箱位置');
   check(!m.category||home.categories.includes(m.category),'请先恢复药品分类');
  }
  for(const plan of r.plans||[])check(!plan.med||meds.has(plan.med),'请先恢复关联药品');
  const merged=r.mergedId&&b.notes.find(n=>n.id===r.mergedId);
  if(merged)check(merged.merged===true&&merged.type==='过往病史'&&!editedMerge(merged)&&r.notes?.every(n=>n.who===merged.who),'整合后的病史已修改，请核对后再恢复');
  for(const x of owners(r))check(x.who===r.member||b.people.includes(x.who),'请先恢复原家庭成员');
  for(const key of ['notes','plans','drinks','meds'])for(const item of r[key]||[]){
   check(!ids.has(item.id),'已有同一条目，未重复恢复');
  }
  const replacements=[];
  for(const n of r.notes||[])if(n.type==='用药记录'&&n.period){
   const same=b.notes.filter(x=>x.who===n.who&&x.type===n.type&&x.period===n.period);
   check(same.length<=1&&same.every(x=>x.refilled&&!x.keep&&!x.editedMed&&!('strict' in x)),'本期已有保留或编辑过的汇总，未覆盖');
   replacements.push(...same);
  }
  const counts=new Map();
  for(const [stamp,x] of Object.entries(r.done||{})){
   check(!Object.hasOwn(b.done,stamp),'该时段已有新打卡，保留现有记录');
   if(r.undo&&+x.take>0){
    const m=meds.get(x.med),count=counts.get(m)??m?.count;
    check(m&&count!==''&&+count>=+x.take,'请先恢复药品并核对库存');
    counts.set(m,String(amount(+count-Number(x.take))));
   }
  }
  if(r.member){
   b.people.push(r.member);
   if(r.goal!=null)Object.defineProperty(b.goals,r.member,{value:r.goal,enumerable:true,writable:true,configurable:true});
   for(const item of b.trash)if(item.ownerDeleted===r.id)delete item.ownerDeleted;
  }
  if(r.box)b.boxes.push(r.box);
  if(r.category){
   box.categories.splice(r.index,0,r.category);
   for(const id of r.ids||[]){const m=meds.get(id);if(m&&!m.category&&(m.box||'家庭药箱')===box.name)m.category=r.category}
   for(const row of b.trash)for(const m of row.meds||[])if(r.ids?.includes(m.id)&&!m.category&&(m.box||'家庭药箱')===box.name)m.category=r.category;
  }
  for(const x of replacements){b.notes=b.notes.filter(n=>n!==x);ids.delete(x.id)}
  if(merged){b.notes=b.notes.filter(n=>n!==merged);ids.delete(merged.id)}
  for(const key of [...keys,'meds'])for(const item of r[key]||[]){
   if(key==='notes'&&item.type==='用药记录'&&item.period){item.keep=true;item.pendingAI=false;item.refilled=false}
   if(key==='notes'&&r.mergedId){item.keep=true;item.pendingAI=false}
   if(key==='meds')meds.set(item.id,item);
   if(item.id)ids.add(item.id);
   (b[key]??=[]).push(item);
  }
  for(const [m,count] of counts)m.count=count;
  for(const [stamp,x] of Object.entries(r.done||{}))b.done[stamp]=x;
 }
 function apply(form,selected,purge){
  if(!form.isConnected)return;
  const now=Date.now(),b=JSON.parse(JSON.stringify(db)),done=new Set(),errors=new Map();
  const rows=(b.trash||[]).filter(r=>selected.has(r.id)&&r.at>now-ttl);
  const meds=new Map(b.meds.map(m=>[m.id,m]));
  const ids=new Set([...b.notes,...b.plans,...b.drinks,...b.meds].map(x=>x.id));
  b.boxes??=storageUI.list();
  for(const r of rows.sort((a,b)=>priority(a)-priority(b)||b.at-a.at)){
   try{
    if(!purge)restoreOne(b,r,meds,ids);
    done.add(r.id);
   }catch(e){errors.set(r.id,e.message)}
  }
  $('#toast').hidden=true;
  if(done.size){
   b.trash=b.trash.filter(x=>!done.has(x.id));
   try{validate(b)}catch(e){return toast('记录格式异常，本次操作未保存')}
   db=b;if(!commit(true)){render();refresh();return}
   // Keep the live sheet mounted. Refresh the underlying member list and settings only.
   render();
  }
  const missing=selected.size-done.size-errors.size;
  form.update(errors);
  const result=done.size?`已${purge?'永久删除':'恢复'} ${done.size} 项`:'';
  const reason=errors.size===1&&!done.size?[...errors.values()][0]:errors.size?`${errors.size} 项未恢复，请查看提示`:'';
  if($('#toast').hidden)briefStatus([result,reason,missing?'部分记录已过期或已移除':''].filter(Boolean).join('，'));
 }
 function confirmRows(form,selected,purge){
  const rows=(db.trash||[]).filter(r=>selected.has(r.id));
  if(!rows.length)return form.update();
  const count=rows.length,many=count>1;
  const notes=[];
  if(rows.some(r=>r.notes?.some(n=>n.type==='用药记录'&&n.period)))notes.push('恢复原汇总将替换同周期未经编辑的补算结果，已编辑的汇总会保留。');
  if(rows.some(r=>r.undo))notes.push('恢复打卡会按原数量重新扣减关联库存。');
  if(rows.some(r=>r.mergedId))notes.push('恢复原病史后会移除对应的两年汇总，原记录不再自动整合。');
  if(rows.some(r=>r.member||r.plans))notes.push('有效期内的计划会重新安排提醒。');
  if(many&&!purge)notes.push('有冲突的记录会留在垃圾箱中。');
  const title=(purge?'永久删除':'恢复')+(many?` ${count} 项？`:'记录？');
  const name=rows.slice(0,2).map(r=>r.label).join('、')+(count>2?` 等 ${count} 项`:'');
  const dependent=purge?db.trash.filter(r=>selected.has(r.ownerDeleted)&&!selected.has(r.id)&&r.at>Date.now()-ttl).length:0;
  const warning=dependent?`永久删除成员后，另有 ${dependent} 项记录将失去所属成员，无法恢复。`:'永久删除后无法恢复。';
  showRecordDialog(title,name,[],purge?warning:notes.join('')||'将记录放回原位置。',
   ()=>apply(form,selected,purge),!purge,purge?'永久删除':'确认恢复');
 }
 function card(r,i,now){
  const x=r.notes?.[0]||r.plans?.[0]||Object.values(r.done||{})[0];
  const detail=r.member?`${r.notes?.length||0} 条档案 · ${r.plans?.length||0} 项计划 · ${Object.keys(r.done||{}).length} 次打卡`:[x?.who,x?.date,r.mergedId?`${r.notes.length} 条原病史`:x?.value||x?.dose||x?.memo?.slice?.(0,60)||r.meds?.[0]?.box||r.location].filter(Boolean).join(' · ');
  const t=new Date(r.at),days=Math.ceil((r.at+ttl-now)/dayMs);
  const dateLabel=`${t.getMonth()+1}月${t.getDate()}日`,timeLabel=`${pad(t.getHours())}:${pad(t.getMinutes())}`,stamp=`${dateLabel} ${timeLabel}`;
  return `<article class="binCard" data-bin-id="${esc(r.id)}">
   <div class="binTitle"><b>${esc(r.label)}</b><small class="binAge${days<=3?' soon':''}">剩余 ${days} 天</small></div>
   ${detail?`<small class="binDetail">${esc(detail)}</small>`:''}<small class="binError" hidden></small>
   <div class="binFoot"><small><time>${dateLabel}</time> <time>${timeLabel} 移入</time></small><div class="binActions"><button type="button" data-restore="${i}">恢复</button><button type="button" class="danger" data-purge="${i}">永久删除</button></div></div>
   <button type="button" class="binPick" aria-label="选择${esc(r.label)}，${stamp}移入" aria-pressed="false" hidden><span aria-hidden="true"></span></button>
  </article>`;
 }
 function show(){
  const chosen=new Set();let choosing=false;
  memberPanel('垃圾箱',`<small class="binHint">删除后保留 30 天，到期自动清理。</small>
   <div id="trashRows"></div><div class="empty" hidden>垃圾箱是空的</div>
   <div class="binBar" hidden><button type="button" id="trashAll">全选</button><button type="button" id="trashRestore" class="primary">恢复</button><button type="button" id="trashPurge" class="danger">永久删除</button></div>`,'back');
  const form=sheet.querySelector('form');form.id='trashList';
  const bar=form.firstElementChild,title=bar.querySelector('h2');title.setAttribute('aria-live','polite');
  bar.insertAdjacentHTML('beforeend','<button type="button" id="trashMode">多选</button>');
  const mode=$('#trashMode'),list=$('#trashRows'),tools=$('.binBar'),all=$('#trashAll');
  const byId=new Map();
  function state(){
   if(!byId.size)choosing=false;
   title.textContent=choosing?`已选 ${chosen.size} 项`:'垃圾箱';
   mode.hidden=!byId.size;mode.textContent=choosing?'取消':'多选';
   form.classList.toggle('choosing',choosing);tools.hidden=!choosing;
   form.querySelector('.empty').hidden=!!byId.size;
   all.textContent=chosen.size===byId.size?'取消全选':'全选';
   $('#trashRestore').disabled=$('#trashPurge').disabled=!chosen.size;
   for(const [id,el] of byId){
    const pick=el.querySelector('.binPick'),selected=chosen.has(id);
    pick.hidden=!choosing;pick.setAttribute('aria-pressed',String(selected));el.classList.toggle('picked',selected);
   }
  }
  function toggle(){choosing=!choosing;chosen.clear();state()}
  mode.onclick=toggle;
  all.onclick=()=>{if(chosen.size===byId.size)chosen.clear();else for(const id of byId.keys())chosen.add(id);state()};
  $('#trashRestore').onclick=()=>confirmRows(form,new Set(chosen),false);
  $('#trashPurge').onclick=()=>confirmRows(form,new Set(chosen),true);
  list.onclick=e=>{
   const node=e.target.closest('[data-bin-id]');if(!node)return;
   const id=node.dataset.binId;
   if(choosing){if(chosen.has(id))chosen.delete(id);else chosen.add(id);state();return}
   const button=e.target.closest('[data-restore],[data-purge]');
   if(button)confirmRows(form,new Set([id]),button.hasAttribute('data-purge'));
  };
  form.update=errors=>{
   const now=Date.now(),rows=(db.trash||[]).filter(r=>r.at>now-ttl).sort((a,b)=>b.at-a.at);
   const live=new Set(rows.map(r=>r.id)),positions=new Map();
   const motion=byId.size&&!reduced.matches&&!!list.animate&&!document.hidden;
   if(motion)for(const [id,el] of byId)if(live.has(id))positions.set(id,el.getBoundingClientRect().top);
   for(const [id,el] of byId)if(!live.has(id)){el.remove();chosen.delete(id);byId.delete(id)}
   if(errors&&!errors.size){choosing=false;chosen.clear()}
   rows.forEach((r,i)=>{
    let el=byId.get(r.id);
    if(!el){
     const next=list.children[i];if(next)next.insertAdjacentHTML('beforebegin',card(r,i,now));else list.insertAdjacentHTML('beforeend',card(r,i,now));
     el=list.children[i];byId.set(r.id,el);
    }
    el.querySelector('[data-restore]').dataset.restore=i;
    el.querySelector('[data-purge]').dataset.purge=i;
    const error=el.querySelector('.binError');
    if(errors){error.textContent=errors.get(r.id)||'';error.hidden=!error.textContent}
   });
   state();
   // Measure after scroll clamping. Only move surviving rows that cross the viewport.
   if(motion){
    const moves=[];
    for(const [id,el] of byId){
     el.getAnimations().forEach(a=>a.cancel());
     const before=positions.get(id),rect=el.getBoundingClientRect();
     if(before!=null&&Math.abs(before-rect.top)>0.5&&Math.min(before,rect.top)<innerHeight&&Math.max(before,rect.top)+rect.height>0)moves.push([el,before-rect.top]);
    }
    for(const [el,dy] of moves)el.animate([{transform:`translate3d(0,${dy}px,0)`},{transform:'none'}],{duration:245,easing:'cubic-bezier(.2,.7,.25,1)'});
   }
  };
  form.update();
 }
 function back(){const button=$('#trashList.choosing #trashMode');if(!button)return false;button.click();return true}
 function refresh(){$('#trashList')?.update()}
 document.addEventListener('click',e=>{if(e.target.closest('#trashOpen'))show()});
 return {put,member,renameBox,show,back,refresh,editedMerge};
})();
