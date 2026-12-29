from pathlib import Path
import os,zipfile,subprocess
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
agent='Dalvik/2.1.0 (Linux; U; Android 15; 24129PN74C Build/AQ3A.240912.001)'
subprocess.run(['javac','-encoding','UTF-8','-cp','out/classes','-d','out/test35','tests/DayiPhoneCheck.java'],check=True)
subprocess.run(['java','-Dhttp.agent='+agent,'-cp',os.pathsep.join(['out/classes','out/test35']),'cn.local.medbook.DayiPhoneCheck'],check=True)
with zipfile.ZipFile('MedBook-local.apk') as z:
 for n in z.namelist():
  if n.startswith('assets/local/'):z.extract(n,'out/phone35')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge');p=b.new_page(viewport={'width':393,'height':852},has_touch=True);p.set_default_timeout(3000);p.context.set_offline(True);ev=p.evaluate
 p.add_init_script('''window.Phone={load:()=>localStorage.medbook||'',save:s=>{localStorage.medbook=s;return ''},alerts:()=>true,exact:()=>true,visionStatus:()=>JSON.stringify({service:'ds',ds:true}),scan:(camera,t)=>window.pic=t,clearPages:()=>{},stopAI:()=>{},drugLeaflet:(token,s,data)=>window.lookup={token,data},drugAI:token=>window.ai=token}''')
 p.goto(Path('out/phone35/assets/local/index.html').resolve().as_uri());p.tap('nav [data-id="1"]');p.tap('.addStock');p.tap('.drugPhoto');p.tap('#drugAlbum')
 ev('''receive('scanPage',JSON.stringify({token:pic,id:'photo',words:[]}));receive('scanEnd',pic+'|');receive('drugAI',JSON.stringify({token:ai,ok:true,report:{name:'阿莫西林克拉维酸钾片',strength:'0.375g',unit:'片',countPerBox:12,indications:'',cautions:'',category:'其他'}}))''')
 assert ev('JSON.parse(lookup.data).needIndications&&JSON.parse(lookup.data).needCautions')
 report={};name='阿莫西林克拉维酸钾片'
 for k,suffix in [('indications','i'),('cautions','c')]:
  report[k]=Path('out/dayi-phone-'+suffix+'.txt').read_text('utf8');report[k+'Ref']={'title':'中国医药信息查询平台 · '+name,'url':'https://www.dayi.org.cn/drug/1148087'}
 ev('report=>receive("drugAI",JSON.stringify({token:lookup.token,ok:true,report}))',report);memo=p.input_value('[name=memo]');assert all(report[k] in memo for k in ['indications','cautions']) and '未识别，请核对说明书' not in memo
 p.tap('form [type=submit]');p.reload();assert ev('db.meds[0].memo')==memo;print('PASS actual fetched excerpts in APK form and saved record',len(memo));b.close()
