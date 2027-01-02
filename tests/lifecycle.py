"""Real controls with a dead origin. No requests leave the history fixture."""
from browser import run,fit,choose
from sample import wait_ready,fixed,save
from server import server
from fx_browser import records
import json

def lifecycle(p):
    fixed(p)
    with server() as origin:
        p.set_viewport_size(dict(width=320,height=720))
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.reload()
        p.get_by_test_id('add').click()
        p.get_by_test_id('name').fill('Plan')
        p.locator('#expense .money').first.fill('7.91')
        save(p)
        def detail():
            p.locator('article').first.get_by_text('Details',exact=True).click()
            fit(p)
        def submit(id):
            d=p.locator('#'+id)
            d.locator('footer .primary').click()
            d.wait_for(state='detached')
        detail()
        record=p.get_by_text("Record Payment or Skip",exact=True)
        record.first.click()
        fit(p)
        p.locator('#payment .money').first.fill('0')
        submit('payment')
        x=records(p)['expenses'][0]
        assert x['payments'][0]['actual']['minor']=='0'
        detail()
        p.get_by_text("Correct Record",exact=True).click()
        p.locator('#payment .money').first.fill('8.20')
        submit('payment')
        detail()
        record.first.click()
        choose(p,p.locator('#payment').get_by_test_id('status'),'skipped')
        submit('payment')
        x=records(p)['expenses'][0]
        assert len(x['payments'])==2 and x['payments'][0]['actual']['minor']=='820'
        detail()
        p.get_by_text("Undo Record",exact=True).first.click()
        p.locator('#confirmation .danger').click()
        p.locator('#expense-detail').wait_for(state='detached')
        assert len(records(p)['expenses'][0]['payments'])==1
        detail()
        p.get_by_text('Change Future Terms',exact=True).first.click()
        p.locator('#terms .money').fill('12')
        submit('terms')
        x=records(p)['expenses'][0]
        assert x['changes'][0]['index']==1 and x['payments'][0]['planned']['amountMinor']=='791'
        p.get_by_role('link',name='Overview').click()
        p.get_by_text('Calendar',exact=True).click()
        p.locator('#events .event-day').first.wait_for()
        fit(p)
        p.locator('#events').get_by_text('Plan',exact=True).first.click()
        p.locator('#expense-detail').wait_for()
        p.keyboard.press('Escape')
        p.locator('#events').get_by_text('Export ICS').click()
        with p.expect_download() as dl:
            submit('ics')
        raw=dl.value.path().read_bytes()
        assert raw.count(b'BEGIN:VEVENT')==11 and b'DTSTART;VALUE=DATE:20270101' not in raw
        p.keyboard.press('Escape')
        p.get_by_role('link',name='Items').click()
        p.get_by_text('Add Item').click()
        p.get_by_test_id('name').fill('Tool')
        p.locator('#item .money').first.fill('120')
        submit('item')
        detail()
        p.get_by_text('Add Entry',exact=True).click()
        p.locator('#item-entry .money').first.fill('5')
        submit('item-entry')
        before=records(p)
        detail()
        p.get_by_text('Cost Simulator',exact=True).click()
        sim=p.locator('#simulator')
        sim.locator('.money').nth(2).fill('5')
        sim.get_by_text('2 Years').click()
        assert '25' in sim.inner_text()
        sim.get_by_text('Keep for Comparison').click()
        sim.get_by_text('Data Table').click()
        fit(p)
        p.keyboard.press('Escape')
        p.keyboard.press('Escape')
        assert records(p)==before
        p.get_by_role('link',name='Insights').click()
        p.locator('main .chart').first.wait_for()
        fit(p)
        p.locator('main').get_by_text('Items',exact=True).click()
        p.locator('main').get_by_text('Tool',exact=True).first.wait_for()
        fit(p)
        p.get_by_test_id('settings').click()
        d=p.locator('#settings')
        with p.expect_download() as dl:d.get_by_text('History CSV',exact=True).click()
        assert b'"8.20"' in dl.value.path().read_bytes()
        with p.expect_download() as dl:d.get_by_text('Export',exact=True).click()
        data=dl.value.path().read_bytes()
        assert json.loads(data)['version']==6
        d.locator('input[type=file]').set_input_files(dict(name='history.json',mimeType='application/json',buffer=data))
        assert p.locator('#restore .primary').is_disabled()
        p.locator('#restore').get_by_text('Replace All',exact=True).click()
        p.locator('#confirmation .danger').click()
        p.locator('#restore').wait_for(state='detached')
        p.reload()
        p.locator('main .card').first.wait_for()
        assert records(p)==before

def historic_rates(p):
    fixed(p)
    p.add_init_script("""const original=window.fetch.bind(window)
      window.outbound=[]
      window.fetch=async(url,opt)=>{
        if(!String(url).startsWith('https://'))return original(url,opt)
        outbound.push([url,opt.method,opt.credentials,opt.redirect,opt.referrerPolicy])
        return new Response('[{"date":"2026-12-30","base":"USD","quote":"CNY","rate":7.123456789012345678}]')
      }""")
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        def rates():
            p.get_by_test_id('settings').click()
            p.get_by_text('Preferences',exact=True).click()
        rates()
        p.locator('#settings .date-row input').last.click()
        p.locator('[data-day="2027-01-01"]').click()
        p.locator('#picker footer .primary').click()
        assert p.evaluate('outbound')==[]
        p.get_by_text('Fetch Selected Day').click()
        p.locator('#confirmation .danger').click()
        p.locator('#settings summary').filter(has_text='Frankfurter').click()
        p.get_by_text('2026-12-30 · 7.123456789012345678').wait_for()
        assert p.evaluate('outbound')==[['https://api.frankfurter.dev/v2/rates?base=USD&date=2027-01-01','GET','omit','error','no-referrer']]
        origin.down=True
        p.reload()
        rates()
        p.locator('#settings summary').filter(has_text='Frankfurter').click()
        p.get_by_text('2026-12-30 · 7.123456789012345678').wait_for()
        assert p.evaluate('outbound')==[]
if __name__=='__main__':run([lifecycle,historic_rates])
