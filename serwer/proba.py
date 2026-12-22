"""Próba odbiorcza z dwiema sesjami albo lokalne obciążenie na pętli zwrotnej."""
import asyncio, json, statistics, sys, tempfile, time
from websockets.asyncio.client import connect
from websockets.exceptions import InvalidStatus
from rynek import World, serving, ORIGIN, MIRROR, control

async def read(ws, kind):
    async with asyncio.timeout(7):
        async for message in ws:
            row=json.loads(message)
            if row[0]==kind:return row
    raise RuntimeError(kind)

async def open_ws(url):
    return await connect(url,origin=ORIGIN,proxy=None,compression=None,close_timeout=2)

async def pair(url,path=None):
    try:
        async with connect(url,origin='https://invalid.example',proxy=None):
            raise RuntimeError('Błędny Origin przyjęty')
    except InvalidStatus:pass
    a,b=await asyncio.gather(open_ws(url),open_ws(url))
    try:
        x,y=(await read(a,'hello'))[1],(await read(b,'hello'))[1]
        assert x!=y
        await a.send('["go",-16,26,0]')
        await b.send('["go",-15,26,0]')
        frame=await read(b,'frame')
        assert any(p[0]==x for p in frame[1])
        await a.send('["say","Dzień dobry, Mirsku!"]')
        assert (await read(b,'say'))==['say',x,'Dzień dobry, Mirsku!']
        await a.send('["invite","kawa"]')
        event=await read(b,'invite')
        await b.send(json.dumps(['join',x,event[-1]]))
        assert await read(a,'toast')==['toast',x,y,'kawa']
        assert len(await read(b,'sky'))==7
        if path:
            assert await asyncio.to_thread(control,'dar %d 2'%x,path)=='OK'
            assert await read(a,'gift')==['gift',2]
        print('OK • Origin / 2 gości / ruch / czat / kawa / pogoda')
    finally:
        await asyncio.gather(a.close(),b.close())

async def stress(url):
    clients=[]
    tasks=[]
    samples=[]
    received=set()
    async def consume(ws,n):
        async for raw in ws:
            row=json.loads(raw)
            if row[0]=='frame' and row[2]==100 and n==0:samples.append(time.monotonic())
            if row[0]=='say':received.add(n)
    try:
        for i in range(100):
            ws=await open_ws(url)
            clients.append(ws)
            await read(ws,'hello')
            tasks.append(asyncio.create_task(consume(ws,i)))
            await ws.send(json.dumps(['go',i%9,i//9,0]))
        extra=await open_ws(url)
        assert await read(extra,'full')==['full']
        await extra.close()
        await clients[0].send('["say","Próba"]')
        for k in range(100):
            start=time.monotonic()
            for i,ws in enumerate(clients):
                await ws.send(json.dumps(['go',i%9+k*.01,i//9,0]))
            await asyncio.sleep(max(0,.1+start-time.monotonic()))
        assert len(received)==100 and len(samples)>=70
        gaps=[1000*(b-a) for a,b in zip(samples,samples[1:])]
        print('OK • 100 sesji, 101. pełna, czat 100/100, odstęp klatek sieciowych p95 %.1f ms'%statistics.quantiles(gaps,n=100)[94])
    finally:
        await asyncio.gather(*(w.close() for w in clients))
        await asyncio.gather(*tasks,return_exceptions=True)

async def main():
    global ORIGIN
    if sys.argv[1:]==['mirror']:ORIGIN=MIRROR
    if sys.argv[1:] in (['public'],['mirror']):
        return await pair('wss://atlas-pokolen.212-227-86-22.sslip.io/mirsk')
    if sys.argv[1:]==['service']:
        return await pair('ws://127.0.0.1:28480/mirsk')
    with tempfile.TemporaryDirectory() as d:
        path=d+'/test.sock'
        async with serving(World(),0,path) as s:
            url='ws://127.0.0.1:%s/mirsk'%s.sockets[0].getsockname()[1]
            await pair(url,path)
            if sys.argv[1:]==['100']:await stress(url)
if __name__=="__main__":asyncio.run(main())
