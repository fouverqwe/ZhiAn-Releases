package cn.local.medbook;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
public class Widget extends AppWidgetProvider {
 public void onUpdate(Context c,AppWidgetManager m,int[] ids){ Alarm.refresh(c); }
 static void show(Context c,String text){
  RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.next);
  v.setTextViewText(R.id.next,"知安   /   下一条提醒\n"+text);
  v.setOnClickPendingIntent(R.id.next,Alarm.open(c));
  AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c,Widget.class),v);
 }
}
