package cn.local.medbook;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import org.json.*;
public class DoseConfig extends Activity {
 int id;
 int dp(int v){return Math.round(v*getResources().getDisplayMetrics().density);}
 TextView label(String text,int size,int color){TextView t=new TextView(this);t.setText(text);t.setTextSize(size);t.setTextColor(color);t.setPadding(dp(14),dp(10),dp(14),dp(10));return t;}
 public void onCreate(Bundle b){super.onCreate(b);setResult(RESULT_CANCELED);id=getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,-1);
  if(!DoseWidget.owns(this,id)){finish();return;}
  getWindow().setStatusBarColor(0xff11655f);if(android.os.Build.VERSION.SDK_INT>=30)getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE,WindowManager.LayoutParams.FLAG_SECURE);
  ScrollView scroll=new ScrollView(this);scroll.setBackgroundColor(0xfff3f7f4);LinearLayout list=new LinearLayout(this);list.setOrientation(LinearLayout.VERTICAL);list.setPadding(dp(12),dp(20),dp(12),dp(20));scroll.addView(list);setContentView(scroll);
  list.addView(label("快捷服药打卡",23,0xff105d55));list.addView(label("选择一个正在执行的计划。桌面会显示成员、药名和剂量，点打卡记录今天最早未处理的一次。",15,0xff506c64));
  int count=0;try{
   JSONObject db=DoseWidget.book(this);JSONArray plans=db.optJSONArray("plans");String selected=DoseWidget.config(this).getString(DoseWidget.binding(id),""),date=Alarm.day(System.currentTimeMillis());
   for(int j=0;plans!=null&&j<plans.length();j++){
    JSONObject p=plans.getJSONObject(j);if(!DoseSlot.active(p,date))continue;
    String key=p.getString("id");boolean chosen=key.equals(selected);count++;
    TextView row=label((chosen?"✓  ":"")+p.getString("name")+"  ·  "+p.getString("who")+"\n"+p.optString("dose")+"   "+p.optString("times").replace(",","  ")+"\n"+(p.optInt("gap",1)>1?"每 "+p.optInt("gap")+" 天":"每天")+"  ·  "+p.getString("start")+" 起",16,0xff105d55);
    GradientDrawable bg=new GradientDrawable();bg.setCornerRadius(dp(16));bg.setColor(chosen?0xffd7eee5:0xffffffff);if(chosen)bg.setStroke(dp(1),0xff11655f);row.setBackground(bg);
    LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(10);list.addView(row,lp);row.setOnClickListener(v->select(key));
   }
  }catch(Exception ex){Toast.makeText(this,"读取计划失败",Toast.LENGTH_SHORT).show();}
  if(count==0){list.addView(label("暂无正在执行的服药计划，请先在知安添加计划。",16,0xff105d55));TextView open=label("打开知安",16,0xff11655f);open.setOnClickListener(v->{finish();startActivity(new Intent(this,Main.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP));});list.addView(open);}
  TextView cancel=label("取消",16,0xff527068);cancel.setGravity(Gravity.CENTER);cancel.setOnClickListener(v->finish());list.addView(cancel);
 }
 void select(String plan){
  if(!DoseWidget.owns(this,id)||!DoseWidget.config(this).edit().putString(DoseWidget.binding(id),plan).commit()){Toast.makeText(this,"设置失败",Toast.LENGTH_SHORT).show();return;}
  DoseWidget.refresh(this);setResult(RESULT_OK,new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id));finish();
 }
}
