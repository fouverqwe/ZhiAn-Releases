from pathlib import Path
import os,zipfile,subprocess,shutil,secrets,hashlib,re
os.chdir(Path(__file__).resolve().parent)
sdk=Path(os.getenv('MED_SDK','../mi-band-battery/sdk')).resolve();bt=Path(os.getenv('MED_BT',sdk/'android-14'));jar=Path(os.getenv('MED_JAR',sdk/'android-34-ext12/android.jar'));r8=Path(os.getenv('MED_R8','../mi-band-battery/tools/r8/r8-9.5.29.jar')).resolve()
def run(*args):subprocess.run([str(x) for x in args],check=True)
for d in ['out','out/java','out/classes','out/dex','res/drawable','local','sign']:Path(d).mkdir(exist_ok=True,parents=True)
assert Path('res/drawable/icon.png').is_file(), 'Missing launcher icon'
run(bt/'aapt2.exe','compile','--dir','res','-o','out/res.zip')
run(bt/'aapt2.exe','link','-I',jar,'--manifest','AndroidManifest.xml','--java','out/java','-A','assets','-o','out/base.apk','out/res.zip')
run('javac','-encoding','UTF-8','--release','8','-classpath',jar,'-d','out/classes',*Path('out/java').rglob('*.java'),*Path('.').glob('*.java'))
run('jar','cf','out/app.jar','-C','out/classes','.')
run('java','-cp',r8,'com.android.tools.r8.D8','--min-api','24','--lib',jar,'--output','out/dex','out/app.jar')
with zipfile.ZipFile('source.apk') as src,zipfile.ZipFile('out/base.apk') as base,zipfile.ZipFile('out/merged.apk','w',zipfile.ZIP_DEFLATED) as dest:
 for entry in base.infolist():dest.writestr(entry.filename,base.read(entry),compress_type=entry.compress_type)
 dest.write('out/dex/classes.dex','classes.dex');i=2
 for n in src.namelist():
  if re.fullmatch(r'classes\d*.dex',n):dest.writestr(f'classes{i}.dex',src.read(n));i+=1
  elif n.startswith(('assets/mlkit','lib/arm64-v8a/','assets/tesseract','assets/bundled')) or n.endswith('.properties'):dest.writestr(n,src.read(n),compress_type=src.getinfo(n).compress_type if n.startswith('assets/') else zipfile.ZIP_DEFLATED)
run(bt/'zipalign.exe','-f','4','out/merged.apk','out/aligned.apk')
key=Path('sign/local.p12');pwd=Path('sign/pass.txt')
if not key.exists():
 pwd.write_text(secrets.token_hex(20),encoding='ascii');run('keytool','-genkeypair','-alias','local','-keystore',key,'-storepass:file',pwd,'-storetype','PKCS12','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Local Medicine Book')
signer=['java','-jar',bt/'lib/apksigner.jar'];apk='MedBook-local.apk'
run(*signer,'sign','--ks',key,'--ks-pass','file:'+str(pwd),'--out',apk,'out/aligned.apk');run(*signer,'verify','--verbose',apk)
info=subprocess.check_output([bt/'aapt.exe','dump','badging',apk]);assert b'android.permission.INTERNET' in info;print('\n'.join(x.decode('utf8','replace') for x in info.splitlines() if x.startswith((b'package:',b'uses-permission:',b'native-code:'))));print(hashlib.sha256(Path(apk).read_bytes()).hexdigest())
