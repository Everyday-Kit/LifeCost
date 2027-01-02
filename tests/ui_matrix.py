"""Actual computed styles, independent of text metrics and translated labels."""
from browser import APP,DEV,WIDTHS,fit,run

def code_geometry(p,control):
    control.click()
    panel=p.locator('[role=listbox]')
    assert panel.evaluate("""e=>{
      const a=document.querySelector('[aria-controls="'+e.id+'"]');
      const b=n=>n.getBoundingClientRect(), mid=r=>r.left+r.width/2;
      function text(n){
        const r=document.createRange();
        r.selectNodeContents(n.querySelector('.grow'));
        return r.getBoundingClientRect();
      }
      return b(a).width===b(e).width && b(a).left===b(e).left
        && Math.abs(mid(text(a))-(b(a).left+b(a.lastChild).left)/2)<1
        && [...e.querySelectorAll('[role=option]')].every(n=>{
          const mark=n.querySelector('svg'), t=text(n);
          return Math.abs(mid(t)-mid(b(e)))<1 && (!mark||b(mark).left>=t.right);
        });
    }""")
    p.keyboard.press('Escape')

def matrix(p):
    p.goto(DEV+"gallery.html")
    p.get_by_test_id("nested").wait_for()
    assert p.locator(".split").filter(has_text="Service Expires").last.evaluate("e=>e.children.length===2 && e.lastElementChild.innerText==='2027-01-31'")
    for language in range(2):
        p.locator('fieldset').first.locator('label').nth(language).click()
        for theme in (1,2):
            p.locator('fieldset').nth(1).locator('label').nth(theme).click()
            for width in WIDTHS:
                p.set_viewport_size(dict(width=width,height=736))
                p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
                fit(p)
                code_geometry(p,p.locator(".pure-select.toolbar"))
                defects=p.evaluate("""()=>{
                  const errors=[];
                  for(const [selector,h,size,weight] of [
                    ['.toolbar',40,13,600],['button.compact',28,12,600],
                    ['.version-row button',34,13,600],['.pure-select:not(.toolbar),.combo',34,14,400],['.pure-select.toolbar',40,13,600],
                    ['input[type=text]:not(.combo input),input[type=search]',34,14,400],
                    ['label,legend,.control-label',0,14,600]]) {
                    const nodes=document.querySelectorAll(selector);
                    if(!nodes.length)errors.push(selector);
                    for(const node of nodes){
                     const css=getComputedStyle(node);
                     if((h && node.offsetHeight!==h)||css.fontSize!==size+'px'||+css.fontWeight!==weight)
                       errors.push([selector,node.className,node.offsetHeight,css.fontSize,css.fontWeight]);
                    }
                  }
                  for(const el of document.querySelectorAll('.version-row,.panel,.combo,.pure-select,button')){
                    if(el.scrollWidth>el.clientWidth+1)errors.push([el.className,el.scrollWidth,el.clientWidth]);
                  }
                  return errors;
                }""")
                assert not defects,(language,theme,width,defects)
            assert p.locator('.combo input:disabled').count()==1
            assert p.locator('.combo button:disabled').count()==1
            for contrast in ['more','no-preference']:
                p.emulate_media(contrast=contrast)
                assert p.locator('.pure-select').first.evaluate("""(el,expected)=>{
                    const high=matchMedia('(prefers-contrast: more)').matches;
                    if(expected && !high)return false;
                    const probe=document.createElement('span');
                    probe.style.color=high?'var(--contrast-border)':'var(--border)';
                    document.body.append(probe);
                    const same=getComputedStyle(probe).color===getComputedStyle(el).borderTopColor;
                    probe.remove();
                    return same;
                }""",contrast=='more')
    if p.context.browser.browser_type.name=='chromium':
        p.emulate_media(forced_colors='active')
        assert p.evaluate("matchMedia('(forced-colors: active)').matches")
        p.locator('input[type=search]').focus()
        assert p.locator(':focus').evaluate("e=>getComputedStyle(e).outlineWidth==='2px'")
        fit(p)

def brand(p):
    p.goto(APP)
    p.get_by_test_id('add').wait_for()
    assert p.evaluate("""async()=>{
      const logo=document.querySelector('.bar img');
      await logo.decode();
      const icon=document.querySelector('link[rel=icon]');
      if(logo.src!==icon.href||logo.width!==32||logo.height!==32)return false;
      const text=document.createRange();text.selectNode(logo.nextSibling);
      const a=logo.getBoundingClientRect(),b=text.getBoundingClientRect();
      if(Math.abs(a.top+a.height/2-b.top-b.height/2)>3)return false;
      for (const theme of ['dark','light']){
        document.documentElement.dataset.theme=theme;
        if((getComputedStyle(logo).filter==='none')!==(theme==='light'))return false;
      }
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      for(const n of [16,32]){
        canvas.width=canvas.height=n;ctx.drawImage(logo,0,0,n,n);
        const data=ctx.getImageData(0,0,n,n).data;
        if(data[3] || data.filter((v,i)=>i%4===3 && v===0).length<n*n*.25)return false;
        if(data.filter((v,i)=>i%4===0 && v<140 && data[i+3]>128).length<n*n*.12)return false;
      }
      return true;
    }""")
def shell_matrix(p):
    from server import server
    from sample import wait_ready
    with server() as origin:
        p.goto(origin.url)
        wait_ready(p)
        origin.down=True
        toggle=p.get_by_test_id('language-toggle')
        base=p.get_by_test_id('base')
        for theme in ['light','dark']:
            p.emulate_media(color_scheme=theme)
            p.wait_for_selector('html[data-theme='+theme+']')
            for width in WIDTHS:
                p.set_viewport_size(dict(width=width,height=736))
                initial=base.bounding_box()
                for glyph in ['中','EN']:
                    assert toggle.inner_text()==glyph
                    assert base.bounding_box()==initial
                    assert p.locator('header img').bounding_box()['y']==initial['y']+4
                    assert toggle.bounding_box()['y']==initial['y']
                    assert 'Frankfurter v2' in p.locator('.footer-rates').inner_text()
                    assert 'Frankfurter' not in p.locator('main').inner_text()
                    code_geometry(p,base)
                    fit(p)
                    toggle.click()

if __name__=='__main__':run([brand,matrix,shell_matrix])
