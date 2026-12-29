package cn.local.medbook;
import android.app.Activity;
import android.content.*;
import android.graphics.*;
import android.media.ExifInterface;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Base64;
import java.io.*;
import java.util.*;
import java.util.concurrent.TimeUnit;
import org.json.*;

final class ReportScan {
 private final Main host;
 private final Map<String,byte[]> photos=new java.util.concurrent.ConcurrentHashMap<>();
 private volatile String session="";
 private String pending="";
 private volatile boolean running;
 private static final int GRANT=Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
 ReportScan(Main h){host=h;}
 void clear(){session="";photos.clear();}
 String photo(String id){byte[] b=photos.get(id);return b==null?"":Base64.encodeToString(b,Base64.NO_WRAP);}
 void remove(String id){photos.remove(id);}
 void start(boolean camera,String token){
  if(running||!pending.isEmpty()){host.event("scanEnd",token+"|上一批图片仍在处理中，请稍后重试");return;}
  session=pending=token;
  try{
   if(camera){
    ReportCamera.file(host).delete();
    Intent i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,ReportCamera.URI).addFlags(GRANT);
    i.setClipData(ClipData.newRawUri("report",ReportCamera.URI));host.startActivityForResult(i,7);
   }else host.startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_LOCAL_ONLY,true).putExtra(Intent.EXTRA_ALLOW_MULTIPLE,!token.startsWith("drug-")),8);
  }catch(Exception e){pending="";host.event("scanEnd",token+"|打开失败，请检查系统相机或相册");}
 }
 void result(int code,int status,Intent data){
  String token=pending;pending="";
  List<Uri> uris=new ArrayList<>();
  if(code==7){host.revokeUriPermission(ReportCamera.URI,GRANT);if(status==Activity.RESULT_OK)uris.add(ReportCamera.URI);}
  else if(status==Activity.RESULT_OK&&data!=null){
   ClipData clip=data.getClipData();
   if(clip!=null)for(int i=0;i<clip.getItemCount();i++)uris.add(clip.getItemAt(i).getUri());
   else uris.add(data.getData());
  }
  if(token.isEmpty()||!token.equals(session)||uris.isEmpty()){
   if(code==7)ReportCamera.file(host).delete();
   host.event("scanEnd",token+"|"+(status==Activity.RESULT_OK?"未取得图片，请重新选择":""));return;
  }
  running=true;
  new Thread(()->{
   int failed=0,over=0;
   try{
    for(Uri u:uris){
     if(!session.equals(token))break;
     if(photos.size()>=8){over++;continue;}
     try{
      if(u==null||!"content".equals(u.getScheme())||(code==8&&ReportCamera.URI.getAuthority().equals(u.getAuthority())))throw new IOException();
      Bitmap b=read(u);
      try{
       String id=UUID.randomUUID().toString();JSONObject obj=new JSONObject().put("token",token).put("id",id);
       try{obj.put("words",recognize(b));}catch(Throwable e){obj.put("error",true).put("words",new JSONArray());}
       ByteArrayOutputStream stream=new ByteArrayOutputStream();if(!b.compress(Bitmap.CompressFormat.JPEG,90,stream))throw new IOException();
       if(!session.equals(token))break;
       photos.put(id,stream.toByteArray());if(session.equals(token))host.event("scanPage",obj.toString());else photos.remove(id);
      }finally{b.recycle();}
     }catch(Throwable e){failed++;}
    }
   }finally{
    if(code==7)ReportCamera.file(host).delete();running=false;
    host.event("scanEnd",token+"|"+(failed>0?failed+" 张读取失败，请重新选择。":"")+(over>0?"最多 8 张，另有 "+over+" 张未处理":""));
   }
  },"lab-reader").start();
 }
 private InputStream open(Uri uri)throws IOException{return host.getContentResolver().openInputStream(uri);}
 private Bitmap read(Uri uri)throws IOException{
  BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;
  try(InputStream in=open(uri)){BitmapFactory.decodeStream(in,null,o);}
  if(o.outWidth<=0||o.outHeight<=0)throw new IOException();
  o.inSampleSize=1;while(Math.max(o.outWidth,o.outHeight)/o.inSampleSize>3300||(long)o.outWidth*o.outHeight/o.inSampleSize/o.inSampleSize>7500000)o.inSampleSize*=2;
  int orient=1;try(InputStream in=open(uri)){orient=new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION,1);}catch(Exception ignored){}
  o.inJustDecodeBounds=false;Bitmap b;try(InputStream in=open(uri)){b=BitmapFactory.decodeStream(in,null,o);}if(b==null)throw new IOException();
  if(orient>=2&&orient<=8){Matrix m=new Matrix();m.setRotate(new int[]{0,0,0,180,180,90,90,270,270}[orient]);if(orient==2||orient==4||orient==5||orient==7)m.postScale(-1,1);Bitmap r=Bitmap.createBitmap(b,0,0,b.getWidth(),b.getHeight(),m,true);if(r!=b)b.recycle();return r;}
  return b;
 }
 private static Object get(Object x,String method)throws Exception{java.lang.reflect.Method m=x.getClass().getMethod(method);m.setAccessible(true);return m.invoke(x);}
 private JSONArray recognize(Bitmap bitmap)throws Exception{
  Class.forName("com.google.mlkit.common.sdkinternal.MlKitContext").getMethod("initializeIfNeeded",Context.class).invoke(null,host.getApplicationContext());
  String v="com.google.mlkit.vision.",g="com.google.android.gms.tasks.";
  Class<?> image=Class.forName(v+"common.InputImage"),detector=Class.forName(v+"text.TextRecognizer");
  Object opts=get(Class.forName(v+"text.chinese.ChineseTextRecognizerOptions$Builder").getConstructor().newInstance(),"build");
  Object client=Class.forName(v+"text.TextRecognition").getMethod("getClient",Class.forName(v+"text.TextRecognizerOptionsInterface")).invoke(null,opts);
  try{
   Object task=detector.getMethod("process",image).invoke(client,image.getMethod("fromBitmap",Bitmap.class,int.class).invoke(null,bitmap,0));
   Object result=Class.forName(g+"Tasks").getMethod("await",Class.forName(g+"Task"),long.class,TimeUnit.class).invoke(null,task,60L,TimeUnit.SECONDS);
   JSONArray words=new JSONArray();
   for(Object block:(List<?>)get(result,"getTextBlocks"))for(Object line:(List<?>)get(block,"getLines")){
    List<?> parts=(List<?>)get(line,"getElements");if(parts.isEmpty())parts=Collections.singletonList(line);
    for(Object part:parts){Rect r=(Rect)get(part,"getBoundingBox");if(r!=null&&!r.isEmpty())words.put(new JSONArray().put(get(part,"getText")).put(r.left).put(r.centerY()).put(r.height()).put(r.right));}
   }
   return words;
  }finally{detector.getMethod("close").invoke(client);}
 }
}
