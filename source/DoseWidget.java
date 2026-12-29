package cn.local.medbook;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.net.Uri;
import android.widget.*;
import org.json.*;
import java.util.*;

public class DoseWidget extends AppWidgetProvider {
 static final String CHECK="cn.local.medbook.DOSE_CHECK";
 static SharedPreferences config(Context c){return c.getSharedPreferences("dose_widgets",0);}
 static String binding(int id){return "plan_"+id;}
 static boolean owns(Context c,int id){AppWidgetProviderInfo info=AppWidgetManager.getInstance(c).getAppWidgetInfo(id);return info!=null&&new ComponentName(c,DoseWidget.class).equals(info.provider);}
 static JSONObject book(Context c)throws Exception{return new JSONObject(Alarm.prefs(c).getString("data","{}"));}
 static void refresh(Context c){
  try{AppWidgetManager m=AppWidgetManager.getInstance(c);int[] ids=m.getAppWidgetIds(new ComponentName(c,DoseWidget.class));if(ids.length==0)return;
   JSONObject db=book(c);String date=Alarm.day(System.currentTimeMillis());for(int id:ids)draw(c,m,id,db,date);
  }catch(Exception ignored){}
 }
 static void draw(Context c,AppWidgetManager m,int id,JSONObject db,String date)throws Exception{
  DoseSlot slot=new DoseSlot(db,config(c).getString(binding(id),""),date);
  RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.dose_widget);
  v.setTextViewText(R.id.dose_line,slot.line);v.setTextViewText(R.id.dose_name,slot.name);v.setTextViewText(R.id.dose_detail,slot.detail);v.setTextViewText(R.id.dose_action,slot.button);
  Intent edit=new Intent(c,DoseConfig.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id);
  PendingIntent settings=PendingIntent.getActivity(c,id,edit,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  v.setOnClickPendingIntent(R.id.dose_info,settings);
  PendingIntent button=settings;
  if(!slot.key.isEmpty()){
   Uri uri=new Uri.Builder().scheme("zhian").authority("dose").appendPath(String.valueOf(id)).appendPath(slot.key).appendPath(Integer.toString(slot.stamp().hashCode())).build();
   Intent click=new Intent(c,DoseWidget.class).setAction(CHECK).setData(uri).putExtra("stamp",slot.stamp()).putExtra("slot",slot.key).putExtra("widget",id);
   button=PendingIntent.getBroadcast(c,id,click,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  }else if(!slot.button.equals("设置"))button=Alarm.open(c);
  v.setOnClickPendingIntent(R.id.dose_action,button);
  v.setInt(R.id.dose_action,"setBackgroundResource",slot.key.isEmpty()?R.drawable.dose_idle:R.drawable.dose_button);
  v.setTextColor(R.id.dose_action,slot.key.isEmpty()?0xff11655f:0xffffffff);
  v.setContentDescription(R.id.dose_action,slot.line+"，"+slot.name+"，"+slot.detail+"，"+slot.button);
  m.updateAppWidget(id,v);
 }
 static String check(Context c,Intent i)throws Exception{
  synchronized(Alarm.class){
   int id=i.getIntExtra("widget",-1);if(!owns(c,id))return "组件已移除";
   SharedPreferences cfg=config(c);String plan=cfg.getString(binding(id),"");long now=System.currentTimeMillis();JSONObject db=book(c);
   DoseSlot slot=new DoseSlot(db,plan,Alarm.day(now));
   if(slot.key.isEmpty()||!slot.stamp().equals(i.getStringExtra("stamp")))return "记录已更新，请核对当前时段";
   long elapsed=now-cfg.getLong("last_"+plan,0);if(elapsed>=0&&elapsed<8000)return "刚刚已打卡，请核对下一时段";
   if(!slot.mark(db,i.getStringExtra("slot"),now))return "请刷新后重试";
   String raw=db.toString();if(raw==null||raw.length()>3900000||!Alarm.prefs(c).edit().putString("data",raw).commit())return "保存失败，请打开知安核对";
   cfg.edit().putLong("last_"+plan,now).apply();Alarm.refresh(c);
   return slot.time+" · "+slot.name+" 已打卡";
  }
 }
 public void onReceive(Context c,Intent i){
  if(CHECK.equals(i.getAction())){
   String msg;try{msg=check(c,i);}catch(Exception e){msg="请打开知安核对计划";}refresh(c);Toast.makeText(c,msg,Toast.LENGTH_SHORT).show();return;
  }
  if(Intent.ACTION_DATE_CHANGED.equals(i.getAction())){refresh(c);return;}super.onReceive(c,i);
 }
 public void onUpdate(Context c,AppWidgetManager m,int[] ids){refresh(c);}
 public void onDeleted(Context c,int[] ids){SharedPreferences.Editor edit=config(c).edit();for(int id:ids)edit.remove(binding(id));edit.apply();}
 public void onRestored(Context c,int[] oldIds,int[] newIds){SharedPreferences cfg=config(c);SharedPreferences.Editor e=cfg.edit();for(int j=0;j<oldIds.length;j++)e.putString(binding(newIds[j]),cfg.getString(binding(oldIds[j]),""));e.apply();}
}
