from playwright.sync_api import sync_playwright
import sys
from pathlib import Path

# 使用独立浏览器上下文，不会写入用户的日常浏览器。
Path('.local').mkdir(exist_ok=True)
url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4173/campus-knowledge-marketplace/'
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w in [1366, 390]:
        page = b.new_page(viewport={'width': w, 'height': 860}, has_touch=True, service_workers='allow')
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.on('console', lambda msg: print('控制台', msg.text[:200]) if msg.type in ('warning', 'error') else None)
        page.set_default_timeout(4500)

        def loc(q):
            return page.locator(q).first

        def click(q):
            loc(q).click()

        def btn(name):
            page.get_by_role('button', name=name, exact=True).first.click()

        def snap(name):
            page.wait_for_timeout(260)
            page.screenshot(path=f'.local/{name}{w}.png')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

        def state():
            return page.evaluate("JSON.parse(localStorage.getItem('zhiyu-pages-demo-v1'))")

        def nav(path):
            page.goto(url + '#/' + path, wait_until='domcontentloaded')

        try:
            nav('')
            loc('.read-tag').wait_for(timeout=18000)
            page.evaluate('navigator.serviceWorker.ready.then(s=>s.scope)')
            snap('home')
            nav('market')
            loc('.market-results').wait_for()
            snap('market')
            click('.read-tag')
            btn('下一页')
            snap('reader')
            page.keyboard.press('ArrowRight')
            assert '考前自测' in loc('.paper h3').inner_text()
            btn('直接拍下')
            btn('体验买家')
            loc('.payment').wait_for()
            snap('pay')
            click('.pay-wrap form button')
            snap('wallet')
            btn('演示支付失败')
            assert not state() or len(state()['orders']) == 0
            btn('重新支付')
            click('.pay-wrap .button-dark')
            loc('.order-card').wait_for()
            snap('buyer')
            btn('切换为卖家')
            btn('拒绝并模拟退款')
            btn('再想想')
            btn('拒绝并模拟退款')
            btn('确认退款')
            loc('.status-rejected').wait_for()
            assert state()['products'][0]['status'] == 'available'
            btn('切换为买家')
            btn('商量好了，拍下')
            click('.pay-wrap form button')
            click('.pay-wrap .button-dark')
            loc('.status-paid').wait_for()
            btn('切换为卖家')
            loc('.order-actions .reject-button').wait_for()
            snap('seller')
            btn('确认校内交接')
            btn('确认已交接')
            loc('.review-compose input').fill('第一次评价，买家很准时。')
            snap('review')
            btn('发布评价')
            loc('.review-card').wait_for()
            nav('messages')
            click('.conversation-item')
            btn('切换为买家')
            btn('写下评价')
            loc('.review-compose input').fill('笔记很清楚')
            btn('发布评价')
            page.wait_for_function("document.querySelectorAll('.review-card').length===2")
            assert len(state()['orders']) == 2 and len(state()['reviews']) == 2
            nav('market')
            loc('.product-card h3 button').wait_for()
            page.locator('.product-card h3 button').nth(1).click()
            snap('detail')
            btn('加入购物车')
            nav('market')
            page.locator('.product-card h3 button').nth(2).click()
            btn('加入购物车')
            page.reload()
            click('.bag-button')
            loc('.cart-item input').check()
            snap('cart')
            btn('私信卖家')
            loc('.message-composer input').fill('明天见')
            btn('发送消息')
            page.locator('.message-bubble').filter(has_text='明天见').first.wait_for()
            btn('回购物车')
            btn('拍下所选')
            click('.pay-wrap form button')
            click('.pay-wrap .button-dark')
            loc('.status-paid').wait_for()
            click('.bag-button')
            loc('.cart-item').wait_for()
            assert page.locator('.cart-item').count() == 1
            btn('关闭购物车')
            if w < 700:
                btn('返回消息列表')
                loc('.conversation-item').wait_for()
                assert not loc('.chat-top').is_visible()
            click('.publish-top')
            loc('.publish-form input').fill('测试我自己的商品')
            loc('.price-field input').fill('13.50')
            loc('.publish-form textarea').fill('这是一份用于展示的校园走读手册，有试读内容。')
            page.locator('.publish-form textarea').nth(1).fill('试读第一段\n\n这是第二页。')
            btn('发布前预览')
            btn('下一页')
            assert '第二页' in loc('.paper').inner_text()
            btn('继续编辑')
            snap('publish')
            click('.publish-submit')
            page.get_by_role('button', name='测试我自己的商品', exact=True).first.wait_for()
            nav('profile')
            btn('下架')
            btn('重新上架')
            snap('profile')
            page.context.set_offline(True)
            page.reload()
            loc('.profile-tabs').wait_for()
            nav('market')
            click('.read-tag')
            loc('.paper').wait_for()
            assert not errors, errors
            print('通过', w, flush=True)
        except Exception:
            print(errors, page.url, page.locator('body').inner_text()[-600:])
            snap('error')
            raise
        finally:
            page.close()
    b.close()
