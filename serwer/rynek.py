"""Atlas Pokoleń. Wspólna sesja Mirska. Dane wyłącznie w RAM."""
from sasiedzi import Neighbours
import re
from heapq import nsmallest
import asyncio, json, logging, math, time, unicodedata, os, sys, socket, contextlib
from dataclasses import dataclass, field
from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed

LIMIT=100
PORT=28480
DRINKS=('kawa','piwo','herbata')
# Ta sama płaszczyzna XZ w metrach co w terenie gry.
def on_market(x,z):
    return -75<=x<=75 and -75<=z<=75

def valid_pose(city,x,z,yaw):
    if not all(type(v) in (float,int) for v in (x,z,yaw)):return False
    if not -3.15<=yaw<=3.15:return False
    if city:return -2900<=x<=3030 and -2420<=z<=3250
    return on_market(x,z)


def nick(s):
    if type(s) is not str:
        return ''
    s=unicodedata.normalize("NFC",s).strip(' ')
    if not re.fullmatch(r'[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż0-9 _-]{2,16}',s):
        return ''
    key=re.sub(r'[ _-]','',s.casefold())
    if not any(c.isalpha() for c in key) or len(key)<2 or '  ' in s:
        return ''
    if key.rstrip('0123456789') in {'admin','administrator','moderator','kustosz','system','serwer','gość','gosc','wędrowiec','wedrowiec','atlaspokoleń','atlaspokolen'}:
        return ''
    return s

def create_profile(world,p,values):
    if p.profile or len(values)!=5 or not p.ready('profil',1.):
        return
    _,user,style,skirt,dye=values
    if not all(type(v) is int and 0<=v<limit for v,limit in zip((style,skirt,dye),(12,2,4))):
        return
    user=f"Wędrowiec-{p.key}" if user=="" else nick(user)
    if not user:
        p.push(['profile_error','invalid'])
        return
    existing=[other.profile for other in world.people.values() if other.profile]
    if any(v[1].casefold()==user.casefold() for v in existing):
        p.push(['profile_error','taken'])
        return
    p.profile=[p.key,user,style,skirt,dye]
    # Metadane jednorazowo, wyłącznie do klientów obsługujących kreator.
    p.push(['profiles',existing+[p.profile]])
    for other in world.people.values():
        if other is not p and other.profile:
            other.push(['profiles',[p.profile]])

def clean(s):
    if not isinstance(s,str): return ''
    s=unicodedata.normalize('NFC',s)
    return ' '.join(''.join(c for c in s if c.isprintable()).split())[:84]

@dataclass
class Guest:
    key:int
    ws:object
    loc:list=field(default_factory=list)
    coins:int=0
    quiet:bool=False
    times:dict=field(default_factory=dict)
    out:asyncio.Queue=field(default_factory=lambda:asyncio.Queue(128))
    city:bool=False
    rpg:bool=False
    profile:list=field(default_factory=list)
    def ready(self,key,period):
        now=time.monotonic()
        if now<self.times.get(key,0): return False
        self.times[key]=now+period
        return True
    def push(self,msg):
        if self.out.full():
            if self.ready('closing',5): asyncio.create_task(self.ws.close(4003,'slow'))
            return
        self.out.put_nowait(msg)
    async def write(self):
        try:
            while True: await self.ws.send(json.dumps(await self.out.get(),ensure_ascii=False,separators=(',',':')))
        except ConnectionClosed: pass

