"""Exercise the actual packaged UI and compare the frame before/at the start of each transition."""
import base64, os, sys, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

os.chdir(Path(__file__).resolve().parents[1])
d=Path('out/pages58'); d.mkdir(parents=True,exist_ok=True)
root=Path('.') if '--src' in sys.argv else d
if root==d:
 with zipfile.ZipFile('MedBook-local.apk') as z:
  for n in z.namelist():
   if n.startswith('assets/local/'):z.extract(n,d)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True)
 ev=p.evaluate; errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_default_timeout(3500)
 p.add_init_script('''window.clips=[];const orig=Element.prototype.animate;
 Element.prototype.animate=function(k,o){const a=orig.call(this,k,o);clips.push(a);a.pause();a.currentTime=0;return a}''')
 p.goto((root/'assets/local/index.html').resolve().as_uri())
 def snap(name):
  data=p.screenshot(path=d/(name+'.png'))
  return 'data:image/png;base64,'+base64.b64encode(data).decode()
 def end():
  ev('clips.splice(0).forEach(a=>{if(a.playState!=="idle")a.finish()})');p.wait_for_timeout(75)
 def check(name,command,direction=''):
  ev('Promise.allSettled(document.querySelector("nav").getAnimations({subtree:true}).map(a=>a.finished))')
  old=snap(name+'-from');ev(command);p.wait_for_timeout(60);now=snap(name+'-first')
  changes=ev('''async pair=>{const ctx=document.createElement('canvas').getContext('2d');ctx.canvas.width=innerWidth;ctx.canvas.height=innerHeight;
    const read=async src=>{const im=new Image();im.src=src;await im.decode();ctx.drawImage(im,0,0);return ctx.getImageData(0,0,innerWidth,innerHeight).data};
    const [a,b]=await Promise.all(pair.map(read));let count=0;
    for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>36)count++;
    return count/(innerWidth*innerHeight)}''',[old,now]);print(name,'changed pixels %.3f%%'%(changes*100))
  assert changes<.012,(name,changes,errors)
  if direction:
   tr=ev('''()=>{const a=clips.at(-1);const w=a.effect.target.getBoundingClientRect().width;const frames=a.effect.getKeyframes();
    return frames.map(f=>new DOMMatrix(f.transform).m41/w)}''');assert tr==([1,0] if direction=='in' else [0,1]),(name,tr)
   ev('clips.forEach(a=>{if(a.playState!=="idle")a.currentTime=38})');snap(name+'-slide')
  end();snap(name)
 ev('''for(const [i,name] of ['血糖','高密度脂蛋白胆固醇','血钙','尿酸','体重','钠','钾','总胆固醇','甘油三酯','血红蛋白','白细胞计数','尿比重'].entries())
   for(let j=0;j<4;j++)db.notes.push({id:uid(),name,type:metricType,date:shift(today(),-j*7-i),value:i?'5.4 mmol/L':(5.4-j/10).toFixed(1)+' mmol/L',who:person});
   navigate(2);kind=metricType;render();main.scrollTop=48''')
 check('index','$(".archiveTools button").click()','in')
 assert ev('''tab===7&&!$('header').offsetHeight&&!$('nav').offsetHeight&&$('.pageBar h1').textContent==='指标数据'&&$('.pageBar [aria-label=返回] svg')!==null&&main.clientHeight===innerHeight''')
 ev('main.scrollTop=120');check('detail','$("[data-a=details][data-id=血糖]").click()','in')
 assert ev('tab===8&&$(".pageBar h1").textContent==="血糖"&&!$("nav").offsetHeight&&main.scrollTop===0')
 check('detail-back','$("main .pageBar button").click()','out');assert ev('tab===7&&main.scrollTop===120')
 check('index-back','goBack()','out');assert ev('tab===2&&main.scrollTop===48&&$("#kind").value===metricType')
 check('direct','$(".trendHead button").click()');ev('goBack()');end();assert ev('tab===2&&main.scrollTop===48')
 ev('navigate(4);render()');check('member','editMembers()');check('rename','changeMember(0,false)','in');check('rename-back','goBack()','out');ev('goBack()');end()
 ev('navigate(0);render()');check('menu','planEntry.open()');check('daily','$("[data-plan=daily]").click()','in');ev('goBack()');end()
 check('drug','form("meds")','in');ev('goBack()');end()
 check('weekly','navigate(6);render()','in');check('weekly-back','goBack()','out')
 ev('navigate(4);render()');check('settings','navigate(9);render()','in');check('trash','$("#trashOpen").click()','in');check('trash-back','goBack()','out');check('settings-back','goBack()','out')
 ev('navigate(0);render()')
 ev('planEntry.open()');end();check('once','$("[data-plan=once]").click()');check('drawer','$(".medOpen").click()');ev('goBack()');end();ev('goBack()');end()
 ev('''db.meds=Array.from({length:18},(_,i)=>({id:'m'+i,name:'测试药品 '+i,count:'50',unit:'片',box:'家庭药箱',low:'0'}));navigate(1);render();$('#results').scrollTop=540;document.querySelectorAll('.stockDots')[6].click()''')
 p.wait_for_timeout(240);check('from-cabinet','$(".showMenu [data-a=link]").click()','in');assert ev('tab===1 && $("#sheet h2").textContent==="添加日常用药"')
 ev('goBack()');end();assert ev('tab===1&&sheet.hidden&&$("#results").scrollTop===540&&!$(".showMenu")')
 ev('db.people.push("很长的家庭成员名字用于测量")')
 p.emulate_media(reduced_motion='reduce')
 for w in (320,360,375,393,430,720):
  p.set_viewport_size({'width':w,'height':640});ev('db.large=innerWidth<=360');
  dimensions=ev('''db.people.flatMap(name=>{person=name;return [0,1,2,4].map(i=>{tab=i;render();const r=$('#who').getBoundingClientRect();return [r.width,r.right,$('header').scrollWidth,$('#who').value===name]})})''')
  assert all(r==dimensions[0] and r[2]<=w and r[3] for r in dimensions),(w,dimensions)
  ev('person=db.people[0]')
  ev('navigate(2);render();navigate(7);render()');assert ev('!main.getAnimations().length&&main.scrollWidth===main.clientWidth&&$(".pageBar").offsetTop===0')
  if w==320:snap('narrow')
  ev('goBack()');assert ev('tab===2')
 assert not errors,errors;print('PASS full pages, front/back frames, restored filters and positions, uniform member width, reduced motion');b.close()
