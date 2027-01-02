from browser import choose
import json,datetime
from pathlib import Path
from browser import APP,WIDTHS,run,fit,capture
from server import server
def fixed(p):
    p.clock.set_fixed_time(datetime.datetime(2027,1,1,12,tzinfo=datetime.timezone.utc))
def wait_ready(p):
    p.get_by_test_id('add').wait_for()
    p.get_by_test_id('settings').click()
    p.get_by_role('status',name='Offline Ready',exact=True).wait_for(timeout=12000)
    p.keyboard.press('Escape')
    p.wait_for_selector('#settings',state='detached')
def fill(p):
    p.get_by_test_id('add').click()
    d=p.locator('#expense')
    assert d.evaluate("e=>document.activeElement===e||document.activeElement===e.querySelector('.dialog-body')")
    assert d.evaluate("""e=>[...e.querySelectorAll('input:not([type=radio],[type=checkbox]),button[role=combobox],.date-row button,.segments')].filter(c=>c.getClientRects().length).every(c=>c.getBoundingClientRect().height===34)""")
    name=p.get_by_test_id('name')
    name.fill('Apartment')
    assert name.evaluate("e=>(getComputedStyle(e).userSelect||getComputedStyle(e).webkitUserSelect)!=='none'")
    assert name.evaluate("""e=>{
        const s=getComputedStyle(e)
        return s.outlineStyle==='solid' && s.outlineWidth==='2px'
          && s.outlineOffset==='-2px' && s.outlineColor===s.borderTopColor
          && e.getBoundingClientRect().height===34
    }""")
    choose(p,p.locator('#expense button[role=combobox]').first,'housing')
    p.locator('#expense .money').first.fill('10800')
    choose(p,p.locator('#expense').get_by_test_id('interval'),'quarterly')
    anchor=p.locator('#expense .date-row input').first
    assert not anchor.is_editable()
    anchor.click()
    if not p.locator('[data-day="2027-01-31"]').count():
        year=p.locator('#picker [role=combobox]').last
        year.click()
        p.keyboard.type('2027')
        p.keyboard.press('Enter')
        choose(p,p.locator('#picker [role=combobox]').first,'1')
    p.locator('[data-day="2027-01-31"]').click()
    p.locator('#picker footer .primary').click()
    assert anchor.evaluate('e=>e===document.activeElement')
def save(p):
    p.locator('#expense button[type=submit]').click()
    p.wait_for_selector('#expense',state='detached')
    p.locator('article').first.wait_for()
