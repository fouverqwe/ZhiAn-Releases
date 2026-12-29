function memberPanel(title,body,back='close'){
 sheet.innerHTML=`<form class="${back==='close'?'halfForm memberList':''}"><div class="row"><h2>${esc(title)}</h2>${btn(back,back==='close'?'完成':'取消')}</div>${body}</form>`;
 sheet.hidden=false;sheet.scrollTop=0;document.body.style.overflow='hidden';
 sheet.querySelector('form').onsubmit=e=>e.preventDefault();
}
function memberSummary(name){
 const count=rows=>rows.filter(x=>x.who===name).length;
 return `${count(db.notes)} 条档案 · ${count(db.plans)} 项计划 · ${count(Object.values(db.done))} 次打卡`;
}
function editMembers(){
 memberPanel('编辑成员',`<small>成员名用于匹配 Excel 中的检测人。至少保留一位成员。</small>${actions(btn('person','＋ 添加成员','','primary'))}`+db.people.map((name,i)=>`<article><div class="row"><b>${esc(name)}</b>${name===person?'<small>当前成员</small>':''}</div><small>${memberSummary(name)}</small>${actions(btn('renameMember','改名',i),db.people.length>1?btn('deleteMember','删除',i,'danger'):'')}</article>`).join(''));
}
function changeMember(index,removeMember){
 const old=db.people[index];if(!old||(removeMember&&db.people.length<=1))return;
 if(removeMember){
  memberPanel('删除成员',`<h3>确定删除「${esc(old)}」？</h3><p>${memberSummary(old)}</p><div class="warn">该成员的全部个人记录将移入垃圾箱，30 天内可恢复，相关提醒将停止。共享药箱、现有库存和其他成员的数据保留。建议先在设置中导出备份。</div>${actions(btn('members','返回列表'),btn('confirmDelete','确认删除',index,'danger'))}`,'members');
 }else{
  memberPanel('修改成员名',`<label>成员姓名<input name="name" maxlength="120" required value="${esc(old)}"></label><small>历史记录和提醒将随姓名更新。以后请在 Excel 中填写新名字。</small><div class="actions"><button type="submit" class="primary">保存</button></div>`,'members');
  sheet.querySelector('form').onsubmit=e=>{e.preventDefault();saveMember(index,old,e.target.elements.name.value.trim())};
 }
}
function saveMember(index,old,next){
 const deleting=next===null;
 if(!old||db.people[index]!==old||db.people.filter(n=>n===old).length!==1)return;
 if(deleting&&db.people.length<=1)return;
 if(!deleting){
  if(!next)return toast('请填写成员名');
  if(next===old)return editMembers();
  if(db.people.includes(next))return toast('已有同名成员');
 }
 const previous=person;recycle.member(old,next);
 if(deleting)db.people.splice(index,1);else db.people[index]=next;
 for(const key of ['plans','notes','drinks','pins','cycles']){
  if(!db[key])continue;
  if(deleting)db[key]=db[key].filter(x=>x.who!==old);
  else for(const x of db[key])if(x.who===old)x.who=next;
 }
 for(const [key,x] of Object.entries(db.done))if(x.who===old){if(deleting)delete db.done[key];else x.who=next}
 if(Object.prototype.hasOwnProperty.call(db.goals,old)){
  if(!deleting)Object.defineProperty(db.goals,next,{value:db.goals[old],enumerable:true,writable:true,configurable:true});
  delete db.goals[old];
 }
 if(person===old)person=next??db.people[0];
 if(!commit()){person=previous;render();return}
 trail.length=0;detailName='';kind='';batch=[];labOwner='';editMembers();
}
