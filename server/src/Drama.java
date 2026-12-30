import java.util.*;
class Drama{
  /** Higher for close, swingy matches that end in a reasonable time. */
  static double score(List<Object> ev,int n){int[] life=new int[n];Arrays.fill(life,40);int turns=0,lead=-1,sw=0,low=40;double big=0;int win=((Number)Web.map(ev.get(ev.size()-1)).get("win")).intValue();for(var o:ev){var e=Web.map(o);if("turn".equals(e.get("t"))){turns++;int b=0;for(int i=1;i<n;i++)if(life[i]>life[b])b=i;if(b!=lead){lead=b;sw++;}}for(var p:Web.list(e.get("pl"))){var x=Web.map(p);int s=((Number)x.get("s")).intValue(),l=((Number)x.get("life")).intValue();big=Math.max(big,Math.min(40,life[s]-l));life[s]=l;if(s==win)low=Math.min(low,l);}}
    int r=turns/n;return (win<0?-50:0)+(40-low)*.8+Math.min(sw,8)*2.5+big*.3-Math.max(0,r-14)*2-Math.max(0,6-r)*4;}
}
