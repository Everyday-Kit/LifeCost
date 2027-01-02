"""P0 workflows through real controls and durable browser storage."""
import json
from browser import run,choose,fit
from sample import fixed,save,wait_ready
from server import server
from fx_browser import records

def precision(p):
    fixed(p)
    with server() as origin:
        p.set_viewport_size(dict(width=320,height=690))
        p.goto(origin.url)
        wait_ready(p)
        def change():
            p.get_by_test_id('settings').click()
            p.get_by_text('Preferences',exact=True).click()
            p.get_by_text('Manage Currencies',exact=True).click()
            d=p.locator('#currencies')
            for code in ['KRW','KWD']:
                d.locator('input[type=search]').fill(code)
                d.locator('label').filter(has_text=code).first.click()
            d.locator('.primary').click()
            d.wait_for(state='detached')
            p.keyboard.press('Escape')
        change()
        for code,amount in [('KRW','109'),('KWD','1.001')]:
            p.get_by_test_id('add').click()
            p.get_by_test_id('name').fill(code+' test')
            choose(p,p.locator('.money-row button'),code)
            p.locator('#expense .money').first.fill(amount)
            save(p)
        change()
        origin.down=True
        p.reload()
        p.get_by_test_id('edit').first.wait_for()
        for code,value in [('KRW','109'),('KWD','1.001')]:
            row=p.locator('article').filter(has_text=code+' test')
            assert code+' '+value in row.inner_text()
            row.get_by_test_id('edit').click()
            assert p.locator('#expense .money').first.input_value()==value
            p.get_by_test_id('name').fill(code+' edited')
            save(p)
        fit(p)
        assert [x['amountMinor'] for x in records(p)['expenses']]==['109','1001']
        p.get_by_test_id('settings').click()
        with p.expect_download() as download:p.get_by_text('Export',exact=True).click()
        data=json.loads(download.value.path().read_bytes())
        p.locator('input[type=file]').set_input_files(download.value.path())
        p.locator('#restore .danger').click()
        p.locator('#confirmation .danger').click()
        p.get_by_text('Backup Imported').wait_for()
        assert data['data']==records(p)

def categories(p):
    from sample import fill
    from browser import APP
    fixed(p)
    p.goto(APP)
    fill(p)
    save(p)
    p.get_by_test_id("settings").click()
    p.get_by_text("Preferences",exact=True).click()
    p.get_by_role("button",name="Categories",exact=True).click()
    manager=p.locator("#categories")
    manager.get_by_text("Add Category").click()
    child=p.locator("#category")
    child.get_by_label("Name",exact=True).fill("Home kit")
    child.locator("footer .primary").click()
    manager.get_by_text("Home kit").wait_for()
    manager.get_by_text("Edit Category").nth(1).click()
    new=records(p)["categories"][-1]["id"]
    choose(p,child.get_by_role("combobox").last,new)
    child.get_by_text("Delete",exact=True).click()
    p.keyboard.press("Escape")
    assert records(p)["expenses"][0]["categoryId"]=="housing"
    child.get_by_text("Delete",exact=True).click()
    p.locator("#confirmation .danger").click()
    child.wait_for(state="detached")
    assert records(p)["expenses"][0]["categoryId"]==new
    assert len(records(p)["categories"])==28

def pick(p,control,day):
    assert not control.is_editable()
    control.click()
    p.locator(f'[data-day="{day}"]').click()
    p.locator('#picker footer .primary').click()

