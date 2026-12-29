const sheetKeys=[["丙氨酸氨基转移酶", "IU/L"], ["天门冬氨酸氨基转移酶", "IU/L"], ["总蛋白", "g/L"], ["白蛋白（溴甲酚绿法）", "g/L"], ["球蛋白", "g/L"], ["白蛋白/球蛋白", ""], ["总胆红素", "μmol/L"], ["直接胆红素", "μmol/L"], ["碱性磷酸酶", "IU/L"], ["谷氨酰基转移酶", "IU/L"], ["总胆汁酸", "μmol/L"], ["血糖", "mmol/L"], ["尿素", "mmol/L"], ["肌酐（酶法）", "μmol/L"], ["尿酸", "μmol/L"], ["二氧化碳结合力", "vol%"], ["总钙", "mmol/L"], ["磷", "mmol/L"], ["总胆固醇", "mmol/L"], ["甘油三酯", "mmol/L"], ["高密度脂蛋白胆固醇", "mmol/L"], ["低密度脂蛋白胆固醇", "mmol/L"], ["乳酸脱氢酶", "IU/L"], ["前白蛋白", "mg/L"], ["胆碱酯酶", "KU/L"], ["钾", "mmol/L"], ["钠", "mmol/L"], ["氯", "mmol/L"], ["胱抑素C", "mg/L"], ["估算肾小球滤过率", "mL/min/1.73m²"], ["尿比重", ""], ["尿酸碱度", ""], ["尿白细胞", ""], ["尿亚硝酸盐", ""], ["尿蛋白质", ""], ["尿葡萄糖", ""], ["尿酮体", ""], ["尿胆原", ""], ["尿胆红素", ""], ["尿隐血", ""], ["红细胞", "/μL"], ["相当于红细胞", "/HP"], ["白细胞", "/μL"], ["相当于白细胞", "/HP"], ["上皮细胞", "/μL"], ["相当于上皮细胞", "/HP"], ["管型", "/μL"], ["相当于管型", "/LP"], ["细菌", "/μL"], ["小圆上皮细胞", "/μL"], ["酵母样细胞", "/μL"], ["结晶", "/μL"], ["非溶解红细胞计数", "/μL"], ["非溶解红细胞比例", "%"], ["电导率", "mS/cm"]];
const cloud=(()=>{
 const labels={ds:'DeepSeek',qw:'千问（北京）'},models={ds:'deepseek-flash',qw:'qwen3-vl-plus'};
 let pending=null;
 function status(){return JSON.parse(phone?.visionStatus?.()||'{"service":"ds","fallback":true}')}
 function cancel(){if(pending){pending=null;phone?.stopAI?.()}}
 function receive(data){const r=JSON.parse(data);if(pending?.token!==r.token)return;const done=pending.done;pending=null;done(r)}
 function ask(service,key,page,done){const token=uid();pending={token,done};phone.askAI(token,service,key,page)}
 function settings(){
  const cfg=status();sheet.hidden=false;sheet.scrollTop=0;
  sheet.innerHTML=`<form id="aiForm"><div class="row"><h2>AI 识别设置</h2>${btn('close','取消')}</div><label>服务商<select id="provider"><option value="ds">DeepSeek</option><option value="qw">千问 · 阿里云百炼北京</option></select></label><small id="model"></small><label>API Key<input id="apiKey" type="password" autocomplete="off" spellcheck="false" maxlength="512"></label><small>密钥在本机加密保存，不随备份导出。切换服务商需单独配置。</small>
  <label><input type="checkbox" id="preferAI"> 默认选择 AI 识别</label><label><input type="checkbox" id="fallbackAI"> 失败时使用本地识别结果</label>
  <small>保存密钥后，开启的周期任务会向所选服务商发送相应成员的用药、病历或自动病史文本，可能产生费用。启用病史问诊时，还会随问诊发送当前成员的过往病史。可在其他设置中分别关闭。清除密钥后仅本地汇总。测试只发送文本，可能产生少量费用。图片仅在逐批确认后发送至所选服务商，按其规则计费和处理。</small><div class="actions"><button type="button" id="testAI">测试连接</button><button type="button" class="primary" id="saveAI">保存设置</button></div><p id="aiMessage"></p><button type="button" class="danger" id="forgetAI">清除当前密钥</button></form>`;
  const form=$('#aiForm'),provider=$('#provider'),input=$('#apiKey'),message=$('#aiMessage');form.onsubmit=e=>e.preventDefault();provider.value=cfg.service;$('#preferAI').checked=cfg.prefer;$('#fallbackAI').checked=cfg.fallback;
  function refresh(){cancel();const s=provider.value;input.value='';input.placeholder=cfg[s]?'已加密保存，留空沿用':'请输入该服务商的密钥';$('#model').textContent='模型 · '+models[s];$('#forgetAI').hidden=!cfg[s];message.textContent='';$('#testAI').disabled=false}
  provider.onchange=refresh;refresh();
  $('#testAI').onclick=()=>{if(!input.value.trim()&&!cfg[provider.value])return toast('请填写 API Key');$('#testAI').disabled=true;message.textContent='正在连接…';ask(provider.value,input.value.trim(),'',r=>{$('#testAI').disabled=false;message.textContent=r.ok?'连接成功 · 文字测试通过':r.error})};
  function save(remove){const err=phone.configureAI(provider.value,input.value.trim(),$('#preferAI').checked,$('#fallbackAI').checked,remove);if(err)return toast(err);closeForm();const hint=$('#autoCloud');if(hint){const current=status();hint.hidden=!current[current.service]}toast(remove?'已清除当前密钥':'已保存 AI 设置')}
  $('#saveAI').onclick=()=>save(false);$('#forgetAI').onclick=()=>save(true);
 }
 function panel(d,button){
  const s=d.cfg.service;if(!d.cfg[s])return '<small>本地离线识别 · 可在 AI 识别设置中配置云端服务</small>';
  if(d.busy)return '';
  const n=d.pages.filter(p=>!p.cloud).length;
  return `<div class="scanBusy">${d.ai?labels[s]+' · '+models[s]:'本地离线识别'} ${button('mode',d.ai?'切换本地':'使用 AI')}
  ${d.ai&&n?`<small>将向 ${labels[s]} 发送下方 ${n} 张尚未识别的完整报告图片，可能包含姓名、证件号及健康信息。按服务商规则处理和计费。请先移除无关图片。AI 结果将替换当前草稿。</small>${button('upload','确认上传 '+n+' 张并识别','','primary')}`:''}</div>`;
 }
 function upload(d,draw,finish){
  const pages=d.pages.filter(p=>!p.cloud);if(!d.ai||!pages.length||!d.cfg[d.cfg.service])return;
  d.busy=true;d.edits.clear();let i=0;
  function next(){
   if(i>=pages.length){d.busy=false;d.progress='';finish();return}
   const p=pages[i++];d.progress=labels[d.cfg.service]+' 正在识别 '+i+' / '+pages.length;draw();
   ask(d.cfg.service,'',p.id,r=>{
    const a=r.report;
    if(!r.ok||!Array.isArray(a?.items)||!a.items.length||a.items.length>250){
     p.failure=(r.error||'未识别到有效项目')+(d.cfg.fallback?'，沿用本地结果':'，请重试或切回本地');p.blocked=!d.cfg.fallback;
     if(r.error){for(const t of pages.slice(i)){t.failure='本批已停止，未上传'+(d.cfg.fallback?'，沿用本地结果':'');t.blocked=!d.cfg.fallback}i=pages.length}
    }else{
     p.failure='';p.blocked=false;p.cloud=a;p.error=false;p.name=typeof a.name==='string'?a.name.trim().slice(0,60):'';p.date='';p.ambiguous=false;
     try{if(/^\d{4}-\d\d-\d\d$/.test(a.date))p.date=labDate(a.date)}catch(e){}
     p.time=/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(a.time)?a.time:'';
     if((p.local.name&&p.local.name!==p.name)||(p.local.date&&p.local.date!==p.date))p.ambiguous=true;
    }
    next();
   });
  }next();
 }
 return {settings,status,cancel,receive,panel,upload};
})();
