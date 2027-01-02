from browser import DEV,run
def storage(p):
    p.goto(DEV+'gallery.html')
    p.evaluate("""async()=>{
      const {empty,draft}=await import('./src/domain/model.ts')
      const {correct}=await import('./src/domain/schedule.ts')
      const day=()=> '2027-01-01'
      const data=empty()
      const record={...draft('fiction',day(),'2027-01-01T00:00:00.000Z'),name:'Test',amountMinor:'100'}
      const a=correct(record,0,{scope:'offset',days:1}).expense
      const b=correct(a,2,{scope:'future',anchor:'2027-03-03',rule:'anchor'}).expense
      data.expenses.push(correct(b,0,{scope:'single',date:'2027-01-05'}).expense)
      await new Promise((resolve,reject)=>{
        const q=indexedDB.open('lifecost-local',1)
        q.onupgradeneeded=()=>q.result.createObjectStore('state').put(JSON.stringify({app:'LifeCost',version:1,data:{categories:data.categories,expenses:data.expenses,items:data.items}}),'current')
        q.onsuccess=()=>{q.result.close();resolve()}
        q.onerror=reject
      })
      const {connect,reassign}=await import('./src/data/store.ts')
      const open=()=>connect(day,()=>{},()=>{})
      const repo=await open()
      const snapshot=await repo.read()
      if(JSON.stringify(snapshot.data)!==JSON.stringify(data))throw Error('migration')
      const reject=async fn=>{try{await fn()}catch{return}throw Error('should fail')}
      const edited=reassign(data,'home')
      const put=IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put=function(...args){const r=put.apply(this,args);this.transaction.abort();return r}
      await reject(()=>repo.write(0,edited))
      IDBObjectStore.prototype.put=put
      await reject(()=>repo.write(0,{...data,categories:[]}))
      if((await repo.read()).revision!==0)throw Error('rollback')
      await repo.write(0,edited)
      await reject(()=>repo.write(0,data))
      repo.close()
      const again=await open()
      if(JSON.stringify((await again.read()).data)!==JSON.stringify(edited))throw Error('reopen')
      again.close()
    }""")
if __name__=='__main__':run([storage])