class World:
    def __init__(self):
        self.people={}
        self.hood=Neighbours()
        self.serial=0
        self.invitations={}
        self.next_event=0
        self.ledger=[]
        self.given=0
        self.traffic=[]
        self.started=time.monotonic()
        self.last=self.started
        self.climate=(15.,0,0)
        self.water=.42
        self.growth=-1.
        self.harvest=0
        self.forced=None
    def cycle(self,now):
        dt=max(0.,min(4.,now-self.last))
        self.last=now
        elapsed=now-self.started
        h=15.+elapsed/30.
        season=int(elapsed//2160)%4
        sky=(0,1,2,1,0,0,2,0)[int(elapsed//90)%8]
        if self.forced: h,season,sky=self.forced
        self.climate=(h%24,season,sky)
        day=max(0.,math.sin(math.pi*((h%24)-6.)/12.))
        # Przyspieszony model podłoża w skrzyni z lnem.
        self.water=min(1.,max(0.,self.water+dt*((.004 if sky==2 and season!=3 else 0)-.0008*day)))
        if self.growth>=0:
            hydration=min(1.,self.water*2.7,(1.18-self.water)*2.8)
            self.growth=min(1.,self.growth+dt/150.*day*hydration*(1.,.91,.54,0.)[season])
        self.all(['sky',round(h%24,3),season,sky,round(self.water,3),round(self.growth,3),self.harvest])
    def garden(self,p):
        if not p.loc or math.dist(p.loc[:2],[-16.,26.])>3.:return
        if not p.ready('garden',1.):return
        if self.growth<0:
            self.growth=0.
            self.note('Gość '+str(p.key)+' wysiewa len. Wspólnie dbajcie o sadzonki.')
        elif self.growth>=1.:
            self.harvest+=1
            self.growth=-1.
            self.note('Zebrano len. Wspólny dorobek rynku rośnie o wiązkę.')
        elif self.water<.65:
            self.water+=.15
            p.push(['note','Podlano len.'])
        else:p.push(['note','Ziemia jest wilgotna. Zostaw rośliny na słońcu.'])
    def all(self,msg):
        for p in self.people.values(): p.push(msg)
    def note(self,msg): self.all(['note',msg])
    def event(self,msg,market):
        for p in self.people.values():
            if p.city or market:p.push(msg)
    def replay(self,p,market):
        # Najpierw odfiltruj, żeby odległe zaproszenia nie wypierały lokalnych.
        now=time.monotonic()
        offers=[inv['msg'] for inv in self.invitations.values()
                if inv['market']==market and inv['expires']>now]
        for msg in offers[-12:]:p.push(msg)
    def remove_invite(self,k):
        inv=self.invitations.pop(k,None)
        if inv:self.event(['end',k],inv['market'])
    def move(self,p,x,z,yaw):
        if not valid_pose(p.city,x,z,yaw):return
        p.loc=[round(v,3) for v in (x,z,yaw)]
        self.hood.moved(self,p)
        inv=self.invitations.get(p.key)
        if not inv:return
        # Miejsce spotkania jest stałe. Po wyjściu gospodarza schowaj również
        # jego lokalne zaproszenie w starszych klientach, aż wróci na rynek.
        visible=on_market(*inv['msg'][3:5]) and on_market(*p.loc[:2])
        if inv['market']!=visible and inv['expires']>time.monotonic():
            inv['market']=visible
            for other in self.people.values():
                if not other.city:other.push(inv['msg'] if visible else ['end',p.key])
    def frames(self):
        positions=[[p.key,*p.loc] for p in self.people.values() if p.loc]
        market=[r for r in positions if on_market(r[1],r[2])]
        for p in self.people.values():
            if not p.loc:continue
            x,z,_=p.loc
            pool=positions if p.city else market
            # Rezerwuj miejsca dla bliskich członków własnej drużyny.
            # Klient odrzuca postaci poza promieniem widoczności ulic.
            crew=self.hood.crews.get(p.key)
            party=set(crew.members) if crew else ()
            def rank(r):
                dx,dz=r[1]-x,r[2]-z
                d=dx*dx+dz*dz
                return d-24026 if d<=24025 and r[0] in party else d
            near=nsmallest(12,(r for r in pool if r[0]!=p.key),key=rank)
            p.push(['frame',near,len(self.people)])
    async def snapshots(self):
        # Stały rytm 10 Hz. Przy opóźnieniu pomijamy zaległe klatki.
        due=time.monotonic()
        while True:
            due+=.1
            now=time.monotonic()
            if now>due:due=now+.1
            await asyncio.sleep(due-now)
            if not self.people: continue
            if time.monotonic()-self.last>=1.:self.cycle(time.monotonic())
            for key,inv in list(self.invitations.items()):
                if inv['expires']<=time.monotonic(): self.remove_invite(key)
            self.frames()
    def act(self,p,m):
        if type(m)!=list or not m or type(m[0])!=str: return
        op=m[0]
        if op=="profile":
            create_profile(self,p,m)
            return
        # Oddzielna wiadomość, by tekst grupy nigdy nie trafiał na kanał ogólny.
        if op=="rpg" and len(m)==2 and type(m[1])==int and m[1]==1 and p.city and not p.rpg:
            p.rpg=True
            self.hood.sync(self,[p.key])
            return
        if op in ("do","say") and len(m)==2:
            line=clean(m[1])
            if op=="do" or line.startswith("/"):
                if p.rpg and line.startswith("/"):self.hood.handle(self,p,line)
                return
        if op=='city' and len(m)==2 and type(m[1])==int and m[1]==1 and not p.city:
            p.city=True
            p.push(['city',1])
            self.replay(p,False)
        elif op=='go' and len(m)==4 and p.ready('go',.035):
            self.move(p,*m[1:])
        elif op=='say' and len(m)==2 and not p.quiet and p.ready('say',.8):
            text=clean(m[1])
            now=time.monotonic()
            self.traffic=[t for t in self.traffic if now-t<1]
            if len(self.traffic)>=12:
                p.push(['note','Czat jest zajęty. Spróbuj za chwilę.'])
            elif text:
                self.traffic.append(now)
                self.all(['say',p.key,text])
        elif op=='invite' and len(m)==2 and m[1] in DRINKS and p.loc and not p.quiet and p.ready('invite',10):
            # Gospodarz wybiera dowolne dostępne miejsce przez swoją pozycję.
            self.remove_invite(p.key)
            self.next_event+=1

            msg=['invite',p.key,m[1],*p.loc[:2],self.next_event]
            market=on_market(*msg[3:5])
            self.invitations[p.key]=dict(msg=msg,expires=time.monotonic()+60,joined={p.key},market=market)
            self.event(msg,market)
        elif op=='join' and len(m)==3 and type(m[1])==int and type(m[2])==int and p.loc and not p.quiet and p.ready('join',.45):
            inv=self.invitations.get(m[1])
            if not inv or inv['msg'][5]!=m[2] or p.key in inv['joined'] or inv['expires']<=time.monotonic():return
            if not p.city and not inv['market']:return
            spot=inv['msg'][3:5]
            if any(math.dist(q.loc[:2],spot)>3.5 for q in (p,self.people[m[1]])):
                p.push(['note','Oboje podejdźcie w pobliże miejsca spotkania.'])
                return
            inv['joined'].add(p.key)
            self.event(['toast',m[1],p.key,inv['msg'][2]],inv['market'] and on_market(*p.loc[:2]))
        elif op=='garden':self.garden(p)
        elif op=='cancel': self.remove_invite(p.key)
    async def connect(self,ws):
        if ws.request.path!='/mirsk' or len(self.people)>=LIMIT:
            await ws.send('["full"]')
            await ws.close(4001,'full')
            return
        self.serial+=1
        p=Guest(self.serial,ws)
        self.people[p.key]=p
        p.push(["hello",p.key,LIMIT,"profile1"])
        self.replay(p,True)
        self.note(f'Gość {p.key} wchodzi na rynek.')
        writer=asyncio.create_task(p.write())
        start=time.monotonic()
        n=0
        try:
            async for raw in ws:
                if time.monotonic()-start>=1:start,n=time.monotonic(),0
                n+=1
                if n>45 or not isinstance(raw,str):
                    await ws.close(4002,'rate')
                    break
                try:self.act(p,json.loads(raw))
                except (ValueError,RecursionError): continue
        except ConnectionClosed:pass
        finally:
            writer.cancel()
            await asyncio.gather(writer,return_exceptions=True)
            self.hood.leave(self,p.key,True)
            del self.people[p.key]
            if p.profile:
                for other in self.people.values():
                    if other.profile:other.push(['unprofile',p.key])
            self.remove_invite(p.key)
            for inv in self.invitations.values():inv['joined'].discard(p.key)
            self.note(f'Gość {p.key} opuszcza rynek.')
    async def owner(self,line):
        # Tylko lokalne gniazdo uniksowe. Brak ścieżki z WebSocket.
        cmd,_,args=line.strip().partition(' ')
        if cmd=='lista':return str([(p.key,p.coins,p.quiet) for p in self.people.values()])
        if cmd=='historia':return str(self.ledger)
        if cmd=='niebo':
            if args=='auto':self.forced=None
            else:
                params=args.split()
                if len(params)!=3 or not all(v.isascii() and v.isdigit() and len(v)<=2 for v in params):return 'niebo GODZINA SEZON STAN'
                h,se,sk=map(int,params)
                if h>=24 or se>=4 or sk>=3:return 'Nieprawidłowa pogoda'
                self.forced=(h,se,sk)
            self.cycle(time.monotonic())
        elif cmd=='wydarzenie' and clean(args):self.note('Kustosz • '+clean(args))
        else:
            who,_,amount=args.partition(' ')
            if not who.isascii() or not who.isdigit() or len(who)>9:return 'Podaj numer gościa'
            p=self.people.get(int(who))
            if not p:return 'Brak gościa'
            if cmd=='dar' and amount.isascii() and amount.isdigit() and len(amount)<=2 and 1<=int(amount)<=25:
                if self.given+int(amount)>200:return 'Budżet wyczerpany'
                self.given+=int(amount)
                p.coins+=int(amount)
                p.push(['gift',p.coins])
            elif cmd in ('wycisz','odcisz'):
                p.quiet=cmd=='wycisz'
                if p.quiet:self.remove_invite(p.key)
                p.push(['note','Kustosz wyciszył Twoje wiadomości.' if p.quiet else 'Możesz znów pisać.'])
            elif cmd=='usun':await p.ws.close(4004,'moderation')
            else:return 'Nieprawidłowe polecenie'
        self.ledger=(self.ledger+[(cmd,clean(args))])[-30:]
        return 'OK'

ORIGIN='https://rdemb.github.io'
MIRROR='https://atlas-pokolen.212-227-86-22.sslip.io'
CONTROL='/run/atlas-mirsk/kustosz.sock'

async def admin(world,reader,writer):
    try:
        # Gniazdo 0600 w prywatnym katalogu. Nigdy przez sieć.
        raw=await asyncio.wait_for(reader.readline(),3)
        result=await world.owner(raw.decode('utf-8'))
        writer.write((result+'\n').encode())
        await writer.drain()
    except (TimeoutError,ValueError,OSError):
        pass
    finally:
        writer.close()

def control(line,path=CONTROL):
    with socket.socket(socket.AF_UNIX) as s:
        s.settimeout(4)
        s.connect(path)
        s.sendall((line+'\n').encode())
        return s.makefile('r',encoding='utf-8').readline().strip()

@contextlib.asynccontextmanager
async def serving(world,port=PORT,path=CONTROL):
    log=logging.getLogger('atlas-mirsk')
    log.disabled=True
    with contextlib.suppress(FileNotFoundError):
        os.unlink(path)
    async with await asyncio.start_unix_server(
            lambda r,w: admin(world,r,w),path=path,limit=512) as local:
        os.chmod(path,0o600)
        async with serve(world.connect,'127.0.0.1',port,origins=[ORIGIN,MIRROR],
                         compression=None,max_size=640,max_queue=8,
                         close_timeout=2,open_timeout=4,ping_interval=10,
                         ping_timeout=12,logger=log,server_header=None) as server:
            snapshots=asyncio.create_task(world.snapshots())
            try:
                yield server
            finally:
                snapshots.cancel()
                await asyncio.gather(snapshots,return_exceptions=True)

async def run():
    os.umask(0o077)
    async with serving(World()):
        print('MIRSK GOTOWY • limit',LIMIT,flush=True)
        await asyncio.Future()

if __name__=='__main__':
    if len(sys.argv)>1:
        print(control(' '.join(sys.argv[1:])))
    else:
        try:asyncio.run(run())
        except KeyboardInterrupt:pass
