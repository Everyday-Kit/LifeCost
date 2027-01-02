from browser import run,choose,fit,WIDTHS
from server import server
from sample import fixed,wait_ready,save
from fx_browser import records

def recommendations(p):
    fixed(p)
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.get_by_test_id('add').click()
        d=p.locator('#expense')
        category=d.get_by_role('combobox',name='Category',exact=True)
        kind=d.get_by_test_id('type')
        for c,k in [('housing','contract'),('software','subscription'),('utilities','bill'),('pets','other')]:
            choose(p,category,c)
            assert kind.evaluate("e=>e.value") == k
        choose(p,kind,'bill')
        choose(p,category,'insurance')
        assert kind.evaluate("e=>e.value")=='bill'
        d.get_by_test_id('name').fill('Metered')
        d.locator('.money').first.fill('9.99')
        save(p)
        p.get_by_test_id('edit').click()
        choose(p,category,'cloud')
        assert kind.evaluate("e=>e.value")=='bill'
        save(p)
        x=records(p)['expenses'][0]
        assert x['type']=='bill' and x['categoryId']=='cloud'
if __name__=='__main__':run([recommendations])
