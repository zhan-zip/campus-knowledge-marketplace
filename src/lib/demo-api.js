import { catalog } from './catalog.js'

const STATE_KEY = 'zhixu-pages-demo-v1'
const TOKEN_KEY = 'zhixu-token'
const sellers = ['沈予安', '林望舒', '周以宁', '陈知夏', '许闻溪', '顾明川']
const bios = ['喜欢把一门课整理成能复用的笔记。', '边学边做，边做边记录。', '想让好用的学习资料继续流动。', '持续整理课堂里最重要的那一点。']
const id = () => globalThis.crypto?.randomUUID?.() || `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`
const copy = value => JSON.parse(JSON.stringify(value))

function initialState() {
  const users = sellers.map((name, index) => ({
    id: `demo-seller-${index + 1}`,
    name,
    email: `seller-${index + 1}@demo.zhixu.local`,
    campus: '知序大学',
    bio: bios[index % bios.length],
    password: 'demo123456',
    createdAt: new Date(Date.now() - (index + 2) * 86400000).toISOString()
  }))
  return {
    users,
    products: catalog.map((product, index) => ({
      id: `demo-product-${index + 1}`,
      sellerId: users[index % users.length].id,
      title: product.title,
      category: product.category,
      description: product.description,
      price: product.price,
      coverUrl: product.cover,
      conditionLabel: product.condition,
      campus: '知序大学',
      status: 'available',
      views: 0,
      createdAt: new Date(Date.now() - index * 3600000).toISOString()
    })),
    favorites: [],
    conversations: [],
    messages: [],
    orders: [],
    reviews: []
  }
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STATE_KEY) || 'null')
    if (saved && Array.isArray(saved.users) && Array.isArray(saved.products)) {
      return { ...initialState(), ...saved }
    }
  } catch {
    // 忽略无法读取的演示数据，使用本地初始商品。
  }
  return initialState()
}

const state = readState()
const save = () => localStorage.setItem(STATE_KEY, JSON.stringify(state))
const currentUserId = () => state.users.find(user => user.id === localStorage.getItem(TOKEN_KEY))?.id || null
const requireUser = () => {
  const user = state.users.find(candidate => candidate.id === currentUserId())
  if (!user) throw apiError(401, '请先登录后再继续。')
  return user
}
const apiError = (status, message) => Object.assign(new Error(message), { status })
const productForView = product => {
  const seller = state.users.find(user => user.id === product.sellerId)
  return { ...product, sellerName: seller?.name || '知序同学', price: Number(product.price) }
}
const messageForView = message => ({
  ...message,
  senderName: state.users.find(user => user.id === message.senderId)?.name || '知序同学'
})

function addSystemMessage(conversationId, senderId, content) {
  state.messages.push({ id: id(), conversationId, senderId, content, kind: 'system', createdAt: new Date().toISOString() })
  const conversation = state.conversations.find(candidate => candidate.id === conversationId)
  if (conversation) conversation.updatedAt = new Date().toISOString()
}

