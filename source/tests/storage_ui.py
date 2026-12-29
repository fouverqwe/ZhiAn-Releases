from pathlib import Path
import os,zipfile
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/stock-test')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':375,'height':812});p.set_default_timeout(2300);p.context.set_offline(True);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('out/stock-test/assets/local/index.html').resolve().as_uri());ev=p.evaluate
 ev('''db=fresh();db.meds=[['创可贴','客厅','外伤处理','片'],['医用棉签','客厅','外伤处理','支'],['氯雷他定片','客厅','抗过敏','片'],['布洛芬缓释胶囊','客厅','退热止痛','粒'],['体温计','客厅','医疗工具','支'],['口罩','客厅','','只'],['纱布','宿舍','外伤处理','包'],['备用药','','','盒']].map(([name,box,category,unit],i)=>({id:'m'+i,name,box,category,unit,count:'12',low:'2',expiry:'2029-06-01',code:'',memo:''}));db.plans=[{id:'p1',who:'本人',type:'服药',name:'氯雷他定片',med:'m2',take:'1',dose:'1 片',start:today(),gap:1,times:'09:00'}];localStorage.medbook=JSON.stringify(validate(db))''');p.reload()
 def tap(a,i=None):p.locator('[data-a="'+a+'"]'+('' if i==None else '[data-id="'+str(i)+'"]')).first.click()
 def edit(a,v=None,i=None):
  tap(a,i)
  if v:p.fill('#boxName',v)
  p.click('#boxEdit [type=submit]');assert not errors,errors
 tap('tab',1)
 assert p.locator('#results article').count()==8 and '档案存本机' not in p.inner_text('header')
 assert p.locator('header #boxFilter + #who').count()==1 and not p.locator('main h1').count() and '全家共用' not in p.inner_text('main')
 p.select_option('#boxFilter','客厅')
 for other in [0,2,4]:
  tap('tab',other);assert not p.locator('#boxFilter').count()
  if other==4:assert '每个药箱可单独设置分类' in p.inner_text('main')
  tap('tab',1);assert p.input_value('#boxFilter')=='客厅' and p.locator('#boxFilter').count()==1
 assert p.locator('#results article').count()==6
 assert not p.locator('[data-a=lookup]').count()
 for sel in ['#who','#boxFilter']:
  p.focus(sel);assert p.locator(sel).evaluate('e=>getComputedStyle(e).outlineStyle==="none"&&getComputedStyle(e).boxShadow==="none"&&getComputedStyle(e).textDecorationLine==="none"');p.click('header b')
 p.screenshot(path='out/cabinet24.png')
 p.locator('.stockDots').first.click();p.wait_for_timeout(260);assert ev('getComputedStyle($(".showMenu .stockInfo")).filter==="none"&&getComputedStyle($(".showMenu h3")).textShadow!=="none"')
 p.locator('.showMenu').screenshot(path='out/menu23.png');assert ev('goBack()&&tab===1&&!$(".showMenu")')
 p.locator('.stockDots').first.click();p.click('header b');assert not p.locator('.showMenu').count()
 assert ev('''()=>{
  const now='2026-03-01',m={count:'5',unit:'片'},p={id:'a',type:'服药',times:'08:00,20:00',start:now,gap:1,take:'1'};
  const end=(x={},ps=[p])=>stockHorizon({...m,...x},ps,now);
  if(end()!=='可服至 03-03 08:00'||end({count:'4'})!=='可服至 03-02'||end({expiry:'2026-03-02'})!=='可服至 03-02')return false;
  if(end({},[{...p,gap:2,take:0.5}])!=='可服至 03-09'||end({},[{...p,end:'2026-03-01'}])!=='可服至 03-01')return false;
  if(end({count:'6'},[p,{...p,id:'b',times:'09:00'}])!=='可服至 03-02')return false;
  db.done['a|2026-03-01|08:00']={state:'已服'};const result=end();db.done={};return result==='可服至 03-03'&&end({count:'0.5'})==='不足下次用量';
 }''')
 tap('chooseCat','外伤处理')
 assert p.locator('#results article').count()==2
 p.fill('#search','棉签')
 assert p.locator('#results article').count()==1
 tap('add','meds')
 assert p.input_value('[name=box]')=='客厅' and p.input_value('[name=category]')=='外伤处理'
 tap('close')
 tap('tab',4)
 p.screenshot(path='out/stock-settings24.png')
 tap('manageBoxes')
 assert ev('getComputedStyle(document.querySelector("#boxManager")).backgroundColor!=="rgba(0, 0, 0, 0)"')
 p.screenshot(path='out/manager21.png')
 tap('dropBox')
 assert '移到' in p.inner_text('#toast')
 edit('renameBox','客厅抽屉')
 edit('renameCat','过敏用药',1)
 assert ev('med("m2").category==="过敏用药"&&med("m2").box==="客厅抽屉"&&db.plans[0].med==="m2"')
 edit('dropCat',None,0)
 assert ev('!med("m1").category&&med("m6").category==="外伤处理"')
 edit('newBox','旅行包')
 edit('newCat','随身')
 edit('newBox','临时')
 edit('dropBox')
 tap('close')
 p.reload()
 tap('tab',1)
 p.select_option('#boxFilter','旅行包')
 tap('chooseCat','随身')
 tap('add','meds')
 p.fill('[name=name]','测试药')
 p.click('form [type=submit]')
 assert ev('db.meds[0].category==="随身"&&db.meds[0].box==="旅行包"')
 p.locator('.stockDots').first.click()
 tap('edit')
 p.select_option('[name=box]','宿舍')
 assert p.input_value('[name=category]')==''
 p.select_option('[name=category]','外伤处理')
 p.click('form [type=submit]')
 assert p.input_value('#boxFilter')=='宿舍' and p.locator('#results article').count()==2
 assert ev('validate(JSON.parse(localStorage.medbook)).boxes.some(x=>x.name==="旅行包")')
 p.set_viewport_size({'width':320,'height':700})
 ev('db.large=true;render()')
 assert ev('document.body.scrollWidth<=320')
 assert not errors,errors
 print('PASS V20 import, location/category, medication links, search, rename, delete, move, persistence and 320px')
 b.close()
