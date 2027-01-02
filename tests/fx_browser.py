"""Isolated origin fixtures. No provider requests leave the browser."""
from browser import choose,fit,run,DEV
from server import server
from sample import fixed,wait_ready,save


URL='https://api.frankfurter.dev/v2/rates?base=USD'
def records(p):
    return p.evaluate("""async()=>new Promise(resolve=>{
      const db=indexedDB.open('lifecost-local')
      db.onsuccess=()=>{
        const q=db.result.transaction('state').objectStore('state').get('current')
        q.onsuccess=()=>{resolve(JSON.parse(q.result.raw).data);db.result.close()}
      }
    })""")

def fx_ui(p):
    # Intercept at the page boundary. SW-controlled fetches may bypass route().
    p.add_init_script("""const nativeFetch=window.fetch.bind(window)
      window.fxRequests=[]
      window.fetch=async (url,opt)=>{
        if(!String(url).startsWith('https://'))return nativeFetch(url,opt)
        window.fxRequests.push([url,opt.method,opt.body,opt.referrerPolicy,opt.credentials])
        return new Response(JSON.stringify([{base:'USD',quote:'CNY',rate:7,date:'2026-12-30'},
                            {base:'USD',quote:'USDT',rate:1.05,date:'2026-12-20'}]))
      }""")
    def requests():return p.evaluate('window.fxRequests')
    fixed(p)
    p.set_viewport_size(dict(width=320,height=720))
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        base=p.get_by_test_id('base')
        initial=base.bounding_box()
        assert initial['height']==40 and initial['y']==p.get_by_test_id('settings').bounding_box()['y']
        assert initial['y']<=p.locator('header img').bounding_box()['y']<initial['y']+40
        def business():
            p.get_by_test_id('settings').click()
            p.get_by_text('Preferences',exact=True).click()
            fit(p)
        def manage(codes):
            p.get_by_text('Manage Currencies',exact=True).click()
            modal=p.locator('#currencies')
            assert modal.locator('input[type=checkbox]').count()==167
            assert modal.locator('input[type=checkbox]:disabled').count()>=1
            for code in codes:
                modal.locator('input[type=search]').fill(code)
                modal.locator('label').filter(has_text=code).first.click()
            modal.locator('input[type=search]').fill('比特币')
            assert 'BTC' in modal.inner_text()
            modal.locator('.primary').click()
            modal.wait_for(state='detached')
        business()
        manage(['USDT','USDC','ETH'])
        p.keyboard.press('Escape')
        p.get_by_test_id('add').click()
        p.get_by_test_id('name').fill('Local Fixture')
        choose(p,p.locator('.money-row button'),'USDT')
        p.locator('#expense .money').first.fill('1.05')
        save(p)
        original=records(p)['expenses']
        val=p.get_by_test_id('valuation')
        assert 'Rate Unavailable' in val.inner_text()
        assert requests()==[]
        business()
        p.locator('#settings').get_by_text('Refresh Rates').click()
        p.locator('#settings summary').filter(has_text='USD').click()
        p.locator('#settings').get_by_text('2026-12-20',exact=False).first.wait_for()
        p.keyboard.press('Escape')
        val.get_by_text('≈ CNY 7.00').wait_for()
        assert 'Very old rates' in val.inner_text() and '2026-12-20' not in val.inner_text()
        def clean(node):
            assert all(s not in node.inner_text() for s in ['Frankfurter','2026-12-20','2026-12-30','Last Fetch','Manual Rates','Refresh Rates'])
        clean(p.locator('main'))
        p.get_by_test_id('edit').click()
        clean(p.locator('#expense'))
        assert 'Very old rates' in p.locator('#expense').inner_text()
        p.keyboard.press('Escape')
        p.get_by_text('Details',exact=True).first.click()
        clean(p.locator('#expense-detail'))
        p.keyboard.press('Escape')
        for route in ['Overview','Insights','Items','Recurring']:
            p.get_by_role('link',name=route,exact=True).click()
            p.get_by_role('heading',name=route,exact=True,level=1).wait_for()
            clean(p.locator('main'))
        assert requests()==[[URL,'GET',None,'no-referrer','omit']],requests
        base.focus()
        p.keyboard.press('End')
        p.keyboard.press('Enter')
        val.get_by_text('Rate Unavailable',exact=False).first.wait_for()
        assert base.evaluate("e=>e===document.activeElement")
        for code in ['USDT','USDC','CNY']:
            choose(p,base,code)
            p.wait_for_function("v=>document.querySelector('[data-testid=base]').value===v",arg=code)
            fit(p)
            assert base.bounding_box()==initial
        val.get_by_text('≈ CNY 7.00').wait_for()
        assert records(p)['expenses']==original and records(p)['fx']['entry']=='CNY'
        business()
        p.get_by_text('Add Rate',exact=True).click()
        d=p.locator('#manual-rate')
        choose(p,d.locator('.pure-select').first,'USDT')
        d.locator('input[inputmode=decimal]').fill('8')
        assert d.locator('.date-row input').is_editable()==False
        d.locator('.date-row input').click()
        p.locator('#picker').wait_for()
        p.keyboard.press('Escape')
        d.locator('.primary').click()
        d.wait_for(state='detached')
        p.locator('#settings').get_by_text('Converted',exact=True).click()
        p.locator('main details').filter(has=p.get_by_text('Original',exact=True)).wait_for(state='attached')
        manage(['USDT'])
        p.keyboard.press('Escape')
        val.get_by_text('≈ CNY 8.40').wait_for()
        clean(p.locator('main'))
        assert 'Very old rates' not in val.inner_text()
        assert records(p)['expenses']==original
        p.get_by_test_id('edit').click()
        assert p.locator('#expense .money').first.input_value()=='1.05'
        p.keyboard.press('Escape')
        p.get_by_test_id('add').click()
        p.locator('.money-row button').click()
        assert not p.locator('[role=option][data-value=USDT]').count()
        p.keyboard.press('Escape')
        p.keyboard.press('Escape')
        business()
        p.locator('#settings').get_by_text('Original',exact=True).click()
        val.wait_for(state='detached')
        p.keyboard.press('Escape')
        choose(p,base,'USDC')
        p.get_by_test_id('settings').click()
        p.get_by_text('简体中文').click()
        p.get_by_text('深色').click()
        p.keyboard.press('Escape')
        fit(p)
        assert requests()==[[URL,'GET',None,'no-referrer','omit']]
        origin.down=True
        if p.context.browser.browser_type.name=='chromium':p.context.set_offline(True)
        p.reload()
        p.get_by_test_id('edit').wait_for()
        assert base.inner_text()=='USDC' and 'USDT 1.05' in p.locator('article').inner_text()
        assert records(p)['fx']['manual'][0]['rate']=='8'
        assert records(p)['expenses']==original
        fit(p)

