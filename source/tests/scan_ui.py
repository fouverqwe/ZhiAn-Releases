from pathlib import Path
import os,zipfile,json
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for f in Path('assets/local').iterdir():
  assert f.read_bytes()==z.read(f.as_posix());z.extract(f.as_posix(),'out/test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812});p.set_default_timeout(2000);p.context.set_offline(True);errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.Phone={pageTone:m=>window.tone=m,load:()=>localStorage.book||'',save:s=>{localStorage.book=s;return ''},alerts:()=>true,exact:()=>true,scan:(camera,t)=>{window.token=t;window.camera=camera},freePage:()=>{},clearPages:()=>{},pageImage:()=> 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+KDvLAAAAAElFTkSuQmCC'}''')
 p.goto(Path('out/test/assets/local/index.html').resolve().as_uri());ev=p.evaluate
 ev('''db=fresh();db.people=['陈平','林晓'];person='陈平';db.notes=[['血糖','mmol/L','3.9','6.1'],['尿酸','μmol/L','208','428'],['尿蛋白质','','','','阴性'],['肌酐（酶法）','μmol/L','53','106'],['钾','mmol/L','3.5','5.3']].map(([name,unit,min,max,reference])=>({name,unit,min,max,reference,who:'林晓',id:uid(),type:metricType,value:reference||'4 '+unit,date:'2025-01-01'}));db.notes.push({...db.notes[0],id:uid(),who:'陈平',unit:'mg/dL',value:'100 mg/dL'});tab=4;commit()''')
 def tap(a):p.locator('[data-scan="'+a+'"]').first.click()
 def start():p.click('[data-a=scan]');tap('camera');assert ev('window.camera')
 def page(lines,id=1):
  words=[[s,150*j,25*i,18,150*j+80] for i,line in enumerate(lines) for j,s in enumerate(line.split('|'))]
  ev('(words)=>receive("scanPage",JSON.stringify({token:window.token,id:"p'+str(id)+'",words}))',words[::-1]);assert not errors,errors
 def end():ev('receive("scanEnd",window.token+"|")');assert not errors,errors
 def field(n):return p.locator('[aria-label="'+n+'"]')
 head=['姓名：林晓|性别：女','采样时间：2026-04-18 08:35:21','报告时间：2026-04-19']
 start();page(head+['1 血糖|GLU|6.1250↑|mmol/L|3.9-6.1','UA|350|μmol/L','尿蛋白质|阴性','肌酐(酶法)|<50|μmol/L','未建项目|900','钾|3.5 - 5.3']);end()
 assert 'mmol/L' in p.inner_text('#sheet');assert p.input_value('#scanWho')=='林晓' and p.input_value('#scanDate')=='2026-04-18' and p.input_value('#scanTime')=='08:35:21'
 assert [field(n).input_value() for n in ['血糖','尿酸','尿蛋白质','肌酐（酶法）','钾']]==['6.1250','350','阴性','<50','']
 assert ev('db.notes.length===6 && document.body.scrollWidth===375 && sheet.scrollWidth===375');p.screenshot(path='out/scan16.png');assert ev('tone===1');tap('view');tap('zoom');assert ev('tone===2&&getComputedStyle($("#scanViewer .pageBar")).backgroundColor===getComputedStyle($("#scanViewer")).backgroundColor');assert ev('goBack()&&!sheet.hidden');assert ev('tone===1');field('尿酸').fill('380');tap('album');assert not ev('window.camera');page(head+['GLU|5.1 H|mmol/L','K|4.1|mg/dL'],2);end();assert field('尿酸').input_value()=='380' and not field('血糖').input_value() and not field('钾').input_value();assert '结果冲突' in p.inner_text('#sheet') and '单位不一致' in p.inner_text('#sheet');tap('use');assert field('血糖').input_value()=='6.1250';tap('save');assert ev('sheet.hidden && db.notes.length===10'),p.inner_text('#toast');p.reload();assert ev('validate(db).notes[0].original.lab==="6.1250" && db.notes[0].memo==="检测时间 08:35:21" && db.notes[0].max==="6.1" && db.notes[0].who==="林晓" && db.notes[3].lab==="<50"');ev('person="林晓";tab=2;render()');assert '血糖' in p.inner_text('main');ev('tab=4;render()');start();page(head+['血糖 8.8']);end();tap('save');assert ev('!sheet.hidden&&db.notes.length===10');tap('cancel');start();page(['血糖 5.0']);end();assert not p.input_value('#scanWho') and not p.input_value('#scanDate');p.select_option('#scanWho','陈平');p.fill('#scanDate','2026-05-01');tap('save');assert ev('!sheet.hidden&&db.notes.length===10');tap('cancel');start();page(head+['血糖 5.0']);page(['姓名:陈平','采集日期:2026年4月22日','尿酸 480'],2);end();tap('save');assert ev('!sheet.hidden&&db.notes.length===10');tap('remove');assert p.input_value('#scanWho')=='陈平' and field('血糖').input_value()=='';tap('cancel');assert not errors,errors
 start();page(head+['项目|结果|参考范围|单位|项目|结果|单位','血糖|5.62|3.9-6.1|mmol/L|钾|4.0|mmol/L','肌酐||<90|μmol/L|尿蛋白质|±']);end();assert field('血糖').input_value()=='5.62' and field('钾').input_value()=='4.0' and not field('肌酐（酶法）').input_value() and field('尿蛋白质').input_value()=='±';tap('cancel');assert not errors,errors;print('PASS scan review, metadata, unit mismatch, duplicate, symbols, history, cross-person and cancel');b.close()
