from pathlib import Path
import os,zipfile,subprocess,hashlib
os.chdir(Path(__file__).resolve().parent)
from sys import executable
apk='MedBook-local.apk'
sdk=Path(os.getenv('MED_SDK','../mi-band-battery/sdk')).resolve();bt=Path(os.getenv('MED_BT',sdk/'android-14'));jar=Path(os.getenv('MED_JAR',sdk/'android-34-ext12/android.jar'))
def run(*cmd):subprocess.run(cmd,check=True)
run(bt/'zipalign.exe','-c','4',apk)
with zipfile.ZipFile('source.apk') as s,zipfile.ZipFile(apk) as z:
 assert z.testzip() is None
 for n in s.namelist():
  if n.startswith(('assets/mlkit','lib/arm64-v8a/')):
   assert z.read(n)==s.read(n)
   if n.startswith('assets/'):assert z.getinfo(n).compress_type==s.getinfo(n).compress_type
 assert not any('sign/' in n for n in z.namelist())
 print('PASS ZIP CRC, alignment, bundled offline model files')
cp=os.pathsep.join(['out/json.jar','out/classes',str(jar)])
java_tests=('ScheduleTest','DigestsTest','ArchiveCycleTest')
run('javac','-encoding','UTF-8','-classpath',cp,'-d','out/tests',*(f'tests/{name}.java' for name in java_tests))
for name in java_tests:
 run('java','-cp','out/tests'+os.pathsep+cp,'cn.local.medbook.'+name)
run(executable,'-X','utf8','test_ui.py')
run(executable,'-X','utf8','tests/scan_ui.py')
run(executable,'-X','utf8','tests/vision_ui.py')
run(executable,'-X','utf8','tests/settings_ui.py')
run(executable,'-X','utf8','tests/nav_ui.py')
run(executable,'-X','utf8','tests/storage_ui.py')
run(executable,'-X','utf8','tests/stockmenu_ui.py')
run(executable,'-X','utf8','tests/drug_ui.py')
run(executable,'-X','utf8','tests/archive_ui.py')
run(executable,'-X','utf8','tests/medstats64.py')
run(executable,'-X','utf8','tests/refill66.py')
run(executable,'-X','utf8','tests/jelly68.py')
run(executable,'-X','utf8','tests/widget_ui.py')
run(executable,'-X','utf8','tests/alerts_ui.py')
run(executable,'-X','utf8','tests/entry_ui.py')
run(executable,'-X','utf8','tests/once_ui.py')
run(executable,'-X','utf8','tests/planentry_ui.py')
run(executable,'-X','utf8','tests/medpick_ui.py')
run(executable,'-X','utf8','tests/scroll_ui.py')
run(executable,'-X','utf8','tests/keyboard_ui.py')
run(executable,'-X','utf8','tests/drag_ui.py')
run(executable,'-X','utf8','tests/design48.py')
for name in ('pages49','pull52','routes53','swipe54','shade55','fab56','automation57','trash57','pages58','trash58','interactions59','dialog62','transition63','tone64','experience65','status67'):
 run(executable,'-X','utf8',f'tests/{name}.py')
print('SHA256',hashlib.sha256(Path(apk).read_bytes()).hexdigest())