function handle(method, path, body = {}) {
  const url = new URL(path, location.origin)
  const pathname = url.pathname.replace(/^\/api(?=\/|$)/, '') || '/'
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  const user = currentUserId() ? state.users.find(candidate => candidate.id === currentUserId()) : null

  if (method === 'GET' && pathname === '/health') {
    return { ok: true, service: 'zhixu-pages-demo', database: null, mode: 'browser-local-demo' }
  }

  if (method === 'POST' && pathname === '/auth/register') {
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    if (name.length < 2 || name.length > 48 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      throw apiError(400, '请检查姓名、校园邮箱和至少 8 位的密码。')
    }
    if (state.users.some(candidate => candidate.email === email)) throw apiError(409, '这个邮箱已注册，请直接登录。')
    const created = { id: id(), name, email, password, campus: '知序大学', bio: '', createdAt: new Date().toISOString() }
    state.users.push(created)
    save()
    return { token: created.id, user: publicUser(created) }
  }

  if (method === 'POST' && pathname === '/auth/login') {
    const email = String(body.email || '').trim().toLowerCase()
    const account = state.users.find(candidate => candidate.email === email && candidate.password === String(body.password || ''))
    if (!account) throw apiError(401, '邮箱或密码不正确。演示账户需先在此设备注册。')
    return { token: account.id, user: publicUser(account) }
  }

  if (method === 'GET' && pathname === '/auth/me') return { user: publicUser(requireUser()) }

  if (method === 'PATCH' && pathname === '/auth/me') {
    const account = requireUser()
    const name = String(body.name || '').trim()
    const campus = String(body.campus || '').trim()
    const bio = String(body.bio || '').trim()
    if (name.length < 2 || name.length > 48 || campus.length < 2 || campus.length > 96 || bio.length > 240) {
      throw apiError(400, '请检查个人资料内容。')
    }
    Object.assign(account, { name, campus, bio })
    save()
    return { user: publicUser(account) }
  }

  if (method === 'GET' && parts[0] === 'products' && parts.length === 1) {
    const category = url.searchParams.get('category')
    const query = (url.searchParams.get('q') || '').trim().toLocaleLowerCase()
    const sort = url.searchParams.get('sort')
    const limit = Math.max(1, Math.min(60, Number(url.searchParams.get('limit')) || 40))
    let products = state.products.filter(product => product.status === 'available')
    if (category && ['study-notes', 'exam-prep', 'ebooks', 'skills', 'creative'].includes(category)) {
      products = products.filter(product => product.category === category)
    }
    if (query) products = products.filter(product => {
      const seller = state.users.find(candidate => candidate.id === product.sellerId)
      return `${product.title} ${product.description} ${seller?.name || ''}`.toLocaleLowerCase().includes(query)
    })
    products.sort((a, b) => sort === 'price-asc' ? a.price - b.price : sort === 'price-desc' ? b.price - a.price : b.createdAt.localeCompare(a.createdAt))
    return { products: products.slice(0, limit).map(productForView) }
  }

  if (method === 'GET' && parts[0] === 'products' && parts.length === 2) {
    const product = state.products.find(candidate => candidate.id === parts[1] && candidate.status !== 'hidden')
    if (!product) throw apiError(404, '这件知识商品已下架或不存在。')
    product.views += 1
    save()
    return { product: productForView(product) }
  }

  if (method === 'POST' && pathname === '/products') {
    const account = requireUser()
    const title = String(body.title || '').trim()
    const description = String(body.description || '').trim()
    let coverUrl
    try { coverUrl = new URL(body.coverUrl).href } catch { throw apiError(400, '请填写有效的封面网址。') }
    if (title.length < 3 || title.length > 120 || description.length < 12 || description.length > 6000 || !Number.isFinite(Number(body.price)) || Number(body.price) < 0) {
      throw apiError(400, '请检查商品信息和价格。')
    }
    if (!['study-notes', 'exam-prep', 'ebooks', 'skills', 'creative'].includes(body.category)) throw apiError(400, '请选择商品分类。')
    const product = {
      id: id(), sellerId: account.id, title, category: body.category, description,
      price: Number(body.price), coverUrl, conditionLabel: String(body.conditionLabel || '原创整理'),
      campus: account.campus || '知序大学', status: 'available', views: 0, createdAt: new Date().toISOString()
    }
    state.products.unshift(product)
    save()
    return { product: productForView(product) }
  }

  if ((method === 'PATCH' || method === 'DELETE') && parts[0] === 'products' && parts.length === 2) {
    const account = requireUser()
    const product = state.products.find(candidate => candidate.id === parts[1] && candidate.sellerId === account.id)
    if (!product) throw apiError(404, '只可以管理自己发布的商品。')
    if (method === 'DELETE') body = { status: 'hidden' }
    if (body.status && !['available', 'hidden'].includes(body.status)) throw apiError(400, '商品状态不正确。')
    if (body.status && !['available', 'hidden'].includes(product.status)) throw apiError(409, '有人正在交易或这件内容已完成，暂时不能更改上架状态。')
    if (body.status) product.status = body.status
    for (const field of ['title', 'category', 'description', 'price', 'coverUrl', 'conditionLabel']) {
      if (body[field] !== undefined) product[field] = field === 'price' ? Number(body[field]) : body[field]
    }
    save()
    return { ok: true }
  }

  if (method === 'GET' && parts[0] === 'me' && parts[1] === 'products') {
    const account = requireUser()
    return { products: state.products.filter(product => product.sellerId === account.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(productForView) }
  }

  if (method === 'GET' && pathname === '/favorites') {
    const account = requireUser()
    return { ids: state.favorites.filter(favorite => favorite.userId === account.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(favorite => favorite.productId) }
  }

  if (method === 'PUT' && parts[0] === 'favorites' && parts.length === 2) {
    const account = requireUser()
    const product = state.products.find(candidate => candidate.id === parts[1] && candidate.status === 'available')
    if (!product) throw apiError(404, '这件商品暂时无法收藏。')
    const index = state.favorites.findIndex(favorite => favorite.userId === account.id && favorite.productId === product.id)
    if (index >= 0) state.favorites.splice(index, 1)
    else state.favorites.push({ userId: account.id, productId: product.id, createdAt: new Date().toISOString() })
    save()
    return { saved: index < 0 }
  }

  if (method === 'GET' && pathname === '/conversations') {
    const account = requireUser()
    const conversations = state.conversations.filter(conversation => conversation.buyerId === account.id || conversation.sellerId === account.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(conversation => {
        const product = state.products.find(candidate => candidate.id === conversation.productId)
        const otherId = conversation.buyerId === account.id ? conversation.sellerId : conversation.buyerId
        const lastMessage = state.messages.filter(message => message.conversationId === conversation.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
        return {
          id: conversation.id, productId: product?.id, productTitle: product?.title || '已下架内容',
          coverUrl: product?.coverUrl, price: product?.price, buyerId: conversation.buyerId,
          sellerId: conversation.sellerId, otherName: state.users.find(candidate => candidate.id === otherId)?.name || '知序同学',
          lastMessage: lastMessage?.content || '', lastMessageAt: lastMessage?.createdAt || conversation.updatedAt,
          unread: state.messages.filter(message => message.conversationId === conversation.id && message.senderId !== account.id && message.kind !== 'system').length
        }
      })
    return { conversations }
  }

  if (method === 'POST' && pathname === '/conversations') {
    const account = requireUser()
    const product = state.products.find(candidate => candidate.id === body.productId && candidate.status === 'available')
    if (!product) throw apiError(404, '这件商品已下架。')
    if (product.sellerId === account.id) throw apiError(400, '这是你发布的商品，来看看其他同学的内容吧。')
    let conversation = state.conversations.find(candidate => candidate.productId === product.id && candidate.buyerId === account.id && candidate.sellerId === product.sellerId)
    const existing = Boolean(conversation)
    if (!conversation) {
      conversation = { id: id(), productId: product.id, buyerId: account.id, sellerId: product.sellerId, updatedAt: new Date().toISOString() }
      state.conversations.push(conversation)
      state.messages.push({ id: id(), conversationId: conversation.id, senderId: account.id, content: `你好，我想了解一下「${product.title}」。`, kind: 'text', createdAt: new Date().toISOString() })
      save()
    }
    return { conversationId: conversation.id, statusCode: existing ? 200 : 201 }
  }

  if (parts[0] === 'conversations' && parts[1] && parts[2] === 'messages' && method === 'GET') {
    const account = requireUser()
    const conversation = state.conversations.find(candidate => candidate.id === parts[1] && (candidate.buyerId === account.id || candidate.sellerId === account.id))
    if (!conversation) throw apiError(404, '没有找到这条会话。')
    const messages = state.messages.filter(message => message.conversationId === conversation.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(messageForView)
    const orders = state.orders.filter(order => order.conversationId === conversation.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return { messages, orders }
  }

  if (parts[0] === 'conversations' && parts[1] && parts[2] === 'messages' && method === 'POST') {
    const account = requireUser()
    const conversation = state.conversations.find(candidate => candidate.id === parts[1] && (candidate.buyerId === account.id || candidate.sellerId === account.id))
    if (!conversation) throw apiError(404, '没有找到这条会话。')
    const content = String(body.content || '').trim()
    if (!content || content.length > 1200) throw apiError(400, '消息内容不能为空或过长。')
    state.messages.push({ id: id(), conversationId: conversation.id, senderId: account.id, content, kind: 'text', createdAt: new Date().toISOString() })
    conversation.updatedAt = new Date().toISOString()
    save()
    return { ok: true }
  }

  if (parts[0] === 'conversations' && parts[1] && parts[2] === 'orders' && method === 'POST') {
    const account = requireUser()
    const conversation = state.conversations.find(candidate => candidate.id === parts[1] && candidate.buyerId === account.id)
    if (!conversation) throw apiError(403, '只有对话中的买家可以发起订单。')
    const product = state.products.find(candidate => candidate.id === conversation.productId)
    if (!product || product.status !== 'available') throw apiError(409, '商品状态已经变化，暂时不能下单。')
    const order = {
      id: id(), productId: product.id, conversationId: conversation.id,
      buyerId: conversation.buyerId, sellerId: conversation.sellerId,
      title: product.title, price: Number(product.price), campus: body.campus || account.campus || '知序大学',
      meetupNote: body.meetupNote || '', status: 'awaiting-payment', createdAt: new Date().toISOString()
    }
    state.orders.unshift(order)
    product.status = 'reserved'
    addSystemMessage(conversation.id, account.id, `已发起订单 · ${order.campus} 校内自提 · ${order.title} ¥${order.price}`)
    save()
    return { order }
  }

  if (parts[0] === 'orders' && parts[1] && method === 'POST' && parts[2] === 'pay') {
    const account = requireUser()
    const order = state.orders.find(candidate => candidate.id === parts[1] && candidate.buyerId === account.id)
    if (!order) throw apiError(404, '没有找到这笔订单。')
    if (order.status !== 'accepted') throw apiError(409, '卖家确认交易后，买家即可完成模拟付款。')
    order.status = 'paid'
    order.paymentReference = `SIM-${Date.now().toString(36).toUpperCase()}`
    const product = state.products.find(candidate => candidate.id === order.productId)
    if (product) product.status = 'sold'
    addSystemMessage(order.conversationId, account.id, '订单已付款（演示环境模拟），请通过校内私信确认自提时间。')
    save()
    return { ok: true, simulated: true, orderId: order.id }
  }

  if (parts[0] === 'orders' && parts[1] && method === 'POST' && parts[2] === 'confirm') {
    const account = requireUser()
    const order = state.orders.find(candidate => candidate.id === parts[1] && candidate.sellerId === account.id)
    if (!order) throw apiError(403, '只有本次交易的卖家可以确认。')
    if (order.status === 'accepted') return { ok: true, accepted: true }
    if (!['awaiting-payment', 'paid'].includes(order.status)) throw apiError(409, '订单状态已变化，无法确认。')
    order.status = order.status === 'awaiting-payment' ? 'accepted' : 'confirmed'
    addSystemMessage(order.conversationId, account.id, '卖家已确认交易，请双方前往「树」留下评价。')
    save()
    return { ok: true }
  }

  if (parts[0] === 'orders' && parts[1] && method === 'POST' && parts[2] === 'reject') {
    const account = requireUser()
    const order = state.orders.find(candidate => candidate.id === parts[1] && candidate.sellerId === account.id)
    if (!order) throw apiError(403, '只有本次交易的卖家可以拒绝。')
    if (!['awaiting-payment', 'accepted'].includes(order.status)) throw apiError(409, '订单状态已经变化，无法拒绝。')
    order.status = 'rejected'
    const product = state.products.find(candidate => candidate.id === order.productId)
    if (product?.status === 'reserved') product.status = 'available'
    addSystemMessage(order.conversationId, account.id, '卖家拒绝了本次交易，商品已重新开放。')
    save()
    return { ok: true }
  }

  if (method === 'GET' && pathname === '/orders') {
    const account = requireUser()
    return { orders: state.orders.filter(order => order.buyerId === account.id || order.sellerId === account.id).map(order => ({
      ...order,
      otherName: state.users.find(candidate => candidate.id === (order.buyerId === account.id ? order.sellerId : order.buyerId))?.name || '知序同学',
      hasReviewed: state.reviews.some(review => review.orderId === order.id && review.authorId === account.id)
    })) }
  }

  if (method === 'GET' && pathname === '/tree') {
    return { reviews: state.reviews.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 60).map(review => {
      const recipient = state.users.find(candidate => candidate.id === review.recipientId)
      const authored = state.reviews.filter(candidate => candidate.recipientId === review.recipientId)
      return {
        ...review, name: recipient?.name || '知序同学', campus: recipient?.campus || '知序大学',
        title: state.orders.find(order => order.id === review.orderId)?.title || '校园知识商品',
        averageRating: authored.reduce((sum, candidate) => sum + candidate.rating, 0) / Math.max(1, authored.length),
        reviewCount: authored.length
      }
    }) }
  }

  if (parts[0] === 'orders' && parts[1] && parts[2] === 'reviews' && method === 'POST') {
    const account = requireUser()
    const order = state.orders.find(candidate => candidate.id === parts[1] && candidate.status === 'confirmed' && (candidate.buyerId === account.id || candidate.sellerId === account.id))
    if (!order) throw apiError(409, '交易完成并经卖家确认后，双方就能互相评价。')
    if (state.reviews.some(review => review.orderId === order.id && review.authorId === account.id)) throw apiError(409, '这笔交易已经留下过评价了。')
    const rating = Number(body.rating)
    const content = String(body.content || '').trim()
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || content.length > 360) throw apiError(400, '请检查评价内容。')
    state.reviews.push({
      id: id(), orderId: order.id, authorId: account.id,
      recipientId: order.buyerId === account.id ? order.sellerId : order.buyerId,
      rating, content, createdAt: new Date().toISOString()
    })
    save()
    return { ok: true }
  }

  throw apiError(404, '没有找到对应的演示功能。')
}

function publicUser(user) {
  const { password, ...account } = user
  return account
}

export async function demoApi(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  let body = options.body || {}
  if (typeof body === 'string') {
    try { body = JSON.parse(body) } catch { body = {} }
  }
  const result = handle(method, path, body)
  if (result && typeof result === 'object' && result.statusCode) {
    const { statusCode, ...data } = result
    return data
  }
  return copy(result)
}
