"""Exercise P2 through real controls after taking the origin offline."""
import json
from browser import choose, fit, run, WIDTHS
from sample import fixed, wait_ready, save
from server import server
from fx_browser import records

def refinements(p):
    fixed(p)
    def click(label, scope='dialog:not([inert])'):
        p.locator(scope).get_by_text(label,exact=True).first.click()
    def submit(name):
        d=p.locator('#'+name)
        d.locator('footer .primary').click()
        d.wait_for(state='detached')
    def detail():
        click('Details','article')
    def close():
        p.keyboard.press('Escape')
    def link(label):
        p.get_by_role('link',name=label,exact=True).click()
    with server() as origin:
        p.set_viewport_size(dict(width=320,height=740))
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.reload()
        p.get_by_test_id('add').click()
        d=p.locator('#expense')
        kind=d.get_by_test_id('type')
        choose(p,kind,'other')
        choose(p,d.get_by_role('combobox',name='Category',exact=True),'housing')
        assert kind.evaluate("e=>e.value")=='other'
        d.get_by_test_id('name').fill('Streaming')
        d.locator('.money').first.fill('9.99')
        click('Pricing Phases')
        click('Add Free Trial')
        click('Set First Bill from Free Days')
        click('Add Price Change')
        d.locator('.money').last.fill('19.99')
        fit(p)
        assert 'Jan 8, 2027' in p.get_by_test_id('preview').inner_text()
        save(p)
        plan=records(p)['expenses'][0]
        assert plan['anchor']=='2027-01-08' and 'payments' not in plan and plan['changes'][0]['amountMinor']=='1999'
        detail()
        click('Save as Preset')
        submit('preset')
        p.get_by_test_id('add').click()
        click('Choose Preset')
        click('Streaming')
        p.locator('#confirmation .danger').click()
        assert d.locator('.money').first.input_value()=='9.99'
        assert d.locator('.date-row input').first.input_value()=='2027-01-01'
        choose(p,d.get_by_role('combobox',name='Category',exact=True),'housing')
        assert d.get_by_test_id('type').evaluate("e=>e.value")=='other'
        d.get_by_test_id('name').fill('Copy')
        save(p)
        assert 'changes' not in records(p)['expenses'][1]
        link('Items')
        click('Add Item','main')
        p.get_by_test_id('name').fill('Bicycle')
        p.locator('#item .money').first.fill('100')
        choose(p,p.get_by_test_id('tracking'),'uses')
        submit('item')
        for n in range(2):
            detail()
            click('Today +1')
            p.locator('#item-detail').wait_for(state='detached')
            assert records(p)['items'][0]['usage']==[['uses','2027-01-01',n+1]]
        detail()
        assert 'CNY 50.00' in p.locator('#item-detail').inner_text()
        close()
        p.locator('article button[aria-label]').first.click()
        choose(p,p.get_by_test_id('tracking'),'useDays')
        submit('item')
        detail()
        click('Mark Used Today')
        p.locator('#item-detail').wait_for(state='detached')
        for name in ('Service','Manufacturer'):
            detail()
            click('Add Warranty')
            w=p.locator('#warranty')
            w.get_by_label('Name',exact=True).fill(name)
            click('+1 Year')
            fit(p)
            submit('warranty')
        detail()
        assert '100.00%' in p.locator('#item-detail').inner_text()
        assert len(records(p)['items'][0]['usage'])==2
        close()
        link('Overview')
        click('Calendar','main')
        click('Export ICS')
        click('Use Saved Phase and Warranty Reminders','#ics')
        with p.expect_download() as dl:submit('ics')
        raw=dl.value.path().read_text()
        assert raw.count('BEGIN:VALARM')==4
        assert raw.count('.warrantyEnd.')==2 and '.trialEnd.free@' in raw and '.promoEnd.1@' in raw
        close()
        link('Recurring')
        click('Select Records','main')
        click('Select Loaded Records','main')
        click('Review Selection','main')
        click('Delete','#bulk')
        close()
        assert len(records(p)['expenses'])==2
        click('Archive','#bulk')
        p.locator('#bulk').wait_for(state='detached')
        assert all(x['archived'] for x in records(p)['expenses'])
        p.get_by_test_id('settings').click()
        with p.expect_download() as dl:click('Export','#settings')
        raw=dl.value.path().read_bytes()
        saved=json.loads(raw)
        assert saved['version']==7 and len(saved['data']['presets'])==1
        p.locator('#settings input[type=file]').set_input_files(dict(name='all.json',mimeType='application/json',buffer=raw))
        assert p.locator('#restore .primary').is_disabled()
        click('Replace All','#restore')
        p.locator('#confirmation .danger').click()
        p.locator('#restore').wait_for(state='detached')
        p.reload()
        p.get_by_test_id('add').wait_for()
        assert records(p)==saved['data']
        link('Insights')
        click('Items','main')
        p.get_by_text('Service',exact=False).first.wait_for()
        for zh in (False,True):
            p.evaluate("l=>localStorage.setItem('lc-language',l)",'zh-CN' if zh else 'en')
            p.goto(origin.url+'#items')
            p.reload()
            click('详情' if zh else 'Details','article')
            for theme in ('light','dark'):
                p.emulate_media(color_scheme=theme,contrast='more')
                for width in WIDTHS:
                    p.set_viewport_size(dict(width=width,height=740))
                    fit(p)
            close()
if __name__=='__main__':run([refinements])
