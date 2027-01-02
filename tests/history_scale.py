"""Disposable production contexts, including complete snapshot writes and cold reload."""
from browser import run,fit
from sample import fixed,wait_ready
from server import server
from fx_browser import records
import time

def history_scale(p):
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
              const planned={amountMinor:'100',unit:'day',count:1,currency:'CNY'}
              const payments=Array.from({length:3653},(_,index)=>{
                const date=new Date(Date.UTC(2017,0,1+index)).toISOString().slice(0,10)
                return {id:'daily:'+index,index,due:date,planned,tracked:false,actual:{date,currency:'CNY',minor:'100'},notes:'',state:'paid',created:stamp,updated:stamp}
              })
              data.expenses=[{...planned,id:'daily',name:'Daily',categoryId:'other',icon:'recurring',notes:'',archived:false,created:stamp,updated:stamp,type:'bill',anchor:'2017-01-01',rule:'anchor',billingDateOffsetDays:0,revisions:[],overrides:[],renewal:'automatic',status:'active',serviceStart:null,serviceEnd:null,contractStart:null,contractEnd:null,billingEnd:null,depositMinor:null,url:'',reminderDays:7,payments}]
              row.raw=JSON.stringify({app:'LifeCost',version:6,scaleVersion:1,data})
              size=row.raw.length
              s.put(row,'current')
            }
          });db.close();return size
        }""")
        t=time.monotonic()
        p.reload()
        p.get_by_test_id('edit').wait_for()
        loaded=time.monotonic()
        p.locator('article').get_by_text('Details',exact=True).click()
        d=p.locator('#expense-detail')
        d.get_by_text('CNY 3,653.00',exact=True).wait_for()
        opened=time.monotonic()
        assert d.get_by_text('Correct Record',exact=True).count()==20
        d.get_by_text('Show More',exact=True).last.click()
        assert d.get_by_text('Correct Record',exact=True).count()==32
        fit(p)
        t2=time.monotonic()
        d.get_by_text('Archive',exact=True).click()
        d.wait_for(state='detached')
        print('3653 rows, bytes, reload/detail/archive ms',size,round(1000*(loaded-t)),round(1000*(opened-loaded)),round(1000*(time.monotonic()-t2)),flush=True)
        assert len(records(p)['expenses'][0]['payments'])==3653

if __name__=='__main__':run([history_scale])
