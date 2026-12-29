'use strict';
const medPick=(()=>{
 const names=`氯雷他定片 氯雷他定糖浆 氯雷他定胶囊 氯雷他定分散片 地氯雷他定片 地氯雷他定口服溶液 地氯雷他定干混悬剂 枸地氯雷他定片 盐酸西替利嗪片 盐酸左西替利嗪片 盐酸非索非那定片 马来酸氯苯那敏片 孟鲁司特钠片 孟鲁司特钠咀嚼片 糠酸莫米松鼻喷雾剂 布地奈德鼻喷雾剂 丙酸氟替卡松鼻喷雾剂 生理性海水鼻腔喷雾剂 布洛芬 布洛芬片 布洛芬缓释胶囊 布洛芬混悬液 布洛芬颗粒 布洛芬混悬滴剂 对乙酰氨基酚片 对乙酰氨基酚混悬滴剂 对乙酰氨基酚缓释片 复方氨酚烷胺片 复方氨酚烷胺胶囊 氨咖黄敏胶囊 酚麻美敏片 小儿氨酚黄那敏颗粒 感冒灵颗粒 感冒清热颗粒 板蓝根颗粒 连花清瘟胶囊 连花清瘟颗粒 双黄连口服液 抗病毒口服液 蒲地蓝消炎口服液 蓝芩口服液 小柴胡颗粒 银翘解毒片 维C银翘片 磷酸奥司他韦胶囊 磷酸奥司他韦颗粒 玛巴洛沙韦片 盐酸氨溴索片 盐酸氨溴索口服溶液 乙酰半胱氨酸颗粒 乙酰半胱氨酸泡腾片 氢溴酸右美沙芬片 复方甘草片 川贝枇杷膏 苏黄止咳胶囊 肺力咳合剂 西瓜霜润喉片 西地碘含片 金嗓子喉片 硫酸沙丁胺醇吸入气雾剂 吸入用布地奈德混悬液 阿莫西林胶囊 阿莫西林颗粒 阿莫西林分散片 阿莫西林克拉维酸钾片 阿莫西林克拉维酸钾干混悬剂 头孢克肟胶囊 头孢克肟分散片 头孢克肟颗粒 头孢呋辛酯片 头孢拉定胶囊 头孢地尼胶囊 头孢氨苄胶囊 阿奇霉素片 阿奇霉素分散片 阿奇霉素干混悬剂 罗红霉素胶囊 克拉霉素片 左氧氟沙星片 诺氟沙星胶囊 甲硝唑片 奥硝唑片 盐酸多西环素片 蒙脱石散 口服补液盐散Ⅲ 乳酸菌素片 双歧杆菌三联活菌胶囊 枯草杆菌二联活菌颗粒 布拉氏酵母菌散 消旋卡多曲颗粒 盐酸小檗碱片 盐酸洛哌丁胺胶囊 多潘立酮片 枸橼酸莫沙必利片 奥美拉唑肠溶胶囊 雷贝拉唑钠肠溶片 泮托拉唑钠肠溶片 艾司奥美拉唑镁肠溶片 兰索拉唑肠溶片 铝碳酸镁咀嚼片 复方消化酶胶囊 健胃消食片 乳果糖口服溶液 开塞露 藿香正气水 藿香正气口服液 保济丸 麝香保心丸 复方丹参滴丸 硝酸甘油片 阿司匹林肠溶片 硫酸氢氯吡格雷片 阿托伐他汀钙片 瑞舒伐他汀钙片 辛伐他汀片 依折麦布片 缬沙坦胶囊 厄贝沙坦片 氯沙坦钾片 替米沙坦片 奥美沙坦酯片 苯磺酸氨氯地平片 硝苯地平控释片 硝苯地平缓释片 琥珀酸美托洛尔缓释片 酒石酸美托洛尔片 富马酸比索洛尔片 盐酸二甲双胍片 盐酸二甲双胍缓释片 达格列净片 恩格列净片 阿卡波糖片 格列美脲片 左甲状腺素钠片 非布司他片 苯溴马隆片 别嘌醇片 秋水仙碱片 塞来昔布胶囊 依托考昔片 洛索洛芬钠片 洛索洛芬钠凝胶贴膏 双氯芬酸钠缓释片 双氯芬酸二乙胺乳胶剂 云南白药气雾剂 云南白药膏 三黄片 维生素A片 维生素B1片 维生素B2片 维生素B6片 维生素B12片 复合维生素B片 维生素C片 维生素C泡腾片 维生素D滴剂 维生素D3软胶囊 维生素E软胶囊 维生素AD滴剂 碳酸钙D3片 葡萄糖酸钙口服溶液 葡萄糖酸锌口服溶液 叶酸片 甲钴胺片 硫酸亚铁片 右旋糖酐铁口服溶液 炉甘石洗剂 碘伏 聚维酮碘溶液 过氧化氢溶液 氯化钠注射液 莫匹罗星软膏 红霉素软膏 红霉素眼膏 金霉素眼膏 左氧氟沙星滴眼液 玻璃酸钠滴眼液 妥布霉素滴眼液 复方地塞米松乳膏 地奈德乳膏 糠酸莫米松乳膏 曲安奈德益康唑乳膏 盐酸特比萘芬乳膏 硝酸咪康唑乳膏 克霉唑乳膏 阿昔洛韦乳膏 阿昔洛韦片 复方醋酸地塞米松乳膏 风油精 清凉油 创可贴`.split(' ');
 const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s()·-]/g,'');
 const box=m=>String(m.box||'').trim()||'家庭药箱';
 const info=m=>[box(m),m.spec,m.count!==''?'余 '+m.count+(m.unit||''):m.unit,m.expiry&&'有效期至 '+m.expiry].filter(Boolean).join(' · ');
 const label=m=>`<b>${esc(m.name)}</b><small>${esc(info(m))}</small>`;
 function matches(q){return db.meds.filter(m=>norm(m.name).includes(q)||q&&norm(m.code)===q).sort((a,b)=>norm(a.name).indexOf(q)-norm(b.name).indexOf(q))}
 function hide(){const menu=$('.medHints:not([hidden])');if(menu){menu.hidden=true;menu.closest('.medEntry').querySelector('input').setAttribute('aria-expanded','false');return true}return false}
 function close(){const el=$('#medDrawer');if(el){el.remove();sheet.removeAttribute('inert');return true}return hide()}
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('.medEntry'))hide()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&close())e.preventDefault()});
 function drawer(chosen,select){
  hide();document.activeElement?.blur();const el=document.createElement('div');el.id='medDrawer';
  el.innerHTML=`<section role="dialog" aria-modal="true" aria-label="从药箱中选择"><div class="grip"></div><div class="row"><b>从药箱中选择</b><button type="button" aria-label="关闭" class="medX">×</button></div><input type="search" placeholder="搜索药品名称" aria-label="搜索药品名称" autocomplete="off"><div class="medTabs"></div><div class="medChoices"></div><button class="primary medOK" type="button" disabled>确定</button></section>`;
  document.body.append(el);sheet.setAttribute('inert','');
  const input=el.querySelector('input'),tabs=el.querySelector('.medTabs'),list=el.querySelector('.medChoices'),ok=el.querySelector('.medOK');
  const boxes=['',...new Set([...storageUI.list().map(x=>x.name),...db.meds.map(box)])];let active='',selected=chosen;
  function draw(){
   const all=matches(norm(input.value)),counts=new Map(),left=tabs.scrollLeft;
   for(const m of all)counts.set(box(m),(counts.get(box(m))||0)+1);
   tabs.innerHTML=boxes.map((x,i)=>`<button type="button" aria-pressed="${active===x}">${esc(x||'全部')} (${i?counts.get(x)||0:all.length})</button>`).join('');tabs.scrollLeft=left;
   [...tabs.children].forEach((b,i)=>b.onclick=()=>{active=boxes[i];draw();tabs.children[i].scrollIntoView({block:'nearest',inline:'nearest'})});
   const rows=all.filter(m=>!active||box(m)===active);if(!rows.includes(selected))selected=null;
   list.innerHTML=rows.map(m=>`<button type="button" aria-pressed="${m===selected}">${label(m)}</button>`).join('')||empty(db.meds.length?'没有找到相符的药品':'药箱暂无药品，可返回手动填写');list.scrollTop=0;ok.disabled=!selected;
   if(rows.length)[...list.children].forEach((b,i)=>b.onclick=()=>{list.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');selected=rows[i];b.setAttribute('aria-pressed','true');ok.disabled=false});
  }
  input.oninput=draw;el.onclick=e=>{if(e.target===el||e.target.closest('.medX'))close()};ok.onclick=()=>{if(selected&&db.meds.includes(selected)){close();select(selected)}};draw();
 }
 function bind(input,initial,link){
  const line=input.parentElement,root=document.createElement('div');root.className='medEntry';line.before(root);
  root.innerHTML=`<b>药名信息</b><div class="medLine"><button type="button" class="medOpen" aria-label="关联药箱"><svg width="24" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="2" y="7" width="20" height="15" rx="3"/><path d="M8 7V3h8v4m-4 4v7m-3.5-3.5h7"/></svg>药箱</button></div><div class="medHints" hidden></div><div class="medBinding" hidden><small></small><button type="button">取消关联</button></div>`;
  root.querySelector('.medLine').prepend(input);line.remove();input.setAttribute('aria-label','药品名称');input.autocomplete='off';input.placeholder='请输入药名';input.disabled=false;input.setAttribute('aria-expanded','false');
  const hints=root.querySelector('.medHints'),binding=root.querySelector('.medBinding');let chosen=initial;
  function status(){binding.hidden=!chosen;binding.firstChild.textContent=chosen?'已关联 · '+info(chosen):''}
  function choose(m,name){hide();if(chosen!==m)link(m);chosen=m;input.disabled=false;input.value=m?.name??name;status();input.blur()}
  if(chosen)input.value=chosen.name;status();
  binding.querySelector('button').onclick=()=>choose(null,input.value);
  root.querySelector('.medOpen').onclick=()=>drawer(chosen,choose);
  function suggest(){
   hide();const q=norm(input.value);if(!q||chosen)return;
   const stock=matches(q),seen=new Set(stock.map(m=>norm(m.name)));
   const other=[...new Set([...db.plans.filter(p=>mine(p)&&p.type==='服药').map(p=>p.name),...Object.values(db.done).filter(x=>mine(x)&&x.state==='已服').map(x=>x.name),...names])].filter(n=>norm(n).includes(q)&&!seen.has(norm(n))).sort((a,b)=>norm(a).indexOf(q)-norm(b).indexOf(q));
   const rows=[...stock.slice(0,12).map(m=>({m,name:m.name})),...other.slice(0,8).map(name=>({name}))];if(!rows.length)return;
   hints.innerHTML=rows.map(({m,name})=>`<button type="button">${esc(name)}${m?` <strong>（来自药箱）</strong><small>${esc(info(m))}</small>`:''}</button>`).join('');
   [...hints.children].forEach((b,i)=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>choose(rows[i].m,rows[i].name)});
   hints.hidden=false;input.setAttribute('aria-expanded','true');hints.scrollTop=0;
   const space=innerHeight-root.getBoundingClientRect().bottom;if(space<145)sheet.scrollTop+=155-space;
  }
  input.oninput=()=>{if(chosen){chosen=null;link(null);input.disabled=false;status()}suggest()};input.onfocus=suggest;
  input.onkeydown=e=>{if(e.key==='Enter'&&!hints.hidden){e.preventDefault();hide()}};

 }
 return {bind,close};
})();
