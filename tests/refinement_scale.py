"""Ten years of daily observations. Never touch a non-fixture origin."""
import time
from browser import run,fit
from sample import fixed,wait_ready
from server import server

def refinement_scale(p):
    fixed(p)
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        size=p.evaluate("""async()=>{
          const db=await new Promise(ok=>{const r=indexedDB.open('lifecost-local');r.onsuccess=()=>ok(r.result)})
          let size
          await new Promise((ok,fail)=>{
            const tx=db.transaction('state','readwrite'),s=tx.objectStore('state'),q=s.get('current')
            tx.oncomplete=ok;tx.onabort=fail
            q.onsuccess=()=>{
              const row=q.result,data=JSON.parse(row.raw).data,stamp='2027-01-01T00:00:00.000Z'
              const usage=Array.from({length:3653},(_,i)=>['useDays',new Date(Date.UTC(2017,0,1+i)).toISOString().slice(0,10),1])
              data.items=Array.from({length:42},(_,i)=>({id:'i'+i,name:'Bike '+i,icon:'items',archived:false,categoryId:'other',notes:'',created:stamp,updated:stamp,currency:'CNY',purchaseMinor:'2000',acquired:'2017-01-01',firstUse:null,end:null,status:'owned',recoveryMinor:null,targetMinor:null,expectedDays:null,...i<20?{mode:'useDays',usage}:{}}))
              row.raw=JSON.stringify({app:'LifeCost',version:7,scaleVersion:1,data})
              size=row.raw.length
              s.put(row,'current')
            }
          })
          db.close();return size
        }""")
        def click(label,scope='main'):
            p.locator(scope).get_by_text(label,exact=True).first.click()
        def state():
            return p.evaluate("""async()=>{
              const db=await new Promise(ok=>{const r=indexedDB.open('lifecost-local');r.onsuccess=()=>ok(r.result)})
              const row=await new Promise(ok=>{const r=db.transaction('state').objectStore('state').get('current');r.onsuccess=()=>ok(r.result)})
              db.close()
              const items=JSON.parse(row.raw).data.items
              return [row.revision,items.filter(x=>x.archived).length,items.reduce((s,x)=>s+(x.usage?.length||0),0)]
            }""")
        p.goto(origin.url+'#items')
        t=time.monotonic()
        p.reload()
        p.locator('article').first.wait_for()
        loaded=time.monotonic()
        click('Details','article')
        p.locator('#item-detail').wait_for()
        opened=time.monotonic()
        assert p.locator('#item-detail').get_by_text('Undo Record',exact=True).count()==20
        fit(p)
        p.keyboard.press('Escape')
        click('Select Records')
        click('Select Loaded Records')
        click('Show More')
        assert p.locator('article input:checked').count()==40
        p.locator('article label').last.click()
        assert p.locator('article input:checked').count()==41
        click('Search and Filters')
        p.locator('main input[type=search]').fill('Bike 1')
        assert p.locator('article input:checked').count()==0
        p.locator('main input[type=search]').fill('')
        click('Show More')
        click('Select Loaded Records')
        click('Review Selection')
        original=state()
        assert original==[0,0,73060]
        for fail in ("throw new DOMException('quota','QuotaExceededError')","this.transaction.abort()"):
            p.evaluate("window.writeOld=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){"+fail+"};void 0")
            click('Archive','#bulk')
            p.wait_for_selector('#bulk [role=alert]:not(:empty)')
            p.wait_for_function("document.getElementById('bulk').getAttribute('aria-busy')==='false'")
            assert state()==original
            p.evaluate("IDBObjectStore.prototype.put=window.writeOld;void 0")
        p.evaluate("""async()=>{
          const db=await new Promise(ok=>{const r=indexedDB.open('lifecost-local');r.onsuccess=()=>ok(r.result)})
          await new Promise(ok=>{
            const tx=db.transaction('state','readwrite'),s=tx.objectStore('state'),q=s.get('current')
            q.onsuccess=()=>s.put({...q.result,revision:1},'current');tx.oncomplete=ok
          });db.close()
        }""")
        click('Archive','#bulk')
        p.wait_for_function("document.getElementById('bulk').getAttribute('aria-busy')==='false'")
        assert state()==[1,0,73060]
        p.reload()
        click('Select Records')
        click('Show More')
        click('Select Loaded Records')
        click('Review Selection')
        t2=time.monotonic()
        click('Archive','#bulk')
        p.locator('#bulk').wait_for(state='detached')
        print('73060 rows, bytes, reload/detail/archive42 ms',size,round(1000*(loaded-t)),round(1000*(opened-loaded)),round(1000*(time.monotonic()-t2)),flush=True)
        assert state()==[2,42,73060]
        p.reload()
        click('Search and Filters')
        from browser import choose
        choose(p,p.get_by_test_id('status'),'archived')
        click('Select Records')
        click('Show More')
        click('Select Loaded Records')
        click('Review Selection')
        click('Unarchive','#bulk')
        p.locator('#bulk').wait_for(state='detached')
        assert state()==[3,0,73060]
if __name__=='__main__':run([refinement_scale])
