package cn.local.medbook;
import org.json.*;
public final class ArchiveCycleTest extends ArchiveCycle {
 String value;
 int calls;
 boolean change,disable,offline;
 String status(){return "{\"service\":\"ds\",\"ds\":true}";}
 String read(){return value;}
 boolean write(String base,JSONObject db){if(!base.equals(value))return false;value=db.toString();return true;}
 String summarize(String service,String prompt)throws Exception{
  calls++;if(!value.contains("pendingAI"))throw new AssertionError("local first");
  if(offline)throw new java.io.IOException();
  if(change)value=new JSONObject(value).put("automation",new JSONObject().put("past",false)).toString();
  return "模拟摘要";
 }
 void reset()throws Exception{
  calls=0;offline=change=false;
  JSONObject db=new JSONObject();
  db.put("people",new JSONArray().put("person")).put("meds",new JSONArray()).put("plans",new JSONArray())
   .put("done",new JSONObject()).put("cycles",new JSONArray()).put("trash",new JSONArray());
  db.put("notes",new JSONArray().put(new JSONObject().put("id","a1").put("who","person").put("type","病历").put("date","2025-03-12").put("name","病历").put("memo","腹痛待查")));
  db.put("automation",new JSONObject().put("merge",false));
  db.getJSONArray("trash").put(new JSONObject().put("at",System.currentTimeMillis()-2592000001L).put("id","expired").put("label","旧"));
  db.getJSONArray("trash").put(new JSONObject().put("at",System.currentTimeMillis()).put("id","recent").put("label","新"));
  value=db.toString();
 }
 static void check(boolean ok){if(!ok)throw new AssertionError();}
 public static void main(String[]args)throws Exception{
  ArchiveCycleTest t=new ArchiveCycleTest();t.reset();t.perform();check(!t.value.contains("expired")&&t.value.contains("recent")&&t.calls==1&&t.value.contains("模拟摘要"));t.perform();check(t.calls==1);
  t.reset();t.change=true;t.perform();check(!t.value.contains("模拟摘要")&&t.calls==1);t.perform();check(t.calls==1);
  t.reset();t.offline=true;try{t.perform();}catch(java.io.IOException e){}check(t.value.contains("过往病史")&&!t.value.contains("expired"));t.offline=false;t.perform();check(t.value.contains("模拟摘要"));
  t.reset();t.value=new JSONObject(t.value).put("automation",new JSONObject().put("past",false).put("meds",false).put("merge",false)).toString();t.perform();check(!t.value.contains("过往病史")&&!t.value.contains("expired")&&t.calls==0);
  System.out.println("PASS retention, offline first, retry, switches and concurrent edits");
 }
}
