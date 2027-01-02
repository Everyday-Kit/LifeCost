from browser import run,fit,WIDTHS
from server import server
from sample import wait_ready,fixed

def history_matrix(p):
    fixed(p)
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.get_by_test_id("settings").click()
        p.get_by_text("Add Examples",exact=True).click()
        p.locator("#confirmation .danger").click()
        p.wait_for_function("document.querySelector('#settings').getAttribute('aria-busy')==='false'")
        p.keyboard.press('Escape')
        def check(selector):
            p.locator(selector).first.wait_for()
            for theme in ('dark','light'):
                p.emulate_media(color_scheme=theme)
                p.wait_for_selector('html[data-theme='+theme+']')
                for w in WIDTHS:
                    p.set_viewport_size(dict(width=w,height=740))
                    p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                    fit(p)
        def close():
            p.keyboard.press('Escape')
        for zh in (False,True):
            p.evaluate("l=>localStorage.setItem('lc-language',l)",'zh-CN' if zh else 'en')
            p.goto(origin.url+'#recurring')
            p.reload()
            def click(en,cn):
                p.get_by_text(cn if zh else en,exact=True).first.click()
            click('Details','详情')
            check('#expense-detail')
            click('Record Payment or Skip','确认付款或跳过')
            check('#payment')
            close()
            click('Change Future Terms','变更本期及以后')
            check('#terms')
            close();close()
            p.goto(origin.url+'#items')
            click('Details','详情')
            click('Add Entry','添加明细')
            check('#item-entry')
            close()
            click('Cost Simulator','成本模拟')
            check('#simulator .chart')
            close();close()
            p.goto(origin.url+'#overview')
            click('Calendar','日历')
            check('#events')
            click('Export ICS','导出 ICS')
            check('#ics')
            close();close()
            p.goto(origin.url+'#insights')
            check('main .chart')
            p.locator('main').get_by_text('物品' if zh else 'Items',exact=True).click()
            check('main [data-testid=sort]')
        if p.context.browser.browser_type.name=='chromium':
            p.emulate_media(forced_colors='active')
            p.goto(origin.url+'#items')
            p.locator('article .square').first.click()
            p.locator('#item .date-row input').first.click()
            assert p.locator('.day[aria-disabled=true]').first.evaluate("e=>getComputedStyle(e).borderStyle==='dashed'&&getComputedStyle(e).textDecorationLine==='none'")
if __name__=='__main__':run([history_matrix])
