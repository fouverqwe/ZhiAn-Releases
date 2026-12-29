from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile,base64
os.chdir(Path(__file__).resolve().parents[1]);root=Path('out/status67')
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,root)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':400,'height':890},device_scale_factor=3,is_mobile=True,has_touch=True,offline=True);ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.Phone={load:()=>'',save:()=>'',exact:()=>true,alerts:()=>true,statusInset:()=>120,pageTone:m=>window.tone=m};window.clips=[];const orig=Element.prototype.animate;Element.prototype.animate=function(k,o){const a=orig.call(this,k,o);if(window.freeze){clips.push(a);a.pause();a.currentTime=0}return a}''')
 p.goto((root/'assets/local/index.html').resolve().as_uri());q=b.new_page();q.evaluate('window.board=document.createElement("canvas");board.width=1200;board.height=6*306');ev('''db=fresh();person=db.people[0];db.plans=[{id:'p1',who:person,type:'服药',name:'示例药',times:'13:30',dose:'1片',gap:1,start:today(),take:0}];db.notes=[1,2,3].map(i=>({id:'n'+i,name:'尿酸',type:metricType,who:person,date:shift(today(),-i),value:'420 μmol/L'}));commit()''');p.wait_for_timeout(230)
 def check(js,phase):
  ev('window.freeze=true;clips.length=0;'+js);p.wait_for_timeout(65);assert ev('clips.length'),(js,errors)
  if phase==0:assert ev("$('#sheet .pageBar button').getBoundingClientRect().top>=40")
  samples=[]
  for i,t in enumerate([0,12,24,36,50,75,110,145,159] if phase!=2 else [0,25,50,75,100,125,150,175,210]):
   ev('t=>clips.forEach(a=>a.currentTime=t)',t);buf=p.screenshot(clip={'x':0,'y':0,'width':400,'height':102});row=phase*2+[2,4].index(i) if i in [2,4] and phase<3 else -1
   top,lower,delta=q.evaluate('''async ([src,row])=>{const im=await createImageBitmap(new Blob([Uint8Array.from(atob(src),c=>c.charCodeAt(0))],{type:'image/png'})),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);if(row>=0)board.getContext('2d').drawImage(im,0,row*306);const strip=y=>g.getImageData(0,y,c.width,1).data,a=strip(45),d=strip(124);return [a[0],a.filter((v,i)=>i%4===0&&v<130).length,Math.max(...a.map((v,i)=>Math.abs(v-d[i])))]}''',[base64.b64encode(buf).decode(),row]);assert delta<=1,(phase,t,top,lower,delta);samples.append(top if phase==2 else lower)
  print(phase,samples);assert max(samples)-min(samples)>(200 if phase==2 else 1100)
  ev('window.freeze=false;clips.forEach(a=>a.finish())');p.wait_for_timeout(110)
 check('''$('[data-a=edit][data-id="plans:p1"]').click()''',0);check('goBack()',1);ev('tab=2;render()');p.wait_for_timeout(240);check("$('.trend').click()",2);check('goBack()',3)
 Path('out/status67-preview.png').write_bytes(base64.b64decode(q.evaluate("board.toDataURL().split(',')[1]")));assert not errors,errors;print('PASS same-frame status and header RGB across 36 samples');b.close()
