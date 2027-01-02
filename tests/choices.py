from browser import DEV, WIDTHS, fit, run

def choices(p):
    for i,width in enumerate(WIDTHS):
        p.set_viewport_size(dict(width=width,height=680))
        p.goto(DEV+'gallery.html')
        p.get_by_test_id('nested').wait_for()
        p.locator('fieldset').first.locator('label').nth(i%2).click()
        p.locator('fieldset').nth(1).locator('label').nth(1+i%2).click()
        group=p.locator('section').filter(has=p.locator('.combo')).first
        icons=group.locator('.pure-select').first
        icons.click()
        panel=p.get_by_role('listbox')
        assert icons.evaluate("""e=>{
            const b=e.getBoundingClientRect(),s=getComputedStyle(e)
            const a=document.getElementById(e.getAttribute('aria-controls')).getBoundingClientRect()
            return b.height===34 && s.outlineWidth==='2px' && s.outlineOffset==='1px' &&
             s.borderRadius==='8px' && e.querySelectorAll('svg').length===3 &&
             getComputedStyle(e.querySelector('.select-end')).borderInlineStartWidth==='1px' &&
             e.querySelector('.select-end').offsetWidth===28 &&
             Math.abs(a.width-b.width)<1 && a.height<=innerHeight*.6 && a.top>=0 && a.bottom<=innerHeight
        }""")
        assert panel.get_by_role('group').count()==2
        assert panel.locator('[aria-disabled=true]').evaluate("e=>(getComputedStyle(e).userSelect||getComputedStyle(e).webkitUserSelect)==='none'")
        panel.locator('[aria-disabled=true]').click(force=True)
        assert panel.count()==1
        p.keyboard.press('ArrowDown')
        p.keyboard.press('Enter')
        assert icons.evaluate("e=>e.value==='other'&&document.activeElement===e")
        icons.click()
        p.mouse.click(1,1)
        assert panel.count()==0
        assert group.locator('button:disabled').count()==1
        invalid=group.locator('[aria-invalid=true]')
        invalid.click()
        assert invalid.evaluate("""e=>{
            const s=getComputedStyle(e),probe=document.createElement('span')
            probe.style.color='var(--danger)'
            e.append(probe)
            const danger=getComputedStyle(probe).color
            probe.remove()
            return s.outlineColor===danger && s.borderTopColor===danger
        }""")
        assert panel.inner_text()
        p.keyboard.press('Tab')
        year=group.locator('button.pure-select').last
        year.click()
        assert 1<panel.get_by_role('option').count()<24
        assert panel.locator('[aria-selected=true]').inner_text()=='2027'
        assert panel.evaluate('e=>Array.from(e.children[0].children,(o)=>+o.dataset.value).every((v,i,a)=>!i||v>a[i-1])')
        for key,value in [('End','9999'),('Home','1000')]:
            p.keyboard.press(key)
            assert panel.locator('.active').inner_text()==value
        p.keyboard.type('2028')
        p.keyboard.press('Enter')
        assert year.inner_text()=='2028'
        fit(p)
        field=group.locator('.combo input').first
        result=group.locator('output').first
        field.click()
        assert field.evaluate("""e=>getComputedStyle(e).userSelect!=='none' &&
            getComputedStyle(e).outlineStyle==='none' && getComputedStyle(e.parentElement).outlineWidth==='2px' &&
            getComputedStyle(e.parentElement.querySelector('button')).borderInlineStartWidth==='1px' &&
            e.parentElement.offsetHeight===34""")
        field.evaluate("""e=>{
          e.dispatchEvent(new CompositionEvent('compositionstart'))
          e.value='ju'
          e.dispatchEvent(new InputEvent('input',{isComposing:true}))
          e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true}))
        }""")
        assert not result.inner_text() and not panel.count()
        field.evaluate("""(e,v)=>{e.value=v;e.dispatchEvent(new CompositionEvent('compositionend',{data:v}))}""",'居家' if i%2 else 'Home')
        assert panel.get_by_role('option').count()==1
        p.keyboard.press('Enter')
        assert result.inner_text().endswith('home')
        field.fill('名称' if i%2 else 'Name')
        p.keyboard.press('Tab')
        assert result.inner_text().startswith('自定义' if i%2 else 'Custom')
        field.fill('home 🐟')
        assert not panel.get_by_role('option').count()
        p.keyboard.press('Enter')
        assert result.inner_text().endswith('home 🐟')
        strict=group.locator('.combo input').last
        strict.fill('unknown')
        p.keyboard.press('Tab')
        assert not strict.input_value()
        field.fill('test')
        p.keyboard.press('Escape')
        assert field.input_value()=='home 🐟'
        field.fill('名称' if i%2 else 'Name')
        panel.locator('[data-value=b]').click()
        assert result.inner_text().endswith(' · b')
        field.click()
        field.evaluate("e=>e.disabled=true")
        panel.wait_for(state='detached')
        assert field.get_attribute('aria-expanded')=='false'
        if width==320:
            p.get_by_test_id('nested').click()
            p.get_by_test_id('child').click()
            nested=p.locator('#example2 .combo input')
            nested.click()
            assert p.locator('#example2 [role=listbox]').count()==1
            p.set_viewport_size(dict(width=320,height=420))
            p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            assert panel.count()==1 and panel.evaluate("e=>e.getBoundingClientRect().bottom<=innerHeight")
            p.keyboard.press('Escape')
            assert p.locator('#example2').count() and not panel.count()
            nested.click()
            p.evaluate('history.back()')
            p.wait_for_selector('#example2',state='detached')
            assert not panel.count()
            p.keyboard.press('Escape')
def touch(p):
    ctx=p.context.browser.new_context(viewport=dict(width=360,height=740),has_touch=True,is_mobile=True)
    try:
        q=ctx.new_page()
        q.set_default_timeout(4000)
        q.goto(DEV+'gallery.html')
        g=q.locator('section').filter(has=q.locator('.combo')).first
        icons=g.locator('.pure-select').first
        icons.tap()
        q.get_by_role('option').filter(has_text='Other').tap()
        assert icons.evaluate("e=>e.value==='other'")
        g.locator('.combo button').tap()
        assert q.evaluate("document.activeElement.tagName!=='INPUT'")
        q.locator('[role=option][data-value=home]').tap()
        assert g.locator('output').first.inner_text().endswith('home')
        g.locator('.combo input').first.tap()
        q.locator('[role=option][data-value=other]').tap()
        assert g.locator('output').first.inner_text().endswith('other')
    finally:
        ctx.close()
if __name__=='__main__':run([touch,choices])
