import com.google.common.eventbus.Subscribe;import forge.game.Game;
import forge.GuiDesktop;import forge.deck.io.DeckSerializer;import forge.game.*;import forge.game.card.*;import forge.game.combat.Combat;import forge.game.event.*;import forge.game.player.*;import forge.game.zone.ZoneType;import forge.gui.GuiBase;import forge.model.FModel;import forge.player.GamePlayerUtil;import forge.util.MyRandom;
import java.io.*;import java.nio.charset.StandardCharsets;import java.nio.file.*;import java.util.*;import java.util.concurrent.*;

/** Plays one Commander game in Forge and writes every visible board change, one JSON object per line.
 *  Usage: Recorder out.jsonl seed clockSeconds deck1.dck deck2.dck [deck3 deck4] */
public class Recorder{
  final Game g;final Writer w;final List<Player> ps;final Map<Integer,String> seen=new LinkedHashMap<>();final Map<Integer,String> pseen=new HashMap<>();long n=0;volatile boolean closed=false;String combat="";
  Recorder(Game g,Writer w){this.g=g;this.w=w;ps=new ArrayList<>(g.getRegisteredPlayers());}
  static String q(String s){return Json.out(s==null?"":s);}
  int seat(Object id){for(int i=0;i<ps.size();i++)if(ps.get(i).getView().equals(id)||ps.get(i).equals(id))return i;return -1;}
  static String cols(Card c){var s=c.getColor();int b=s.getColor();var o=new StringBuilder();String k="WUBRG";for(int i=0;i<5;i++)if((b&(1<<i))!=0)o.append(k.charAt(i));return o.toString();}
  static String kind(Card c){return c.isCreature()?"C":c.isLand()?"L":c.isPlaneswalker()?"P":c.isArtifact()?"A":c.isEnchantment()?"E":"O";}
  String card(Card c){var b=new StringBuilder("{\"i\":"+c.getId()+",\"n\":"+q(c.getName())+",\"o\":"+seat(c.getController())+",\"k\":\""+kind(c)+"\",\"c\":\""+cols(c)+"\"");
    if(c.isCreature())b.append(",\"p\":").append(c.getNetPower()).append(",\"h\":").append(c.getNetToughness());if(c.isTapped())b.append(",\"tap\":1");if(c.isToken())b.append(",\"tok\":1");if(c.isCommander())b.append(",\"cmd\":1");if(c.getDamage()>0)b.append(",\"d\":").append(c.getDamage());
    var e=c.getEntityAttachedTo();if(e instanceof Card t)b.append(",\"at\":").append(t.getId());int cnt=0;String lab="";for(var x:c.getCounters().entrySet()){cnt+=x.getCount();if(lab.isEmpty())lab=x.getElement().getName();}if(cnt>0)b.append(",\"x\":").append(cnt).append(",\"xl\":").append(q(lab));
    if(c.isPlaneswalker())b.append(",\"l\":").append(c.getCurrentLoyalty());return b.append("}").toString();}
  /** Everything that changed on the table since the last line. */
  String diff(){var b=new StringBuilder();var now=new LinkedHashMap<Integer,String>();
    for(var p:ps)for(Card c:p.getCardsIn(ZoneType.Battlefield)){if(c.isPhasedOut())continue;now.put(c.getId(),card(c));}
    var u=new ArrayList<String>();now.forEach((k,v)->{if(!v.equals(seen.get(k)))u.add(v);});var r=new ArrayList<String>();for(var k:new ArrayList<>(seen.keySet()))if(!now.containsKey(k)){r.add("["+k+",\""+where(k)+"\"]");seen.remove(k);}
    now.forEach(seen::put);if(!u.isEmpty())b.append(",\"u\":[").append(String.join(",",u)).append("]");if(!r.isEmpty())b.append(",\"r\":[").append(String.join(",",r)).append("]");
    var pl=new ArrayList<String>();for(int i=0;i<ps.size();i++){var p=ps.get(i);int dmg=0;for(var e:p.getCommanderDamage())dmg=Math.max(dmg,e.getValue());String s="{\"s\":"+i+",\"life\":"+p.getLife()+",\"hand\":"+p.getCardsIn(ZoneType.Hand).size()+",\"lib\":"+p.getCardsIn(ZoneType.Library).size()+",\"gy\":"+p.getCardsIn(ZoneType.Graveyard).size()+",\"cd\":"+dmg+",\"psn\":"+p.getPoisonCounters()+(p.hasLost()?",\"out\":1":"")+"}";if(!s.equals(pseen.put(i,s)))pl.add(s);}
    if(!pl.isEmpty())b.append(",\"pl\":[").append(String.join(",",pl)).append("]");return b.toString();}
  String where(int id){for(var z:List.of(ZoneType.Graveyard,ZoneType.Exile,ZoneType.Hand,ZoneType.Library,ZoneType.Command))for(var p:ps)for(Card c:p.getCardsIn(z))if(c.getId()==id)return z.name();return "Gone";}
  void put(String t,String extra){if(closed)return;try{String d=diff();if(t==null){if(d.isEmpty())return;t="sync";}w.write("{\"t\":\""+t+"\""+extra+d+"}\n");n++;}catch(Exception e){throw new RuntimeException(e);}}
  static String cv(CardView c){return c==null?"null":"{\"i\":"+c.getId()+",\"n\":"+q(c.getName())+"}";}

