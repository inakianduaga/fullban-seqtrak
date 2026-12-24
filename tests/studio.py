"""Run with Python Playwright and installed Chromium or CHROMIUM=/path/to/chrome."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width,height in [(360,780),(384,824),(412,915),(780,360),(850,410),(915,412),(834,1194),(1194,834),(834,1210),(1210,834),(1280,720),(1366,768),(1440,900),(1920,1080),(2560,1440)]:
        page=browser.new_page(viewport=dict(width=width,height=height),has_touch=width<=1210)
        page.set_default_timeout(6000)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri())
        find=page.locator
        def send(*message):
            page.evaluate("d=>MIDIManager.inject(d)",list(message))
        if width<1100:
            find('[data-view=sound]').click()
            assert find('.mix-right').evaluate('e=>e.clientWidth>0 && e.scrollWidth<=e.clientWidth+1')
            find('[data-view=clips]').click()
            assert find('.mix-left').is_visible()
            find('[data-view=tracks]').click()
            assert find('.strip').first.bounding_box()['width']>=70
        else:
            assert find('.mix-left').is_visible() and find('.mix-right').is_visible()
            assert find('.strip').first.bounding_box()['width']>=54
            assert find('.mix-right').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        find('[data-page=controller]').click()
        if width>=1100:
            assert find('.st-edit').bounding_box()['x']>find('.st-deck').bounding_box()['x']
            assert find('#st-arm').bounding_box()['y']<height-44
        assert find('#page-controller').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        pads=find('#st-pads button')
        knobs=find('#st-knobs button')
        assert pads.count()==knobs.count()==8
        assert pads.last.bounding_box()['x']<knobs.first.bounding_box()['x']
        assert find('#st-keys i').count()==25
        assert find('#st-keys i.black').count()==10
        assert knobs.first.bounding_box()['height']>=35
        assert find('#st-keys').bounding_box()['y']>knobs.last.bounding_box()['y']
        send(0xe7,0,96)
        assert find('#st-stick').evaluate("e=>e.style.getPropertyValue('--x')")=='11%'
        find('#st-learn').click()
        send(0xb7,0x5b,0x56)
        assert 'Ch8 CC 91' in find('#st-title').inner_text()
        assert find('#st-knobs strong').first.inner_text()=='86'
        find('#st-target').select_option('74')
        page.evaluate('''() => {window.sent=[]; MIDIManager.sendCC=(...args)=>sent.push(args);
                       MIDIManager.isConnected=()=>true;}''')
        send(0xb7,91,80)
        assert page.evaluate('sent')==[]
        find('#st-arm').check()
        send(0xb7,91,82)
        assert page.evaluate('sent')==[[7,74,82]]
        page.evaluate('MIDIManager.isConnected=()=>false')
        find('[aria-label="Pad A1"]').click()
        find('#st-learn').click()
        send(0x90,60,22)
        assert 'Ch1 Note 60' in find('#st-title').inner_text()
        assert find('#st-pads .hit').count()==1
        find('#st-target').select_option('0')
        assert 'KICK' in find('[aria-label="Pad A1"] small').text_content()
        find('[aria-label="Bank B"]').click()
        assert find('[aria-label="Pad B1"]').is_visible()
        send(0x80,60,0)
        find('[aria-label="Bank A"]').click()
        assert find('#st-pads .hit').count()==0
        assert find('#st-target').input_value()=='0'
        assert page.evaluate('sent')==[[7,74,82]]
        assert find('#st-keys .lit').count()==0
        send(0x97,64,30)
        assert find('#st-keys .lit').count()==1
        send(0x87,64,0)
        assert find('#st-keys .lit').count()==0
        page.reload()
        find('[data-page=controller]').click()
        assert 'Ch8 CC 91' in find('#st-title').inner_text()
        assert not find('#st-arm').is_checked()
        find('[data-page=launch]').click()
        if height<=500:
            assert find('.pad64 .seq-step:visible').count()==16
            assert find('.pad64').bounding_box()['y']<=150
            keys=find('.pad-row').bounding_box()
            assert keys['y']+keys['height']<=find('#page-tabs').bounding_box()['y']
            assert find('.seq-tracks').evaluate('e=>e.scrollWidth<=e.clientWidth')
            patterns=find('.seq-patterns').bounding_box()
            assert patterns['x']+patterns['width']<=find('.seq-length').bounding_box()['x']
            find('#seq-more').click()
            assert find('.seq-bpm').is_visible() and find('.seq-edit .danger').first.is_visible()
            assert find('.lg-ms:visible').count()==11
            assert find('.lg-ms').evaluate_all('els=>els.every(e=>e.scrollWidth<=e.clientWidth)')
            find('#seq-more').click()
            assert not find('.seq-bpm').is_visible()
            find('[data-len="64"]').click()
            assert find('.pad64 .seq-step:visible').count()==64
        find('[data-len="128"]').click()
        find('[data-mode=roll]').first.click()
        if 'focused' not in find('#page-launch').get_attribute('class'):
            find('#focus-roll').click()
        assert find('.page-map button').count()==8
        if height<=500:
            rect=find('.pr-grid').bounding_box()
            assert rect['y']<155 and rect['height']>=height-150
            assert not find('#page-tabs').is_visible()
        find('.page-map button').last.click()
        page.wait_for_function("document.querySelector('.pr-scr').scrollLeft>100")
        assert find('#page-launch').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        find('.page-ops button').first.click()
        assert find('.pr-scr').evaluate('e=>e.scrollLeft')==0
        page.evaluate("""() => {
            const wrap=document.querySelector('.pr'), scr=wrap.querySelector('.pr-scr');
            wrap.querySelector('.page-strip').remove();
            window.writes=[];
            PatternPages.attach({wrap,scr,grid:wrap.querySelector('.pr-grid'),
              events:[{time:240,note:60,vel:22,gate:90}],total:15360,offset:0,
              pageTicks:1920,identity:'test',zoom:()=>{},commit:add=>{writes.push(add)}});
        }""")
        ops=find('.page-ops button')
        ops.nth(1).click()
        ops.nth(2).click()
        assert page.evaluate('writes')==[]
        find('.page-map button').nth(3).click()
        ops.nth(2).click()
        assert page.evaluate('writes[0]')==[dict(time=6000,note=60,vel=22,gate=90)]
        find('.page-map button').first.click()
        ops.nth(3).click()
        assert page.evaluate('writes[1][0].time')==2160
        assert not errors,errors
        print(width,height,'PASS')
        page.close()
    browser.close()
