import os,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/entry-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812},has_touch=True,offline=True);p.set_default_timeout(2500)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));ev=p.evaluate
 p.add_init_script('''window.Phone={load:()=>'',save:()=>'',alerts:()=>true,exact:()=>true}''');p.goto(Path('out/entry-test/assets/local/index.html').resolve().as_uri())
 ev('''db=fresh();db.people.push('家人甲');db.plans=[{id:'p0',name:'午间服药',dose:'1 片',type:'服药',who:person,times:'13:30',start:today(),end:shift(today(),30),gap:1},{id:'p1',name:'复查',type:'复诊',who:person,times:'08:00,14:30,20:00',start:shift(today(),1),gap:1}];db.notes=[{id:'n0',type:'病历',date:today(),name:'病历',who:person,value:'示例医院',memo:'门诊复查'}];render()''')
 ev("for(const [i,name] of ['空腹血糖','血压高压','血压低压','静息心率','体重'].entries())for(let j=0;j<6;j++)db.notes.push({id:uid(),name,type:metricType,who:person,date:shift(today(),j-5),value:String([5,110,70,65,60][i]+[1,0,2,1,3,2][j])+' '+['mmol/L','mmHg','mmHg','次/分','kg'][i]})")
 for w,h in [(375,812),(320,700),(393,873),(412,915),(360,800),(720,1024)]:
  p.set_viewport_size({'width':w,'height':h});ev('db.large=innerWidth===320;kind="";navigate(0);render()')
  assert p.locator('.planCard').count()==2 and not p.locator('#kind').count()
  assert p.locator('.planSchedule').first.inner_text()=='服药 · 每天 13:30'
  assert ev("$('.planSchedule span').getClientRects().length===1&&main.scrollWidth===main.clientWidth")
  if w==393:p.screenshot(path='out/today41.png')
  p.tap('main [data-id="6"]');assert '近七日周报' in p.inner_text('main') 
  rects=ev("[...document.querySelectorAll('.summaryBox')].map(e=>[e.offsetTop,e.offsetWidth,e.offsetHeight,e.scrollWidth,e.scrollHeight])")
  print(w,rects);assert len(rects)==2 and rects[0][:3]==rects[1][:3] and all(abs(x[1]-x[2])<=1 and x[3]<=x[1]+1 and x[4]<=x[2]+1 for x in rects)
  assert ev('main.scrollWidth===main.clientWidth')
  if w==393:p.screenshot(path='out/calendar41.png')
  p.tap('main [data-id="0"]');assert ev('tab===0')
  p.tap('nav [data-id="2"]');assert p.locator('header #kind+#who').count()==1 and '健康档案' not in p.inner_text('main') and p.locator('main>div:first-child button').all_text_contents()==['指标数据','记一笔']
  gap,edge=ev("()=>{const cards=main.querySelectorAll('.trend'),bottom=$('nav').getBoundingClientRect().top;return [bottom-cards[2].getBoundingClientRect().bottom,cards[3].getBoundingClientRect().top-bottom]}")
  print(w,h,gap,edge);assert 0<=gap<=9 and edge>=0
  if w==393:p.screenshot(path='out/records40.png')
  ev('main.scrollTop=200');assert ev("main.querySelectorAll('.trend')[3].getBoundingClientRect().top<$('nav').getBoundingClientRect().top");ev('main.scrollTop=0')
  p.select_option('#kind','过往病史');assert ev('document.body.scrollWidth<=innerWidth') and '示例医院' not in p.inner_text('main');p.tap('[data-id="7"]');assert not p.locator('#kind').count();p.tap('[data-a=back]');assert p.input_value('#kind')=='过往病史';p.tap('[data-id=notes]');assert p.input_value('[name=type]')=='过往病史';p.tap('[data-a=close]');p.tap('nav [data-id="1"]');assert not p.locator('#kind').count() and p.locator('#boxFilter').count()==1
 assert not errors,errors;print('PASS V41 summary pair, schedule, three full trend cards, plans, archive header and filter on return');b.close()
