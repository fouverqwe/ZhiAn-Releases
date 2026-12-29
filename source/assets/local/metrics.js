// Adult examples and sources in README. One-sided limits are strict.
const presets={
 '血糖与血脂':[
 ['血糖','mmol/L',3.9,6.1],['总胆固醇','mmol/L','',5],['甘油三酯','mmol/L','',1.69],['高密度脂蛋白胆固醇','mmol/L',1.16,1.42],['低密度脂蛋白胆固醇','mmol/L','',3.37]],
 '血生化与血常规':[
 ['尿酸','μmol/L',208,428],['钾','mmol/L',3.5,5.3],['钠','mmol/L',137,147],['血钙','mmol/L',2.13,2.55],['氯','mmol/L',99,110],['血红蛋白','g/L',130,175],['白细胞计数','×10⁹/L',4.5,11]],
 '尿检':[['尿液 pH','',4.6,8],['尿比重','','1.005','1.030'],['尿蛋白（随机尿）','mg/dL',0,14],['24 小时尿蛋白','mg/24h',30,150]],
 '血压 · 理想区间':[['收缩压（高压）','mmHg',90,120],['舒张压（低压）','mmHg',60,80]]
};
// Non-HDL and LDL are distinct. Keep historical non-HDL separate.
const aliases=new Map([['血糖（基础生化）', '血糖'], ['血尿酸（男）', '尿酸'], ['血钾', '钾'], ['血钠', '钠'], ['血氯', '氯'], ['血红蛋白（男）', '血红蛋白'], ['高密度脂蛋白胆固醇（男）', '高密度脂蛋白胆固醇']]);
const metricName=n=>aliases.get(n)||n;
let detailName='',detailKey='';
const metricType='健康指标';
// Round decimal strings directly to avoid binary toFixed errors (e.g. 1.005).
function excelNumber(v){return Number(Number(v).toPrecision(15))}
function labDecimal(input){
 const str=String(input??'').trim();
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(str))return str;
 const clean=String(excelNumber(str));
 const [whole,frac='']=(/e/i.test(clean)?str:clean).replace(/^[+-]/,'').split('.');
 const digits=((whole||'0')+(frac+'00').slice(0,2)).split('');
 if(frac[2]>='5'){
  let i=digits.length-1;
  while(i>=0&&digits[i]==='9'){digits[i--]='0'}
  if(i<0)digits.unshift('1');else digits[i]=String(+digits[i]+1);
 }
 const body=digits.slice(0,-2).join('').replace(/^0+(?=\d)/,'')+('.'+digits.slice(-2).join('')).replace(/0+$/,'').replace(/\.$/,'');
 return str.startsWith('-')&&body!=='0'?'-'+body:body;
}
function labView(x){
 if(!x.lab||x.reference||x.value!==[x.lab,x.unit].filter(Boolean).join(' '))return x;
 const lab=labDecimal(x.lab),min=labDecimal(x.min),max=labDecimal(x.max);
 return {...x,lab,min,max,value:[lab,x.unit].filter(Boolean).join(' '),original:x.original||{lab:x.lab,min:x.min,max:x.max}};
}
function reading(x){
 if(x.reference)return [x.value,x.unit||''];
 if(x.lab&&x.value===[x.lab,x.unit].filter(Boolean).join(' '))return [x.lab,x.unit];
 const v=String(x.value??'').trim();
 const m=v.match(/^((?:[<>]=?|[≤≥])?[+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*([^\d\s.,+/\-~～至–—].*)?$/);
 return m && Number.isFinite(+m[1]) && !/^[xX×]\s*\d+(?:\.\d+)?$/.test(m[2]||'') ? [m[1],m[2]||''] : [v,''];
}
function groups(){
 const map=new Map();
 for(const x of db.notes.filter(x=>mine(x)&&x.type===metricType).sort((a,b)=>b.date.localeCompare(a.date))){
  const name=metricName(x.name);
  if(!map.has(name))map.set(name,[]);
  map.get(name).push(labView(x));
 }
 return map;
}
function metricDefault(name){
 const list=groups().get(name)||[];
 const x=tab===8&&name===detailName&&list.find(r=>seriesKey(name,r)===detailKey)||list[0];
 if(!x)return {};
 const unit=reading(x)[1],preset=Object.values(presets).flat().find(r=>r[0]===name&&r[1]===unit);
 if(preset&&aliases.has(x.name))return {name,unit,min:preset[2],max:preset[3],strict:false};
 return {name,unit,reference:x.reference,min:x.min,max:x.max,strict:x.strict};
}
function noteFields(item,field,memo){
 const choices=Object.entries(presets).map(([label,rows])=>`<optgroup label="${label}">${opts(rows.map(([n])=>n),'')}</optgroup>`).join('');
 const [v,u]=item.type===metricType?reading(item):[item.value||'',''];
 return btn('casePhoto','拍照识别','','drugPhoto')+field('type','记录类别',types,kind||metricType)+field('date','日期','date',day,'required')+
 `<div id="presets"><label>选择常用指标<select id="preset"><option value="">自定义 / 手动填写</option>${choices}</select></label></div>`+
 field('name','标题 / 指标名称','text','','required')+
 `<div class="row"><div><label><span id="valueLabel">数值</span><input name="value" maxlength="120" value="${esc(v)}"></label></div><div id="unitBox">${field('unit','单位','text',u)}</div></div>`+
 `<div id="limits">${field('reference','文字参考值（如阴性，数字项目留空）')}<div class="row"><div>${field('min','最低值','number','','step="any"')}</div><div>${field('max','最高值','number','','step="any"')}</div></div>
 <label class="strict"><input type="checkbox" id="strict" ${item.strict?'checked':''}> 不含界限值（＜ 或 ＞）</label>
 <small>成人参考示例，请按报告核对单位和范围。单侧限制可留空另一栏。血压为理想区间，血脂目标因人而异。血压请分高压、低压两条记录。</small></div>`+memo;
}
function bindNote(item){
 const f=$('form').elements,sel=$('#preset');
 const toggle=()=>{
  const on=f.type.value===metricType,visit=f.type.value==='病历',history=f.type.value==='过往病史',simple=visit||history;
   if(!visit)archive.cancel();
   $('[data-a=casePhoto]').hidden=!visit;
   f.date.parentElement.hidden=history;f.date.required=!history;
   f.name.parentElement.hidden=simple;f.name.required=!simple;
   f.value.closest('.row').hidden=history;
   f.memo.parentElement.firstChild.nodeValue=visit?'病历概述':history?'过往病史概述':'备注 / 详情';
   f.memo.required=simple;f.memo.rows=simple?7:3;
   $('[data-a=ocr]').hidden=simple;
  for(const id of ['#presets','#limits','#unitBox'])$(id).hidden=!on;
  $('#valueLabel').textContent=on?'实测结果':visit?'就诊医院':'数值与单位 / 就诊机构';
  f.value.required=on;f.value.inputMode=on&&!item.id&&!f.reference.value?'decimal':'text';
 };
 f.reference.oninput=toggle;f.type.onchange=toggle;toggle();
 const clear=()=>{f.reference.value=f.min.value=f.max.value='';$('#strict').checked=false;sel.value=''};
 sel.onchange=()=>{
  const row=Object.values(presets).flat().find(r=>r[0]===sel.value);
  if(!row){clear();f.name.value=f.unit.value='';return}
  f.reference.value='';toggle();
  [f.name.value,f.unit.value,f.min.value,f.max.value]=row;
  $('#strict').checked=row.includes('') && (row[2]===''||row[3]==='');
 };
 f.unit.oninput=clear;
 f.name.oninput=()=>{if(sel.value)clear()};
}
function prepareNote(x){
 if(x.type!==metricType){x.reference=x.unit=x.min=x.max='';x.strict=false;return true}
 if(x.reference){
  if(!x.value||x.min||x.max){toast('文字项目请填结果，数字上下限留空');return false}
  x.strict=false;return true;
 }
 const [val,suffix]=reading(x),prev=db.notes.find(n=>n.id===editId);
 if(!val||!Number.isFinite(+val)){
  if(prev?.value!==x.value||x.min||x.max){toast('请填写单个数字，血压请分两条记录');return false}
 }
 if(suffix&&x.unit&&suffix!==x.unit){toast('单位不一致，请核对实测值');return false}
 if(x.min!==''&&x.max!==''&&(+x.min>+x.max||(+x.min===+x.max&&$('#strict').checked))){toast('请核对上下限及是否包含界限值');return false}
 x.unit=suffix||x.unit;x.value=[val,x.unit].filter(Boolean).join(' ');x.strict=$('#strict').checked;return true;
}
function rangeText(x){
 if(x.reference)return `参考 ${esc(x.reference)} · ${x.value===x.reference?'相同':'不同'}`;
 const l=x.min??'',h=x.max??'';
 if(l===''&&h==='')return '';
 const text=l===''?(x.strict?'＜':'≤')+h:h===''?(x.strict?'＞':'≥')+l:x.strict?`(${l}, ${h})`:`${l} – ${h}`;
 return '参考 '+esc(text)+' '+esc(reading(x)[1]);
}
function metricState(x,v){
 const bound=b=>b==null||String(b).trim()===''||!Number.isFinite(+b)?null:+b;
 const raw=x.original||x;
 const limit=b=>x.original&&bound(b)!==null?excelNumber(b):bound(b);
 const low=limit(raw.min),high=limit(raw.max);
 if(x.original)v=excelNumber(raw.lab);
 const above=high!==null&&(v>high||(x.strict&&v===high));
 const below=low!==null&&(v<low||(x.strict&&v===low));
 return {limits:[bound(x.min),bound(x.max)].filter(n=>n!==null),level:above?'high':below?'low':'plain',rank:above?0:below?1:2};
}
let chartHeight=100;
function directionIcon(rank){
 return rank===2?'':`<svg class="direction" viewBox="0 0 12 14" role="img" aria-label="${rank===0?'偏高':'偏低'}"><path d="M6 13V1 M1 6L6 1L11 6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function trendLink(name){
 return `<button type="button" data-a="details" data-id="${esc(name)}" class="trendLink" aria-label="查看${esc(name)}详情"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 18 18 6M7 6h11v11"/></svg></button>`;
}
function plot(name,points,unit,H=chartHeight){
 const count=points.length,last=points[count-1];
 const {limits,level,rank}=metricState(last.x,last.v);
 const nums=points.map(p=>p.v),values=nums.concat(limits);
 const lo=Math.min(...values),hi=Math.max(...values);
 const show=new Set([0,count-2,count-1,nums.indexOf(Math.max(...nums)),nums.indexOf(Math.min(...nums))]);
 const y=v=>hi===lo?H/2:H-12-(H-31)*(v-lo)/(hi-lo);
 const extrema=[...new Set([Math.max(...nums),Math.min(...nums)])];
 const step=Math.max(19,...points.map(p=>p.val.length*6+2));
 const width=Math.max(200,count*step);
 const axis=extrema.map((v,i)=>{
  const pos=extrema.length===2&&y(extrema[1])-y(extrema[0])<12?y(v)+(i?6:-6):y(v);
  return `<text x="100%" y="${pos+3}" text-anchor="end">${v}</text>`;
 }).join('');
 const coords=nums.map((v,i)=>[count===1?width/2:step/2+(width-step)*i/(count-1),y(v)]);
 const path=coords.map(([x,y])=>`${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
 const latest=`<strong>${esc(last.val)}</strong> <em>${esc(unit)}</em>${directionIcon(rank)}`;
 const graph=` <div class="graph"><svg class="axis" width="${Math.max(25,...extrema.map(n=>String(n).length*6+3))}" height="${H}">${axis}</svg>
 <div class="series" dir="rtl"><svg class="spark" direction="ltr" style="min-width:${width}px" width="100%" height="${H}" role="img" aria-label="按日期排列的 ${count} 个数值，${rangeText(last.x)}">
 <svg width="100%" height="${H}" viewBox="0 0 ${width} ${H}" preserveAspectRatio="none">
 ${count>1?`<polygon points="${coords[0][0]},${H-2} ${path} ${coords[count-1][0]},${H-2}" fill="#14967a" fill-opacity=".09"/>`:''}
 ${extrema.map(v=>`<line class="extreme" x1="0" x2="${width}" y1="${y(v)}" y2="${y(v)}" stroke="#a9c9c1" stroke-dasharray="3 3"/>`).join('')}
 ${limits.map(v=>`<line class="limit" x1="0" x2="${width}" y1="${y(v)}" y2="${y(v)}" stroke="#ee9b9e" stroke-dasharray="4 3" stroke-width="1.15"><title>${v}</title></line>`).join('')}
 <polyline points="${path}" fill="none" stroke="#09796e" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
 ${coords.map(([x,h],i)=>{const pos=x*100/width+'%',color=i===count-1?'currentColor':'#09796e';return `<circle cx="${pos}" cy="${h}" r="${i===count-1?3.2:2}" fill="${color}"><title>${points[i].date} · ${esc(points[i].val)}</title></circle>${count<=5||show.has(i)?`<text x="${pos}" y="${h-5}" text-anchor="middle" fill="${i===count-1?color:'#345d56'}">${esc(points[i].val)}</text>`:''}`}).join('')}</svg></div></div>
 <small class="row chartDates"><span>${points[0].date}</span><span>${count} 次</span><span>${count===1?'首次记录':last.date}</span></small>`;
 return metricCard(name,level,latest,graph,rank,last.date);
}
function metricCard(name,level,latest,graph,rank,date){
 const html=`<article class="trend ${level}"><div class="trendHead"><b>${esc(name)}</b><span class="latest">${latest}</span>${trendLink(name)}</div>${graph}</article>`;
 return {html,rank,date,latest,graph,level};
}
function seriesKey(name,x){
 if(x.reference)return JSON.stringify([name,'text']);
 const [val,unit]=reading(x);
 return JSON.stringify(val&&Number.isFinite(+val)?[name,'number',unit]:[name,'other']);
}
function drawSeries(name,key,list,height){
 // list is in newest-first order, including ties on the same day.
 const [,type,unit]=JSON.parse(key),rows=list.slice().reverse();
 if(type==='text')return textTrend(name,rows,height);
 if(type==='number')return plot(name,rows.map(x=>{const val=reading(x)[0];return {x,val,v:+val,date:x.date}}),unit,height);
 const latest=`<strong>${esc(list[0].value)}</strong>`;
 const html=`<article class="trend row"><div><b>${esc(name)}</b><small>${list.length} 条非单一数值记录</small></div>${trendLink(name)}</article>`;
 return {html,latest,rank:2,date:list[0].date,level:'plain',graph:''};
}
function trends(map){
 const cards=[];
 for(const [name,list] of map){
  const sets=new Map();
  for(const x of list){const key=seriesKey(name,x);if(!sets.has(key))sets.set(key,[]);sets.get(key).push(x)}
  for(const [key,rows] of sets)cards.push({...drawSeries(name,key,rows),key});
 }
 return pinOrder(cards);
}
function noteRow(x){
 const historical=x.type==='过往病史',automatic=!!x.period||!!x.merged;
 const tag=historical?`<span class="recordTag ${automatic?'auto':'manual'}">[${automatic?'自动':'手动'}]</span>`:'';
 const range=x.merged?'<small>两年整合</small>':'';
 return `<article><small>${x.date} · ${esc(x.type)}${tag}</small><b>${esc(x.name)}　${esc(x.value)}</b>${range}<small>${x.type===metricType?rangeText(x):''}</small><small style="white-space:pre-wrap">${esc(x.memo)}</small>${actions(btn('edit','编辑','notes:'+x.id),btn('remove','删除','notes:'+x.id,'danger'))}</article>`;
}
function notes(map=groups()){
 const other=db.notes.filter(x=>mine(x)&&x.type!==metricType&&(!kind||kind===x.type)).sort((a,b)=>b.date.localeCompare(a.date));
 return `<div class="actions archiveTools">${btn('tab','指标数据','7')}${btn('add','记一笔','notes','primary')}</div>`+
 (!kind||kind===metricType?'<div class="row trendTitle"><b>指标趋势</b><small>淡红虚线为参考界限</small></div>'+(trends(map)||empty('点「记一笔」添加第一条指标')):'')+
 (other.length?'<h2>其他档案</h2>'+other.map(noteRow).join(''):kind&&kind!==metricType?empty('暂无记录'):'');
}
function metricHeading(title,name,label){
 return `<div class="row pageBar"><h1>${esc(title)}</h1>${btn('back','返回')}<button type="button" class="barPlus" data-a="metric" data-id="${esc(name)}" aria-label="${esc(label)}"><svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>`;
}
function metricIndex(){
 const map=groups();
 return metricHeading('指标数据','','记录指标')+`<div class="row metricSummary"><b>${esc(person)}</b><small>${map.size} 项指标</small></div>`+([...map].map(([n,l])=>`<article class="row metricIndexItem"><div><b>${esc(n)}</b><small>${l.length} 条记录</small></div>${trendLink(n)}</article>`).join('')||empty('暂无指标'));
}
function metricRecord(x){
 const [v,u]=reading(x),level=!x.reference&&v&&Number.isFinite(+v)?metricState(x,+v):null;
 const state=level?.level||(x.reference&&x.value!==x.reference?'high':'plain');
 return `<article class="metricRecord ${state}"><div class="row"><small>${esc(x.date)} · ${esc(x.type)}</small><button type="button" class="recordMore" aria-label="${esc(x.date)}的记录操作" aria-expanded="false"><svg aria-hidden="true" width="22" height="6" viewBox="0 0 22 6"><path d="M3 3h.01M11 3h.01M19 3h.01" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></button></div>
 <div class="recordResult"><b>${esc(x.name)}</b><span class="latest"><strong>${esc(v)}</strong> <em>${esc(u)}</em>${level?directionIcon(level.rank):''}</span>${rangeText(x)?`<small>${rangeText(x)}</small>`:''}</div>
 ${x.memo?`<small class="recordMemo">${esc(x.memo)}</small>`:''}
 <div class="actions recordOptions" hidden>${btn('edit','编辑','notes:'+x.id)}${btn('remove','删除','notes:'+x.id,'danger')}</div></article>`;
}
function metricDetails(){
 const list=groups().get(detailName)||[],heading=metricHeading(detailName||'指标详情',detailName,'记一笔');
 if(!list.length)return heading+empty('暂无记录');
 if(!list.some(x=>seriesKey(detailName,x)===detailKey))detailKey=seriesKey(detailName,list[0]);
 const rows=list.filter(x=>seriesKey(detailName,x)===detailKey);
 const card=drawSeries(detailName,detailKey,rows,Math.round(Math.min(248,Math.max(124,innerHeight*.207))));
 const meta=`<span>${esc(person)}</span><span>${list.length} 次记录</span>`;
 const summary=`<div class="detailPanel ${card.level}" data-key="${esc(detailKey)}">
  <button type="button" class="panelResult" aria-label="${card.graph?'收起趋势图':'最新记录'}" ${card.graph?'aria-expanded="true"':'disabled'}><span class="latest">${card.latest}</span><small>${meta}</small></button>
  <div class="detailGraph">${card.graph}</div></div>`;
 return heading+`<div class="trendDock">${summary}<small class="row detailMeta">${meta}</small></div><div class="metricRows">${list.map(metricRecord).join('')}</div>`;
}
function textTrend(name,rows,height=chartHeight){
 const count=rows.length,last=rows[count-1],bad=x=>x.value!==x.reference;
 const color=x=>bad(x)?'#d52c39':'#0a8059';
 // Preserve first-seen order from the bottom. Each distinct literal has its own lane.
 const labels=[...new Set(rows.map(r=>r.value))];
 const chunks=labels.map(label=>Array.from(label).reduce((lines,ch,i)=>{
  if(i%7===0)lines.push('');lines[lines.length-1]+=ch;return lines;
 },[]));
 const axisWidth=Math.max(28,...labels.map(t=>Math.min(7,Array.from(t).length)*11+4));
 const heights=chunks.map(parts=>Math.max(20,parts.length*13+5));
 const minHeight=heights.reduce((a,b)=>a+b,0)+12;
 const H=Math.max(height,minHeight),gap=(H-minHeight)/Math.max(1,labels.length-1);
 let bottom=H-2;
 const levels=new Map(labels.map((label,i)=>{
  const y=labels.length===1?H/2+4:bottom-heights[i]/2;
  bottom-=heights[i]+gap;return [label,y];
 }));
 const axis=chunks.map((parts,i)=>`<text x="100%" y="${levels.get(labels[i])+3.5}" text-anchor="end" style="white-space:pre">${parts.map((part,j)=>`<tspan x="100%" dy="${j?13:-(parts.length-1)*6.5}">${esc(part)}</tspan>`).join('')}</text>`).join('');
 const step=Math.max(48,...labels.map(t=>t.length*12+14)),width=Math.max(180,count*step);
 const xy=rows.map((x,i)=>[(i+.5)*width/count,levels.get(x.value)]);
 const line=xy.map(p=>p.join(',')).join(' ');
 const latest=`<strong style="color:${color(last)}">${esc(last.value)}</strong>`;
 const graph=` <div class="graph"><svg class="axis" width="${axisWidth}" height="${H}">${axis}</svg>
 <div class="series" dir="rtl"><svg class="spark" direction="ltr" width="100%" height="${H}" style="min-width:${width}px" role="img" aria-label="${esc(name)}，最新结果与参考${bad(last)?'不同':'相同'}">
 <svg width="100%" height="${H}" viewBox="0 0 ${width} ${H}" preserveAspectRatio="none">
 ${[...levels.values()].map(y=>`<line x2="${width}" y1="${y}" y2="${y}" stroke="#ccdcd8" stroke-dasharray="4 3"/>`).join('')}
 <polyline points="${line}" stroke="#87a39d" stroke-width="1.5" fill="none"/></svg>
 ${rows.map((r,i)=>{const x=xy[i][0]*100/width+'%',y=xy[i][1];return `<circle cx="${x}" cy="${y}" r="4" fill="${color(r)}"><title>${r.date} · ${esc(r.value)} · ${rangeText(r)}</title></circle><text x="${x}" y="${y-7}" fill="${color(r)}" style="fill-opacity:1;white-space:pre" text-anchor="middle">${esc(r.value)}</text>`}).join('')}</svg></div></div>
 <small class="row chartDates"><span>${rows[0].date}</span><span>${count} 次 · 参考 ${esc(last.reference)}</span><span>${count===1?'首次记录':last.date}</span></small>`;
 return metricCard(name,'qualitative '+(bad(last)?'high':'plain'),latest,graph,bad(last)?0:2,last.date);
}
