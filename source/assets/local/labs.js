let labOwner='',batch=[];
function labDate(v,mac){
 if(/^\d{4,5}(?:\.0+)?$/.test(v))v=new Date((Number(v)-(mac?24107:25569))*86400000).toISOString().slice(0,10);
 const m=v.match(/^(\d{4})[-/.年]?(\d{1,2})[-/.月]?(\d{1,2})日?(?:T00:00:00)?$/);
 const d=m&&[m[1],m[2].padStart(2,'0'),m[3].padStart(2,'0')].join('-');
 if(!d||!validDate(d)||new Date(d+'T00:00:00Z').toISOString().slice(0,10)!==d)throw Error('请在检测日期右侧填写有效日期，如 2026-04-18');
 return d;
}
function labRows(files){
 const all=(el,key)=>el?Array.from(el.getElementsByTagNameNS('*',key)):[];
 function xml(path){
  const raw=files['xl/'+path+'.xml'];if(!raw)return null;
  if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('请使用原始 Excel 模板');
  const doc=new DOMParser().parseFromString(raw,'application/xml');if(all(doc,'parsererror').length)throw Error('工作表损坏');return doc;
 }
 const text=n=>all(n,'t').map(t=>t.textContent).join('').trim();
 const strings=all(xml('sharedStrings'),'si').map(text),book=xml('workbook'),styles=xml('styles');
 const mac=['1','true'].includes(all(book,'workbookPr')[0]?.getAttribute('date1904'));
 const formats=all(all(styles,'cellXfs')[0],'xf').map(x=>x.getAttribute('numFmtId'));
 const percent=new Set(['9','10',...all(styles,'numFmt').filter(x=>x.getAttribute('formatCode')?.includes('%')).map(x=>x.getAttribute('numFmtId'))]);
 const rows=[];let date='',header=false,owner=null;
 for(const row of all(xml('worksheets/sheet1'),'row')){
  const line=row.getAttribute('r'),v=['','','','',''];
  for(const cell of all(row,'c')){
   const ref=cell.getAttribute('r');if(!/^[A-E]\d+$/.test(ref))continue;
   const i=ref.charCodeAt(0)-65,t=cell.getAttribute('t');let value=all(cell,'v')[0]?.textContent.trim()||'';
   if(t==='e'||all(cell,'f').length)throw Error(`${ref} 请填实际值，勿用公式或错误值`);
   if(t==='s')value=strings[+value];if(t==='inlineStr')value=text(cell);
   if(value==null||value.length>100)throw Error(`${ref} 内容异常`);
   if(value&&i>0&&percent.has(formats[+cell.getAttribute('s')]))throw Error(`${ref} 请用普通数字，如 45，单位填 %`);
   v[i]=value;
  }
  if(!v.some(Boolean))continue;
  if(!header){if(v.join('|')!=='检测项目名称|结果|单位|参考范围最大值|参考范围最小值')throw Error('表头不匹配，请下载模板后填写');header=true;continue}
  const [name,lab,unit,max,min]=v;
  if(name==='检测日期'){if(date)throw Error('每张表只能有一个检测日期');date=labDate(lab,mac);continue}
  if(name==='检测人'){
   if(owner!==null||!date)throw Error('请在检测日期下方填写一次检测人');
   if(!lab||!db.people.includes(lab))throw Error('请填写已有成员名，未匹配到检测人：'+(lab||'空白'));
   owner=lab;continue;
  }
  if(!lab)continue;
  if(date)throw Error(`第 ${line} 行请移到检测日期上方`);
  const reference=[max,min].find(t=>/[\u3400-\u9fff]/.test(t));
  if(reference){
   if(!name||[max,min].some(t=>t&&t!==reference))throw Error(`第 ${line} 行请填写单一文字参考值`);
   rows.push({id:uid(),type:metricType,name:metricName(name),value:lab,reference,unit,min:'',max:'',strict:false,memo:''});continue;
  }
  if(!name||![lab,max,min].every(n=>!n||(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(n)&&Number.isFinite(+n))))throw Error(`第 ${line} 行请核对名称、数字结果和参考范围`);
  if(max&&min&&excelNumber(min)>excelNumber(max))throw Error(`第 ${line} 行最大值应在前，且大于最小值`);
  rows.push({id:uid(),who:person,type:metricType,name:metricName(name),value:[lab,unit].filter(Boolean).join(' '),lab,unit,max,min,strict:false,memo:''});
 }
 if(!date)throw Error('缺少检测日期，请填写表尾日期');if(!rows.length)throw Error('没有可导入的结果');
 return rows.map(x=>labView({...x,date,who:owner??person}));
}
function previewLabs(data){
 batch=[];if(person!==labOwner||tab!==4||!sheet.hidden)return toast('请重新选择成员和文件');
 try{
  const rows=labRows(JSON.parse(data)),date=rows[0].date,who=rows[0].who;
  const known=db.notes.filter(x=>x.who===who&&x.type===metricType&&x.date===date);
  const same=(a,b)=>a===''||b===''?a===b:excelNumber(a)===excelNumber(b);
  function sameNumbers(y,x){
   const src=y.original||y,raw=x.original||x;
   return !y.reference&&same(src.lab??reading(y)[0],raw.lab)&&reading(y)[1]===x.unit&&same(src.min??'',raw.min)&&same(src.max??'',raw.max)&&!y.strict;
  }
  for(const x of rows){
   const prior=known.filter(y=>metricName(y.name)===x.name);
   if(prior.some(y=>x.reference?y.reference===x.reference&&y.value===x.value&&y.unit===x.unit:sameNumbers(y,x)))continue;
   if(prior.length)throw Error(`${date}「${x.name}」有不同记录，请核对后再导入。未写入任何数据`);
   known.push(x);batch.push(x);
  }
  if(!batch.length)return toast('全部记录已存在，未重复导入');
  sheet.innerHTML=`<form><div class="row"><h2>核对体检结果</h2>${btn('close','取消')}</div><b>${esc(who)} · ${date}</b><small>新增 ${batch.length} 项，跳过重复 ${rows.length-batch.length} 项</small>${batch.map(x=>`<article><div class="row"><b>${esc(x.name)}</b><strong>${esc(x.value)}</strong></div><small>${rangeText(x)||'未填参考范围'}</small></article>`).join('')}${actions(btn('applyLabs',`确认导入 ${batch.length} 项`,'','primary'))}</form>`;
  sheet.hidden=false;sheet.scrollTop=0;
 }catch(e){batch=[];toast(e.message)}
}
function applyLabs(){
 if(sheet.hidden||!batch.length||labOwner!==person)return;
 const n=batch.length,who=batch[0].who;if(!db.people.includes(who))return;db.notes.unshift(...batch);if(commit()){batch=[];kind='';toast(`已为「${who}」导入 ${n} 项`)}
}
