from browser import DEV,run
def storage(p):
    p.goto(DEV+'gallery.html')
    p.evaluate("""async()=>{
      const {empty,draft}=await import('./src/domain/model.ts')
      const {correct}=await import('./src/domain/schedule.ts')
      const day=()=> '2027-01-01'
      const data=empty()
      const record={...draft('fiction',day(),'2027-01-01T00:00:00.000Z'),name:'Test',amountMinor:'100',type:'contract',categoryId:'utilities',depositMinor:'123'}
      const a=correct(record,0,{scope:'offset',days:1}).expense
      const b=correct(a,2,{scope:'future',anchor:'2027-03-03',rule:'anchor'}).expense
      data.expenses.push(correct(b,0,{scope:'single',date:'2027-01-05'}).expense)
      const legacy=JSON.stringify({app:'LifeCost',version:1,data:{categories:data.categories,expenses:data.expenses.map(x=>({...x,type:'rent'})),items:data.items}})
      await new Promise((resolve,reject)=>{
        const q=indexedDB.open('lifecost-local',1)
        q.onupgradeneeded=()=>q.result.createObjectStore('state').put(legacy,'current')
        q.onsuccess=()=>{q.result.close();resolve()}
        q.onerror=reject
      })
      const {connect,reassign}=await import('./src/data/store.ts')
      const open=()=>connect(day,()=>{},()=>{})
      const repo=await open()
      const snapshot=await repo.read()
      if(JSON.stringify(snapshot.data)!==JSON.stringify(data))throw Error('migration')
      const reject=async fn=>{try{await fn()}catch{return}throw Error('should fail')}
      const edited=reassign(data,'housing')
      const put=IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put=function(...args){const r=put.apply(this,args);this.transaction.abort();return r}
      await reject(()=>repo.write(0,edited))
      IDBObjectStore.prototype.put=put
      await reject(()=>repo.write(0,{...data,categories:[]}))
      if((await repo.read()).revision!==0)throw Error('rollback')
      const prior=await new Promise(resolve=>{
        const q=indexedDB.open('lifecost-local')
        q.onsuccess=()=>{
          const get=q.result.transaction('state').objectStore('state').get('current')
          get.onsuccess=()=>{resolve(get.result);q.result.close()}
        }
      })
      if(prior.raw!==legacy||prior.revision!==0)throw Error('changed original on failed save')
      await repo.write(0,edited)
      await reject(()=>repo.write(0,data))
      repo.close()
      const again=await open()
      if(JSON.stringify((await again.read()).data)!==JSON.stringify(edited))throw Error('reopen')
      again.close()
      // A later application may already own the database. Never downgrade,
      // discard an unfamiliar envelope, or perform an implicit reset.
      const future=await new Promise((resolve,reject)=>{
        const q=indexedDB.open('lifecost-local',3)
        q.onsuccess=()=>resolve(q.result)
        q.onerror=reject
      })
      future.close()
      await reject(open)
      const read=await new Promise((resolve,reject)=>{
        const q=indexedDB.open('lifecost-local')
        q.onsuccess=()=>resolve(q.result)
        q.onerror=reject
      })
      const row=await new Promise(resolve=>{
        const q=read.transaction('state').objectStore('state').get('current')
        q.onsuccess=()=>resolve(q.result)
      })
      if(read.version!==3||JSON.parse(row.raw).version!==5||row.revision!==1||JSON.stringify(JSON.parse(row.raw).data)!==JSON.stringify(edited))throw Error('future schema')
      read.close()
    }""")
if __name__=='__main__':run([storage])