def billing(p):
    from sample import fill
    fixed(p)
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        p.set_viewport_size(dict(width=320,height=720))
        fill(p)
        choose(p,p.get_by_test_id('type'),'contract')
        p.locator('#expense .money').last.fill('7200')
        choose(p,p.get_by_test_id('rule'),'quarter')
        p.locator('#expense summary').first.click()
        pick(p,p.locator('#expense').get_by_label('Service Expires'),'2027-01-31')
        fit(p)
        save(p)
        assert p.locator('.metric').inner_text()=='CNY 3,600.00'
        origin.down=True
        for scope in ['single','offset','future']:
            p.get_by_test_id('due').click()
            d=p.locator('#adjust')
            if scope!='single':choose(p,d.get_by_test_id('scope'),scope)
            d.get_by_text('−1',exact=True).click()
            fit(p)
            assert ('Apr 29, 2027' if scope=='future' else 'Apr 30, 2027') in d.inner_text()
            assert ('Jul 31, 2027 (0)' if scope=='single' else 'Jul 30, 2027 (-1)' if scope=='offset' else 'Jul 29, 2027 (0)') in d.inner_text()
            d.locator('footer .primary').click()
            d.wait_for(state='detached')
            p.reload()
            p.get_by_test_id('due').wait_for()
            x=records(p)['expenses'][0]
            assert x['serviceEnd']=='2027-01-31' and x['depositMinor']=='720000'
            assert p.locator('.metric').inner_text()=='CNY 3,600.00'
            if scope=='single':
                assert x['overrides']==[dict(id=x['id']+':0',date='2027-01-30')]
                p.get_by_test_id('due').click()
                d.get_by_text('Reset This Override').click()
                d.locator('footer .primary').click()
                d.wait_for(state='detached')
            elif scope=='offset':assert x['billingDateOffsetDays']==-1 and x['anchor']=='2027-01-31'
            else:assert x['anchor']=='2027-01-29' and x['billingDateOffsetDays']==0
        p.locator("article").get_by_text("Details").click()
        p.get_by_text("Archive",exact=True).click()
        p.locator('#expense-detail').wait_for(state='detached')
        assert records(p)['expenses'][0]['archived']
        p.get_by_text("Search and Filters").click()
        choose(p,p.locator("main").get_by_test_id("status"),"archived")
        p.locator("article").get_by_text("Details").click()
        p.get_by_text("Unarchive",exact=True).click()
        p.locator('#expense-detail').wait_for(state='detached')
        assert not records(p)['expenses'][0]['archived']

def possessions(p):
    fixed(p)
    with server() as origin:
        p.set_viewport_size(dict(width=320,height=720))
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.goto(origin.url+"#items")
        p.get_by_text("Add Item").click()
        d=p.locator("#item")
        d.get_by_test_id("name").fill("Bike")
        d.locator(".money").first.fill("7999")
        d.locator(".date-row input").first.click()
        assert p.locator('[data-day="2027-01-02"]').get_attribute('aria-disabled')=='true'
        p.keyboard.press('Escape')
        pick(p,d.locator('.date-row input').nth(1),'2027-01-01')
        assert "CNY 7,999.00" in d.inner_text()
        fit(p)
        d.locator("button[type=submit]").click()
        p.get_by_role("button",name="Edit Item · Bike").click()
        choose(p,d.get_by_test_id("status"),"sold")
        pick(p,d.locator('.date-row input').last,'2027-01-01')
        d.locator(".money").last.fill("8000")
        assert "CNY −1.00" in d.inner_text()
        d.locator("button[type=submit]").click()
        d.wait_for(state="detached")
        p.reload()
        p.get_by_text("Search and Filters").click()
        choose(p,p.locator('main').get_by_test_id('status'),'disposed')
        p.locator("article").get_by_text("Details").click()
        assert 'CNY −1.00' in p.locator('#item-detail').inner_text()
        p.get_by_text("Archive",exact=True).click()
        p.locator('#item-detail').wait_for(state="detached")
        x=records(p)['items'][0]
        assert x['archived'] and x['status']=='sold' and x['recoveryMinor']=='800000'
        p.get_by_text("Search and Filters").click()
        choose(p,p.locator('main').get_by_test_id('status'),'archived')
        p.locator("article").get_by_text("Details").click()
        p.get_by_text("Delete",exact=True).click()
        p.locator("#confirmation .danger").click()
        p.locator('#item-detail').wait_for(state="detached")
        assert not records(p)['items']

def overview(p):
    fixed(p)
    with server() as origin:
        p.set_viewport_size(dict(width=320,height=740))
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.get_by_test_id("add").click()
        d=p.locator("#expense")
        d.get_by_test_id("name").fill("News")
        d.locator(".money").first.fill("31")
        choose(p,d.get_by_test_id('interval'),'weekly')
        save(p)
        p.get_by_test_id('due').click()
        p.locator('#adjust').get_by_text('+1',exact=True).click()
        p.locator('#adjust footer .primary').click()
        p.get_by_role('link',name='Overview').click()
        p.reload()
        p.get_by_text("Scheduled Payments · 1").wait_for()
        assert 'Jan 2, 2027' in p.locator("main").inner_text()
        p.get_by_text('30 Days').click()
        assert 'CNY 155.00' in p.locator('main').inner_text()
        fit(p)
        p.get_by_role("button",name="Details").first.click()
        p.locator("#expense-detail").wait_for()
        p.keyboard.press("Escape")
        p.get_by_role("link",name="Insights").click()
        p.get_by_text('Other · 1').click()
        p.get_by_text("News").wait_for()
        fit(p)

