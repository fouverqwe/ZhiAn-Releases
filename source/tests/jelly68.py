from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,zipfile,io
os.chdir(Path(__file__).resolve().parents[1]);root=Path('out/jelly68')
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,root)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':392,'height':850},device_scale_factor=3,is_mobile=True,has_touch=True,offline=True);ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.ticks=0;window.fail=false;window.Phone={load:()=>localStorage.medbook||'',save:s=>{if(fail)return '保存失败';localStorage.medbook=s;return ''},switchTick:()=>ticks++,alerts:()=>true,exact:()=>true,visionStatus:()=>'{"service":"ds"}'}''')
 p.goto((root/'assets/local/index.html').resolve().as_uri())
 def transparent():
  assert ev('''Array.from(document.querySelectorAll('*')).every(el=>[null,'::before','::after'].every(p=>getComputedStyle(el,p).webkitTapHighlightColor==='rgba(0, 0, 0, 0)'))''')
 for tab in [0,1,2,4,9]:
  ev('t=>{tab=t;render()}',tab);transparent()
 p.wait_for_timeout(350);ev('recycle.show()');transparent();ev('goBack()');p.wait_for_timeout(300)
 ev('''window.sw=$('.amsSwitch');window.knob=sw.nextElementSibling.firstElementChild;window.freeze=()=>{window.motion=sw.parentElement.getAnimations({subtree:true});motion.forEach(a=>a.pause())};window.seek=t=>motion.forEach(a=>a.currentTime=t);window.finish=()=>motion.forEach(a=>a.finish());void 0''')
 box=p.locator('.amsSwitch').first.bounding_box();x=box['x']+34;y=box['y']+22
 if '--preview' in sys.argv:
  import av
  r=p.locator('.amsCard').bounding_box();clip={'x':0,'y':int(r['y'])-8,'width':392,'height':2*(int(r['height']/2)+9)}
  out=av.open('知安-0.68-beta-果冻开关.mp4','w');st=out.add_stream('libx264',rate=60);st.width=1176;st.height=clip['height']*3;st.pix_fmt='yuv420p';st.options={'crf':'15'}
  from fractions import Fraction
  index=0
  def shot(count=1):
   global index
   png=p.screenshot(clip=clip);f=next(av.open(io.BytesIO(png),format='png_pipe').decode(video=0));assert f.height==st.height
   for _ in range(count):
    f.time_base=Fraction(1,60);f.pts=index;index+=1
    for packet in st.encode(f):out.mux(packet)
  shot(30)
  for ix in (0,2,0,2):
   ev('''i=>{sw=document.querySelectorAll('.amsSwitch')[i];sw.click();freeze()}''',ix)
   for j in range(21):ev('seek('+str(j*1000/60)+')');shot()
   ev('finish()');shot(19)
  for packet in st.encode():out.mux(packet)
  out.close();b.close();sys.exit()
 p.mouse.move(x,y);p.mouse.down();p.wait_for_timeout(100);assert ev('knob.getBoundingClientRect().width>28');p.mouse.move(x-11,y);assert ev('sw.checked&&ticks===0&&knob.getBoundingClientRect().width>27');p.mouse.move(x-2,y);p.mouse.up();p.wait_for_timeout(350);assert ev('sw.checked&&ticks===0')
 p.mouse.down();p.mouse.move(x-55,y);p.mouse.up();p.wait_for_timeout(350);assert ev('!sw.checked&&ticks===1&&!automation.config().meds')
 ev('sw.click();freeze();seek(102)');assert ev('knob.getBoundingClientRect().width>33&&ticks===2');ev('seek(208)');assert ev('knob.getBoundingClientRect().width<26');ev('finish()');p.wait_for_timeout(50)
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x-14,y);ev('sw.dispatchEvent(new PointerEvent("pointercancel",{pointerId:1,bubbles:true}))');p.mouse.move(x-65,y);p.mouse.up();p.wait_for_timeout(350);assert ev('sw.checked&&ticks===2'),ev('[sw.checked,ticks]')
 ev('fail=true;sw.click()');p.wait_for_timeout(350);assert ev('sw.checked&&ticks===2&&knob.getBoundingClientRect().width===26');ev('fail=false');p.emulate_media(reduced_motion='reduce');ev('sw.focus()');p.keyboard.press('Space');assert ev('!sw.checked&&ticks===3&&!knob.getAnimations().length');ev('sw.click();sw.click();sw.click()');assert ev('sw.checked&&ticks===6');assert not errors,errors
 print('PASS transparent tap overlays, press, reverse, pointer capture, cancel, elastic keyframes, rollback, keyboard, reduced motion and haptics');b.close()