def fx_tabs(p):
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        q=p.context.new_page()
        q.goto(origin.url)
        q.get_by_test_id('add').click()
        q.get_by_test_id('name').fill('Unchanged Draft')
        q.locator('#expense .money').first.fill('15.00')
        choose(p,p.get_by_test_id('base'),'USD')
        q.wait_for_function("document.querySelector('[data-testid=base]').value==='USD'",timeout=5000)
        assert q.get_by_test_id('name').input_value()=='Unchanged Draft'
        save(q)
        data=records(q)
        assert data['fx']['base']=='USD' and data['fx']['entry']=='CNY'
        assert data['expenses'][0]['currency']=='CNY' and data['expenses'][0]['amountMinor']=='1500'
        q.close()

def fx_cache(p):
    p.goto(DEV+'gallery.html')
    p.evaluate("""async()=>{
        const {active}=await import('./src/domain/catalog.ts')
        const {currencyName}=await import('./src/i18n/currency.ts')
        for(const locale of ['en','zh-CN'])for(const code of Object.keys(active)){
          const name=currencyName(code,locale)
          if(!name||(name===code&&code!=='XRP'))throw Error('name '+locale+code)
        }
        const {exchange}=await import('./src/data/fx-cache.ts')
        const day=86400000
        let now=Date.UTC(2027,0,1),hits=0,kind='good'
        Date.now=()=>now
        const assert=(v,s)=>{if(!v)throw Error(s)}
        const realTimeout=window.setTimeout
        window.setTimeout=(f,n,...args)=>realTimeout(f,n===10000?100:n,...args)
        window.fetch=async(url,{signal})=>{
          hits++
          if(kind==='timeout')return new Promise((_,no)=>signal.addEventListener('abort',no))
          if(kind==='bad')return new Response('[')
          if(kind==='quota')IDBObjectStore.prototype.put=function(){throw new DOMException('Quota','QuotaExceededError')}
          return new Response(JSON.stringify([{base:'USD',quote:'CNY',rate:hits,date:new Date(now).toISOString().slice(0,10)}]))
        }
        const a=exchange(()=>{}), b=exchange(()=>{})
        await Promise.all([a.load(),b.load()])
        await Promise.all([a.refresh(),b.refresh()])
        assert(hits===1,'simultaneous')
        await a.load()
        assert(a.cache.quotes.CNY.rate==='1','quote')
        await a.refresh();assert(hits===1,'throttle')
        now+=day
        window.dispatchEvent(new Event('online'))
        await new Promise(r=>realTimeout(r,80))
        assert(hits===1,'disabled')
        a.enable(true);b.enable(true)
        for(let i=0;i<40&&hits===1;i++)await new Promise(r=>realTimeout(r,25))
        assert(hits===2,'automatic dedup')
        await new Promise(r=>realTimeout(r,120))
        a.enable(false);b.enable(false)
        const put=IDBObjectStore.prototype.put
        for(kind of ['bad','timeout','quota']){
          now+=day;await a.refresh()
          IDBObjectStore.prototype.put=put
          await a.load()
          assert(a.cache.quotes.CNY.rate==='2','retained '+kind)
        }
        kind='good'
        for(let i=0;i<31;i++){now+=day;await a.refresh()}
        const keys=await new Promise(resolve=>{
          const db=indexedDB.open('lifecost-fx')
          db.onsuccess=()=>{
            const q=db.result.transaction('rates').objectStore('rates').getAllKeys()
            q.onsuccess=()=>resolve(q.result)
          }
        })
        assert(keys.length===31&&keys.includes('latest'),'history')
    }""")
