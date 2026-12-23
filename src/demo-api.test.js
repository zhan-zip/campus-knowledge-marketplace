import { beforeEach, describe, expect, it, vi } from 'vitest'
import { catalog } from './lib/catalog.js'
import { pagesFor } from './lib/samples.js'
let demoApi

describe('Pages 本地演示交易流程', () => {
  beforeEach(async () => {
    localStorage.clear()
    vi.resetModules()
    demoApi = (await import('./lib/demo-api.js')).demoApi
  })

  it('无需服务端即可注册、协商、下单、付款并互评', async () => {
    const registration = await demoApi('/api/auth/register', {
      method: 'POST',
      body: { name: '演示买家', email: `buyer-${Date.now()}@example.test`, password: 'demo-pass-123' },
    })
    localStorage.setItem('zhiyu-token', registration.token)
    const market = await demoApi('/api/products?limit=40')
    expect(market.products).toHaveLength(catalog.length)
    for (const p of market.products) expect(pagesFor(p)).toHaveLength(3)
    const product = market.products[0]
    expect((await demoApi(`/api/favorites/${product.id}`, { method: 'PUT' })).saved).toBe(true)
    const conversation = await demoApi('/api/conversations', { method: 'POST', body: { productId: product.id } })
    await demoApi(`/api/conversations/${conversation.conversationId}/messages`, {
      method: 'POST',
      body: { content: '你好，想了解校内交接。' },
    })
    const created = await demoApi(`/api/conversations/${conversation.conversationId}/orders`, {
      method: 'POST',
      body: { campus: '知遇大学', meetupNote: '图书馆门口' },
    })
    expect(created.order.status).toBe('awaiting-payment')

    const seller = await demoApi('/api/auth/login', {
      method: 'POST',
      body: { email: 'seller-1@demo.zhiyu.local', password: 'demo123456' },
    })
    localStorage.setItem('zhiyu-token', seller.token)
    expect((await demoApi(`/api/orders/${created.order.id}/confirm`, { method: 'POST', body: {} })).ok).toBe(true)
    localStorage.setItem('zhiyu-token', registration.token)
    expect((await demoApi(`/api/orders/${created.order.id}/pay`, { method: 'POST', body: {} })).simulated).toBe(
      true,
    )
    localStorage.setItem('zhiyu-token', seller.token)
    await demoApi(`/api/orders/${created.order.id}/confirm`, { method: 'POST', body: {} })
    localStorage.setItem('zhiyu-token', registration.token)
    await demoApi(`/api/orders/${created.order.id}/reviews`, {
      method: 'POST',
      body: { rating: 5, content: '交接顺利。' },
    })
    localStorage.setItem('zhiyu-token', seller.token)
    await demoApi(`/api/orders/${created.order.id}/reviews`, {
      method: 'POST',
      body: { rating: 5, content: '沟通顺畅。' },
    })
    expect((await demoApi('/api/tree')).reviews).toHaveLength(2)
  })

  it('先付款，拒绝后重开，再付款交接，双方各评价一次', async () => {
    const login = async (n) => {
      const data = await demoApi('/auth/login', {
        method: 'POST',
        body: { email: 'seller-' + n + '@demo.zhiyu.local', password: 'demo123456' },
      })
      localStorage.setItem('zhiyu-token', data.token)
    }
    const post = (path, body = {}) => demoApi(path, { method: 'POST', body })
    const p = (await demoApi('/products/demo-product-3')).product
    const body = { productId: p.id, campus: p.campus, meetupNote: '周五在图书馆', amount: p.price }
    await login(3)
    await expect(post('/checkout', body)).rejects.toMatchObject({ status: 403 })
    await login(2)
    await expect(post('/checkout', { ...body, amount: 0 })).rejects.toMatchObject({ status: 409 })
    await expect(post('/checkout', { ...body, meetupNote: '' })).rejects.toMatchObject({ status: 400 })
    const { order } = await post('/checkout', body)
    expect(order.paymentReference).toMatch(/^SIM-/)
    expect(order.status).toBe('paid')
    await expect(post('/checkout', body)).rejects.toMatchObject({ status: 409 })
    await expect(post('/orders/' + order.id + '/confirm')).rejects.toMatchObject({ status: 403 })
    await expect(post('/orders/' + order.id + '/reviews', { rating: 5 })).rejects.toMatchObject({ status: 409 })
    await login(3)
    const thread = '/conversations/' + order.conversationId + '/messages'
    expect((await demoApi(thread)).messages.at(-1).content).toContain('已模拟付款')
    await post('/orders/' + order.id + '/reject')
    expect((await demoApi(thread)).messages.at(-1).content).toContain('模拟款项已退回')
    expect((await demoApi('/products/' + p.id)).product.status).toBe('available')
    await login(2)
    const next = (await post('/checkout', body)).order
    expect(next.conversationId).toBe(order.conversationId)
    await login(3)
    await post('/orders/' + next.id + '/confirm')
    expect((await demoApi('/products/' + p.id)).product.status).toBe('sold')
    const review = '/orders/' + next.id + '/reviews'
    await post(review, { rating: 5 })
    await expect(post(review, { rating: 4 })).rejects.toMatchObject({ status: 409 })
    await login(2)
    expect((await demoApi(thread)).orders.find((o) => o.id === next.id).hasReviewed).toBe(false)
    await post(review, { rating: 4 })
    expect((await demoApi(thread)).orders.find((o) => o.id === next.id).hasReviewed).toBe(true)
  })

  it('按空行分页，长段落自动拆页，无样例时只展示商品介绍', () => {
    expect(pagesFor({ description: '介绍' })).toEqual([{ title: '内容介绍', text: '介绍' }])
    expect(pagesFor({ preview: '题目\n内容\n\n第二页' })).toHaveLength(2)
    expect(pagesFor({ preview: '字'.repeat(530) })).toHaveLength(3)
  })
})