  @Subscribe public void on(GameEvent e){if(closed)return;try{handle(e);}catch(Throwable t){System.out.println("Recorder problem in "+e.getClass().getSimpleName()+": "+t);}}
  void handle(GameEvent e){
    if(e instanceof GameEventTurnBegan x)put("turn",",\"p\":"+seat(x.turnOwner())+",\"n\":"+x.turnNumber());
    else if(e instanceof GameEventLandPlayed x)put("land",",\"p\":"+seat(x.player())+",\"card\":"+cv(x.land()));
    else if(e instanceof GameEventSpellAbilityCast x){var si=x.si();var c=si.getSourceCard();if(c==null)return;Card real=find(c.getId());var tg=new ArrayList<String>();if(si.getTargetCards()!=null)for(var t:si.getTargetCards())tg.add(cv(t));var tp=new ArrayList<String>();if(si.getTargetPlayers()!=null)for(var t:si.getTargetPlayers())tp.add(""+seat(t));
      put(si.isAbility()?"trigger":"cast",",\"p\":"+seat(si.getActivatingPlayer())+",\"card\":"+cv(c)+(real==null?"":",\"k\":\""+(real.isPermanent()?kind(real):real.isInstant()?"I":"S")+"\",\"c\":\""+cols(real)+"\",\"mv\":"+real.getCMC()+(real.isCommander()?",\"cmd\":1":""))+(si.isAbility()?",\"x\":"+q(cut(si.getText())):"")+",\"tc\":["+String.join(",",tg)+"],\"tp\":["+String.join(",",tp)+"],\"ts\":["+stackTargets(si)+"]");}
    else if(e instanceof GameEventSpellResolved x){var h=x.spell().getHostCard();put("resolve",",\"card\":"+cv(h)+(x.hasFizzled()?",\"fizzle\":1":""));}
    else if(e instanceof GameEventAttackersDeclared x){var a=new ArrayList<String>();Combat c=g.getCombat();if(c==null)return;for(Card k:c.getAttackers()){var d=c.getDefenderByAttacker(k);var dp=c.getDefenderPlayerByAttacker(k);a.add("["+k.getId()+","+seat(dp)+(d instanceof Card pw?","+pw.getId():"")+"]");}combat="";if(!a.isEmpty())put("attack",",\"p\":"+seat(x.player())+",\"a\":["+String.join(",",a)+"]");}
    else if(e instanceof GameEventBlockersDeclared){Combat c=g.getCombat();if(c==null)return;var a=new ArrayList<String>();for(Card k:c.getAttackers())for(Card b:c.getBlockers(k))a.add("["+b.getId()+","+k.getId()+"]");String s=String.join(",",a);if(!s.isEmpty()&&!s.equals(combat)){combat=s;put("block",",\"b\":["+s+"]");}}
    else if(e instanceof GameEventCardDamaged x)put("hit",",\"src\":"+cv(x.source())+",\"dst\":"+cv(x.card())+",\"n\":"+x.amount());
    else if(e instanceof GameEventPlayerDamaged x)put("face",",\"src\":"+cv(x.source())+",\"p\":"+seat(x.target())+",\"n\":"+x.amount()+(x.combat()?",\"cb\":1":""));
    else if(e instanceof GameEventPlayerLivesChanged x)put("life",",\"p\":"+seat(x.player())+",\"a\":"+x.oldLives()+",\"b\":"+x.newLives());
    else if(e instanceof GameEventCombatEnded)put("endcombat","");
    else if(e instanceof GameEventTurnPhase)put(null,"");
    else if(e instanceof GameEventGameOutcome||e instanceof GameEventCardStatsChanged||e instanceof GameEventCardCounters||e instanceof GameEventCardAttachment||e instanceof GameEventCardTapped||e instanceof GameEventCardChangeZone){}
  }
  static String stackTargets(forge.game.spellability.StackItemView si){var l=new ArrayList<String>();if(si.getTargetStackItems()!=null)for(var t:si.getTargetStackItems())l.add(cv(t.getSourceCard()));return String.join(",",l);}
  static String cut(String s){s=s==null?"":s.replaceAll("\\s+"," ").trim();return s.length()>160?s.substring(0,157)+"...":s;}
  Card find(int id){for(var z:List.of(ZoneType.Stack,ZoneType.Battlefield,ZoneType.Graveyard,ZoneType.Exile,ZoneType.Hand,ZoneType.Command,ZoneType.Library))for(Card c:g.getCardsIn(z))if(c.getId()==id)return c;return null;}

