# Pod Night, episode 1. Every number here is checked against the recording by check.py.
# kinds: vo = narrator, iv = interview (always present tense), say = table talk, fz = freeze-frame reaction,
#        card = card fly-in with narrator, recap = board check, act = chapter card. "+" at the end: play on while talking.
CAST=[{'name':'Desmond','role':'The Collector','look':'desmond','color':'#ff4b30','voice':'bm_george'},{'name':'Mags','role':'The Arsonist','look':'mags','color':'#ffae2b','voice':'af_bella'},{'name':'Theo','role':'The Optimist','look':'theo','color':'#5fb0ff','voice':'am_puck'},{'name':'Bex','role':'The Brawler','look':'bex','color':'#4be06a','voice':'bf_emma'}]
S,M,T,B=0,1,2,3
def vo(t):return {'k':'vo','t':t}
def bg(t):return {'k':'vo','t':t,'bg':1}
def iv(w,t,m='calm'):return {'k':'iv','w':w,'t':t,'m':m}
def say(w,t,m='calm'):return {'k':'say','w':w,'t':t,'m':m}
def fz(w,t='',m='shock'):return {'k':'fz','w':w,'t':t,'m':m}
def card(n,t):return {'k':'card','n':n,'t':t}
THREE="I'm at three life. Three! I look at my hand, I look at Mags, and she is just... smiling at me."
GOB="One more goblin. That's all I need. One."
cold=[iv(T,THREE,'shock'),iv(M,GOB,'smile'),vo("Eight rounds earlier, everyone at this table is healthy, friendly, and completely unprepared."),{'k':'title'}]
meet={'order':[S,M,B,T],'hello':vo("Welcome to Pod Night. Four Commander decks sit down. One gets up."),
 'p':{S:[vo("First up, Desmond, with Smaug the Magnificent."),iv(S,"Smaug makes a Treasure every turn, then throws the hoard at someone's face. It isn't greed. It's a lifestyle.",'smile'),card('Molten Disaster',"Watch for Molten Disaster. It burns every player, and everything that can't fly.")],
      M:[vo("Next, Mags, with Purphoros, God of the Forge."),iv(M,"When a creature shows up on my side, everybody else takes two. I don't really attack. I decorate.",'smile'),card('Panharmonicon',"Her secret weapon is Panharmonicon. It makes every arrival count twice.")],
      B:[vo("Then there's Bex, with Grand Warlord Radha."),iv(B,"Attacking gives me mana. Mana gives me more attackers. I'm not complicated."),card('Savage Ventmaw',"If Savage Ventmaw ever gets to attack, it brings six extra mana.")],
      T:[vo("And finally Theo, with Jodah, the Unifier."),iv(T,"It's all legends. Every legend makes every other legend bigger. Nobody takes it seriously until, you know... math.",'smile'),card('Odric, Lunarch Marshal',"Keep an eye on Odric. If one creature can fly, he teaches the whole team to fly.")]},
 'go':vo("Mags goes first. Let's play.")}
