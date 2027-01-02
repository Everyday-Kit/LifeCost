from browser import run
from sample import fill,save,wait_ready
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
        previous=revision(Path(temp)/'previous','261231-001')
        broken=revision(Path(temp)/'broken','261231-002')
        (broken/'icon-192.png').write_bytes(b'invalid')
        origin.root=previous
        p.goto(origin.url)
        wait_ready(p)
        fill(p);save(p)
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
        p.get_by_test_id('edit').wait_for()
        assert p.locator('meta[name=version]').get_attribute('content')=='261231-001'
        origin.down=False
        q=p.context.new_page()
        q.goto(origin.url)
        q.get_by_test_id('edit').click()
        q.get_by_test_id('name').fill('Still editing')
        origin.root=Path('dist').resolve()
        p.get_by_test_id('settings').click()
        p.get_by_role('button',name='Check Updates',exact=True).click()
        p.get_by_role('button',name='Update and Reload',exact=True).click(timeout=12000)
        version=Path('VERSION').read_text().strip()
        p.wait_for_selector('meta[name=version][content="'+version+'"]',state='attached',timeout=15000)
        assert p.locator('article').inner_text().startswith('Apartment')
        assert q.get_by_test_id('name').input_value()=='Still editing'
        assert p.evaluate("caches.has('another-app')")
        q.keyboard.press('Escape')
        q.locator('#confirmation .danger').click()
        q.reload()
        q.get_by_test_id('edit').wait_for()
        assert q.locator('meta[name=version]').get_attribute('content')==version
if __name__=='__main__':run([upgrade])
