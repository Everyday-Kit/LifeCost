from browser import DEV, WIDTHS, fit, run
from server import server
from sample import wait_ready,fixed

def versions(p):
    p.goto(DEV+'gallery.html')
    p.get_by_test_id('nested').wait_for()
    for lang in ['en','zh-CN']:
        p.evaluate("""async lang=>{
          const {setLanguage}=await import('./src/i18n/index.ts')
          const {versionRow}=await import('./src/ui/version.ts')
          const {dialog}=await import('./src/ui/dialog.ts')
          setLanguage(lang)
          const d=dialog({id:'states',title:'Versions'})
          for(const state of ['ready','latest','update','downloading','applying','preparing','checking','checkFailed','unavailable']){
            const v=versionRow(()=>{},d.signal)
            d.body.append(v.root)
            v.update(state)
          }
        }""",lang)
        for w in WIDTHS:
            p.set_viewport_size(dict(width=w,height=720))
            p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            failed=p.locator('#states .version-row').evaluate_all("""rows=>rows.filter(e=>{
                const [label,number,status,button]=e.children,s=getComputedStyle(label)
                return e.scrollWidth>e.clientWidth || s.fontSize!=='14px' || s.fontWeight!=='600' ||
                  button.offsetHeight!==34 || !status.getAttribute('aria-label') || !button.getAttribute('aria-label') ||
                  button.getBoundingClientRect().right<e.getBoundingClientRect().right-1 ||
                  [...e.children].some(c=>Math.abs(c.getBoundingClientRect().top+c.offsetHeight/2-e.getBoundingClientRect().top-17)>1)
            }).map(e=>[e.innerText,e.scrollWidth,e.clientWidth])""")
            assert not failed,(lang,w,failed)
            assert p.locator('#states button:disabled').count()==3
            assert p.locator('#states .version-row').count()==9
            fit(p)
        p.keyboard.press('Escape')

def weeks(p):
    with server() as origin:
        p.set_viewport_size(dict(width=320,height=650))
        fixed(p)
        p.goto(origin.url)
        wait_ready(p)
        gear=p.get_by_test_id('settings')
        d=p.locator('#settings')
        week=d.locator('fieldset').nth(3)
        def selected():
            return week.locator('input:checked').input_value()
        def grid(start,first,last):
            p.get_by_test_id('add').click()
            assert not p.locator('#expense .date-row input').first.is_editable()
            p.locator('#expense .date-row button').first.click()
            controls=p.locator('#picker .calendar-nav [role=combobox]')
            zh=start.startswith('周')
            assert controls.evaluate_all('es=>es.map(e=>e.getAttribute("aria-label"))')==(['年份','月份'] if zh else ['Month','Year'])
            assert controls.nth(0 if zh else 1).inner_text()==('2027年' if zh else '2027')
            assert p.locator('.calendar small').first.inner_text()==start
            assert p.locator('.calendar .day').first.get_attribute('data-day')==first
            p.locator('[data-day="2027-01-01"]').focus()
            p.keyboard.press('End')
            assert p.locator(':focus').get_attribute('data-day')==last
            p.keyboard.press('Home')
            assert p.locator(':focus').get_attribute('data-day')==first
            p.keyboard.press('Escape')
            p.keyboard.press('Escape')
            if p.locator('#confirmation').count():p.locator('#confirmation .danger').click()
        p.evaluate("localStorage.setItem('lc-week-start','9')")
        gear.click()
        assert selected()=='0'
        d.get_by_text('简体中文').click()
        assert selected()=='1'
        week.locator('label').last.click()
        assert p.evaluate("localStorage.getItem('lc-week-start')")=='1'
        d.get_by_text('English').click()
        assert selected()=='1'
        p.keyboard.press('Escape')
        grid('Mon','2026-12-28','2027-01-03')
        gear.click()
        week.locator('label').first.click()
        d.get_by_text('简体中文').click()
        d.get_by_text('深色').click()
        p.keyboard.press('Escape')
        origin.down=True
        if p.context.browser.browser_type.name=='chromium':p.context.set_offline(True)
        p.reload()
        grid('周日','2026-12-27','2027-01-02')
        gear.click()
        assert selected()=='0'
        p.evaluate("Storage.prototype.setItem=()=>{throw Error('blocked')}; void 0")
        week.locator('label').last.click()
        d.get_by_text('无法保存偏好设置。').wait_for()
        assert selected()=='0'
if __name__=='__main__':run([versions,weeks])
