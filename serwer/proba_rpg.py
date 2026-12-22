from testy import client,receive,World,Guest,serving
from sasiedzi import SITES
import tempfile,unittest,asyncio,json
class RPG(unittest.IsolatedAsyncioTestCase):
 def setUp(self):
  self.w=World()
  self.c=self.w.hood
  self.w.people={k:Guest(k,None,[float(k),0.,0.],city=True,rpg=True) for k in range(1,101)}
 def send(self,k,cmd):
  p=self.w.people[k]
  p.times.clear()
  self.w.act(p,['do',cmd])
 def pair(self):
  self.send(1,'/razem 2')
  self.send(2,'/tak 1')
  self.assertIs(self.c.crews[1],self.c.crews[2])
  return self.c.crews[1]
 def test_consent(self):
  self.send(1,'/razem 2')
  self.send(3,'/tak 1')
  self.assertFalse(self.c.crews)
  self.c.ask[1]=(2,0,None)
  self.send(2,'/tak 1')
  self.assertFalse(self.c.crews)
  self.send(1,'/razem 2')
  self.w.people[2].loc=[20,0,0]
  self.send(2,'/tak 1')
  self.assertFalse(self.c.crews)
 def test_100(self):
  self.send(1,'/tu pod mostem')
  self.assertEqual([i for i,p in self.w.people.items() if not p.out.empty()],list(range(1,14)))
  crew=self.pair()
  for k in range(3,8):
   self.w.people[k].loc=[0,0,0]
   self.send(1,f'/razem {k}')
   self.send(k,'/tak 1')
  self.assertEqual(len(crew.members),6)
  self.send(1,'/cel')
  self.w.people[1].loc[0]=300
  self.assertEqual(crew.pin,(1.,0.))
  self.w.people[1].quiet=True
  self.send(1,'/wyjdz')
  self.assertNotIn(1,self.c.crews)
  self.assertEqual(crew.members[0],2)
 def test_shared_city(self):
  team=self.pair()
  self.send(1,'/praca')
  self.assertFalse(self.c.work)
  for site in SITES:
   self.w.people[1].loc=[*site[1],0]
   self.send(1,'/praca')
  self.assertEqual(len(self.c.work),2)
  self.w.people[3].loc=[*SITES[2][1],0]
  self.send(3,'/praca')
  self.send(3,'/praca')
  self.assertEqual(self.c.work,[1,1,3])
  self.send(1,'/dalej')
  self.send(1,'/jeszcze')
  self.send(2,'/dalej')
  self.assertEqual(team.year,1884)
  self.send(1,'/dalej')
  self.assertEqual(team.year,1896)
  self.send(2,'/nauka')
  self.send(2,'/dalej')
  self.send(1,'/zlecenie')
  self.send(1,'/dalej')
  self.assertEqual(team.year,1896)
  self.send(2,'/dalej')
  self.assertEqual(team.year,1909)
  self.assertEqual(team.evening,'/zlecenie')
  self.send(4,'/razem 5')
  self.send(5,'/tak 4')
  other=self.c.crews[5]
  self.assertEqual(other.year,1884)
  self.w.people[5].loc=[*SITES[2][1],0]
  self.send(5,'/ksiega')
  self.send(5,'/dalej')
  self.send(4,'/dalej')
  self.assertEqual(other.year,1896)
 def test_old_client_and_scope(self):
  p=self.w.people[3]
  p.rpg=False
  self.send(1,'/razem 3')
  self.assertFalse(self.c.ask)
  self.w.act(p,['do','/tu próba'])
  self.w.act(p,['say','/my próba'])
  self.assertTrue(self.w.people[2].out.empty())
  self.w.act(p,['rpg',True])
  self.assertFalse(p.rpg)
  self.w.act(p,['rpg',1])
  self.assertTrue(p.rpg)
  self.send(1,'/razem 3')
  self.assertIn(1,self.c.ask)
  self.w.people[1].loc=[]
  self.send(3,'/tak 1')
  self.assertFalse(self.c.crews)
 def test_resume(self):
  c=self.pair()
  c.year=1896
  c.evening='/nauka'
  c.pin=(99.,47.)
  c.ready.add(1)
  self.c.leave(self.w,2,True)
  self.send(1,'/razem 3')
  self.send(3,'/tak 1')
  new=self.c.crews[1]
  self.assertEqual((new.year,new.evening),(1896,'/nauka'))
  self.assertFalse(new.ready)
  self.assertIsNone(new.pin)
  self.assertFalse(self.c.saved)
  self.c.leave(self.w,3,True)
  self.c.leave(self.w,1,True)
  self.assertFalse(self.c.saved)
 def test_leaving_and_muting(self):
  c=self.pair()
  self.c.builders.add(1)
  self.w.people[2].loc=[]
  self.send(1,'/gdzie')
  self.w.people[1].quiet=True
  self.send(1,'/wyjdz')
  self.assertFalse(self.c.crews)
  self.assertIn(1,self.c.builders)
  self.c.leave(self.w,1,True)
  self.assertFalse(self.c.builders)
 async def test_real_ws(self):
  temp=tempfile.TemporaryDirectory()
  self.addCleanup(temp.cleanup)
  self.w=World()
  serv=await self.enterAsyncContext(serving(self.w,0,temp.name+'/test.sock'))
  guests=[]
  for i in range(3):
   ws=await self.enterAsyncContext(client(serv))
   guests.append(ws)
   await receive(ws,'hello')
   await ws.send('["city",1]')
   await receive(ws,'city')
   await ws.send('["rpg",1]')
   await receive(ws,'rpg')
   await ws.send('["go",64,-200,0]')
   await receive(ws,'frame')
  a,b,c=guests
  async def note(ws,text):
   async with asyncio.timeout(4):
    while text not in (await receive(ws,'note'))[1]:pass
  await a.send('["do","/razem 2"]')
  await note(b,'/tak 1')
  await b.send('["do","/tak 1"]')
  await note(a,'Razem')
  await asyncio.sleep(.40)
  await b.send('["do","/my Dokad idziemy?"]')
  await note(a,'Dokad idziemy?')
  await a.send('["say","Na rynek"]')
  async with asyncio.timeout(3):
   while True:
    m=json.loads(await c.recv())
    self.assertNotIn("Dokad idziemy?",str(m))
    if m==['say',1,'Na rynek']:break
  await a.send('["invite","piwo"]')
  invite=await receive(b,'invite')
  await b.send(json.dumps(['join',1,invite[-1]]))
  self.assertEqual((await receive(a,'toast'))[3],'piwo')
  await b.close()
  await note(a,'zakończony')
  self.assertFalse(self.w.hood.crews)
  self.assertFalse(self.w.hood.ask)
if __name__=='__main__':unittest.main()
