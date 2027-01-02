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

def field_layout(p):
    from product import pick
    fixed(p)
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.set_viewport_size(dict(width=320,height=740))
        p.get_by_test_id('add').click()
        d=p.locator('#expense')
        d.get_by_test_id('name').fill('Keep Draft')
        choose(p,d.get_by_role('combobox',name='Category',exact=True),'housing')
        choose(p,d.locator('.money-row button'),'USD')
        d.locator('.money').first.fill('12.34')
        choose(p,d.get_by_test_id('interval'),'quarterly')
        d.locator('.money').last.fill('800.02')
        pick(p,d.get_by_label('Contract Starts'),'2027-01-01')
        pick(p,d.get_by_label('Contract Ends'),'2027-01-31')
        d.locator('summary').first.click()
        d.locator('textarea').fill('Keep this note')
        pick(p,d.get_by_label('Service Expires'),'2027-01-29')
        p.evaluate("""window.inputs=[...document.querySelectorAll('#expense input,#expense textarea')].map(n=>[n,n.value])""")
        for kind in ['subscription','other','bill','contract']:
            choose(p,d.get_by_test_id('type'),kind)
            assert p.evaluate("""inputs.every(([n,v])=>n.isConnected && n.value===v)""")
            assert d.locator('.date-row input[readonly]').count()==6
            assert d.locator('.money').count()==2
            assert d.get_by_test_id('interval').evaluate("e=>e.value==='quarterly'")
            if kind=='bill':
                assert 'Automatic Debit' in d.inner_text()
                choose(p,d.get_by_test_id('renewal'),'manual')
            if kind=='subscription':
                assert d.get_by_label('Service Expires').evaluate("e=>!e.closest('details')")
                assert d.get_by_test_id('status').evaluate("e=>!e.closest('details')")
            fit(p)
        save(p)
        x=records(p)['expenses'][0]
        assert [x[k] for k in ['amountMinor','currency','depositMinor','contractStart','contractEnd','serviceEnd','count','notes','renewal']]==['1234','USD','80002','2027-01-01','2027-01-31','2027-01-29',3,'Keep this note','manual']
if __name__=='__main__':run([recommendations,field_layout])
