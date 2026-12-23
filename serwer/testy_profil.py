from rynek import World,Guest
import unittest
class Profile(unittest.TestCase):
 def setUp(self):
  self.w=World()
  self.w.people={k:Guest(k,None) for k in range(1,4)}
  self.a,self.b,self.old=self.w.people.values()
 def test_bad(self):
  for name in ['<script>', '0','   ','A'*17,'\u202eBartek','A\nB','Admin','Gość 1','Kustosz',{},[]]:
   self.a.times.clear()
   self.w.act(self.a,['profile',name,2,1,1])
   self.assertFalse(self.a.profile)
  for data in [[3,True,0],[12,0,1],[9,0,4],[-1,0,2],[5,0,1.0]]:
   self.a.times.clear()
   self.w.act(self.a,['profile','Ala',*data])
   self.assertFalse(self.a.profile)
 def test_immutable(self):
  self.w.act(self.a,['profile','Łucja',5,0,2])
  self.w.act(self.a,['profile','Marek',0,1,0])
  self.assertEqual(self.a.profile,[1,'Łucja',5,0,2])
  self.w.act(self.b,['profile','ŁUCJA',2,1,3])
  self.assertEqual(self.b.out.get_nowait(),['profile_error','taken'])
  self.assertFalse(self.b.profile)
  self.b.times.clear()
  self.w.act(self.b,['profile','Igor',2,1,3])
  self.assertEqual(self.b.out.get_nowait(),['profiles',[self.a.profile,self.b.profile]])
  self.assertTrue(self.old.out.empty())
 def test_hundred(self):
  self.w.people={i:Guest(i,None) for i in range(1,101)}
  for i,p in self.w.people.items():self.w.act(p,['profile',f'Mirsk{i}',i%12,i%2,i%4])
  for p in self.w.people.values():
   profiles=[]
   while not p.out.empty():profiles+=p.out.get_nowait()[1]
   self.assertEqual(len(set(x[0] for x in profiles)),100)
