import java.util.*;
class Json{
  static String out(Object o){var b=new StringBuilder();w(b,o);return b.toString();}
  static void w(StringBuilder b,Object o){if(o==null)b.append("null");else if(o instanceof Map<?,?> m){b.append('{');int i=0;for(var e:m.entrySet()){if(i++>0)b.append(',');s(b,e.getKey().toString());b.append(':');w(b,e.getValue());}b.append('}');}
    else if(o instanceof Iterable<?> l){b.append('[');int i=0;for(var e:l){if(i++>0)b.append(',');w(b,e);}b.append(']');}
    else if(o instanceof int[] a){b.append('[');for(int i=0;i<a.length;i++){if(i>0)b.append(',');b.append(a[i]);}b.append(']');}
    else if(o instanceof Double d)b.append(Double.isFinite(d)?String.valueOf(Math.round(d*10000)/10000.0):"null");else if(o instanceof Number||o instanceof Boolean)b.append(o);else s(b,o.toString());}
  static void s(StringBuilder b,String s){b.append('"');for(char c:s.toCharArray()){if(c=='"'||c=='\\')b.append('\\').append(c);else if(c<32||c=='<')b.append(String.format("\\u%04x",(int)c));else b.append(c);}b.append('"');}
  String t;int i;Json(String t){this.t=t;}
  static Object in(String t){return new Json(t).v();}
  void sp(){while(i<t.length()&&Character.isWhitespace(t.charAt(i)))i++;}
  Object v(){sp();char c=t.charAt(i);if(c=='{'){i++;var m=new LinkedHashMap<String,Object>();sp();if(t.charAt(i)=='}'){i++;return m;}while(true){sp();String k=str();sp();i++;m.put(k,v());sp();if(t.charAt(i++)=='}')return m;}}
    if(c=='['){i++;var l=new ArrayList<Object>();sp();if(t.charAt(i)==']'){i++;return l;}while(true){l.add(v());sp();if(t.charAt(i++)==']')return l;}}
    if(c=='"')return str();int s=i;while(i<t.length()&&",]} \n\r\t".indexOf(t.charAt(i))<0)i++;String x=t.substring(s,i);return switch(x){case "null"->null;case "true"->true;case "false"->false;default->Double.valueOf(x);};}
  String str(){var b=new StringBuilder();i++;while(t.charAt(i)!='"'){char c=t.charAt(i++);if(c=='\\'){c=t.charAt(i++);switch(c){case 'n'->b.append('\n');case 't'->b.append('\t');case 'r'->b.append('\r');case 'u'->{b.append((char)Integer.parseInt(t.substring(i,i+4),16));i+=4;}default->b.append(c);}}else b.append(c);}i++;return b.toString();}
}