def sample(p):
    with server() as origin:
        fixed(p)
        p.set_viewport_size(dict(width=390,height=844))
        p.goto(origin.url)
        wait_ready(p)
        p.get_by_test_id('settings').click()
        p.get_by_text('Preferences',exact=True).click()
        p.get_by_text('Manage Currencies',exact=True).click()
        p.locator('#currencies input[type=search]').fill('KWD')
        p.locator('#currencies label').filter(has_text='KWD').click()
        p.locator('#currencies .primary').click()
        p.wait_for_selector('#currencies',state='detached')
        p.keyboard.press('Escape')
        fill(p)
        preview=p.get_by_test_id('preview')
        assert all(s in preview.inner_text() for s in ['3,600.00','43,200.00','118.36','Jan 31, 2027'])
        p.locator('#expense .date-row button').first.click()
        p.locator('[data-day="2027-01-01"]').click()
        p.keyboard.press('Escape')
        assert p.locator('#expense .date-row input').first.input_value()=='2027-01-31'
        p.locator('#expense .date-row button').first.click()
        choose(p,p.locator('#picker [role=combobox]').first,'2')
        p.locator('[data-day="2027-02-28"]').click()
        p.locator('#picker footer .primary').click()
        assert p.locator('#expense .date-row input').first.input_value()=='2027-02-28'
        day=p.locator('#expense .date-row input').first
        day.focus()
        p.keyboard.type("2027-02-29")
        assert day.input_value()=="2027-02-28"
        # Fault-inject a malformed value to exercise defensive submit validation.
        day.evaluate("e=>e.value='2027-02-29'")
        p.locator('#expense button[type=submit]').click()
        assert day.evaluate("""e=>{
            const s=getComputedStyle(e)
            return e===document.activeElement && e.getAttribute('aria-invalid')==='true'
              && s.outlineStyle==='solid' && s.outlineWidth==='2px'
              && s.outlineOffset==='-2px' && s.outlineColor===s.borderTopColor
              && s.outlineColor==='rgb(167, 39, 53)'
              && e.getBoundingClientRect().height===34
        }""")
        day.press("Enter")
        p.locator('[data-day="2027-01-31"]').click()
        p.locator('#picker footer .primary').click()
        assert day.evaluate("""e=>{
            // Resolve the semantic focus token to a computed color. The palette
            // contract independently tests the exact theme values.
            const probe=document.createElement('span')
            probe.style.color='var(--focus)'
            e.parentElement.append(probe)
            const expected=getComputedStyle(probe).color
            probe.remove()
            const s=getComputedStyle(e)
            return e===document.activeElement && e.getAttribute('aria-invalid')==='false'
              && s.outlineStyle==='solid' && s.outlineWidth==='2px'
              && s.outlineOffset==='-2px' && s.outlineColor===expected
              && s.borderTopColor===expected && e.getBoundingClientRect().height===34
        }""")
        choose(p,p.locator('.money-row button'),'JPY')
        p.locator('#confirmation footer button').first.click()
        assert p.locator('#expense .money').first.input_value()=='10800' and p.locator('.money-row button').evaluate('e=>e.value')=='CNY'
        choose(p,p.locator('.money-row button'),'JPY')
        p.locator('#confirmation .danger').click()
        assert not p.locator('#expense .money').first.input_value()
        p.locator('#expense .money').first.fill('1.1')
        p.locator('#expense button[type=submit]').click()
        assert p.locator('#expense .money').first.get_attribute('aria-invalid')=='true'
        choose(p,p.locator('.money-row button'),'KWD')
        p.locator('#confirmation .danger').click()
        p.locator('#expense .money').first.fill('1.234')
        assert 'KWD' in preview.inner_text()
        choose(p,p.locator('.money-row button'),'CNY')
        p.locator('#confirmation .danger').click()
        p.locator('#expense .money').first.fill('10800')
        p.evaluate("document.activeElement.blur()")
        capture(p,'sample')
        for w in WIDTHS:
            p.set_viewport_size(dict(width=w,height=720))
            fit(p)
        p.evaluate('window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException("quota","QuotaExceededError")};void 0')
        p.locator('#expense button[type=submit]').click()
        p.get_by_text('Unable to save.',exact=False).wait_for()
        assert p.get_by_test_id('name').input_value()=='Apartment'
        p.evaluate('IDBObjectStore.prototype.put=window.originalPut;void 0')
        save(p)
        assert p.locator('.metric').inner_text()=='CNY 3,600.00'
        capture(p,'desktop')
        origin.down=True
        if p.context.browser.browser_type.name=='chromium':p.context.set_offline(True)
        p.reload()
        p.get_by_test_id('edit').click()
        p.get_by_test_id('name').fill('Edited Offline')
        save(p)
        p.reload()
        p.get_by_text('Edited Offline').first.wait_for()
        p.get_by_test_id('settings').click()
        p.locator('#settings').get_by_text('简体中文').click()
        p.locator('#settings').get_by_text('深色').click()
        p.keyboard.press('Escape')
        p.set_viewport_size(dict(width=360,height=760))
        p.get_by_test_id('edit').click()
        fit(p)
        capture(p,'chinese-dark')
        p.get_by_test_id('name').fill('未保存')
        p.evaluate('history.back()')
        p.locator('#confirmation footer button').first.click()
        assert p.get_by_test_id('name').input_value()=='未保存'
        p.keyboard.press('Escape')
        p.locator('#confirmation .danger').click()
        assert p.locator('article').count()==1 and 'Edited Offline' in p.locator('article').inner_text()
def backup(p):
    fixed(p);p.goto(APP)
    fill(p);save(p)
    p.get_by_test_id('settings').click()
    def download():
        with p.expect_download() as result:p.get_by_text('Export',exact=True).click()
        return json.loads(result.value.path().read_bytes())
    def upload(obj):
        p.locator('input[type=file]').set_input_files(dict(name='fixture.json',mimeType='application/json',buffer=json.dumps(obj).encode()))
    original=download()
    for bad in [{**original,'version':99},{},{**original,'data':{**original['data'],'expenses':original['data']['expenses']*2}}]:
        upload(bad)
        p.get_by_text('Invalid or unsupported',exact=False).wait_for()
    assert download()==original
    upload(original)
    assert p.locator('#restore .primary').is_disabled()
    p.keyboard.press('Escape')
    p.keyboard.press('Escape')
    p.get_by_test_id('edit').click()
    p.get_by_test_id('name').fill('Another')
    save(p)
    p.get_by_test_id('settings').click()
    upload(original)
    assert p.locator('#restore .primary').is_disabled()
    p.locator('#restore .danger').click()
    assert p.locator('dialog').count()==3
    p.locator('#confirmation .danger').click()
    p.get_by_text('Backup Imported').wait_for()
    assert download()==original
    p.reload()
    assert p.locator('article').first.inner_text().startswith('Apartment')
def tabs(p):
    p.goto(APP)
    fill(p);save(p)
    q=p.context.new_page();q.goto(APP)
    q.get_by_test_id('edit').click()
    q.get_by_test_id('name').fill('Second')
    p.get_by_test_id('edit').click()
    p.get_by_test_id('name').fill('First')
    save(p)
    q.locator('article').get_by_text('First').wait_for(timeout=4000)
    q.locator('#expense button[type=submit]').click()
    q.get_by_text('Another tab',exact=False).wait_for(timeout=4000)
    assert q.get_by_test_id('name').input_value()=='Second'
    p.reload()
    p.locator('article').get_by_text('First').wait_for()
if __name__=='__main__':run([sample,backup,tabs])
