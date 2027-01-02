from browser import DEV,choose,fit,run

def calendar(p):
    p.set_viewport_size(dict(width=320,height=700))
    p.goto(DEV+'gallery.html')
    outer=p.locator('main .date-row input')
    p.locator('main .date-row button').click()
    dialog=p.locator('#picker')
    month=dialog.get_by_role('combobox',name='Month',exact=True)
    year=dialog.get_by_role('combobox',name='Year',exact=True)
    assert dialog.get_by_role('combobox').first.get_attribute('aria-label')=='Month'
    assert not dialog.locator('input,select').count()
    assert dialog.get_by_role('combobox').count()==2
    year.click()
    panel=dialog.get_by_role('listbox')
    assert panel.locator('[aria-selected=true]').evaluate("""e=>{
        const box=e.getBoundingClientRect(), list=e.closest('[role=listbox]').getBoundingClientRect()
        return e.textContent==='2024' && box.top>=list.top && box.bottom<=list.bottom && e.getAttribute('aria-setsize')==='9000'
    }""")
    p.keyboard.press('Escape')
    assert year.evaluate("e=>e===document.activeElement&&!e.closest('dialog').inert")
    year.click()
    p.mouse.click(2,2)
    assert dialog.count() and not panel.count()
    for key,n,m in [('Home','1000','1'),('End','9999','12')]:
        year.click()
        p.keyboard.press(key)
        p.keyboard.press('Enter')
        assert year.inner_text()==n
        choose(p,month,m)
        assert dialog.locator('.calendar-nav .square').nth(int(m=='12')).is_disabled()
        assert outer.input_value()=='2024-02-29'
        fit(p)
    year.click()
    panel.evaluate("e=>e.scrollTop=0")
    panel.locator('[data-value="1001"]').click()
    assert year.inner_text()=='1001'
    p.keyboard.press('Escape')
    assert outer.input_value()=='2024-02-29'
    p.get_by_test_id('nested').click()
    date=p.locator('#example1 .date-row')
    date.locator('button').click()
    year.click()
    assert panel.get_by_role('option').all_inner_texts()==['2026','2027','2028']
    panel.locator('[data-value="2026"]').click()
    assert month.inner_text()=='Dec'
    month.click()
    assert panel.locator('[aria-disabled=true]').count()==11
    p.keyboard.press('Escape')
    choose(p,year,'2028')
    assert month.inner_text()=='Feb'
    month.click()
    assert panel.locator('[aria-disabled=true]').count()==10
    p.keyboard.press('Escape')
    assert not dialog.locator('[aria-pressed=true]').count()
    dialog.locator('[data-day="2028-02-29"]').click()
    assert date.locator('input').input_value()=='2027-01-01'
    dialog.locator('footer .primary').click()
    assert date.locator('input').input_value()=='2028-02-29'
    date.locator('button').click()
    dialog.get_by_text('Today',exact=True).click()
    assert dialog.locator('[data-day="2027-01-01"]').get_attribute('aria-pressed')=='true'
    dialog.get_by_text('Clear',exact=True).click()
    assert not date.locator('input').input_value()
if __name__=='__main__':run([calendar])
