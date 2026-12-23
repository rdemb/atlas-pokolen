"""Atlas Pokoleń 0.8.8. Wspólny warsztat i spacer. Dane żyją tylko w sesji."""
import math, time
from dataclasses import dataclass, field

# Punkty wybrane na potrzeby fikcyjnego warsztatu, w układzie ulic gry.
SITES = (
    ("Odbierz drewno na placu Dworcowym", (-118.89, -345.62)),
    ("Przygotuj płótno przy grządce lnu na rynku", (-16., 26.)),
    ("Osadź szyld na Prostej", (-81.15, -79.41)),
)
YEARS = (1884,1896,1909)
def tell(player,text):
    player.push(["note",text])

def bearing(point,goal):
    dx,dz = goal[0]-point[0],goal[1]-point[1]
    d = math.hypot(dx,dz)
    if d < 3.5: return "tuż obok"
    compass=("N","NE","E","SE","S","SW","W","NW")
    return f"{round(d)} m {compass[round(math.atan2(dx,-dz)*4/math.pi)%8]}"

@dataclass(eq=False)
class Crew:
    members:list
    pin:tuple|None=None
    year:int=1884
    ready:set=field(default_factory=set)
    evening:str=""
    caller:int=0
    heard:bool=False

class Neighbours:
    def __init__(self):
        self.crews={}
        self.ask={}
        self.work=[]
        self.builders=set()
        self.saved={}

    def send(self,world,crew,text):
        for k in crew.members:
            if k in world.people: tell(world.people[k],text)

    def sync(self,w,keys):
        # Nie ujawniamy pozycji ani decyzji grupy poza jej członkami.
        for k in keys:
            p=w.people.get(k)
            if not p or not p.rpg:continue
            c=self.crews.get(k)
            p.push(["rpg",1,len(self.work),list(c.members) if c else [],
                    c.year if c else 1884, c.evening if c else "",
                    len(c.ready) if c else 0, bool(c and k in c.ready),
                    bool(c and (c.year>1884 or self.builders.intersection(c.members))),
                    list(c.pin) if c and c.pin else []])

            p.push(["brzegi",1,c.caller if c else 0,bool(c and c.heard)])

    def moved(self,w,p):
        c=self.crews.get(p.key)
        if c and c.caller==p.key and math.dist(p.loc[:2],(209.1,-39.4))>8.:
            c.caller=0
            self.sync(w,c.members)
            self.send(w,c,"Na promenadzie zapadła cisza. Wróćcie pod fontannę i zawołajcie jeszcze raz.")

    def banks(self,w,p,c,cmd):
        if c.heard:return tell(p,"Macie już pamiątkę ze spaceru. Zajrzyjcie do karty Dwa brzegi Kwisy.")
        if cmd=="/wolaj":
            if math.dist(p.loc[:2],(209.1,-39.4))>7:return tell(p,"Podejdź do fontanny na promenadzie.")
            if c.caller:return tell(p,"Ktoś już woła. Druga osoba odpowiada zza mostu.")
            c.caller=p.key
            self.sync(w,c.members)
            self.send(w,c,f"Gość {p.key} woła znad fontanny. — Hej! Znalazła się moja czapka?")
            return
        if not c.caller or c.caller==p.key:return tell(p,"Poczekaj, aż ktoś z grupy zawoła spod fontanny.")
        if math.dist(p.loc[:2],(267.,-35.7))>7:return tell(p,"Przejdź na drugi brzeg Kwisy.")
        c.heard=True
        c.caller=0
        self.sync(w,c.members)
        self.send(w,c,f"Gość {p.key} odpowiada. — Tak! Chodź ją odebrać, zanim znów nauczy się pływać!")
        self.send(w,c,"Otwórzcie Razem i wybierzcie Nad Kwisę. Czeka tam pamiątka z promenady.")

    def leave(self,world,k,disconnect=False):
        self.ask={a:b for a,b in self.ask.items() if k not in (a,b[0])}
        crew=self.crews.pop(k,None)
        if disconnect:
            self.builders.discard(k)
            self.saved.pop(k,None)
        if not crew:
            if not disconnect:tell(world.people[k],"Nie jesteś w grupie. Zaproszenia anulowano.")
            return
        led=crew.members[0]==k
        crew.members.remove(k)
        if crew.caller==k:crew.caller=0
        crew.ready.clear()
        if len(crew.members)==1:
            last=crew.members[0]
            self.crews.pop(last,None)
            self.saved[last]=(crew.year,crew.evening)
            self.ask.pop(last,None)
            self.send(world,crew,"Spacer zakończony. Zaproś kogoś, by wrócić do rozdziału.")
        else:self.send(world,crew,f"Gość {k} odłączył się od spaceru."+ (f" Prowadzi Gość {crew.members[0]}." if led else ""))
        self.sync(world,crew.members)
        if not disconnect:
            self.sync(world,[k])
            tell(world.people[k],"Spacer zakończony. Możesz dołączyć do innej grupy.")

    def project(self,w,p,execute):
        step=len(self.work)
        if step==len(SITES):
            return tell(p,"Na Prostej działa wspólny warsztat. Jego szyld nosi trzy ślady pracy.")
        job,loc=SITES[step]
        if not execute or math.dist(p.loc[:2],loc)>8:
            return tell(p,f"{step}/3 · {job} · {bearing(p.loc,loc)}. Na miejscu wybierz Pracuj.")
        if step==2 and all(p.key==key for key in self.work):
            return tell(p,"— Trzymać i przybijać naraz? Zawołaj kogoś do pomocy.")
        self.work.append(p.key)
        self.builders.add(p.key)
        w.note(f"Warsztat · {step+1}/3 · Gość {p.key} kończy pracę. /miasto pokazuje dalszy plan.")
        self.sync(w,w.people)
        if step==2:w.note("Na Prostej wisi już szyld pracowni. W grupie możecie otworzyć kronikę.")
        line=("— Bierz dłuższy koniec, pójdę przodem. — Tylko powiedz, zanim skręcisz.",
              "— Równo? — Prawie. Pociągnij swój róg.",
              "— Krzywo. — Z mojej strony prosto. — To stań po mojej.")[step]
        for q in w.people.values():
            if q.rpg and q.loc and math.dist(q.loc[:2],loc)<=12:tell(q,line)

    def handle(self,w,p,line):
        cmd,_,args=line.partition(" ")
        k=p.key
        if cmd=="/wyjdz" and p.ready("leave",.6):
            self.leave(w,k)
            return
        if not p.city or not p.loc or p.quiet or not p.ready("cmd",.24):return
        crew=self.crews.get(k)
        people=w.people
        if cmd=="/tu":
            if args and p.ready("local",1.):
                now=time.monotonic()
                w.traffic=[t for t in w.traffic if now-t<1]
                if len(w.traffic)>=12:return tell(p,"Czat jest zajęty. Spróbuj za chwilę.")
                w.traffic.append(now)
                for person in people.values():
                    if person.rpg and person.loc and math.dist(p.loc[:2],person.loc[:2])<=12:
                        tell(person,f"Obok · {k} · {args[:80]}")
        elif cmd=="/razem":
            if not args.isascii() or not args.isdigit() or len(args)>9:return
            other=people.get(int(args))
            if not other or other==p or not other.rpg or other.quiet or not other.loc or other.key in self.crews:
                return tell(p,"Ta osoba jest niedostępna.")
            if crew and (k!=crew.members[0] or len(crew.members)>=6):return tell(p,"Zaprasza prowadzący. Grupa liczy do 6 osób.")
            if math.dist(p.loc[:2],other.loc[:2])>5:return tell(p,"Podejdź na 5 metrów, aby zaprosić.")
            if not p.ready("friend",8.):return tell(p,"Odczekaj chwilę przed kolejnym zaproszeniem.")
            if not other.ready("asked",3.):return tell(p,"Ta osoba właśnie dostała zaproszenie. Spróbuj za chwilę.")
            self.ask[k]=(other.key,time.monotonic()+45,crew)
            other.push(["walk",k,45])
            tell(other,f"Gość {k} zaprasza na spacer. /tak {k} pokaże grupie kierunek i odległość.")
            tell(p,"Zaproszenie wysłane na 45 sekund.")
        elif cmd=="/tak":
            if not args.isascii() or not args.isdigit() or len(args)>9 or crew:return
            inviter=int(args)
            ask=self.ask.get(inviter)
            a=people.get(inviter)
            if not ask or not a or not a.city or not a.loc or a.quiet or ask[0]!=k or ask[1]<=time.monotonic() or self.crews.get(inviter) is not ask[2]:
                return tell(p,"Brak aktualnego zaproszenia.")
            if math.dist(p.loc[:2],a.loc[:2])>5:return tell(p,"Podejdź bliżej osoby zapraszającej.")
            year,evening=self.saved.pop(inviter,(1884,""))
            new=ask[2] or Crew([inviter],year=year,evening=evening)
            self.saved.pop(k,None)
            if len(new.members)>=6:return
            self.ask.pop(inviter)
            self.ask.pop(k,None)
            new.members.append(k)
            new.ready.clear()
            self.crews[inviter]=self.crews[k]=new
            self.sync(w,new.members)
            self.send(w,new,f"Razem · Dołącza Gość {k}. W grupie {len(new.members)} os. · /my tekst · /gdzie")
        elif cmd in ("/miasto","/praca"):self.project(w,p,cmd=="/praca")
        elif not crew:tell(p,"/razem numer · /tu tekst · /miasto · /praca")
        elif cmd in ("/wolaj","/odpowiedz"):self.banks(w,p,crew,cmd)
        elif cmd=="/my" and args and p.ready("team",.9):self.send(w,crew,f"Spacer · {k} · {args[:80]}")
        elif cmd=="/cel":
            if not p.ready("pin",2.):return
            crew.pin=tuple(p.loc[:2])
            self.sync(w,crew.members)
            self.send(w,crew,f"Gość {k} zaznacza miejsce spotkania. /gdzie pokaże kierunek.")
        elif cmd=="/gdzie":
            if crew.pin:tell(p,"Miejsce spotkania · "+bearing(p.loc,crew.pin))
            for key in crew.members:
                other=people.get(key)
                if key!=k and other:
                    tell(p,f"Gość {key} · "+(bearing(p.loc,other.loc) if other.city and other.loc else "poza miastem"))
        elif cmd in ("/nauka","/zlecenie") and crew.year==1896:
            if crew.evening!=cmd and p.ready("proposal",2.):
                crew.ready.clear()
                crew.evening=cmd
                self.sync(w,crew.members)
                self.send(w,crew,"Propozycja · "+("Lekcje dla czeladników" if cmd=="/nauka" else "Pilne zamówienie gospody")+" · /dalej lub /jeszcze")
        elif cmd=="/jeszcze":
            if k not in crew.ready:return
            crew.ready.discard(k)
            self.sync(w,crew.members)
            tell(p,"Zostajesz w tym rozdziale.")
        elif cmd=="/dalej":
            # Wspólny rozdział opowieści, bez zmiany zegara lub epoki innych gości.
            if crew.year==1909:return tell(p,"Kronika 1909 · w warsztacie trwa pierwsze wspólne zamówienie.")
            if len(self.work)<3:return tell(p,"Najpierw otwórzcie warsztat. Sprawdź /miasto.")
            if crew.year==1884 and not self.builders.intersection(crew.members):
                return tell(p,"Odnajdź jednego z budowniczych albo odwiedź warsztat. /ksiega")
            if crew.year==1896 and not crew.evening:
                return tell(p,"Komu oddacie wieczór przy lampach? /nauka lub /zlecenie")
            if k in crew.ready:return
            crew.ready.add(k)
            if crew.ready!=set(crew.members):
                self.sync(w,crew.members)
                return self.send(w,crew,f"Kronika {crew.year} · {len(crew.ready)}/{len(crew.members)} · /dalej lub /jeszcze")
            crew.ready.clear()
            crew.year=YEARS[YEARS.index(crew.year)+1]
            self.sync(w,crew.members)
            if crew.year==1896:
                self.send(w,crew,"Kronika 1896 · — Kto tak wydeptał ten próg? — Wszyscy. Przez dwanaście lat.")
            else:
                self.send(w,crew,"Kronika 1909 · Z dworca słychać gwizd. Ktoś puka do pracowni.")
                self.send(w,crew,"— Pamiętacie, kto nauczył mnie tkać? Dziś to ja przyprowadzam uczniów." if crew.evening=="/nauka" else
                          "— Gospoda chce takie same obrusy. — Te z krzywym brzegiem? — Właśnie te.")
        elif cmd=="/ksiega":
            if len(self.work)==3 and math.dist(p.loc[:2],SITES[-1][1])<=8:
                if k not in self.builders:
                    self.builders.add(k)
                    self.sync(w,crew.members)
                tell(p,"W księdze są trzy wpisy. Znasz historię warsztatu.")
            else:tell(p,"Księga czeka na Prostej po otwarciu warsztatu.")
        else:tell(p,"/my tekst · /gdzie · /cel · /wyjdz · /miasto · /dalej · /jeszcze")
