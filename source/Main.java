package cn.local.medbook;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.os.*;
import android.net.Uri;
import android.provider.Settings;
import android.webkit.*;
import org.json.*;
import java.io.*;
import java.lang.reflect.*;
import java.util.List;
public class Main extends Activity {
 WebView web;String output;
 public void onCreate(Bundle state){super.onCreate(state);vision=new Vision(this);
  getWindow().setStatusBarColor(Color.TRANSPARENT);web=new WebView(this){
   private boolean keyboardVisible;
   private void endSearchFocus(){
    if(!isFinishing()&&!isDestroyed())evaluateJavascript("window.releaseSearchFocus&&window.releaseSearchFocus()",null);
   }
   @Override public android.view.WindowInsets onApplyWindowInsets(android.view.WindowInsets insets){
    if(Build.VERSION.SDK_INT>=30){
     boolean visible=insets.isVisible(android.view.WindowInsets.Type.ime());
     if(keyboardVisible&&!visible)endSearchFocus();
     keyboardVisible=visible;
    }
    return super.onApplyWindowInsets(insets);
   }
   @Override public boolean onKeyPreIme(int code,android.view.KeyEvent event){
    if(code==android.view.KeyEvent.KEYCODE_BACK&&event.getAction()==android.view.KeyEvent.ACTION_UP&&!event.isCanceled())endSearchFocus();
    return super.onKeyPreIme(code,event);
   }
  };setContentView(web);
  android.view.View decor=getWindow().getDecorView();
  // Keep the navigation bar and IME fitted. Only the top extends behind system icons.
  decor.setSystemUiVisibility(decor.getSystemUiVisibility()|android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  if(Build.VERSION.SDK_INT>=28){
   android.view.WindowManager.LayoutParams attrs=getWindow().getAttributes();
   attrs.layoutInDisplayCutoutMode=android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
   getWindow().setAttributes(attrs);
  }
  int[] pos=new int[2];
  decor.getViewTreeObserver().addOnGlobalLayoutListener(()->{
   android.view.WindowInsets insets=decor.getRootWindowInsets();if(insets==null)return;
   int h=Build.VERSION.SDK_INT>=30?insets.getInsets(android.view.WindowInsets.Type.statusBars()|android.view.WindowInsets.Type.displayCutout()).top:insets.getStableInsetTop();
   web.getLocationInWindow(pos);
   int pixels=Math.max(0,h-pos[1]);
   if(pixels!=topPixels){topPixels=pixels;web.evaluateJavascript("window.applyTopInset&&window.applyTopInset("+pixels+")",null);}
  });
  if(Build.VERSION.SDK_INT>=29)getWindow().setStatusBarContrastEnforced(false);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setBlockNetworkLoads(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  web.setWebChromeClient(new WebChromeClient());web.setWebViewClient(new WebViewClient(){public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}});
  if(!ArchiveJob.schedule(this,false))android.widget.Toast.makeText(this,"后台汇总排程失败，请检查系统设置",1).show();
  web.addJavascriptInterface(new Bridge(),"Phone");web.loadUrl("file:///android_asset/local/index.html");
 }
 private static volatile java.lang.ref.WeakReference<Main> active=new java.lang.ref.WeakReference<>(null);
 static void refreshArchive(){Main a=active.get();if(a!=null)a.runOnUiThread(()->{if(active.get()==a&&!a.isDestroyed())a.web.evaluateJavascript("window.syncWidget&&syncWidget()",null);});}
 private boolean xiaomi(){return "xiaomi".equalsIgnoreCase(Build.MANUFACTURER)||"redmi".equalsIgnoreCase(Build.BRAND)||"poco".equalsIgnoreCase(Build.BRAND);}
 private void startupSettings(){
  if(xiaomi())try{startActivity(new Intent().setClassName("com.miui.securitycenter","com.miui.permcenter.autostart.AutoStartManagementActivity"));return;}catch(RuntimeException ignored){}
  try{startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));android.widget.Toast.makeText(this,"请在应用管理中允许知安后台运行和自启动",1).show();}catch(RuntimeException e){event("info","请在手机设置中搜索自启动，允许知安后台运行");}
 }
 private void offerStartup(){
  SharedPreferences p=Alarm.prefs(this);if(!xiaomi()||p.getBoolean("startup57",false)||isFinishing()||isDestroyed()||active.get()!=this)return;
  new AlertDialog.Builder(this).setTitle("允许知安后台自启动").setMessage("为在未打开知安时生成周期汇总、清理过期垃圾，请在自启动管理中开启知安。用药次数在本机统计。已配置 AI 密钥时，病史汇总会向所选服务发送相关文本。可在其他设置中关闭各项功能。")
   .setPositiveButton("前往设置",(d,w)->startupSettings()).setNegativeButton("稍后",null).show();p.edit().putBoolean("startup57",true).apply();
 }
 protected void onPause(){if(active.get()==this)active.clear();super.onPause();}
 protected void onResume(){super.onResume();active=new java.lang.ref.WeakReference<>(this);web.postDelayed(this::offerStartup,1200);String error=Alarm.refresh(this);if(!error.isEmpty())android.widget.Toast.makeText(this,error,1).show();web.evaluateJavascript("window.syncWidget&&syncWidget();window.statusCheck&&statusCheck()",null);}
 public void onBackPressed(){web.evaluateJavascript("goBack()",v->{if("false".equals(v))moveTaskToBack(true);});}
 void event(String type,String data){runOnUiThread(()->web.evaluateJavascript("receive("+JSONObject.quote(type)+","+JSONObject.quote(data)+")",null));}
 void pick(Intent i,int code){runOnUiThread(()->{try{startActivityForResult(i.addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_LOCAL_ONLY,true),code);}catch(Exception e){event("info","系统缺少文件选择器");}});}
 final ReportScan reports=new ReportScan(this);
 Vision vision;String sheetData;
 protected void onDestroy(){vision.cancel();reports.clear();super.onDestroy();}
 private volatile int topPixels;
 public class Bridge {
  @JavascriptInterface public void switchTick(){runOnUiThread(()->{
   if(!isFinishing()&&!isDestroyed())web.performHapticFeedback(Build.VERSION.SDK_INT>=27?android.view.HapticFeedbackConstants.CLOCK_TICK:android.view.HapticFeedbackConstants.VIRTUAL_KEY);
  });}
  @JavascriptInterface public int statusInset(){return topPixels;}
  // The WebView paints the background. Android only controls icon contrast.
  @JavascriptInterface public void pageTone(int mode){
   runOnUiThread(()->{
    if(isFinishing()||isDestroyed())return;
    boolean light=mode==1;
    android.view.View decor=getWindow().getDecorView();
    int flags=decor.getSystemUiVisibility(),mask=android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
    if(light!=((flags&mask)!=0))decor.setSystemUiVisibility(light?flags|mask:flags&~mask);
   });
  }
  @JavascriptInterface public void cabinetKeyboard(boolean overlay){runOnUiThread(()->{
   if(isFinishing()||isDestroyed())return;
   getWindow().setSoftInputMode(overlay?android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING:android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
  });}
  @JavascriptInterface public void dismissSearchKeyboard(){runOnUiThread(()->{
   android.view.inputmethod.InputMethodManager ime=(android.view.inputmethod.InputMethodManager)getSystemService(INPUT_METHOD_SERVICE);
   if(ime!=null)ime.hideSoftInputFromWindow(web.getWindowToken(),0);
  });}
  @JavascriptInterface public String visionStatus(){return vision.status();}
  @JavascriptInterface public String configureAI(String s,String k,boolean pref,boolean fallback,boolean remove){return vision.save(s,k,pref,fallback,remove);}
  @JavascriptInterface public void askAI(String t,String s,String k,String page){vision.request(t,s,k,page);}
  @JavascriptInterface public void openStartup(){runOnUiThread(Main.this::startupSettings);}
  @JavascriptInterface public void drugAI(String token,String service,String page,String prompt){if(!prompt.isEmpty())vision.request(token,service,"",page,prompt);}
  @JavascriptInterface public void drugLeaflet(String token,String service,String identity){vision.leaflet(token,service,identity);}
  @JavascriptInterface public void stopAI(){vision.cancel();}
  @JavascriptInterface public void fillSheet(String values,String filename){sheetData=values;pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").putExtra(Intent.EXTRA_TITLE,filename),9);}
  @JavascriptInterface public void scan(boolean camera,String token){runOnUiThread(()->reports.start(camera,token));}
  @JavascriptInterface public String pageImage(String id){return reports.photo(id);}
  @JavascriptInterface public void freePage(String id){reports.remove(id);}
  @JavascriptInterface public void clearPages(){reports.clear();}
  private String snapshot="";
  @JavascriptInterface public String load(){synchronized(Alarm.class){snapshot=Alarm.prefs(Main.this).getString("data","");return snapshot;}}
  @JavascriptInterface public String save(String json){synchronized(Alarm.class){try{
   SharedPreferences prefs=Alarm.prefs(Main.this);
   if(!prefs.getString("data","").equals(snapshot))return "本机记录已更新，请核对后重新操作";
   JSONObject ob=new JSONObject(json);Alarm.next(ob,System.currentTimeMillis());
   if(!prefs.edit().putString("data",json).commit())return "写入失败，检查剩余空间";
   boolean changed=snapshot.isEmpty()||!ob.optString("automation").equals(new JSONObject(snapshot).optString("automation"));
    snapshot=json;if(changed)ArchiveJob.schedule(Main.this,true);return Alarm.refresh(Main.this);
  }catch(Exception e){return "数据格式有误，保存失败";}}}
  @JavascriptInterface public boolean exact(){return Alarm.exact(Main.this);}
  @JavascriptInterface public boolean alerts(){NotificationManager m=getSystemService(NotificationManager.class);return m.areNotificationsEnabled()&&(Build.VERSION.SDK_INT<26||m.getNotificationChannel("local")==null||m.getNotificationChannel("local").getImportance()!=0);}
  @JavascriptInterface public void permission(String kind){runOnUiThread(()->{try{if(kind.equals("test")){Alarm.notifyUser(Main.this,"本机通知测试，不代表定时提醒已生效",1);return;}
   if(kind.equals("notify")&&Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0&& !Alarm.prefs(Main.this).getBoolean("asked",false)){Alarm.prefs(Main.this).edit().putBoolean("asked",true).apply();requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},1);return;}
   startActivity(new Intent(kind.equals("exact")&&Build.VERSION.SDK_INT>=31?Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM:Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));}catch(Exception e){event("info","请在系统设置中检查权限");}});}
  @JavascriptInterface public void exportFile(String data,boolean csv){output=data;pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(csv?"text/csv":"application/json").putExtra(Intent.EXTRA_TITLE,"知安-"+Alarm.day(System.currentTimeMillis())+(csv?".csv":".json")),1);}
  @JavascriptInterface public void template(){pick(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").putExtra(Intent.EXTRA_TITLE,"知安-体检指标.xlsx"),6);}
  @JavascriptInterface public void choose(int mode){pick(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType(mode==2||mode==5?"*/*":"image/*"),mode);}
 }
 protected void onActivityResult(int code,int result,Intent data){super.onActivityResult(code,result,data);if(code==7||code==8){reports.result(code,result,data);return;}if(result!=RESULT_OK||data==null)return;Uri uri=data.getData();
  if(uri==null){event("info","未取得文件地址，请重新选择本地文件");return;}
  new Thread(()->{try{
   if(code==9){try(InputStream in=getAssets().open("local/labs.xlsx");OutputStream out=getContentResolver().openOutputStream(uri,"wt")){SheetWriter.write(in,out,sheetData);}event("info","已导出核对结果");return;}
    if(code==5){
    String workbook;
    try(InputStream in=getContentResolver().openInputStream(uri)){
     if(in==null)throw new FileNotFoundException();
     workbook=Labs.unpack(in);
    }
    event("labs",workbook);return;
   }
   if(code==6){
    try(InputStream in=getAssets().open("local/labs.xlsx");OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
     byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1)out.write(b,0,n);
    }
    event("info","已保存体检指标模板");return;
   }
   if(code==1){try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){out.write(output.getBytes("UTF-8"));}event("info","已导出，请妥善保管");return;}
   if(code==2){try(InputStream in=getContentResolver().openInputStream(uri)){ByteArrayOutputStream buf=new ByteArrayOutputStream();byte[] b=new byte[8192];int len;while((len=in.read(b))>0){buf.write(b,0,len);if(buf.size()>16000000)throw new IOException();}event("restore",buf.toString("UTF-8"));}return;}
   if(code!=3&&code!=4)return;
   BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;try(InputStream in=getContentResolver().openInputStream(uri)){BitmapFactory.decodeStream(in,null,o);}o.inSampleSize=1;while(Math.max(o.outWidth,o.outHeight)/o.inSampleSize>2300)o.inSampleSize*=2;o.inJustDecodeBounds=false;
   try(InputStream in=getContentResolver().openInputStream(uri)){recognize(BitmapFactory.decodeStream(in,null,o),code==3);}
  }catch(Throwable e){if(code==5)event("info",e instanceof FileNotFoundException||e instanceof SecurityException?"文件无法访问，请保存到本机后重新选择":"Excel 读取失败，请用未加密的 .xlsx 模板，检查文件是否损坏或过大");
   else if(code==6||code==9)event("info","模板保存失败，请检查保存位置和剩余空间");
   else event("info",code==1||code==2?"备份文件读写失败":"图片读取或识别失败，请重新选择图片");}}).start();
 }
 void recognize(Bitmap bmp,boolean code)throws Exception{
  Class.forName("com.google.mlkit.common.sdkinternal.MlKitContext").getMethod("initializeIfNeeded",Context.class).invoke(null,getApplicationContext());
  String v="com.google.mlkit.vision.",g="com.google.android.gms.tasks.";Class<?> image=Class.forName(v+"common.InputImage"),task=Class.forName(g+"Task"),listener=Class.forName(g+"OnCompleteListener");Object input=image.getMethod("fromBitmap",Bitmap.class,int.class).invoke(null,bmp,0);
  Object client;
  if(code)client=Class.forName(v+"barcode.BarcodeScanning").getMethod("getClient").invoke(null);
  else{Class<?> builder=Class.forName(v+"text.chinese.ChineseTextRecognizerOptions$Builder");Object opts=builder.getMethod("build").invoke(builder.getConstructor().newInstance());client=Class.forName(v+"text.TextRecognition").getMethod("getClient",Class.forName(v+"text.TextRecognizerOptionsInterface")).invoke(null,opts);}
  Class<?> detector=Class.forName(v+(code?"barcode.BarcodeScanner":"text.TextRecognizer"));Object job=detector.getMethod("process",image).invoke(client,input);
  task.getMethod("addOnCompleteListener",listener).invoke(job,Proxy.newProxyInstance(getClassLoader(),new Class[]{listener},(p,m,args)->{
   if(!m.getName().equals("onComplete"))return null;
   try{Object result=task.getMethod("getResult").invoke(args[0]);if(code)result=((List<?>)result).get(0);String text=(String)result.getClass().getMethod(code?"getRawValue":"getText").invoke(result);if(text==null||text.isEmpty())throw new IOException();event(code?"barcode":"text",text);}catch(Exception e){event("info","未识别到内容，请手动录入");}finally{try{detector.getMethod("close").invoke(client);}catch(Exception ignored){}}return null;}));
 }
}
