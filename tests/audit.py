from browser import choose
from browser import run,fit,APP,WIDTHS
from sample import fixed
from statistics import median
from urllib.parse import urlparse
def accessibility(p):
    fixed(p)
    p.emulate_media(color_scheme='dark',reduced_motion='reduce')
    p.goto(APP)
    p.get_by_test_id('add').wait_for()
    assert p.locator('html').get_attribute('data-theme')=='dark'
    p.emulate_media(color_scheme='light',reduced_motion='reduce')
    p.wait_for_selector('html[data-theme=light]')
    p.get_by_test_id('add').click()
    assert p.locator('#expense').evaluate("e=>document.activeElement===e||document.activeElement===e.querySelector('.dialog-body')")
    assert p.evaluate("getComputedStyle(document.querySelector('#expense button')).transitionDuration==='0s'")
    p.keyboard.press('Shift+Tab')
    assert p.evaluate("document.activeElement.type==='submit'")
    assert p.locator(':focus').evaluate("""e=>{
        const s=getComputedStyle(e)
        return s.outlineWidth==='2px' && s.outlineOffset==='-2px' && s.outlineColor===s.color
    }""")
    p.keyboard.press('Tab')
    assert p.locator('#expense header button').evaluate('e=>e===document.activeElement')
    assert p.locator(':focus').evaluate("e=>getComputedStyle(e).outlineOffset==='-2px'")
    for w in WIDTHS:
        p.set_viewport_size(dict(width=w,height=520))
        fit(p)
        assert p.evaluate("""()=>[...document.querySelectorAll('dialog input,dialog button')].every(e=>e.labels?.length||e.getAttribute('aria-label')||e.innerText)""")
        assert p.evaluate("""()=>[...document.querySelectorAll('dialog button')].filter(e=>e.getClientRects().length).every(e=>e.offsetWidth>=24&&e.offsetHeight>=24)""")
    p.set_viewport_size(dict(width=320,height=520))
    p.get_by_test_id('name').fill('租金'*60)
    p.locator('#expense .money').first.fill('9999999999999999999999.99')
    fit(p)
    p.locator('#expense .date-row button').first.click()
    assert p.evaluate("document.querySelector('#expense').inert")
    p.locator('#picker [role=combobox]').last.click()
    p.keyboard.type('2028')
    p.keyboard.press('Enter')
    choose(p,p.locator('#picker [role=combobox]').first,'2')
    p.locator('[data-day="2028-02-29"]').click()
    p.locator('#picker .primary').last.click()
    assert p.locator('#expense .date-row input').first.input_value()=='2028-02-29'
    p.locator('#expense button[type=submit]').click()
    p.locator('article').wait_for()
    fit(p)
    assert p.locator('.metric').inner_text()=='CNY 9,999,999,999,999,999,999,999.99'
    p.get_by_test_id('add').click()
    p.get_by_test_id('name').fill('Second currency')
    choose(p,p.locator('.money-row button'),'JPY')
    p.locator('#expense .money').first.fill('3000')
    p.locator('#expense button[type=submit]').click()
    p.wait_for_selector('article:nth-of-type(2)')
    assert 'Partial Estimate' in p.get_by_test_id('valuation').inner_text() and 'JPY' in p.get_by_test_id('valuation').inner_text()
    assert p.locator('.metric').all_inner_texts()==['≈ CNY 9,999,999,999,999,999,999,999.99','CNY 9,999,999,999,999,999,999,999.99','JPY 3,000']
    fit(p)
def performance(p):
    samples=[]
    for _ in range(5):
        ctx=p.context.browser.new_context(viewport=dict(width=390,height=844),locale='en-US')
        page=ctx.new_page()
        external=[]
        page.on('request',lambda r:external.append(r.url) if urlparse(r.url).netloc!='127.0.0.1:4173' else None)
        page.add_init_script("""new MutationObserver((_,o)=>{if(document.querySelector('[data-testid=add]')){window.usable=performance.now();o.disconnect()}}).observe(document,{childList:true,subtree:true})""")
        page.goto(APP)
        page.get_by_test_id('add').wait_for()
        samples.append(page.evaluate("""async()=>{
          const tick=()=>new Promise(requestAnimationFrame)
          await tick()
          const begin=performance.now()
          document.querySelector('[data-testid=add]').click()
          const sync=performance.now()-begin
          await tick()
          if(!document.getElementById('expense').open)throw Error('dialog')
          return [window.usable,sync,performance.now()-begin]
        }"""))
        assert not external,external
        ctx.close()
    print('Timings (ms)',samples,'medians',[median(x) for x in zip(*samples)],flush=True)
def denied(p):
    p.add_init_script("Object.defineProperty(window,'indexedDB',{get(){throw new DOMException('denied','SecurityError')}})")
    p.goto(APP)
    p.get_by_text('Storage unavailable.',exact=False).wait_for()
    assert not p.get_by_test_id('add').count()
if __name__=='__main__':run([accessibility,denied,performance])
