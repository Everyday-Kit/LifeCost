from browser import run
from sample import fill,save,wait_ready,fixed
from fx_browser import records
from server import server
from pathlib import Path
import shutil,tempfile,subprocess
def revision(folder,number):
    # Rebuild entirely in a scratch checkout. Never change the checkout under test.
    for name in ['scripts','src','public']:shutil.copytree(name,folder/name)
    for name in ['index.html','vite.config.mjs','package.json','tsconfig.json']:shutil.copy(name,folder/name)
    (folder/'node_modules').symlink_to(Path('node_modules').resolve(),target_is_directory=True)
    (folder/'VERSION').write_text(number)
    subprocess.run(['npm','run','build'],cwd=folder,check=True,stdout=subprocess.DEVNULL)
    return folder/'dist'
def upgrade(p):
    with tempfile.TemporaryDirectory() as temp,server() as origin:
        fixed(p)
        previous=revision(Path(temp)/'previous','261231-001')
        broken=revision(Path(temp)/'broken','261231-002')
        (broken/'icon-192.png').write_bytes(b'invalid')
        origin.root=previous
        p.goto(origin.url)
        wait_ready(p)
        fill(p);save(p)
        p.get_by_test_id('due').click()
        p.locator('#adjust').get_by_text('−1',exact=True).click()
        p.locator('#adjust footer .primary').click()
        p.locator('#adjust').wait_for(state="detached")
        p.get_by_test_id("settings").click()
        p.get_by_text("Add Examples",exact=True).click()
        p.locator("#confirmation .danger").click()
        p.wait_for_function("document.querySelector('#settings').getAttribute('aria-busy')==='false'")
        p.keyboard.press('Escape')
        original=records(p)
        assert len(original["items"])==1 and original["expenses"][0]["overrides"]
        p.evaluate("async()=>{await caches.open('another-app')}")
        origin.root=broken
        result=p.evaluate("""async()=>{
         const r=await navigator.serviceWorker.ready
         return new Promise(resolve=>{
           r.onupdatefound=()=>{
             const w=r.installing
             w.onstatechange=()=>{if(['installed','redundant'].includes(w.state))resolve(w.state)}
           }
           r.update().catch(()=>resolve('failed'))
           setTimeout(()=>resolve('timeout'),10000)
         })
        }""")
        assert result=='redundant',result
        origin.down=True
        p.reload()
        p.get_by_test_id('edit').first.wait_for()
        assert p.locator('meta[name=version]').get_attribute('content')=='261231-001'
        origin.down=False
        q=p.context.new_page()
        q.goto(origin.url)
        q.get_by_test_id('edit').first.click()
        q.get_by_test_id('name').fill('Still editing')
        origin.root=Path('dist').resolve()
        p.get_by_test_id('settings').click()
        p.get_by_role('button',name='Check Updates',exact=True).click()
        p.get_by_role('button',name='Update and Reload',exact=True).click(timeout=12000)
        version=Path('VERSION').read_text().strip()
        p.wait_for_selector('meta[name=version][content="'+version+'"]',state='attached',timeout=15000)
        p.locator("article").filter(has_text="Apartment").wait_for()
        assert records(p)==original
        assert q.get_by_test_id('name').input_value()=='Still editing'
        assert p.evaluate("caches.has('another-app')")
        q.keyboard.press('Escape')
        q.locator('#confirmation .danger').click()
        q.reload()
        q.get_by_test_id('edit').first.wait_for()
        assert q.locator('meta[name=version]').get_attribute('content')==version
        origin.down=True
        for route in ['items','insights','overview','recurring']:
            p.goto(origin.url+'#'+route)
            p.reload()
            p.locator('main').get_by_text("Example · Camera" if route=='items' else "Apartment" if route=='recurring' else "CNY 7,999.00",exact=False).first.wait_for()
            assert records(p)==original
if __name__=='__main__':run([upgrade])
