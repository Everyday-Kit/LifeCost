from browser import run,WIDTHS,fit
from server import server
from upgrade import revision
from pathlib import Path
import tempfile

def footer(p):
    with server() as origin,tempfile.TemporaryDirectory() as temp:
        origin.root=revision(Path(temp)/'old','261231-071')
        p.goto(origin.url)
        status=p.locator('.release-status')
        def until(state):
            p.wait_for_selector('.release-status[data-state="'+state+'"]',state='attached',timeout=15000)
        until('ready')
        link=p.locator('.version-link')
        assert link.inner_text()=='261231-071'
        assert p.locator('.page-footer a').get_attribute('href')=='https://github.com/ChrisLee0'
        for w in WIDTHS:
            p.set_viewport_size(dict(width=w,height=520))
            p.evaluate('scrollTo(0,document.body.scrollHeight)')
            fit(p)
            if w<760:assert status.bounding_box()['y']+status.bounding_box()['height']<=p.locator('nav').bounding_box()['y']
        p.evaluate("""()=>{window.states=[];window.addEventListener('lc-offline',()=>{
          const s=document.querySelector('.release-status');
          states.push([s.dataset.state,s.textContent,document.querySelector('.version-link').disabled])
        })}""")
        before=link.bounding_box()
        link.click()
        until('latest')
        assert link.bounding_box()==before
        assert status.inner_text()=='Up to Date'
        assert ['checking','Checking',True] in p.evaluate('states')
        assert not any(row[0]=='downloading' for row in p.evaluate('states'))
        origin.down=True
        link.click()
        until('checkFailed')
        assert link.is_enabled()
        origin.down=False
        link.click()
        until('latest')
        # A corrupt deployment must never claim a complete cache or reload.
        origin.root=revision(Path(temp)/'invalid','261231-072')
        (origin.root/'icon.svg').write_bytes(b'wrong')
        link.click()
        until('checkFailed')
        assert ['downloading','Downloading',True] in p.evaluate('states')
        assert link.inner_text()=='261231-071'
        p.get_by_test_id('settings').click()
        assert 'failed' in p.locator('.version-row [role=status]').get_attribute('aria-label').lower()
        p.locator('#settings').get_by_text('简体中文').click()
        p.keyboard.press('Escape')
        assert '开发者' in p.locator('.page-footer').inner_text()
        origin.root=Path('dist').resolve()
        link.click()
        version=Path('VERSION').read_text().strip()
        p.wait_for_selector('meta[name=version][content="'+version+'"]',state='attached',timeout=18000)
        until('ready')
        assert link.inner_text()==version
        assert p.evaluate("""async()=>{const keys=(await caches.keys()).filter(x=>x.startsWith('lifecost:'));
          if(keys.length!==1)return -1;
          return (await (await caches.open(keys[0])).keys()).length}""")==sum(f.is_file() and f.name!='sw.js' for f in origin.root.rglob('*'))
        origin.down=True
        p.reload()
        until('ready')
        assert p.locator('.bar img').evaluate('e=>e.complete && e.naturalWidth>0')
if __name__=='__main__':run([footer])
