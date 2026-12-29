package cn.local.medbook;
import android.app.*;
import android.content.*;
import android.os.Build;
import org.json.*;
import java.util.*;
import java.text.*;
public class Alarm extends BroadcastReceiver {
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("book",0);}
 static PendingIntent open(Context c){return PendingIntent.getActivity(c,0,new Intent(c,Main.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);}
 static boolean exact(Context c){return Build.VERSION.SDK_INT<31||c.getSystemService(AlarmManager.class).canScheduleExactAlarms();}
 static String day(long ms){return new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date(ms));}
 static long ordinal(String d)throws Exception{SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd",Locale.US);f.setTimeZone(TimeZone.getTimeZone("UTC"));return f.parse(d).getTime()/86400000L;}
 static JSONObject next(JSONObject book,long now)throws Exception{
  long best=Long.MAX_VALUE;String msg="";
  JSONArray plans=book.getJSONArray("plans");JSONObject done=book.getJSONObject("done");
  for(int i=0;i<plans.length();i++){
   JSONObject p=plans.getJSONObject(i); if(p.optBoolean("paused") || "饮水".equals(p.optString("type")))continue;
   String start=p.getString("start"),end=p.optString("end"),today=day(now);
   int gap=Math.max(1,p.optInt("gap",1));long delta=Math.max(0,ordinal(today)-ordinal(start));
   Calendar base=Calendar.getInstance();base.setTime(new SimpleDateFormat("yyyy-MM-dd",Locale.US).parse(start));base.add(Calendar.DATE,(int)((delta+gap-1)/gap*gap));
   for(int j=0;j<2;j++,base.add(Calendar.DATE,gap)){
    String date=day(base.getTimeInMillis());if(!end.isEmpty()&&date.compareTo(end)>0)break;
    for(String t:p.getString("times").split(",")){
     if(done.has(p.getString("id")+"|"+date+"|"+t))continue;
     Calendar when=(Calendar)base.clone();when.set(Calendar.HOUR_OF_DAY,Integer.parseInt(t.substring(0,2)));when.set(Calendar.MINUTE,Integer.parseInt(t.substring(3)));long at=when.getTimeInMillis();
     if(at<=now||at>best)continue;
     if(at<best){best=at;msg="";}msg+=(msg.isEmpty()?"":"\n")+p.getString("who")+" · "+p.getString("name")+" "+p.optString("dose");
    }
   }
  }
  return new JSONObject().put("at",best).put("msg",msg);
 }
 static synchronized String refresh(Context c){
  DoseWidget.refresh(c);
  try{
   SharedPreferences s=prefs(c);String raw=s.getString("data",null);if(raw==null)return "";
   JSONObject n=next(new JSONObject(raw),System.currentTimeMillis());long at=n.getLong("at");String msg=n.getString("msg");
   AlarmManager m=c.getSystemService(AlarmManager.class);Intent intent=new Intent(c,Alarm.class).setAction("cn.local.medbook.DUE").putExtra("at",at).putExtra("msg",msg);
   PendingIntent pi=PendingIntent.getBroadcast(c,10,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);m.cancel(pi);
   if(!msg.isEmpty()){
    if(exact(c))m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi);else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi);
   }
   Widget.show(c,msg.isEmpty()?"暂无安排":new SimpleDateFormat("MM/dd HH:mm",Locale.US).format(new Date(at))+"  "+msg);return "";
  }catch(Exception e){return "提醒排程失败，请检查计划和权限";}
 }
 static void notifyUser(Context c,String msg,int id){
  NotificationManager m=c.getSystemService(NotificationManager.class);Notification.Builder b;
  if(Build.VERSION.SDK_INT>=26){m.createNotificationChannel(new NotificationChannel("local","本机提醒",NotificationManager.IMPORTANCE_HIGH));b=new Notification.Builder(c,"local");}else b=new Notification.Builder(c).setDefaults(Notification.DEFAULT_ALL).setPriority(Notification.PRIORITY_HIGH);
  b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("知安 · 提醒").setContentText(msg).setStyle(new Notification.BigTextStyle().bigText(msg)).setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open(c)).setAutoCancel(true);m.notify(id,b.build());
 }
 public void onReceive(Context c,Intent i){try{if("cn.local.medbook.DUE".equals(i.getAction())){long at=i.getLongExtra("at",0);if(Math.abs(System.currentTimeMillis()-at)<3600000)notifyUser(c,i.getStringExtra("msg"),(int)(at/60000));}else ArchiveJob.schedule(c,true);}finally{refresh(c);}}
}
