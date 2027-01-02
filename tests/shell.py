from server import server
from browser import WIDTHS,fit,run
def shell(p):
    with server() as origin:exercise(p,origin,origin.url)
def exercise(p,origin,APP):
    p.set_viewport_size(dict(width=390,height=844))
    p.goto(APP+'#items')
    assert 'user-scalable=no' in p.locator('meta[name=viewport]').get_attribute('content')
    p.get_by_role('heading',name='Items').wait_for()
    # Short pages fill the viewport, with the footer clear of the mobile dock.
    for w in WIDTHS:
        p.set_viewport_size(dict(width=w,height=844))
        assert p.locator('.page-footer').evaluate("e=>Math.abs(e.getBoundingClientRect().bottom-innerHeight)<=1")
        toggle=p.get_by_test_id('language-toggle')
        base=p.get_by_test_id('base')
        gear=p.get_by_test_id('settings')
        def geometry():return [x.bounding_box() for x in (base,toggle,gear)]
        initial=geometry()
        assert initial[0]['x']<initial[1]['x']<initial[2]['x']
        assert initial[1]['width']==initial[1]['height']==40
        assert all(x['y']==initial[0]['y'] for x in initial)
        assert abs(p.locator('header img').bounding_box()['y']-initial[0]['y'])<6
        for key,before,after in [('Enter','中','EN'),('Space','EN','中')]:
            assert toggle.inner_text()==before
            toggle.press(key)
            assert toggle.inner_text()==after and geometry()==initial
            assert toggle.evaluate("e=>e===document.activeElement && !e.hasAttribute('aria-pressed')")
            fit(p)
    p.set_viewport_size(dict(width=390,height=844))
    language=p.get_by_test_id('language-toggle')
    gear=p.get_by_test_id('settings')
    assert language.bounding_box()['x']<gear.bounding_box()['x']
    assert language.get_attribute('aria-label')=='Switch to Chinese'
    language.click()
    p.get_by_role('heading',name='物品').wait_for()
    assert language.get_attribute('aria-label')=='切换为英文'
    language.click()
    p.get_by_role('heading',name='Items').wait_for()
    p.get_by_test_id('settings').click()
    d=p.locator('#settings')
    assert d.evaluate("e=>document.activeElement===e||document.activeElement===e.querySelector('.dialog-body')")
    assert d.evaluate("""e=>[...e.querySelectorAll('.segments,.dialog-body button')].every(c=>c.getBoundingClientRect().height===34)""")
    assert d.locator('.segments').nth(2).evaluate("""e=>{
        const [a,b,c]=[...e.querySelectorAll('span')].map(x=>getComputedStyle(x))
        return a.borderTopLeftRadius==='7px' && a.borderTopRightRadius==='0px'
          && b.borderRadius==='0px' && c.borderTopLeftRadius==='0px' && c.borderTopRightRadius==='7px'
    }""")
    assert d.locator('.segments').nth(2).evaluate("""e=>{
        const labels=[...e.querySelectorAll('label')]
        const divider=getComputedStyle(labels[2],'::before')
        return getComputedStyle(labels[0],'::before').content==='none'
          && divider.width==='1px' && divider.backgroundColor===getComputedStyle(e).borderTopColor
    }""")
    assert d.evaluate("""e=>[...e.querySelectorAll('legend,label,button,.control-label')].every(c=>(getComputedStyle(c).userSelect||getComputedStyle(c).webkitUserSelect)==='none')""")
    assert d.get_by_text('Version',exact=True).count()==1
    assert d.locator('.version-row').evaluate("e=>e.firstElementChild.textContent==='Version'")
    p.locator('#settings').get_by_role('status',name='Offline Ready',exact=True).wait_for(timeout=12000)
    assert p.evaluate("navigator.serviceWorker.controller.scriptURL") ==APP+'sw.js'
    assert d.locator('.dialog-body').evaluate("e=>getComputedStyle(e).padding==='14px'")
    assert d.locator('.panel').get_by_text('Categories 28 · Recurring 0 · Items 0',exact=True).count()==1
    assert 'KB' in d.locator('.panel').inner_text()
    assert d.locator('.segments input:checked + span').first.evaluate("e=>getComputedStyle(e).boxShadow!=='none'")
    assert d.locator('.version-row').evaluate("e=>new Set([...e.children].map(c=>Math.round(c.getBoundingClientRect().top+c.getBoundingClientRect().height/2))).size<=2")
    p.get_by_role('button',name='Check Updates',exact=True).click()
    d.get_by_role('status',name='Offline Ready',exact=True).wait_for(timeout=12000)
    p.locator('#settings').get_by_text('简体中文').click()
    assert d.get_by_text('版本',exact=True).count()==1
    assert d.locator('.version-row').evaluate("e=>e.firstElementChild.textContent==='版本'")
    assert d.locator('.version-row').evaluate("e=>Math.max(...[...e.children].map(c=>c.getBoundingClientRect().top))-Math.min(...[...e.children].map(c=>c.getBoundingClientRect().top))<18")
    assert d.get_by_text('本地备份',exact=True).evaluate("e=>e.getBoundingClientRect().top>=e.parentElement.getBoundingClientRect().top && e.parentElement.getBoundingClientRect().height===34")
    p.locator('#settings').get_by_text('深色').click()
    p.keyboard.press('Escape')
    p.wait_for_selector('dialog',state='detached')
    origin.down=True
    if p.context.browser.browser_type.name=="chromium":p.context.set_offline(True)
    p.reload()
    p.get_by_role('heading',name='物品').wait_for()
    assert p.locator('html').get_attribute('data-theme')=='dark'
    for w in WIDTHS:
        p.set_viewport_size(dict(width=w,height=720))
        fit(p)
    p.get_by_role('link',name='周期支出').click()
    p.get_by_role('heading',name='周期支出',level=1,exact=True).wait_for()
    assert p.locator('main').evaluate("e=>e===document.activeElement && getComputedStyle(e).outlineStyle==='none'")
    p.get_by_test_id('settings').click()
    p.get_by_text('可离线使用',exact=True).wait_for()
    fit(p)
if __name__=='__main__':run([shell])
