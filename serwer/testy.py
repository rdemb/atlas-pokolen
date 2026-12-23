import asyncio as a
import json,sys,tempfile,time,unittest
from websockets.asyncio.client import connect
from rynek import World,Guest,clean,serving,ORIGIN,LIMIT

class Session(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.w=World()
        self.x=Guest(1,None,[0,0,0])
        self.y=Guest(2,None,[7,1,0])
        self.w.people={1:self.x,2:self.y}
    async def test_roles(self):
        self.w.act(self.x,['dar',1,20])
        self.w.act(self.x,['gift',20])
        self.assertEqual(self.x.coins,0)
        self.assertEqual(await self.w.owner('dar 1 17'),'OK')
        await self.w.owner('dar 1 100')
        self.assertEqual(self.x.coins,17)
        self.w.given=200
        await self.w.owner('dar 1 5')
        self.assertEqual(self.x.coins,17)
        self.assertEqual(len(self.w.ledger),1)
    async def test_chat(self):
        self.w.act(self.x,['say','Cześć łąko!'])
        self.w.act(self.x,['say','spam'])
        self.assertEqual(self.y.out.qsize(),1)
        self.assertEqual(await self.y.out.get(),['say',1,'Cześć łąko!'])
        await self.w.owner('wycisz 1')
        self.x.times.clear()
        self.w.act(self.x,['say','niedozwolone'])
        self.assertTrue(self.y.out.empty())
        self.assertEqual(len(clean('ą'*109)),84)
        self.assertEqual(clean('\x00\n\r'),'')
    async def test_meeting(self):
        self.w.act(self.x,['invite','kawa'])
        inv=self.w.invitations[1]
        self.w.act(self.y,['join',1,1])
        self.assertEqual(inv['joined'],{1})
        self.y.loc=[2,2,0]
        self.y.times.clear()
        self.w.act(self.y,['join',1,1])
        self.assertEqual(inv['joined'],{1,2})
        before=self.x.out.qsize()
        self.y.times.clear()
        self.w.act(self.y,['join',1,1])
        self.assertEqual(before,self.x.out.qsize())
        self.w.act(self.x,['cancel'])
        self.assertFalse(self.w.invitations)
    async def test_expiry(self):
        self.w.act(self.x,['invite','herbata'])
        inv=self.w.invitations[1]
        self.y.loc=[1,1,0]
        inv['expires']=time.monotonic()-1
        self.w.act(self.y,['join',1,1])
        self.assertEqual(inv['joined'],{1})
    async def test_limits(self):
        for m in ([],{},['go',float('nan'),0,2],['go',True,0,1],['go',-99,0,1],['say',{}],['join',[],None],['invite','other']):
            self.x.times.clear()
            self.w.act(self.x,m)
        self.assertEqual(self.x.loc,[0,0,0])
        self.assertTrue(self.y.out.empty())

    def test_city_handshake(self):
        for version in [2,0,1.0,True,'1',None,[]]:
            self.w.act(self.x,['city',version])
        self.assertFalse(self.x.city)
        self.w.act(self.x,['city',1])
        self.w.act(self.x,['city',1])
        self.assertTrue(self.x.city)
        self.assertEqual(self.x.out.get_nowait(),['city',1])
        self.assertTrue(self.x.out.empty() and self.y.out.empty() and not self.y.city)

    def test_city_bounds(self):
        self.w.act(self.x,['city',1])
        for person,valid,wrong in [
            (self.x,[[-2900,-2420,-3.15],[3030,3250,3.15]],
             [[-2900.001,0,0],[0,-2420.001,0],[3030.001,0,0],[0,3250.001,0]]),
            (self.y,[[-75,75,0],[75,-75,0]],
             [[-75.001,0,0],[0,75.001,0],[75.001,0,0],[0,-75.001,0]])
        ]:
            for pose in valid:
                person.times.clear()
                self.w.act(person,['go',*pose])
                self.assertEqual(person.loc,pose)
            for pose in wrong+[[0,0,-3.151],[0,0,3.151],[0,False,0],[0,0,'2'],
                               [0,0,float('nan')],[float('inf'),0,0],[0,10**500,0]]:
                person.times.clear()
                self.w.act(person,['go',*pose])
                self.assertEqual(person.loc,valid[-1])

    def test_market_filters_before_selecting_nearest(self):
        self.x.loc=[75,0,0]
        self.y.loc=[0,0,0]
        for k in range(3,18):
            self.w.people[k]=Guest(k,None,[75+k,0,0],city=True)
        self.w.frames()
        self.assertEqual(self.x.out.get_nowait(),['frame',[[2,0,0,0]],17])
        city=self.w.people[3].out.get_nowait()
        self.assertEqual(len(city[1]),12)
        self.assertEqual(city[1][0][0],4)
        self.assertNotIn(3,[r[0] for r in city[1]])

    def test_legacy_invite_goes_out_and_back(self):
        self.x.city=True
        self.x.loc=[74,0,0]
        self.w.act(self.x,['invite','herbata'])
        offer=self.y.out.get_nowait()
        self.w.act(self.x,['go',76,0,0])
        self.assertEqual(self.y.out.get_nowait(),['end',1])
        self.y.loc=[75,0,0]
        self.w.act(self.y,['join',1,offer[5]])
        self.assertEqual(self.w.invitations[1]['joined'],{1})
        late=Guest(3,None)
        self.w.replay(late,True)
        self.assertTrue(late.out.empty())
        self.w.act(late,['city',1])
        self.assertEqual(late.out.get_nowait(),['city',1])
        self.assertEqual(late.out.get_nowait(),offer)
        self.x.times.clear()
        self.w.act(self.x,['go',75,0,0])
        self.assertEqual(self.y.out.get_nowait(),offer)
        self.assertEqual(self.x.out.qsize(),1)

    def test_distant_invite_stays_distant(self):
        self.x.city=True
        self.x.loc=[76,0,0]
        self.y.loc=[75,0,0]
        self.w.act(self.x,['invite','kawa'])
        self.w.act(self.x,['go',74,0,0])
        self.w.act(self.y,['join',1,1])
        self.assertEqual(self.w.invitations[1]['joined'],{1})
        self.w.act(self.x,['cancel'])
        self.assertTrue(self.y.out.empty())

    def test_replay_filters_before_limit(self):
        self.w.act(self.x,['invite','kawa'])
        for k in range(3,18):
            p=Guest(k,None,[300+k,300,0],city=True)
            self.w.people[k]=p
            self.w.act(p,['invite','herbata'])
        self.w.invitations[17]['expires']=time.monotonic()-1
        late=Guest(30,None)
        self.w.replay(late,True)
        self.assertEqual(late.out.get_nowait()[1],1)
        self.assertTrue(late.out.empty())
        self.w.act(late,['city',1])
        self.assertEqual(late.out.get_nowait(),['city',1])
        self.assertEqual([late.out.get_nowait()[1] for _ in range(12)],list(range(5,17)))
        self.assertTrue(late.out.empty())

    def test_real_distances_and_garden(self):
        self.x.city=self.y.city=True
        self.x.loc=[-2700,3000,0]
        self.w.act(self.x,['garden'])
        self.assertEqual(self.w.growth,-1.)
        self.w.act(self.x,['invite','kawa'])
        self.y.loc=[-2696.499,3000,0]
        self.w.act(self.y,['join',1,1])
        self.assertEqual(self.w.invitations[1]['joined'],{1})
        self.y.loc=[-2696.5,3000,0]
        self.y.times.clear()
        self.w.act(self.y,['join',1,1])
        self.assertEqual(self.w.invitations[1]['joined'],{1,2})
        self.x.loc=[-16,26,0]
        self.w.act(self.x,['garden'])
        self.assertEqual(self.w.growth,0.)

def client(server):
    port=server.sockets[0].getsockname()[1]
    return connect(f'ws://127.0.0.1:{port}/mirsk',origin=ORIGIN,proxy=None,
                   compression=None,close_timeout=2)

async def receive(ws,kind,skip_forbidden=()):
    async with a.timeout(5):
        while True:
            row=json.loads(await ws.recv())
            if row[0] in skip_forbidden:
                raise AssertionError(f'Nieoczekiwany pakiet {row[0]}')
            if row[0]==kind:return row

class LocalWebSocket(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.server=await self.enterAsyncContext(serving(World(),0,temp.name+'/test.sock'))

    async def open(self):
        ws=await self.enterAsyncContext(client(self.server))
        hello=await receive(ws,'hello')
        self.assertEqual(hello[2],LIMIT)
        return ws,hello[1]

    async def test_far_meeting_and_legacy_view(self):
        host,h=await self.open()
        await host.send('["city",1]')
        self.assertEqual(await receive(host,'city'),['city',1])
        await host.send('["go",-1810.25,2710.25,1.2]')
        await host.send('["invite","kawa"]')
        offer=await receive(host,'invite')
        self.assertEqual(offer[1:5],[h,'kawa',-1810.25,2710.25])
        # Ten sam gość działa początkowo w trybie rynku. Nie dostaje zaproszenia.
        visitor,v=await self.open()
        await visitor.send('["go",10,-7,0]')
        self.assertEqual(await receive(visitor,'frame',('city','invite')),['frame',[],2])
        await visitor.send('["city",1]')
        self.assertEqual(await receive(visitor,'city',('invite',)),['city',1])
        self.assertEqual(await receive(visitor,'invite'),offer)
        await visitor.send('["go",-1807.25,2710.25,-2.5]')
        row=await receive(visitor,'frame')
        self.assertEqual(row,['frame',[[h,-1810.25,2710.25,1.2]],2])
        await visitor.send(json.dumps(['join',h,offer[-1]]))
        for ws in (host,visitor):
            self.assertEqual(await receive(ws,'toast',('city',)),['toast',h,v,'kawa'])
        await host.send('["say","Spotkajmy się nad rzeką."]')
        self.assertEqual(await receive(visitor,'say'),['say',h,'Spotkajmy się nad rzeką.'])
        self.assertEqual(len(await receive(visitor,'sky')),7)

    async def test_legacy_live_and_late_guests(self):
        old,k=await self.open()
        await old.send('["go",0,0,0]')
        await old.send('["invite","herbata"]')
        visible=await receive(old,'invite')
        far,f=await self.open()
        self.assertEqual(await receive(far,'invite'),visible)
        await far.send('["city",1]')
        await receive(far,'city')
        await far.send('["go",2450,-2120,0]')
        await far.send('["invite","piwo"]')
        far_offer=await receive(far,'invite')
        self.assertEqual(far_offer[1],f)
        await far.send('["say","Widać góry."]')
        self.assertEqual(await receive(old,'say',('city','invite')),['say',f,'Widać góry.'])
        late,_=await self.open()
        self.assertEqual(await receive(late,'invite'),visible)
        await late.send('["go",2,3,0]')
        self.assertEqual(await receive(late,'frame',('city','invite')),['frame',[[k,0,0,0]],3])
        await late.send('["city",1]')
        self.assertEqual(await receive(late,'city'),['city',1])
        self.assertEqual(await receive(late,'invite'),far_offer)
        self.assertEqual(await receive(late,'frame',('invite',)),
                         ['frame',[[k,0,0,0],[f,2450,-2120,0]],3])


async def city_smoke():
    """Krótka próba ruchu 100 sztucznych gości wyłącznie na pętli zwrotnej."""
    assert LIMIT==100
    world=World()
    sockets=[]
    readers=[]
    ids=[]
    frames=[0]*LIMIT
    moved=set()
    profiles=[{} for _ in range(LIMIT)]
    seen={name:set() for name in ('invite','toast','sky','say')}
    invited=a.Event()
    joined=a.Event()
    rounds=20
    event=None

    def go(i,step):
        return json.dumps(['go',500+2*(i%10)+step*.05,1000+2*(i//10),-.5])

    async def consume(ws,i):
        nonlocal event
        async for message in ws:
            row=json.loads(message)
            kind=row[0]
            if kind=='profiles':
                for key,name,style,skirt,dye in row[1]:
                    assert [name,style,skirt,dye]==[f'Podróżny{key}',key%12,key%2,key%4]
                    profiles[i][key]=name
            if kind=='frame' and row[2]==LIMIT:
                neighbors=row[1]
                if len(neighbors)<12:continue
                assert len(neighbors)==len({r[0] for r in neighbors})==12
                assert all(r[0]!=ids[i] and 500<=r[1]<=519 and 1000<=r[2]<=1018 for r in neighbors)
                frames[i]+=1
                for key,x,z,yaw in neighbors:
                    if x==501+2*((key-1)%10):moved.add(key)
            if kind=='invite':
                assert row[1:5]==[ids[0],'kawa',501,1000]
                if i==1:
                    event=row[5]
                    invited.set()
            if kind=='toast':
                assert row==['toast',ids[0],ids[1],'kawa']
                if i==LIMIT-1:joined.set()
            if kind=='say':assert row==['say',ids[0],'Mirsk']
            if kind in seen:seen[kind].add(i)

    with tempfile.TemporaryDirectory() as temp:
        async with serving(world,0,temp+'/test.sock') as server:
            try:
                for i in range(LIMIT):
                    ws=await client(server)
                    sockets.append(ws)
                    hello=await receive(ws,'hello')
                    ids.append(hello[1])
                    await ws.send('["city",1]')
                    assert await receive(ws,'city')==['city',1]
                    assert hello[3]=='profile1'
                    key=ids[-1]
                    await ws.send(json.dumps(['profile',f'Podróżny{key}',key%12,key%2,key%4]))
                    readers.append(a.create_task(consume(ws,i)))
                    await ws.send(go(i,0))
                async with client(server) as extra:
                    assert await receive(extra,'full')==['full']
                assert len(set(ids))==LIMIT
                await sockets[0].send('["say","Mirsk"]')
                for step in range(1,rounds+1):
                    await a.sleep(.1)
                    for i,ws in enumerate(sockets):await ws.send(go(i,step))
                await sockets[0].send('["invite","kawa"]')
                await a.wait_for(invited.wait(),5)
                await sockets[1].send(json.dumps(['join',ids[0],event]))
                await a.wait_for(joined.wait(),5)
                await a.sleep(.25)
            finally:
                await a.gather(*(ws.close() for ws in sockets),return_exceptions=True)
                await a.gather(*readers)
        assert not world.people and not world.invitations
    assert all(len(names)==LIMIT for names in profiles)
    print("Odebrane profile",sum(map(len,profiles)))
    assert min(frames)>=10 and len(moved)==LIMIT
    assert all(len(guests)==LIMIT for guests in seen.values())
    print(json.dumps(dict(city_ack=len(ids),additional_guest='full',go_sent=LIMIT*(rounds+1),
                          moving_guests_seen=len(moved),min_full_frames=min(frames),
                          max_full_frames=max(frames),remaining_guests=len(world.people),
                          remaining_invites=len(world.invitations),
                          **{k:len(v) for k,v in seen.items()}),sort_keys=True))

if __name__=='__main__':
    if sys.argv[1:]==['--miasto-100']:
        if not __debug__:raise SystemExit('Uruchom test bez flagi -O.')
        a.run(a.wait_for(city_smoke(),45))
    else:unittest.main()
