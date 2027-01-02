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

def type_views(p):
    fixed(p)
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.set_viewport_size(dict(width=320,height=740))
        d=p.locator('#expense')
        types=dict(subscription='Subscription',contract='Contract',bill='Recurring Bill',other='Other')
        for i,(kind,label) in enumerate(types.items(),1):
            p.get_by_test_id('add').click()
            choose(p,d.get_by_role('combobox',name='Category',exact=True),'housing')
            choose(p,d.get_by_test_id('type'),kind)
            d.get_by_test_id('name').fill('Fixture '+str(i))
            d.locator('.money').first.fill(str(i))
            save(p)
            article=p.locator('article').filter(has_text='Fixture '+str(i))
            assert label+' · Monthly' in article.inner_text()
            article.get_by_text('Details',exact=True).click()
            assert label+' · Monthly' in p.locator('#expense-detail').inner_text()
            p.keyboard.press('Escape')
            article.get_by_test_id('edit').click()
            assert d.get_by_test_id('type').evaluate("e=>e.value")==kind
            d.get_by_test_id('name').fill('Updated '+str(i))
            save(p)
        p.reload()
        p.get_by_text('Search and Filters').click()
        main=p.locator('main')
        for i,kind in enumerate(types,1):
            choose(p,main.get_by_test_id('type'),kind)
            assert main.locator('article').count()==1 and 'Updated '+str(i) in main.locator('article').inner_text()
        choose(p,main.get_by_test_id('type'),'all')
        main.locator('input[type=search]').fill('recurring bill')
        assert main.locator('article').count()==1 and 'Updated 3' in main.locator('article').inner_text()
        main.locator('input[type=search]').fill('housing')
        assert main.locator('article').count()==4
        p.get_by_role('link',name='Overview').click()
        main.get_by_text('CNY 10.00',exact=True).first.wait_for()
        assert 'Fixed Expenses' not in main.inner_text()
        assert main.locator('summary').all_inner_texts()==[v+' · 1' for v in types.values()]
        p.get_by_role('link',name='Insights').click()
        main.get_by_text('Housing · 4').wait_for()
        assert main.locator('.metric').all_inner_texts()==['CNY 10.00']
        main.get_by_text('Type',exact=True).click()
        assert main.locator('.metric').all_inner_texts()==['CNY '+str(i)+'.00' for i in range(1,5)]
        assert main.locator('summary').all_inner_texts()==[v+' · 1' for v in types.values()]
        fit(p)


def type_matrix(p):
    fixed(p)
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        for locale in ['en','zh-CN']:
            assert p.locator('html').get_attribute('lang')==locale
            p.get_by_test_id('add').click()
            d=p.locator('#expense')
            for kind in ['subscription','contract','bill','other']:
                choose(p,d.get_by_test_id('type'),kind)
                for theme in ['dark','light']:
                    p.emulate_media(color_scheme=theme)
                    p.wait_for_selector('html[data-theme='+theme+']')
                    for width in WIDTHS:
                        p.set_viewport_size(dict(width=width,height=760))
                        fit(p)
                        assert d.get_by_test_id('type').evaluate("e=>e.scrollWidth<=e.clientWidth+1 && e.firstElementChild.scrollWidth<=e.firstElementChild.clientWidth+1")
            p.keyboard.press('Escape')
            d.wait_for(state='detached')
            p.get_by_test_id('language-toggle').click()

def legacy_restore(p):
    import json
    fixed(p)
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        p.get_by_test_id('settings').click()
        settings=p.locator('#settings')
        settings.get_by_text('Add Examples').click()
        p.locator('#confirmation .danger').click()
        p.wait_for_function("document.querySelector('#settings').getAttribute('aria-busy')==='false'")
        with p.expect_download() as result:settings.get_by_text('Export',exact=True).click()
        backup=json.loads(result.value.path().read_bytes())
        assert backup['version']==5
        backup['version']=4
        x=backup['data']['expenses'][0]
        x['type']='rent'
        def upload():
            settings.locator('input[type=file]').set_input_files(dict(name='legacy.json',mimeType='application/json',buffer=json.dumps(backup).encode()))
            p.locator('#restore').wait_for()
        upload()
        assert p.locator('#restore .primary').is_disabled()
        assert not p.locator('#restore details').count()
        p.keyboard.press('Escape')
        x['categoryId']='telecom'
        upload()
        assert p.locator('#restore .primary').is_disabled()
        assert p.locator('#restore details').count()==1
        p.locator('#restore .danger').click()
        p.locator('#confirmation .danger').click()
        p.locator('#restore').wait_for(state='detached')
        x['type']='contract'
        for _ in range(2):
            p.reload()
            p.get_by_test_id('edit').first.wait_for()
            assert records(p)==backup['data']
if __name__=='__main__':run([recommendations,field_layout,type_views,type_matrix,legacy_restore])
