package cn.local.medbook;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.*;
// One transient URI grant, never a user-supplied filesystem path.
public final class ReportCamera extends ContentProvider {
 static final Uri URI=Uri.parse("content://cn.local.medbook.report/capture.jpg");
 static File file(Context context){return new File(context.getCacheDir(),"report-camera.jpg");}
 public boolean onCreate(){return true;}
 public String getType(Uri uri){return "image/jpeg";}
 public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
  if(!URI.equals(uri))throw new FileNotFoundException();
  return ParcelFileDescriptor.open(file(getContext()),ParcelFileDescriptor.parseMode(mode));
 }
 public Cursor query(Uri uri,String[] fields,String where,String[] args,String order){
  if(!URI.equals(uri))return null;
  if(fields==null)fields=new String[]{"_display_name","_size"};
  MatrixCursor c=new MatrixCursor(fields);MatrixCursor.RowBuilder row=c.newRow();
  for(String key:fields)row.add("_display_name".equals(key)?"capture.jpg":"_size".equals(key)?(Object)file(getContext()).length():null);
  return c;
 }
 public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
 public int delete(Uri u,String w,String[] a){return 0;}
 public int update(Uri u,ContentValues v,String w,String[] a){return 0;}
}
