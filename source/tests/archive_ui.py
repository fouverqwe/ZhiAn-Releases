from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/archive-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812},has_touch=True,offline=True);p.set_default_timeout(3000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
 p.add_init_script('''window.calls=[];window.jobs=[];window.Phone={load:()=>localStorage.medbook||'',save:s=>{localStorage.medbook=s;return ''},alerts:()=>true,exact:()=>true,visionStatus:()=>JSON.stringify({service:'ds',ds:true}),clearPages:()=>{},stopAI:()=>{},scan:(c,t)=>window.cam=t,drugAI:(token,s,page,prompt)=>calls.push({token,prompt}),digestAI:(token,s,prompt)=>jobs.push({token,prompt})}''')
 p.goto(Path('out/archive-test/assets/local/index.html').resolve().as_uri());ev=p.evaluate
 ev("navigate(2);render()")
 def add(t):p.select_option('#kind',t);p.tap('[data-a=add][data-id=notes]')
 def fields():return p.locator('#sheet [name]:visible').evaluate_all('xs=>xs.map(x=>x.name)')
 add('病历');assert fields()==['type','date','value','memo'],(fields(),errors)
 p.focus('#kind');assert ev("getComputedStyle($('#kind')).outlineStyle==='none' && getComputedStyle($('#kind')).boxShadow==='none'")
 p.tap('[data-a=casePhoto]');assert ev("!window.cam && $('#deleteLayer').innerText.includes('继续拍照')");p.screenshot(path='out/photo45.png');ev('goBack()');assert ev('!window.cam && !sheet.hidden && !$("#deleteLayer")')
 p.tap('[data-a=casePhoto]');p.tap('#deleteLayer .dismiss');assert ev('!window.cam')
 p.tap('[data-a=casePhoto]');p.tap('#deleteLayer .primary');ev('''receive('scanPage',JSON.stringify({token:cam,id:'1',words:[['示例医院',0,0,18,60],['咽痛',0,22,18,60]]}));receive('scanEnd',cam+'|');receive('drugAI',JSON.stringify({token:calls[0].token,ok:true,report:{date:today(),hospital:'示例医院',summary:'因咽痛就诊，建议复诊。'}}))''')
 p.tap('[data-a=casePhoto]');p.tap('#deleteLayer .primary');ev('''receive('scanPage',JSON.stringify({token:cam,words:[['新医院',0,0,18,60]]}));receive('scanEnd',cam+'|');receive('drugAI',JSON.stringify({token:cam,ok:true,report:{hospital:'新医院',summary:'新概述'}}))''');p.tap('#deleteLayer .dismiss')
 assert p.input_value('[name=value]')=='示例医院' and ev('!db.notes.length');ev("$('#toast').hidden=true");p.screenshot(path='out/visit37.png');p.tap('#sheet [type=submit]');assert ev('db.notes[0].memo.includes("咽痛")')
 add('过往病史');assert fields()==['type','memo'],fields();p.fill('[name=memo]','示例病史');p.tap('#sheet [type=submit]');assert ev('validate(db).notes.length===2')
 ev('''db=fresh();db.people=[person,'家人甲'];db.notes=['2024-06-30','2024-07-01','2024-06-01'].map((date,i)=>({who:db.people[+(i===2)],date,type:'病历',name:'病历',memo:['发热待查','咳嗽','他人病史'][i],id:'n'+i}));for(const i of [0,29,30])db.done['m|'+shift(today(),i-30)+'|08:00']={who:person,name:i===30?'下期药':'示例药',dose:'1片',state:i===29?'跳过':'已服',planType:'服药',take:0};db.done['v|'+shift(today(),-2)+'|09:00']={who:person,name:'复诊事件',state:'跳过',planType:'复诊',take:0};archive.run()''')
 assert ev('db.notes.length===7&&jobs.length===1&&db.notes.find(x=>x.type==="用药记录").memo.includes("示例药：已服 1 次，漏服 1 次")'),(ev('db.notes'),errors)
 for i in range(3):
  msg=ev('jobs.at(-1).prompt');assert sum(s in msg for s in ['示例药','发热待查','咳嗽','他人病史'])==1 and not any(s in msg for s in ['家人甲','复诊事件','下期药']),msg
  ev('''receive('drugAI',JSON.stringify({token:jobs.at(-1).token,ok:true,report:{summary:'测试摘要'}}));archive.run()''')
 assert ev('jobs.length===3&&validate(db).notes.filter(n=>n.memo.includes("测试摘要")).length===3');p.reload();ev('archive.run()');assert ev('!jobs.length&&db.notes.length===7');assert not errors,errors
 print('PASS visit OCR, history fields, 30 days, half-year, member isolation, skip, deduplication, restore validation');b.close()