def fx_footer(p):
    fixed(p)
    p.add_init_script("""const native=window.fetch.bind(window),timer=window.setTimeout
      window.hits=0
      window.kind="hold"
      window.setTimeout=(fn,n,...args)=>timer(fn,n===10000&&kind==='timeout'?150:n,...args)
      window.fetch=async(url,opt)=>{
        if(!String(url).startsWith('https://'))return native(url,opt)
        hits++
        if(kind==='timeout')return new Promise((_,reject)=>opt.signal.addEventListener('abort',reject))
        if(kind==='bad')return new Response('[]',{status:503})
        if(kind==='hold')await new Promise(r=>window.sendBatch=r)
        return new Response(JSON.stringify([{base:'USD',quote:'CNY',rate:7,date:'2026-12-30'},
           {base:'USD',quote:'EUR',rate:0.95,date:kind==='retry'?'2026-12-30':'2026-12-25'}]))
      }""")
    with server() as origin:
        p.set_viewport_size(dict(width=320,height=720))
        p.goto(origin.url+'#recurring')
        wait_ready(p)
        action=p.locator('.rate-link')
        status=p.locator('.footer-rates [role=status]')
        def until(state):
            p.wait_for_selector('.footer-rates [data-state="'+state+'"]',state='attached')
        assert action.inner_text()=='No rates fetched'
        before=records(p)
        action.press('Enter')
        until('refreshing')
        assert action.is_disabled() and 'Fetching' in status.inner_text()
        action.evaluate('e=>e.click()')
        p.get_by_test_id('add').click()
        p.get_by_test_id('name').fill('Keep Draft')
        p.locator('#expense .money').first.fill('123.45')
        p.evaluate('window.sendBatch()')
        until('fxSaved')
        assert p.get_by_test_id('name').input_value()=='Keep Draft'
        assert p.locator('#expense .money').first.input_value()=='123.45'
        p.keyboard.press('Escape')
        p.locator('#confirmation .danger').click()
        assert action.inner_text()=='2026-12-25 – 2026-12-30'
        action.click()
        until('throttled')
        assert p.evaluate('hits')==1
        for i,kind in enumerate(['bad','timeout','retry'],1):
            p.evaluate("""([kind,offset])=>{
              window.kind=kind
              Date.now=()=>Date.UTC(2027,0,1,12)+offset*61000
            }""",[kind,i])
            action.click()
            p.wait_for_function('n=>window.hits===n',arg=i+1)
            until('fxSaved' if kind=='retry' else 'fxFailed')
            assert p.evaluate('hits')==i+1
            if kind!='retry':
                assert 'failed' in status.inner_text() and action.inner_text()=='2026-12-25 – 2026-12-30'
                p.get_by_test_id('settings').click()
                p.get_by_text('Preferences',exact=True).click()
                assert status.text_content() in p.locator('#settings').inner_text()
                p.keyboard.press('Escape')
        assert action.inner_text()=='2026-12-30'
        p.evaluate("Object.defineProperty(navigator,'onLine',{get:()=>false})")
        action.click()
        until('disconnected')
        assert 'Offline' in status.inner_text() and action.inner_text()=='2026-12-30'
        assert records(p)==before and p.url.endswith('#recurring') and p.evaluate('hits')==4
        fit(p)
if __name__=='__main__':run([fx_ui,fx_cache,fx_tabs,fx_footer])
