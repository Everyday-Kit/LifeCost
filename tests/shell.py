from server import server
from browser import WIDTHS,fit,run
def shell(p):
    with server() as origin:exercise(p,origin,origin.url)
def exercise(p,origin,APP):
    p.goto(APP+'#items')
    p.get_by_role('heading',name='Items').wait_for()
    p.locator('.bar button').click()
    d=p.locator('#settings')
    assert d.evaluate("e=>document.activeElement===e||document.activeElement===e.querySelector('.dialog-body')")
    assert d.evaluate("""e=>[...e.querySelectorAll('.segments,.dialog-body button')].every(c=>c.getBoundingClientRect().height===34)""")
    assert d.locator('.segments').nth(1).evaluate("""e=>{
        const [a,b,c]=[...e.querySelectorAll('span')].map(x=>getComputedStyle(x))
        return a.borderTopLeftRadius==='7px' && a.borderTopRightRadius==='0px'
          && b.borderRadius==='0px' && c.borderTopLeftRadius==='0px' && c.borderTopRightRadius==='7px'
    }""")
    p.locator('#settings').get_by_text('Offline Ready',exact=True).wait_for(timeout=12000)
    assert p.evaluate("navigator.serviceWorker.controller.scriptURL") ==APP+'sw.js'
    p.locator('#settings').get_by_text('简体中文').click()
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
    p.locator('.bar button').click()
    p.get_by_text('可离线使用',exact=True).wait_for()
    fit(p)
if __name__=='__main__':run([shell])