  public static void main(String[] a)throws Exception{System.setProperty("java.awt.headless","true");GuiBase.setInterface(new GuiDesktop());FModel.initialize(null,null);
    MyRandom.setRandom(new Random(Long.parseLong(a[1])));int clock=Integer.parseInt(a[2]);var pp=new ArrayList<RegisteredPlayer>();
    for(int i=3;i<a.length;i++){var d=DeckSerializer.fromFile(new File(a[i]));var rp=RegisteredPlayer.forCommander(d);rp.setPlayer(GamePlayerUtil.createAiPlayer("P"+(i-3),i-3,""));pp.add(rp);}
    var rules=new GameRules(GameType.Commander);rules.setAppliedVariants(EnumSet.of(GameType.Commander));rules.setSimTimeout(clock);var m=new Match(rules,pp,"Clash");Game g=m.createGame();g.setNoGUIUser();boolean late=false;
    try(var w=new BufferedWriter(new OutputStreamWriter(new FileOutputStream(a[0]),StandardCharsets.UTF_8),1<<16)){var r=new Recorder(g,w);w.write("{\"t\":\"start\",\"players\":"+(a.length-3)+",\"seed\":"+a[1]+"}\n");g.subscribeToEvents(r);
      var ex=Executors.newSingleThreadExecutor(k->{var t=new Thread(null,k,"game",64L<<20);t.setDaemon(true);return t;});var f=ex.submit(()->m.startGame(g));
      try{f.get(clock,TimeUnit.SECONDS);}catch(TimeoutException e){late=true;r.closed=true;Thread.sleep(500);}
      int win=-1;if(!late&&g.getOutcome()!=null&&!g.getOutcome().isDraw()){var lp=g.getOutcome().getWinningLobbyPlayer();for(int i=0;i<r.ps.size();i++)if(r.ps.get(i).getLobbyPlayer().equals(lp))win=i;}
      var how=new ArrayList<String>();for(var p:r.ps)how.add(q(p.getOutcome()==null?"":String.valueOf(p.getOutcome())));r.closed=false;r.put("end",",\"win\":"+win+",\"how\":["+String.join(",",how)+"]"+(late?",\"clock\":1":""));System.out.println("RECORDED "+r.n+" win "+win);}
    System.exit(0);}
}