C={} # event number -> cues; 'b' plays before that event, 'a' after it
def b(i,*c):C.setdefault(str(i),{}).setdefault('b',[]).extend(c)
def a(i,*c):C.setdefault(str(i),{}).setdefault('a',[]).extend(c)
b(1,bg("Round one is lands and small talk."))
a(22,bg("Mags starts with Ruby Medallion, so her red spells cost less."))
a(45,say(S,"It's a baby dragon. Zero power. Nobody panic.",'smile'))
b(51,vo("Round three. And here comes the problem."))
a(52,vo("Purphoros can't be destroyed. And until Mags is much deeper in red, he isn't even a creature."),iv(B,"So I can't kill it, and I can't fight it. Cool. Love that for me."))
a(69,vo("Bex can't touch the god, so she breaks the Medallion."),say(B,"You can pay full price like the rest of us."))
a(93,vo("One little creature lands, and everybody else takes two."),iv(M,"Drip. Drip. Drip.",'smile'))
b(119,vo("Round four. Desmond wakes the dragon."))
a(120,say(S,"Good evening. Rent is due.",'smile'))
b(126,bg("Round five, and Mags has friends to invite."))
a(155,vo("Two creatures, two triggers, and Shocking Sharpshooter adds one each time. Theo falls to thirty one, and nobody has attacked him this turn."),iv(T,"The Sharpshooter can hit anybody. Anybody! She picks me. Twice.",'shock'))
a(164,bg("Theo steadies himself with Jegantha, a five-five."))
b(187,iv(S,"Everyone's building such lovely little boards. I only need the dragons."))
a(205,vo("Molten Disaster, for five. Eight creatures leave the table, and the dragons never feel a thing. They fly."),fz(B,"My whole team."),iv(B,"I had three creatures. Now I have a Bestiary. It's a book. I'm attacking people with a book.",'flat'))
b(212,{'k':'recap','t':"Board check. Five rounds in, this is Desmond's table. He has two dragons in the air. Theo and Bex have no creatures at all."})
b(225,vo("Round six. Theo finally casts his commander."))
a(228,say(T,"Hi. Sorry I'm late.",'smile'))
b(246,iv(S,"Now. Does everyone remember the baby?",'smile'))
a(250,vo("Smaug's trigger picks off the last creature Mags has. And then, Desmond feeds the hatchling."))
b(265,vo("Seven red mana. Seven power."))
a(267,fz(T,"It was a baby!"),vo("Eleven damage. Theo drops from twenty six to fifteen."))
b(272,vo("Round seven. Mags has no creatures. So nobody minds when she plays an artifact."))
a(273,iv(M,"I put Panharmonicon on the table, and nobody says a word. They go, sure, okay.",'smile'),vo("Everybody should mind."))
b(280,vo("Now it's Theo's turn. And Theo has started doing math."))
a(285,vo("He casts one legend, and Jodah digs up another one for free."))
a(290,bg("Jodah hits Bex for eight on the way past."))
a(297,vo("Then he does it again. Five legends, thirty six power, out of nowhere."),fz(S,"Excuse me?"),iv(S,"I want to be clear. At this point I'm still winning. Emotionally.",'flat'),vo("Theo has an army. Desmond has a hoard. And Mags has one quiet little artifact."),{'k':'act','h':'Part two','t':''})
a(307,say(B,"Savage Ventmaw. Next turn, this gets silly.",'smile'))
b(323,vo("Round eight. Mags passes. No land, no spell."),iv(M,"I'm not worried. I'm extremely worried.",'flat'))
b(327,iv(T,"Desmond hits me for eleven. I'd like to return that.",'smile'))
b(334,vo("Everything goes at Desmond. Thirty six power."))
a(341,vo("Two blocks save his life. Barely. He goes from twenty eight to eight."),say(S,"The baby. The baby blocked Jodah.",'shock'),iv(S,"He was so small.",'flat'))
b(344,bg("And Theo isn't finished."))
a(359,vo("Teshar. Nashi. Odric. Animar. Ten creatures, and more than a hundred power."),fz(M,"Oh no."),iv(B,"That's lethal on everyone. That's lethal on people in the next room.",'shock'))
b(387,{'k':'recap','t':"Board check. Theo has ten creatures, and fifteen life. Desmond has eight. Bex has twenty two. And Mags has no creatures at all."},vo("If Theo gets another turn, this is probably over. And it's Mags's turn."))
b(393,iv(M,"Three mana. Three goblins.",'smile'))
a(394,vo("Three goblins is three triggers. But Panharmonicon makes it six."))
a(413,bg("Four damage. Eight. It doesn't stop."))
a(429,iv(S,"Killed by goblins. I'm a dragon. My mother can never know.",'shock'))
a(438,vo("Twelve damage to every opponent. Bex is at ten. Theo is at three."),vo("And that... is the last goblin."),iv(M,GOB,'shock'),vo("One more goblin is two more triggers, and four more damage. Theo has three life."))
b(442,iv(T,THREE,'shock'),iv(T,"So I can't just win. I have to win, and not die.",'calm'))
b(455,vo("And now, the quietest card of the night."))
a(460,card('Gold-Forged Thopteryx',"Gold-Forged Thopteryx. Two mana, one power. It has flying, and it has lifelink."),vo("And this is where you remember Odric."),card('Odric, Lunarch Marshal',"At combat, he shares both with the entire team."),fz(B,"Oh. Oh, no."))
b(470,vo("Twelve attackers. All of them flying. All of them with lifelink. All of them at Bex."))
a(495,vo("A hundred and thirty one damage. And Theo gains every point of it."),iv(B,"He hits me for a hundred and thirty one. I had ten.",'flat'),vo("In one attack, Theo goes from three life, to a hundred and thirty four."))
b(537,vo("Two players left. Mags gets one more turn, and she makes it count."))
a(538,vo("Fiery Emancipation triples her damage. With Panharmonicon, every goblin now hits for twelve."),iv(M,"If I get one more turn, this is a very different show.",'smile'))
b(546,iv(T,"I'm not giving her one more turn."))
a(547,vo("Despark exiles the god himself."),say(T,"Sorry."))
a(583,vo("Make Your Move breaks the Emancipation."))
b(585,vo("And seventeen creatures turn to look at Mags."))
outro=[vo("Theo wins it in round nine, with four hundred and nine life."),iv(M,"One goblin.",'flat'),iv(S,"I'd like it noted that the baby dragon hit for seven.",'smile'),iv(B,"I deal four damage all night. Four.",'flat'),iv(T,"The Thopteryx! Two mana! I almost cut that card!",'smile'),vo("Play of the game, Gold-Forged Thopteryx. That's Pod Night. Shuffle up, and count your goblins.")]
epic=[51,119,187,225,393,537];big=[21,44,66,85,126,163,170,272,280,282,292,294,304,344,346,350,356,445,455,546,551,582]
fights=[174,206,246,288,327,463,573];spans=[[68,69],[87,93],[129,138],[146,155],[188,205],[395,438]]
SCRIPT={'show':'Pod Night','ep':'Episode 1','title':'One Goblin Short','cast':[{k:v for k,v in c.items() if k!='voice'} for c in CAST],'cold':cold,'meet':meet,'cues':C,'outro':outro,'epic':epic,'big':big,'fights':fights,'spans':spans}
def lines():
    out=[]
    def add(c):
        if c.get('t'):out.append((('N' if c['k'] in('vo','card','recap','act') else str(c['w'])),c['t']))
    for c in cold+[meet['hello']]+[c for p in meet['order'] for c in meet['p'][p]]+[meet['go']]:add(c)
    for i in sorted(C,key=int):
        for h in('b','a'):
            for c in C[i].get(h,[]):add(c)
    for c in outro:add(c)
    return out
if __name__=='__main__':
    L=lines();w=sum(len(t.split()) for _,t in L);print(len(L),'lines',w,'words ~',round(w/2.75/60,1),'min of talk')
