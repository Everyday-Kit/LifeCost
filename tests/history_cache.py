from browser import run,DEV
def history_cache(p):
    p.goto(DEV+'gallery.html')
    result=p.evaluate("""async()=>{
      const {historicalCache}=await import('./src/data/history.ts')
      const {move}=await import('./src/domain/dates.ts')
      const a=historicalCache(()=>{}),b=historicalCache(()=>{})
      let calls=0,bad=false,block=false,now=Date.now()
      Date.now=()=>now
      const endpoint='https://api.frankfurter.dev/v2/rates?base=USD&date='
      const original=window.fetch
      window.fetch=async (url,options)=>{
        if(!String(url).startsWith('https:'))return original(url,options)
        if(!url.startsWith(endpoint)||url.length!==endpoint.length+10)throw Error('scope')
        calls++
        if(block)return new Promise((_,fail)=>options.signal.addEventListener('abort',()=>fail(Error('cancelled'))))
        return new Response(JSON.stringify([{base:"USD",quote:"CNY",rate:7,date:bad?'2021-02-01':url.slice(-10)}]))
      }
      const c=new AbortController(),get=(date,store=a)=>store.request(date,c.signal)
      await Promise.all([get('2021-01-01'),get('2021-01-01',b)])
      if(calls!==1)throw Error('duplicate')
      for(let i=1;i<=30;i++){
        now+=61000
        await get(move('2021-01-01',i))
      }
      await b.load()
      if(b.batches.length!==30||b.quotes('2021-01-01').CNY||!b.quotes('2021-01-31').CNY)throw Error('retention')
      const before=JSON.stringify(b.batches)
      now+=61000;bad=true
      const rejected=async promise=>{try{await promise}catch{return}throw Error('accepted')}
      await rejected(get('2020-12-30'))
      now+=61000;block=true
      const pending=get('2020-12-29')
      for(let i=0;i<100&&calls<33;i++)await new Promise(r=>setTimeout(r,10))
      c.abort()
      await rejected(pending)
      await b.load()
      return [calls,JSON.stringify(b.batches)===before]
    }""")
    assert result==[33,True],result
if __name__=='__main__':run([history_cache])