def portability(p):
    from browser import APP
    fixed(p)
    p.goto(APP)
    p.get_by_test_id('add').wait_for()
    p.get_by_test_id('settings').click()
    d=p.locator("#settings")
    def confirm(label):
        d.get_by_text(label,exact=True).click()
        p.locator("#confirmation .danger").click()
        p.wait_for_function("document.querySelector('#settings').getAttribute('aria-busy')!=='true'")
    confirm("Add Examples")
    data=records(p)
    assert len(data["expenses"])==2 and len(data["items"])==1
    confirm("Add Examples")
    assert records(p)==data
    with p.expect_download() as result:d.get_by_text("Export CSV").click()
    import csv
    rows=list(csv.DictReader(result.value.path().read_text("utf-8-sig").splitlines()))
    assert [(r["Type"],r["Category"]) for r in rows[:2]]==[("contract","Housing"),("subscription","Digital Subscriptions")]
    assert len(rows)==3 and rows[0]["Refundable Deposit"]=="7200.00" and rows[2]["Purchase Price"]=="7999.00"
    with p.expect_download() as result:d.get_by_text('Export',exact=True).click()
    raw=result.value.path().read_bytes()
    confirm("Clear All Data")
    assert not records(p)["expenses"] and not records(p)["items"]
    def upload(buf):
        d.locator('input[type=file]').set_input_files(dict(name='test.json',mimeType='application/json',buffer=buf))
    upload(raw)
    p.locator("#restore .primary").click()
    p.locator("#confirmation .danger").click()
    p.locator("#restore").wait_for(state="detached")
    assert records(p)==data
    upload(raw.replace(b'Example',b'Edited'))
    assert p.locator("#restore .primary").is_disabled()
    p.locator("#restore summary").first.click()
    p.locator("#restore details").first.get_by_text("Edited",exact=False).wait_for()
    assert "Edited" in p.locator("#restore details").first.inner_text()
    p.keyboard.press("Escape")
    assert records(p)==data

def terms(p):
    fixed(p)
    with server() as origin:
        p.set_viewport_size(dict(width=360,height=780))
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.get_by_test_id("settings").click()
        p.get_by_text("Installation and Storage").click()
        p.locator("#installation [role=status]").wait_for()
        p.keyboard.press("Escape")
        p.keyboard.press("Escape")
        p.get_by_test_id('add').click()
        d=p.locator('#expense')
        d.get_by_test_id('name').fill('Manual fee')
        d.locator('.money').first.fill('10.00')
        choose(p,d.get_by_test_id('interval'),'custom')
        choose(p,d.get_by_test_id('unit'),'day')
        choose(p,d.get_by_test_id('renewal'),'manual')
        pick(p,d.locator('.date-row input').first,'2026-12-31')
        save(p)
        p.get_by_text('Details',exact=True).click()
        p.get_by_text('Track as Outstanding',exact=True).first.click()
        p.locator('#expense-detail').wait_for(state='detached')
        p.reload()
        p.get_by_text('Overdue',exact=True).first.wait_for()
        assert records(p)['expenses'][0]['outstandingIndex']==0
        p.get_by_test_id('add').click()
        d.get_by_test_id('name').fill('Prepaid')
        d.locator('.money').first.fill('120.00')
        choose(p,d.get_by_test_id('interval'),'once')
        pick(p,d.locator('.date-row input').nth(1),'2027-01-01')
        pick(p,d.locator('.date-row input').nth(2),'2027-01-10')
        assert 'CNY 12.00' in d.get_by_test_id('preview').inner_text()
        save(p)
        p.get_by_test_id("settings").click()
        p.get_by_text("Add Examples",exact=True).click()
        p.locator("#confirmation .danger").click()
        p.wait_for_function("document.querySelector('#settings').getAttribute('aria-busy')==='false'")
        p.locator('#settings').get_by_text("简体中文").click()
        p.keyboard.press("Escape")
        for route in ['recurring','overview','items','insights']:
            p.goto(origin.url+"#"+route)
            p.reload()
            p.locator('main .card').first.wait_for()
            fit(p)

if __name__=='__main__':run([precision,categories,billing,possessions,overview,portability,terms])
