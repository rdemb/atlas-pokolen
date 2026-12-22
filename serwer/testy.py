import asyncio as a
import unittest,time
from rynek import World,Guest,clean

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
if __name__=='__main__':unittest.main()
