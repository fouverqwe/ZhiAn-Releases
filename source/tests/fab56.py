from pathlib import Path
from playwright.sync_api import sync_playwright
import os,zipfile,sys
os.chdir(Path(__file__).resolve().parents[1]);old='--before' in sys.argv;d=Path('out/fab56')
with zipfile.ZipFile('知安-0.55-beta.apk' if old else 'MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,d)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':843},has_touch=True,is_mobile=True,offline=True);ev=p.evaluate
 p.add_init_script('const attach=Element.prototype.attachShadow;Element.prototype.attachShadow=function(o){return window.previewRoot=attach.call(this,o)}');p.goto((d/'assets/local/index.html').resolve().as_uri());c=p.context.new_cdp_session(p)
 for w,h,l in [(393,843,False),(320,700,True),(412,915,False)]:
  p.set_viewport_size({'width':w,'height':h});base=ev('l=>{db.large=l;navigate(1);render();return $(".addStock").getBoundingClientRect().top}',l)
  for start,dx in [(0,-1),(2,1),(1,-1),(1,1)]:
   ev('s=>{navigate(s);render();window.ys=[];window.running=true;requestAnimationFrame(function sample(){const f=$(".addStock")||previewRoot.querySelector(".addStock");if(f)ys.push(f.getBoundingClientRect().top);if(running)requestAnimationFrame(sample)})}',start)
   for i in range(9):c.send('Input.dispatchTouchEvent',{'type':'touchMove' if i else 'touchStart','touchPoints':[{'x':w*(.5+dx*(i/12-.32)),'y':32}]})
   c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.wait_for_timeout(300);a=ev('running=false;ys');print(w,start,dx,base,min(a),max(a));assert ev('tab')==start-dx and len(a)>4
   if not old:assert max(abs(y-base) for y in a)<.1
 b.close()
