from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile,sys,base64
os.chdir(Path(__file__).resolve().parents[1]);before='--before' in sys.argv;d=Path('out/shade54' if before else 'out/shade55')
with zipfile.ZipFile('知安-0.54-beta.apk' if before else 'MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,d)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True);ev=p.evaluate;errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('''window.clips=[];const orig=Element.prototype.animate;Element.prototype.animate=function(k,o){const a=orig.call(this,k,o);clips.push(a);return a}''');p.goto((d/'assets/local/index.html').resolve().as_uri());c=p.context.new_cdp_session(p)
 def snap(name):
  raw=p.screenshot(path=d/(name+'.png'));return ev('''async src=>{const img=new Image();img.src=src;await img.decode();const ctx=document.createElement('canvas').getContext('2d');ctx.drawImage(img,0,0);return [...ctx.getImageData(10,12,1,1).data].slice(0,3)}''','data:image/png;base64,'+base64.b64encode(raw).decode())
 def at(ms):ev('t=>clips.slice(-2).forEach(a=>{a.pause();a.currentTime=t})',ms)
 def end():ev('clips.slice(-2).forEach(a=>a.finish())');p.wait_for_timeout(100)
 for name,action,close in [('member','navigate(4);render();editMembers()','goBack()'),('menu','navigate(0);render();planEntry.open()','goBack()'),('once','planEntry.open();$("[data-plan=once]").click()','goBack()'),('drawer','$(".medOpen").click()','medPick.close()')]:
  if name=='drawer':ev('planEntry.open();$("[data-plan=once]").click()');end()
  ev(action);end();colors=[snap(name+'-open')];ev(close)
  duration=ev('clips.at(-1).effect.getTiming().duration')
  for ms in [5,round(duration*.5),round(duration*.95)]:at(ms);colors.append(snap(name+str(ms)))
  end();colors.append(snap(name+'-end'));print(name,colors)
  if not before:
   assert all(r<50 and g>r+28 for r,g,_ in colors) and abs(colors[-2][1]-colors[-1][1])<4 and colors[0][1]<colors[2][1]<colors[-1][1]
  if name=='drawer':ev('goBack()');end()
 ev('navigate(4);render();editMembers()');end();colors=[snap('start')]
 for i in range(11):
  c.send('Input.dispatchTouchEvent',{'type':'touchStart' if i==0 else 'touchMove','touchPoints':[{'x':150,'y':185+40*i}]});p.wait_for_timeout(27)
  if i in [4,10]:colors.append(snap('drag'+str(i)))
 c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});at(160);colors.append(snap('release'));end();colors.append(snap('complete'));print('drag',colors);assert ev('sheet.hidden') and not errors,errors
 if not before:assert all(x[1]<=y[1]+1 for x,y in zip(colors,colors[1:])) and all(r<50 for r,g,_ in colors)
 b.close()
