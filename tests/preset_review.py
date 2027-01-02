"""Optional template and category settings exercise against an offline origin."""
from browser import run,fit,choose
from server import server
from sample import fixed,wait_ready,save
from fx_browser import records

def preset_review(p):
    fixed(p)
    with server() as origin:
        p.set_viewport_size(dict(width=320,height=730))
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        def click(name,where='dialog:not([inert])'):
            p.locator(where).get_by_text(name,exact=True).first.click()
        def submit(name):
            p.locator('#'+name+' footer .primary').click()
            p.locator('#'+name).wait_for(state='detached')
        def prefs():
            p.get_by_test_id("settings").click()
            click('Preferences')
        def close(n):
            for _ in range(n):p.keyboard.press('Escape')
        prefs()
        click("Categories")
        click("Add Category")
        p.locator("#category").get_by_label("Name",exact=True).fill("Fixture")
        choose(p,p.locator('#category').get_by_role('combobox',name="Suggested Expense Type"),'bill')
        submit("category")
        custom=records(p)["categories"][-1]["id"]
        close(2)
        p.get_by_test_id('add').click()
        d=p.locator('#expense')
        choose(p,d.get_by_role('combobox',name='Category',exact=True),custom)
        assert d.get_by_test_id('type').evaluate('e=>e.value')=='bill'
        d.get_by_test_id('name').fill("Fixture plan")
        d.locator('.money').first.fill('1')
        save(p)
        click("Details","article")
        click("Save as Preset")
        submit("preset")
        old=records(p)['expenses']
        prefs()
        click("Presets")
        click("Duplicate")
        p.locator("#preset").get_by_label("Preset Name",exact=True).fill("Other template")
        submit("preset")
        click("Edit Preset")
        p.locator("#preset .money").fill("29")
        submit("preset")
        assert records(p)['expenses']==old
        assert [x['amountMinor'] for x in records(p)['presets']]==['2900','100']
        click("Edit Preset")
        click("Delete")
        p.locator("#confirmation .danger").click()
        p.locator("#preset").wait_for(state="detached")
        close(1)
        click("Categories")
        p.locator("#categories").get_by_text("Edit Category").last.click()
        click("Delete")
        fit(p)
        assert "Presets · 1" in p.locator('#confirmation').inner_text()
        p.locator("#confirmation .danger").click()
        p.locator("#category").wait_for(state="detached")
        final=records(p)
        assert final["expenses"][0]["type"]=="bill"
        assert final["expenses"][0]["categoryId"]==final["presets"][0]["categoryId"]=="other"
        close(2)
        click("Select Records","main")
        click("Select Loaded Records","main")
        click("Review Selection","main")
        choose(p,p.locator('#bulk [role=combobox]'),'housing')
        click("Change Category")
        p.locator('#bulk').wait_for(state='detached')
        assert records(p)['expenses'][0]['categoryId']=='housing'
        assert records(p)['expenses'][0]['type']=='bill'
        click("Select Records","main")
        click("Select Loaded Records","main")
        click("Review Selection","main")
        click("Delete")
        p.locator("#confirmation .danger").click()
        p.locator('#bulk').wait_for(state='detached')
        p.reload()
        p.get_by_test_id('add').wait_for()
        assert not records(p)['expenses'] and records(p)['presets']==final['presets']

if __name__=='__main__':run([preset_review])
