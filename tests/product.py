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
    assert records(p)["expenses"][0]["categoryId"]=="home"
    child.get_by_text("Delete",exact=True).click()
    p.locator("#confirmation .danger").click()
    child.wait_for(state="detached")
    assert records(p)["expenses"][0]["categoryId"]==new
    assert len(records(p)["categories"])==3

if __name__=='__main__':run([precision,categories])
