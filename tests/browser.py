"""Run isolated contexts. No real profiles or network services."""
import os,sys,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
DEV='http://127.0.0.1:5173/LifeCost/'
APP='http://127.0.0.1:4173/LifeCost/'
WIDTHS=[320,360,390,430,768,1280]
def capture(p,name):
    if os.getenv('CAPTURE') and p.context.browser.browser_type.name=='chromium':
        p.screenshot(path='docs/review/'+name+'.png',animations='disabled')
def fit(p):
    broken=p.evaluate("""()=>[document.documentElement,...document.querySelectorAll('dialog,.dialog-body,.card,main,footer,header,.calendar,.segments')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.tagName,e.className,e.scrollWidth,e.clientWidth])""")
    assert not broken,broken
def choose(p,control,value):
    control.click()
    p.locator(f'[role=option][data-value="{value}"]').click()
    assert control.get_attribute('aria-expanded')=='false'
def gallery(p):
    for i,width in enumerate(WIDTHS):
        p.set_viewport_size(dict(width=width,height=760))
        p.goto(DEV+'gallery.html')
        p.get_by_test_id('nested').wait_for()
        p.locator('fieldset').first.locator('label').nth(i%2).click()
        p.locator('fieldset').nth(1).locator('label').nth(1+i%2).click()
        fit(p)
        if width==390:capture(p,'gallery')
        p.get_by_test_id('nested').click()
        d=p.locator('#example1')
        assert d.evaluate("e=>document.activeElement===e||document.activeElement===e.querySelector('.dialog-body')")
        geometry=d.evaluate("""el=>{
        const box=q=>el.querySelector(q).getBoundingClientRect()
        const left=el.getBoundingClientRect().left
        return ['header','header button','footer','footer button','input','.date-row button'].map(q=>box(q).height).concat([box('h2').left-left,box('.dialog-body>div').left-left,box('.dialog-body>div').top-box('header').bottom]).map(Math.round)}""")
        assert geometry==[45,28,51,34,34,34,14,14,14],geometry
        assert d.locator('.dialog-body button[role=combobox]').evaluate_all("es=>es.length>0 && es.every(e=>e.getBoundingClientRect().height===34)")
        if width==390:
            for control in [d.locator('input').first,d.locator('button[role=combobox]').first,d.locator('textarea').first]:
                control.focus()
                assert control.evaluate("""e=>{
                  const s=getComputedStyle(e)
                  // Selects use the TimeAtlas outer ring; ordinary text fields retain the inset ring.
                  const offset=e.matches('.pure-select')?'1px':'-2px'
                  const probe=document.createElement('span')
                  probe.style.color='var(--focus)'
                  e.parentElement.append(probe)
                  const expected=getComputedStyle(probe).color
                  probe.remove()
                  return s.outlineStyle==='solid' && s.outlineWidth==='2px'
                    && s.outlineOffset===offset && s.outlineColor===expected
                }""")
        fit(p)
        d.locator('.date-row button').click()
        assert p.locator('#picker').evaluate("e=>document.activeElement===e||document.activeElement===e.querySelector('.dialog-body')")
        if width==390:capture(p,'calendar')
        p.locator('[data-day="2027-01-01"]').focus()
        p.keyboard.press('ArrowRight')
        assert p.locator(':focus').get_attribute('aria-disabled')=='true'
        p.keyboard.press('PageDown')
        assert p.locator(':focus').get_attribute('data-day')=='2027-02-02'
        fit(p)
        p.keyboard.press('Escape')
        p.wait_for_selector('#picker',state='detached')
        assert d.locator('.date-row button').evaluate('e=>e===document.activeElement')
        if width==320:
            d.locator('.dialog-body').evaluate('e=>e.scrollTop=100')
            before=d.locator('.dialog-body').evaluate('e=>e.scrollTop')
            assert before>0
            d.get_by_test_id('child').click()
            p.locator('#example2').get_by_test_id('child').click()
            assert p.locator('dialog[inert]').count()==2
            fit(p)
            p.evaluate('history.back()')
            p.wait_for_selector('#example3',state='detached')
            p.mouse.click(2,2)
            p.wait_for_selector('#example2',state='detached')
            assert d.locator('.dialog-body').evaluate('e=>e.scrollTop')==before
            d.locator('input').first.fill('Draft')
            p.keyboard.press('Escape')
            p.locator('#confirmation footer button').first.click()
            assert d.locator('input').first.input_value()=='Draft'
            d.locator('footer .primary').click()
            d.locator('[role=alert]').filter(has_text='Unable').first.wait_for()
            p.keyboard.press('Escape')
            p.locator('#confirmation .danger').click()
        else:p.keyboard.press('Escape')
        p.wait_for_selector('dialog',state='detached')
        assert p.get_by_test_id('nested').evaluate('e=>e===document.activeElement')
    p.evaluate("document.body.style.zoom='1.5'")
    fit(p)
def run(suites):
    failed=[]
    with sync_playwright() as pw:
        for engine in ['chromium','webkit']:
            if os.getenv('ENGINE') and engine!=os.getenv('ENGINE'):continue
            args={}
            if engine=='chromium' and os.getenv('CHROME'):args['executable_path']=os.environ['CHROME']
            with getattr(pw,engine).launch(**args) as browser:
                for suite in suites:
                    ctx=browser.new_context(locale='en-US',reduced_motion='reduce')
                    page=ctx.new_page()
                    page.set_default_timeout(4000)
                    errors=[]
                    page.on('pageerror',lambda e:errors.append(str(e)))
                    try:
                        suite(page)
                        assert not errors,errors
                        print(engine,browser.version,suite.__name__,'PASS',flush=True)
                    except Exception:
                        print(engine,suite.__name__,errors,flush=True)
                        traceback.print_exc()
                        Path('artifacts').mkdir(exist_ok=True)
                        page.screenshot(path='artifacts/'+engine+'-'+suite.__name__+'.png')
                        failed.append((engine,suite.__name__))
                    finally:ctx.close()
    if failed:sys.exit(str(failed))
if __name__=='__main__':run([gallery])
