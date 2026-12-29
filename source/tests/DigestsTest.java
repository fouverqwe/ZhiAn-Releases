package cn.local.medbook;

import org.json.*;

public final class DigestsTest {
 static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);}
 static JSONObject base()throws Exception{
  JSONObject db=new JSONObject();
  db.put("format","medbook-1").put("people",new JSONArray().put("本人").put("家人"));
  db.put("meds",new JSONArray()).put("plans",new JSONArray()).put("notes",new JSONArray());
  db.put("drinks",new JSONArray()).put("boxes",new JSONArray()).put("done",new JSONObject());
  db.put("goals",new JSONObject()).put("cycles",new JSONArray()).put("trash",new JSONArray());
  db.put("automation",new JSONObject().put("meds",true).put("past",true).put("merge",true).put("consult",true));
  return db;
 }
 static JSONObject plan(JSONObject db,String id,String who,String name,String times,String start,String end,int gap)throws Exception{
  JSONObject p=new JSONObject().put("id",id).put("who",who).put("type","服药").put("name",name)
   .put("times",times).put("start",start).put("end",end).put("gap",gap).put("dose","1 片").put("take",1);
  db.getJSONArray("plans").put(p);return p;
 }
 static void doseAt(JSONObject db,String who,String id,String date,String time,String name,String state)throws Exception{
  db.getJSONObject("done").put(id+"|"+date+"|"+time,new JSONObject().put("who",who).put("name",name).put("dose","1 片").put("state",state).put("planType","服药").put("take",1));
 }
 static void dose(JSONObject db,String who,String date,String name,String state)throws Exception{
  doseAt(db,who,"p1",date,"08:00",name,state);
 }
 static void visit(JSONObject db,String who,String date,String memo)throws Exception{
  db.getJSONArray("notes").put(new JSONObject().put("id","v"+date.replace("-","")+who.length()).put("who",who).put("type","病历").put("name","示例医院").put("value","").put("date",date).put("memo",memo));
 }
 static JSONObject find(JSONArray notes,String type,String period)throws Exception{
  for(int i=0;i<notes.length();i++){JSONObject n=notes.getJSONObject(i);if(type.equals(n.optString("type"))&&period.equals(n.optString("period")))return n;}
  return null;
 }
 static int occurrences(String text,String part){int n=0,at=0;while((at=text.indexOf(part,at))>=0){n++;at+=part.length();}return n;}
 public static void main(String[] args)throws Exception{
  // 30-day medication summary from plans, including unrecorded scheduled doses.
  JSONObject db=base();String today="2026-12-21";
  plan(db,"p1","本人","示例药A","08:00,20:00","2026-10-20","2026-11-18",1);
  plan(db,"p2","本人","漏服药","08:00","2026-10-20","2026-11-18",1);
  plan(db,"pf","家人","家人药","08:00","2026-10-21","2026-11-18",1);
  doseAt(db,"本人","p1","2026-10-20","08:00","示例药A","已服");
  doseAt(db,"本人","p1","2026-11-01","08:00","示例药A","跳过");
  doseAt(db,"家人","pf","2026-10-21","08:00","家人药","已服");
  check(Digests.run(db,today),"first run changes");
  JSONObject med=find(db.getJSONArray("notes"),"用药记录","用药记录2026-10-20");
  check(med!=null,"medication note created");
  check("2026-10-20".equals(med.getString("start"))&&"2026-11-18".equals(med.getString("date")),"medication range");
  String memo=med.getString("memo");
  check(memo.contains("统计周期：2026-10-20 至 2026-11-18")&&!memo.contains("起始日期："),"period shown in note");
  check(memo.contains("示例药A：已服 1 次，漏服 59 次"),"two daily slots and skipped counted missed: "+memo);
  check(memo.contains("漏服药：已服 0 次，漏服 30 次"),"unrecorded plan counted missed: "+memo);
  check(!med.getBoolean("pendingAI")&&med.getBoolean("auto"),"local medication note has no AI job");
  check(Digests.prompt(db,med).isEmpty(),"medication note not prompted");
  check(!Digests.finish(med,"不应写入"),"medication note cannot finish as AI job");
  JSONObject other=find(db.getJSONArray("notes"),"用药记录","用药记录2026-10-21");
  check(other!=null&&!other.getString("memo").contains("示例药A")&&other.getString("memo").contains("家人药：已服 1 次，漏服 28 次"),"member isolation");
  int count=db.getJSONArray("notes").length();check(!Digests.run(db,today),"idempotent");check(db.getJSONArray("notes").length()==count,"no duplicate notes");

  JSONArray existing=db.getJSONArray("notes");
  for(int i=existing.length()-1;i>=0;i--)if(existing.get(i)==med)existing.remove(i);
  db.getJSONObject("automation").put("meds",false);
  check(!Digests.run(db,today)&&existing.length()==count-1,"switch prevents refill");
  db.getJSONObject("automation").put("meds",true);
  check(Digests.run(db,today)&&existing.length()==count,"missing period recreated");
  JSONObject replacement=find(existing,"用药记录","用药记录2026-10-20");
  check(replacement.getBoolean("refilled")&&memo.equals(replacement.getString("memo"))&&!Digests.run(db,today),"stable after refill");
  replacement.put("memo","old\nAI 摘要 · 请核对原始记录\nold");
  check(Digests.run(db,today)&&memo.equals(replacement.getString("memo")),"upgrade completed AI");
  replacement.put("editedMed",true).put("memo","AI 摘要 · 请核对原始记录\n手工");
  check(!Digests.run(db,today)&&replacement.getString("memo").endsWith("手工"),"keep edits");

  db=base();db.getJSONObject("automation").put("past",false);
  plan(db,"p1","本人","常规药","08:00","2026-10-20","2026-11-18",1);
  doseAt(db,"本人","once1","2026-09-12","08:00","临时药","已服");
  db.getJSONObject("done").getJSONObject("once1|2026-09-12|08:00").put("planType","临时用药");
  Digests.run(db,today);
  check(db.getJSONArray("notes").length()==1&&find(db.getJSONArray("notes"),"用药记录","用药记录2026-10-20")!=null,"one-off does not move anchor");
  db.getJSONArray("plans").getJSONObject(0).put("start","2026-09-20");
  check(Digests.run(db,today)&&db.getJSONArray("notes").length()==2&&!Digests.run(db,today),"earlier plan fills previous slot without shifting anchor");

  // Pause ranges, every-N-days schedules, legacy paused plans, and per-drug grouping.
  db=base();
  JSONObject paused=plan(db,"p1","本人","暂停药","08:00","2026-10-20","2026-11-18",1);
  paused.put("pauseRanges",new JSONArray().put(new JSONObject().put("from","2026-11-01").put("until","2026-11-06")));
  plan(db,"p2","本人","隔日药","08:00,20:00","2026-10-20","2026-11-18",2);
  JSONObject oldPaused=plan(db,"p3","本人","旧暂停药","08:00","2026-10-20","2026-11-18",1);oldPaused.put("paused",true);
  plan(db,"p4","本人","合并药","08:00","2026-10-20","2026-10-25",1);
  plan(db,"p5","本人","合并药","20:00","2026-10-20","2026-10-25",1);
  doseAt(db,"本人","p2","2026-10-20","08:00","隔日药","已服");
  doseAt(db,"本人","p3","2026-10-20","08:00","旧暂停药","已服");
  doseAt(db,"本人","p3","2026-10-21","08:00","旧暂停药","跳过");
  doseAt(db,"本人","p4","2026-10-20","08:00","合并药","已服");
  check(Digests.run(db,today),"schedule run changes");
  JSONObject scheduled=find(db.getJSONArray("notes"),"用药记录","用药记录2026-10-20");
  check(scheduled!=null,"schedule note created");
  String scheduleMemo=scheduled.getString("memo");
  check(scheduleMemo.contains("暂停药：已服 0 次，漏服 25 次"),"pause range excluded: "+scheduleMemo);
  check(scheduleMemo.contains("隔日药：已服 1 次，漏服 29 次"),"gap and two times counted: "+scheduleMemo);
  check(scheduleMemo.contains("旧暂停药：已服 1 次，漏服 1 次"),"legacy paused plan only counts saved records: "+scheduleMemo);
  check(scheduleMemo.contains("合并药：已服 1 次，漏服 11 次")&&occurrences(scheduleMemo,"合并药：")==1,"same drug plans grouped: "+scheduleMemo);

  // Older pending medication notes are converted locally, including kept-safe behavior.
  db=base();
  plan(db,"p1","本人","迁移药","08:00","2026-10-20","2026-11-18",1);
  doseAt(db,"本人","p1","2026-10-20","08:00","迁移药","已服");
  JSONObject old=new JSONObject().put("id","oldmed").put("who","本人").put("type","用药记录").put("name","30 天用药汇总").put("value","")
   .put("date","2026-11-18").put("start","2026-10-20").put("period","用药记录2026-10-20").put("memo","起始日期：2026-10-20\n旧格式").put("pendingAI",true).put("auto",true);
  db.getJSONArray("notes").put(old);
  db.getJSONObject("automation").put("past",false).put("merge",false);
  check(Digests.run(db,today),"pending medication migration changes");
  check(old.getBoolean("auto")&&!old.getBoolean("pendingAI")&&old.getString("memo").contains("迁移药：已服 1 次，漏服 29 次"),"old pending med note upgraded locally");
  check(db.getJSONArray("notes").length()==1,"migrated note not duplicated");

  // Half-year history combines visits and medications, then two-year merge moves sources to trash.
  db=base();
  for(String date:new String[]{"2024-01-05","2024-07-08","2025-02-03","2025-08-09"}) visit(db,"本人",date,"病历"+date);
  for(String date:new String[]{"2024-02-01","2024-08-02","2025-03-01","2025-09-01"}) dose(db,"本人",date,"长期药","已服");
  check(Digests.run(db,today),"automation run");
  JSONArray notes=db.getJSONArray("notes");
  JSONArray trash=db.getJSONArray("trash");
  check(trash.length()==1,"one merge batch in trash");
  JSONObject half=find(trash.getJSONObject(0).getJSONArray("notes"),"过往病史","过往病史2025-01-01");
  check(half!=null,"half-year note created");
  check("2025-01-01".equals(half.getString("start"))&&"2025-06-30".equals(half.getString("date")),"half-year range");
  check(half.getString("memo").contains("起始日期：2025-01-01")&&half.getString("memo").contains("病历2025-02-03")&&half.getString("memo").contains("长期药"),"history combines both sources");
  JSONObject merged=null;
  for(int i=0;i<notes.length();i++){JSONObject n=notes.getJSONObject(i);if(n.optBoolean("merged"))merged=n;}
  check(merged!=null,"two-year merged note created");
  check("2024-01-01".equals(merged.getString("start"))&&merged.getBoolean("merged"),"merged start date");
  check(merged.getString("memo").contains("起始日期：2024-01-01")&&merged.getString("memo").contains("病历2024-01-05")&&merged.getString("memo").contains("病历2025-08-09"),"merged combines all half-years");
  check(merged.getString("name").equals("两年过往病史汇总"),"merged name");
  check(trash.length()==1&&trash.getJSONObject(0).getJSONArray("notes").length()==4,"originals moved to trash");
  check(trash.getJSONObject(0).getString("mergedId").equals(merged.getString("id")),"trash points to merged");
  int before=notes.length();check(!Digests.run(db,today),"second run idempotent");check(notes.length()==before,"no new merged");
  check(Digests.prompt(db,merged).contains("起始日期：2024-01-01"),"merged prompt");
  check(Digests.finish(merged,"两年摘要"),"merged finish");

  // Restored originals are retained as manual-keep entries and never re-merged.
  String mergedId=trash.getJSONObject(0).getString("mergedId");
  for(int i=notes.length()-1;i>=0;i--)if(mergedId.equals(notes.getJSONObject(i).optString("id")))notes.remove(i);
  JSONArray restored=trash.getJSONObject(0).getJSONArray("notes");
  for(int i=0;i<restored.length();i++){JSONObject n=restored.getJSONObject(i);n.put("keep",true).put("pendingAI",false);notes.put(n);}
  trash.remove(0);
  check(!Digests.run(db,today),"restored items not remerged");
  int mergedCount=0;for(int i=0;i<notes.length();i++)if(notes.getJSONObject(i).optBoolean("merged"))mergedCount++;
  check(mergedCount==0,"no merged note after restore");

  // Switches disable generation; expired trash is pruned.
  db=base();db.put("automation",new JSONObject().put("meds",false).put("past",false).put("merge",false).put("consult",false));
  visit(db,"本人","2024-01-05","x");dose(db,"本人","2024-02-01","药","已服");
  db.getJSONArray("trash").put(new JSONObject().put("id","old1").put("at",System.currentTimeMillis()-31L*86400000L).put("label","旧"));
  db.getJSONArray("trash").put(new JSONObject().put("id","new1").put("at",System.currentTimeMillis()).put("label","新"));
  check(Digests.run(db,today),"prune trash changes");
  check(db.getJSONArray("notes").length()==1,"no generated notes when switches off");
  check(db.getJSONArray("trash").length()==1&&db.getJSONArray("trash").getJSONObject(0).optString("id").equals("new1"),"30-day trash retention");

  // Old notes get a start date migrated from period.
  db=base();JSONObject oldNote=new JSONObject().put("id","oldn").put("who","本人").put("type","过往病史").put("name","半年病史汇总").put("value","").put("date","2025-06-30").put("period","过往病史2025-01-01").put("memo","旧摘要").put("pendingAI",false);
  db.getJSONArray("notes").put(oldNote);
  db.getJSONObject("automation").put("meds",false).put("past",false).put("merge",false);
  check(Digests.run(db,today),"migration changes");
  check("2025-01-01".equals(oldNote.getString("start"))&&oldNote.getBoolean("auto"),"old note migrated");
  System.out.println("PASS Digests: plan summaries, pause ranges, legacy paused, grouping, local migration, half-year + medication, two-year merge/trash, switches, retention, AI prompt");
 }
}
