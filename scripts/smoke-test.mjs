import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { pool } from '../server/db.js'

const apiBase = process.env.SMOKE_API_URL || 'http://127.0.0.1:3001'
const created = { users: [], products: [], conversations: [], orders: [] }
const assert = (condition, message) => {
  if (!condition) throw new Error(`联调未通过：${message}`)
}

async function request(method, path, token, body) {
  const response = await fetch(`${apiBase}${path}`, {
    method,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  return { status: response.status, data: await response.json().catch(() => ({})) }
}

async function register(name, email) {
  const response = await request('POST', '/api/auth/register', null, {
    name,
    email,
    password: 'SmokeTest-2026',
  })
  if (response.data.user?.id) created.users.push(response.data.user.id)
  assert(response.status === 201, `注册测试账号（HTTP ${response.status}）`)
  return response.data
}

async function publish(token, title) {
  const response = await request('POST', '/api/products', token, {
    title,
    category: 'study-notes',
    description: '用于验证校园交易流程的课程笔记与复习资料。',
    preview: '试读第一段\n\n试读第二段',
    price: 12.5,
    coverUrl: 'https://example.com/smoke-test-cover.png',
    conditionLabel: '联调资料',
  })
  if (response.data.product?.id) created.products.push(response.data.product.id)
  assert(response.status === 201, `发布测试商品（HTTP ${response.status}）`)
  return response.data.product
}

async function startConversation(token, productId) {
  const response = await request('POST', '/api/conversations', token, { productId })
  if (response.data.conversationId && !created.conversations.includes(response.data.conversationId)) {
    created.conversations.push(response.data.conversationId)
  }
  assert([200, 201].includes(response.status), `创建私信会话（HTTP ${response.status}）`)
  return response.data.conversationId
}

async function createOrder(token, conversationId) {
  const response = await request('POST', `/api/conversations/${conversationId}/orders`, token, {
    campus: '联调校区',
    meetupNote: '图书馆门口',
  })
  if (response.data.order?.id) created.orders.push(response.data.order.id)
  assert(response.status === 201, `买家发起订单（HTTP ${response.status}）`)
  return response.data.order
}

const suffix = randomUUID().slice(0, 8)

try {
  let response = await request('GET', '/api/favorites')
  assert(response.status === 401, '未登录时阻止读取收藏夹')

  const seller = await register('联调卖家', `seller-${suffix}@example.test`)
  const buyer = await register('联调买家', `buyer-${suffix}@example.test`)
  const secondBuyer = await register('回退测试买家', `buyer2-${suffix}@example.test`)

  const product = await publish(seller.token, `闭环测试商品 ${suffix}`)
  response = await request('PUT', `/api/favorites/${product.id}`, buyer.token)
  assert(response.status === 200 && response.data.saved, '收藏商品')
  response = await request('PUT', `/api/favorites/${product.id}`, buyer.token)
  assert(response.status === 200 && !response.data.saved, '取消收藏')

  const conversationId = await startConversation(buyer.token, product.id)
  response = await request('POST', `/api/conversations/${conversationId}/messages`, buyer.token, {
    content: '你好，我想了解这份资料的校内交接方式。',
  })
  assert(response.status === 201, '发送协商私信')
  response = await request('GET', `/api/conversations/${conversationId}/messages`, secondBuyer.token)
  assert(response.status === 404, '阻止会话外用户读取私信')

  const order = await createOrder(buyer.token, conversationId)
  assert(order.status === 'awaiting-payment', '订单创建状态')
  response = await request('POST', `/api/orders/${order.id}/pay`, buyer.token, {})
  assert(response.status === 409, '卖家确认前阻止付款')
  response = await request('POST', `/api/orders/${order.id}/confirm`, seller.token, {})
  assert(response.status === 200, '卖家确认交易信息')
  response = await request('POST', `/api/orders/${order.id}/pay`, buyer.token, {})
  assert(response.status === 200 && response.data.simulated, '买家模拟付款')
  response = await request('POST', `/api/orders/${order.id}/confirm`, seller.token, {})
  assert(response.status === 200, '卖家确认线下交接')

  response = await request('POST', `/api/orders/${order.id}/reviews`, buyer.token, {
    rating: 5,
    content: '资料清晰，交接顺利。',
  })
  assert(response.status === 201, '买家评价')
  response = await request('POST', `/api/orders/${order.id}/reviews`, seller.token, {
    rating: 5,
    content: '沟通友好，顺利完成。',
  })
  assert(response.status === 201, '卖家评价')
  response = await request('POST', `/api/orders/${order.id}/reviews`, buyer.token, {
    rating: 5,
    content: '重复评价',
  })
  assert(response.status === 409, '阻止同一订单重复评价')

  let [rows] = await pool.execute('SELECT status FROM orders WHERE id=?', [order.id])
  assert(rows[0]?.status === 'confirmed', '已完成订单状态')
  ;[rows] = await pool.execute('SELECT status FROM products WHERE id=?', [product.id])
  assert(rows[0]?.status === 'sold', '完成交易后的商品状态')
  response = await request('PATCH', `/api/products/${product.id}`, seller.token, { status: 'available' })
  assert(response.status === 409, '阻止重新上架已完成交易的商品')

  const rejectedProduct = await publish(seller.token, `拒绝回退测试商品 ${suffix}`)
  response = await request('PATCH', `/api/products/${rejectedProduct.id}`, seller.token, { status: 'hidden' })
  assert(response.status === 200, '卖家可收起可售商品')
  response = await request('PATCH', `/api/products/${rejectedProduct.id}`, seller.token, { status: 'available' })
  assert(response.status === 200, '卖家可重新开放已收起商品')
  response = await request('GET', '/api/products/' + rejectedProduct.id, buyer.token)
  assert(response.data.product.preview === rejectedProduct.preview, '重新上架保留试读')
  const rejectedConversation = await startConversation(secondBuyer.token, rejectedProduct.id)
  const rejectedOrder = await createOrder(secondBuyer.token, rejectedConversation)
  response = await request('PATCH', `/api/products/${rejectedProduct.id}`, seller.token, { status: 'hidden' })
  assert(response.status === 409, '阻止隐藏交易中的商品')
  response = await request('POST', `/api/orders/${rejectedOrder.id}/reject`, seller.token, {})
  assert(response.status === 200, '卖家拒绝交易')
  ;[rows] = await pool.execute('SELECT status FROM products WHERE id=?', [rejectedProduct.id])
  assert(rows[0]?.status === 'available', '拒绝后重新开放商品')
  response = await request('POST', `/api/orders/${rejectedOrder.id}/pay`, secondBuyer.token, {})
  assert(response.status === 409, '拒绝订单后阻止付款')
  response = await request('GET', '/api/tree')
  assert(response.status === 200 && response.data.reviews.length >= 2, '口碑树可读取交易评价')

  const direct = await publish(seller.token, '模拟支付联调 ' + suffix)
  assert(direct.preview.includes('试读第二段'), '发布时保存试读')
  const body = { productId: direct.id, amount: 12.5, campus: '联调校区', meetupNote: '周五中午图书馆南门' }
  async function checkout(token, payload = body) {
    const result = await request('POST', '/api/checkout', token, payload)
    const o = result.data.order
    if (o) {
      created.orders.push(o.id)
      if (!created.conversations.includes(o.conversationId)) created.conversations.push(o.conversationId)
    }
    return result
  }
  assert((await checkout(seller.token)).status === 403, '禁止自购')
  assert((await checkout(buyer.token, { ...body, amount: 1 })).status === 409, '价格变动时停止交易')
  assert((await checkout(buyer.token, { ...body, campus: '' })).status === 400, '交接信息校验')
  const attempts = await Promise.all([checkout(buyer.token), checkout(secondBuyer.token)])
  assert(
    attempts.filter((r) => r.status === 201).length === 1 && attempts.some((r) => r.status === 409),
    '并发拍下只有一人成功',
  )
  const win = attempts.find((r) => r.status === 201).data.order
  const winner = attempts[0].status === 201 ? buyer : secondBuyer
  assert(win.status === 'paid' && win.paymentReference.startsWith('SIM-'), '生成已付款订单和模拟流水')
  const thread = '/api/conversations/' + win.conversationId + '/messages'
  response = await request('GET', thread, seller.token)
  assert(
    response.data.messages.some((m) => m.content.includes('已模拟付款')),
    '卖家收到付款通知',
  )
  assert(
    (await request('POST', '/api/orders/' + win.id + '/reviews', winner.token, { rating: 5 })).status === 409,
    '交接前禁止评价',
  )
  assert(
    (await request('POST', '/api/orders/' + win.id + '/confirm', winner.token, {})).status === 403,
    '买家不能代为确认',
  )
  assert(
    (await request('POST', '/api/orders/' + win.id + '/reject', seller.token, {})).status === 200,
    '卖家拒绝并退款',
  )
  response = await request('GET', thread, winner.token)
  assert(
    response.data.messages.some((m) => m.content.includes('模拟款项已退回')),
    '退款通知',
  )
  const retry = (await checkout(winner.token)).data.order
  assert(retry.id !== win.id && retry.conversationId === win.conversationId, '退款重开，复用会话')
  assert(
    (await request('POST', '/api/orders/' + retry.id + '/confirm', seller.token, {})).status === 200,
    '交接完成',
  )
  for (const person of [seller, winner]) {
    const review = await request('POST', '/api/orders/' + retry.id + '/reviews', person.token, {
      rating: 5,
      content: '交接完成',
    })
    assert(review.status === 201, '新订单双方互评')
    const history = await request('GET', thread, person.token)
    assert(history.data.orders.find((o) => o.id === retry.id).hasReviewed, '订单卡片显示已评价')
  }
  console.log('通过新流程，包括试读、价格、并发结算、卖家通知、退款重拍、交接和双方评价。')
  console.log(
    '通过：鉴权、发布、收藏、私信权限、订单确认、模拟付款、交接、双方评价、重复评价拦截、拒绝回退、口碑树读取。',
  )
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  try {
    if (created.orders.length) {
      await pool.execute(
        `DELETE FROM reviews WHERE order_id IN (${created.orders.map(() => '?').join(',')})`,
        created.orders,
      )
      await pool.execute(
        `DELETE FROM orders WHERE id IN (${created.orders.map(() => '?').join(',')})`,
        created.orders,
      )
    }
    if (created.conversations.length) {
      await pool.execute(
        `DELETE FROM messages WHERE conversation_id IN (${created.conversations.map(() => '?').join(',')})`,
        created.conversations,
      )
      await pool.execute(
        `DELETE FROM conversations WHERE id IN (${created.conversations.map(() => '?').join(',')})`,
        created.conversations,
      )
    }
    if (created.products.length) {
      await pool.execute(
        `DELETE FROM favorites WHERE product_id IN (${created.products.map(() => '?').join(',')})`,
        created.products,
      )
      await pool.execute(
        `DELETE FROM products WHERE id IN (${created.products.map(() => '?').join(',')})`,
        created.products,
      )
    }
    if (created.users.length) {
      await pool.execute(
        `DELETE FROM users WHERE id IN (${created.users.map(() => '?').join(',')})`,
        created.users,
      )
    }
  } catch (error) {
    console.error(`联调数据清理失败：${error.message}`)
    process.exitCode = 1
  }
  await pool.end()
}
