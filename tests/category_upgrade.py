"""Older snapshots must stay editable offline without reseeding deleted categories."""
import json
from browser import run,fit
from server import server
from sample import fixed,wait_ready
from fx_browser import records

def category_upgrade(p):
    fixed(p)
    p.set_viewport_size(dict(width=320,height=720))
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        def options(dialog):
            dialog.get_by_role('combobox',name='Category',exact=True).click()
            rows=p.locator('[role=option]')
            assert rows.evaluate_all("nodes=>nodes.every(n=>n.querySelector('svg path')?.getTotalLength()>0)")
            ids=rows.evaluate_all("nodes=>nodes.map(n=>n.dataset.value)")
            fit(p)
            p.keyboard.press('Escape')
            return ids
        p.get_by_test_id('add').click()
        bills=options(p.locator('#expense'))
        p.keyboard.press('Escape')
        p.get_by_role('link',name='Items').click()
        p.get_by_text('Add Item').click()
        goods=options(p.locator('#item'))
        assert len(bills)==15 and len(goods)==17
        assert set(bills)&set(goods)=={'other','health','transport','pets'}
        assert 'devices' in goods and 'housing' in bills
        p.keyboard.press('Escape')
        origin.down=True
        p.get_by_test_id('settings').click()
        d=p.locator('#settings')
        def download():
            with p.expect_download() as r:d.get_by_text('Export',exact=True).click()
            return json.loads(r.value.path().read_bytes())
        def upload(obj):
            d.locator('input[type=file]').set_input_files(dict(name='older.json',mimeType='application/json',buffer=json.dumps(obj).encode()))
            p.locator('#restore').wait_for()
        def replace():
            p.locator('#restore .danger').click()
            p.locator('#confirmation .danger').click()
            p.locator('#restore').wait_for(state='detached')
        old=download()
        old['version']=2
        old['data']['categories']=[old['data']['categories'][0],dict(id='digital',name='Studio',icon='overview'),dict(id='user',name='家电',icon='items')]
        upload(old)
        replace()
        migrated=download()
        assert migrated['version']==5
        cats=migrated['data']['categories']
        assert cats[:3]==old['data']['categories']
        assert not {'home','housing','appliances'}.intersection(c['id'] for c in cats)
        d.get_by_text('Preferences',exact=True).click()
        d.get_by_role('button',name='Categories').click()
        m=p.locator('#categories')
        m.get_by_text('Phones & Computers',exact=True).locator('..').get_by_role('button').click()
        p.locator('#category').get_by_text('Delete',exact=True).click()
        p.locator('#confirmation .danger').click()
        p.locator('#category').wait_for(state='detached')
        p.reload()
        p.get_by_text('Add Item').wait_for()
        p.get_by_test_id('settings').click()
        deleted=download()
        assert deleted['data']['categories']==[c for c in cats if c['id']!='devices']
        upload(old)
        assert p.locator('#restore .primary').is_disabled()
        p.keyboard.press('Escape')
        upload(deleted)
        replace()
        p.reload()
        p.get_by_text('Add Item').wait_for()
        assert records(p)==deleted['data']
if __name__=='__main__':run([category_upgrade])
