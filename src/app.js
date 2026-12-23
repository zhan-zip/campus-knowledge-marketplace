import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { endpoints } from './lib/api.js'
import { authenticate, notify, resetSession, session } from './stores/session.js'
import { coverFor, defaultCover, picFallback } from './lib/covers.js'
const cats = [
  { id: 'all', name: '全部内容' },
  { id: 'study-notes', name: '课堂笔记' },
  { id: 'exam-prep', name: '考试资料' },
  { id: 'ebooks', name: '电子读物' },
  { id: 'skills', name: '技能手册' },
  { id: 'creative', name: '创作灵感' },
]
const catName = Object.fromEntries(cats.map((x) => [x.id, x.name]))
const photo = ['cover-olive', 'cover-blue', 'cover-orange', 'cover-lilac', 'cover-ink']
const freshForm = () => ({
  title: '',
  category: 'study-notes',
  description: '',
  preview: '',
  price: '',
  coverUrl: '',
  conditionLabel: '原创整理',
})
function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
export function createView() {
  const route = useRoute(),
    router = useRouter(),
    page = computed(() => route.meta.page || 'home')
  const baseUrl = import.meta.env.BASE_URL,
    isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true'
  const nav = [
    { label: '首页', to: '/', icon: 'Compass' },
    { label: '知识集市', to: '/market', icon: 'Store' },
    { label: '口碑树', to: '/tree', icon: 'Leaf' },
    { label: '消息', to: '/messages', icon: 'MessageCircle' },
  ]
  const selected = computed(() => (catName[route.query.category] ? route.query.category : 'all'))
  const query = ref(''),
    threadQuery = ref(''),
    sort = ref('newest'),
    products = ref([]),
    reviews = ref([]),
    conversations = ref([]),
    orders = ref([]),
    ownProducts = ref([])
  const activeProduct = ref(null),
    activeConversation = ref(null),
    messages = ref([]),
    activeOrders = ref([]),
    draft = ref(''),
    detailError = ref('')
  const cart = ref([]),
    cartId = ref(''),
    cartOpen = ref(false),
    publishOpen = ref(false),
    authOpen = computed(() => session.authOpen),
    authEmail = ref(''),
    authName = ref(''),
    authPassword = ref(''),
    authError = ref('')
  const publishForm = ref(freshForm()),
    reader = ref(null),
    payment = ref(null),
    decision = ref(null)
  const publishing = ref(false),
    busy = ref(false),
    profileTab = ref('作品'),
    profileDraft = ref({}),
    aboutOpen = ref(-1)
  const uid = computed(() => session.user?.id)
  const cartKey = computed(() => (uid.value ? 'zhiyu-cart-' + uid.value : 'zhiyu-cart'))
  const readKey = computed(() => 'zhiyu-read-' + uid.value)
  const readCounts = ref({})
  const unread = (c) => Number(c.unread) > (readCounts.value[c.id] || 0)
  const hasUnread = computed(() => conversations.value.some(unread))
  const cached = (id) => session.productCache.find((p) => p.id === id)
  const cartProducts = computed(() =>
    cart.value.map((id) => cached(id) || { id, status: 'hidden', title: '已下架的商品' }),
  )
  const cartItem = computed(() => cartProducts.value.find((p) => p.id === cartId.value && canBuy(p)))
  const favoriteProducts = computed(() =>
    [...session.favorites].map((id) => cached(id) || { id, status: 'hidden', title: '已下架的商品' }),
  )
  const category = computed(() => catName[selected.value])
  const filtered = computed(() => {
    const q = query.value.trim().toLowerCase()
    const items = products.value.filter(
      (p) =>
        (selected.value === 'all' || p.category === selected.value) &&
        (p.title + p.description + p.sellerName + catName[p.category]).toLowerCase().includes(q),
    )
    if (sort.value === 'price-asc') items.sort((a, b) => a.price - b.price)
    if (sort.value === 'price-desc') items.sort((a, b) => b.price - a.price)
    return items
  })
  const spotlight = computed(
    () => products.value.find((p) => p.preview && canBuy(p)) || products.value.find((p) => p.preview),
  )
  function returnToMarket() {
    if (window.history.state?.back) router.back()
    else go('/market')
  }
  const featured = computed(() => products.value.slice(0, 3))
  const convId = computed(() => (page.value === 'messages' ? route.params.id : null)),
    isHome = computed(() => page.value === 'home')
  const chatProduct = computed(() => {
    const c = activeConversation.value
    if (!c) return null
    return {
      ...cached(c.productId),
      id: c.productId,
      title: c.productTitle,
      price: c.price,
      coverUrl: c.coverUrl,
      sellerId: c.sellerId,
      sellerName: c.otherName,
      status: c.productStatus,
    }
  })
  const peerRole = computed(() => {
    const c = activeConversation.value
    if (!isDemoMode || !c) return null
    const seller = c.buyerId === uid.value
    const index = /^demo-seller-([1-6])$/.exec(seller ? c.sellerId : c.buyerId)?.[1]
    return index ? { index, label: seller ? '卖家' : '买家' } : null
  })
  const threads = computed(() =>
    conversations.value.filter((c) =>
      (c.otherName + c.productTitle).toLowerCase().includes(threadQuery.value.trim().toLowerCase()),
    ),
  )
  const pendingReviews = computed(() =>
    orders.value
      .filter((o) => o.status === 'confirmed' && !o.hasReviewed)
      .sort((a, b) => Number(b.id === route.query.review) - Number(a.id === route.query.review)),
  )
  function canBuy(p) {
    return p?.status === 'available' && p.sellerId !== uid.value
  }
  function statusOf(o) {
    if (o.status === 'rejected' && o.paymentReference) return '已模拟退款'
    return {
      'awaiting-payment': '待确认',
      accepted: '待付款',
      paid: '已付款 · 待交接',
      confirmed: '已完成',
      rejected: '已拒绝',
    }[o.status]
  }
  function go(url) {
    return router.push(url)
  }
  function chooseCategory(id) {
    go(id === 'all' ? '/market' : '/market?category=' + id)
  }
  function formatDate(v) {
    if (!v) return '刚刚'
    const d = new Date(v),
      days = Math.floor((Date.now() - d) / 86400000)
    return days <= 0
      ? d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
      : days === 1
        ? '昨天'
        : days < 6
          ? days + ' 天前'
          : d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
  }
  function cache(items) {
    session.productCache = [...new Map([...session.productCache, ...items].map((x) => [x.id, x])).values()]
  }
  let productRun = 0,
    threadRun = 0,
    routeRun = 0
  async function loadProducts() {
    const run = ++productRun
    try {
      const all = []
      while (true) {
        const { products: batch } = await endpoints.products({ limit: 60, offset: all.length })
        if (run !== productRun) return
        all.push(...batch.map((p) => ({ ...p, price: Number(p.price) })))
        if (batch.length < 60) break
      }
      products.value = all
      cache(all)
      const extra = [...new Set([...cart.value, ...session.favorites])].filter(
        (id) => !all.some((p) => p.id === id),
      )
      await Promise.all(
        extra.map(async (id) => {
          try {
            const { product } = await endpoints.product(id, false)
            if (run === productRun) cache([product])
          } catch (e) {
            if (e.status === 404 && run === productRun) cache([{ id, title: '已下架的商品', status: 'hidden' }])
          }
        }),
      )
      if (!cartItem.value) cartId.value = cartProducts.value.find(canBuy)?.id || ''
    } catch (e) {
      notify(e.message)
    }
  }
  async function loadDetail() {
    const id = route.params.id
    if (!id) return
    detailError.value = ''
    try {
      const { product } = await endpoints.product(id)
      if (page.value !== 'product' || id !== route.params.id) return
      activeProduct.value = { ...product, price: Number(product.price) }
      cache([activeProduct.value])
    } catch (e) {
      if (route.params.id === id) {
        activeProduct.value = null
        detailError.value = e.message
      }
    }
  }
  async function loadTree() {
    try {
      reviews.value = (await endpoints.reviews()).reviews
    } catch (e) {
      notify(e.message)
    }
  }
  async function loadOrders() {
    const user = uid.value
    if (!user) return
    try {
      const data = await endpoints.orders()
      if (uid.value === user) orders.value = data.orders
      if (page.value === 'profile') {
        const result = await endpoints.myProducts()
        if (uid.value === user) ownProducts.value = result.products
      }
    } catch (e) {
      if (e.status !== 401) notify(e.message)
    }
  }
  async function loadThread(quiet = false) {
    const user = uid.value,
      id = convId.value,
      run = ++threadRun
    if (!user) return
    try {
      const [list, thread] = await Promise.all([endpoints.conversations(), id ? endpoints.messages(id) : null])
      if (user !== uid.value || run !== threadRun || id !== convId.value) return
      conversations.value = list.conversations
      if (!id) return
      const c = list.conversations.find((c) => c.id === id)
      if (!c) return
      activeConversation.value = c
      const changed = messages.value.at(-1)?.id !== thread.messages.at(-1)?.id
      const listEl = document.querySelector('.message-list')
      const nearBottom = !listEl || listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 70
      messages.value = thread.messages
      activeOrders.value = thread.orders.slice().reverse()
      const received = thread.messages.filter((m) => m.senderId !== user).length
      if (received !== readCounts.value[id]) {
        readCounts.value[id] = received
        localStorage.setItem(readKey.value, JSON.stringify(readCounts.value))
      }
      if (!quiet || (changed && nearBottom)) {
        await nextTick()
        const el = document.querySelector('.message-list')
        if (el) el.scrollTop = el.scrollHeight
      }
    } catch (e) {
      if (run !== threadRun) return
      if (e.status === 404 && id) router.replace('/messages')
      if (!quiet && e.status !== 401) notify(e.message)
    }
  }
  async function load() {
    const run = ++routeRun
    activeProduct.value = null
    activeConversation.value = null
    messages.value = []
    activeOrders.value = []
    draft.value = ''
    if (!uid.value && ['messages', 'profile'].includes(page.value)) {
      login(page.value === 'messages' ? '登录后查看站内私信' : '登录后查看个人中心')
      return
    }
    if (page.value === 'product') await loadDetail()
    if (['home', 'market', 'profile'].includes(page.value)) void loadProducts()
    if (page.value === 'tree') {
      await Promise.all([loadTree(), loadOrders()])
      if (run === routeRun && route.query.review) {
        await nextTick()
        document.getElementById('review-' + route.query.review)?.focus()
      }
    }
    if (page.value === 'messages') await loadThread()
    if (page.value === 'profile' && session.user) {
      profileTab.value =
        { orders: '订单', 订单: '订单', saved: '收藏夹', edit: '我的资料' }[route.query.tab] || '作品'
      profileDraft.value = {
        name: session.user.name,
        campus: session.user.campus || '知遇大学',
        bio: session.user.bio || '',
      }
      if (route.query.publish) startPublish()
      await loadOrders()
    }
  }
  let resume = null
  function clearAccount() {
    cartOpen.value = false
    publishOpen.value = false
    cart.value = readLocal(cartKey.value, [])
    cartId.value = ''
    readCounts.value = readLocal(readKey.value, {})
    threadQuery.value = ''
    draft.value = ''
    conversations.value = []
    orders.value = []
    ownProducts.value = []
    activeConversation.value = null
    activeOrders.value = []
    messages.value = []
    profileDraft.value = {}
    publishForm.value = freshForm()
    session.productCache = []
    payment.value = null
    decision.value = null
    reader.value = null
  }
  watch(
    uid,
    () => {
      clearAccount()
      if (!['home', 'market', 'profile'].includes(page.value)) void loadProducts()
      if (uid.value && page.value !== 'messages') void loadThread()
    },
    { immediate: true },
  )
  watch(
    () => route.fullPath,
    () => {
      threadQuery.value = ''
      if (page.value === 'home') query.value = ''
      if (session.authOpen && !session.busy) {
        session.authOpen = false
        resume = null
      }
      cartOpen.value = false
      publishOpen.value = false
      reader.value = null
      decision.value = null
      payment.value = null
      void load()
    },
    { immediate: true },
  )
  function login(reason = '登录知遇', after = null) {
    session.toast = ''
    session.authReason = reason
    session.authMode = 'login'
    session.authOpen = true
    authError.value = ''
    resume = after
  }
  function cancelLogin() {
    if (session.busy) return
    session.authOpen = false
    resume = null
    authPassword.value = ''
    if (!uid.value && ['profile', 'messages'].includes(page.value)) router.replace('/')
  }
  async function authSubmit(account = null) {
    if (session.busy) return
    const after = resume
    session.busy = true
    authError.value = ''
    try {
      const values = account || { name: authName.value, email: authEmail.value, password: authPassword.value }
      await authenticate(values, !account && session.authMode === 'register')
      authName.value = ''
      authEmail.value = ''
      authPassword.value = ''
      resume = null
      await load()
      if (after) await after()
    } catch (e) {
      authError.value = e.message
      if (!authOpen.value) notify(e.message)
    } finally {
      session.busy = false
    }
  }
  async function demoLogin(index) {
    if (!isDemoMode) return
    await authSubmit({ email: 'seller-' + index + '@demo.zhiyu.local', password: 'demo123456' })
  }
  const saving = new Set()
  async function toggleFavorite(p) {
    if (!session.user)
      return login('登录后保存到我的收藏夹', () => {
        if (!session.favorites.has(p.id)) return toggleFavorite(p)
      })
    if (saving.has(p.id)) return
    saving.add(p.id)
    const user = uid.value
    try {
      const { saved } = await endpoints.toggleFavorite(p.id)
      if (user !== uid.value) return
      if (saved) session.favorites.add(p.id)
      else session.favorites.delete(p.id)
      notify(saved ? '已加入收藏夹' : '已移出收藏夹')
    } catch (e) {
      notify(e.message)
    } finally {
      saving.delete(p.id)
    }
  }
  function saveCart() {
    localStorage.setItem(cartKey.value, JSON.stringify(cart.value))
  }
  function showCart() {
    cartOpen.value = true
    if (!cartItem.value) cartId.value = cartProducts.value.find(canBuy)?.id || ''
    void loadProducts()
  }
  function addCart(p) {
    if (!canBuy(p)) return
    if (!session.user)
      return login('登录后加入购物车', () => (canBuy(p) ? addCart(p) : notify('不能把自己的商品加入购物车')))
    cartId.value = p.id
    if (cart.value.includes(p.id)) return showCart()
    cache([p])
    cart.value.push(p.id)
    saveCart()
    notify('已加入购物车')
  }
  function removeCart(id) {
    cart.value = cart.value.filter((x) => x !== id)
    if (id === cartId.value) cartId.value = cartProducts.value.find(canBuy)?.id || ''
    saveCart()
  }
  async function contact(p) {
    if (!p || busy.value) return
    if (!session.user) return login('登录后与整理者私信', () => contact(p))
    if (!canBuy(p)) return notify('请先选择其他同学在售的商品')
    busy.value = true
    try {
      const c = await endpoints.startConversation(p.id)
      cartOpen.value = false
      await go('/messages/' + c.conversationId)
    } catch (e) {
      notify(e.message)
      void loadProducts()
    } finally {
      busy.value = false
    }
  }
  function open(p) {
    reader.value = null
    cartOpen.value = false
    if (p?.status === 'hidden') return notify('这件商品已下架')
    if (p) go('/product/' + p.id)
  }
  function startPublish() {
    if (!session.user) return login('登录后发布知识商品', startPublish)
    session.toast = ''
    publishOpen.value = true
  }
  function previewDraft() {
    reader.value = { ...publishForm.value, sellerName: session.user.name, campus: session.user.campus }
  }
  async function submitPublish() {
    if (publishing.value || !session.user) return
    publishing.value = true
    try {
      const form = publishForm.value
      await endpoints.publish({ ...form, coverUrl: form.coverUrl || defaultCover, price: Number(form.price) })
      publishOpen.value = false
      publishForm.value = freshForm()
      query.value = ''
      sort.value = 'newest'
      if (route.fullPath === '/market') {
        await loadProducts()
        window.scrollTo(0, 0)
      } else await go('/market')
      notify('上架成功，已回到知识集市')
    } catch (e) {
      notify(e.message)
    } finally {
      publishing.value = false
    }
  }
  async function sendMessage() {
    if (!draft.value.trim() || busy.value) return
    const id = convId.value
    busy.value = true
    try {
      await endpoints.sendMessage(id, draft.value.trim())
      if (id === convId.value) {
        draft.value = ''
        await loadThread()
      }
    } catch (e) {
      notify(e.message)
    } finally {
      busy.value = false
    }
  }
  function checkout(p) {
    reader.value = null
    if (!session.user) return login('登录后确认校内交接信息', () => checkout(p))
    if (!canBuy(p)) return notify('请选择其他同学在售的内容')
    payment.value = p
  }
  function refreshSale() {
    void loadProducts()
    if (page.value === 'product') void loadDetail()
    if (page.value === 'messages') void loadThread()
  }
  async function paid(order) {
    const id = payment.value?.id
    payment.value = null
    cartOpen.value = false
    if (id) removeCart(id)
    notify('模拟支付成功，已通知卖家')
    if (convId.value === order.conversationId) await loadThread()
    else await go('/messages/' + order.conversationId)
    void loadProducts()
  }
  async function actOrder(o, action) {
    if (busy.value) return
    busy.value = true
    try {
      if (action === 'pay') await endpoints.payOrder(o.id)
      if (action === 'confirm') await endpoints.confirmOrder(o.id)
      if (action === 'reject') await endpoints.rejectOrder(o.id)
      decision.value = null
      if (action === 'confirm' && o.status === 'paid') {
        notify('交接已完成，可以互相评价了')
        await go('/tree?review=' + o.id)
      } else {
        await loadThread()
        notify(
          action === 'pay'
            ? '模拟支付成功'
            : action === 'reject'
              ? o.paymentReference
                ? '已模拟退款，商品重新上架'
                : '交易已拒绝，商品重新上架'
              : '已确认，等待买家付款',
        )
      }
      void loadProducts()
    } catch (e) {
      decision.value = null
      notify(e.message)
      void loadThread()
    } finally {
      busy.value = false
    }
  }
  async function reviewOrder(o) {
    if (busy.value) return
    busy.value = true
    const rating = Number(document.getElementById('rating-' + o.id)?.value || 5)
    const content = document.getElementById('review-' + o.id)?.value || ''
    try {
      await endpoints.review(o.id, { rating, content })
      await Promise.all([loadOrders(), loadTree()])
      notify('评价已发布到口碑树')
      await nextTick()
      document.querySelector('.tree-content')?.scrollIntoView({ block: 'start' })
    } catch (e) {
      notify(e.message)
    } finally {
      busy.value = false
    }
  }
  async function saveProfile() {
    try {
      const r = await endpoints.updateProfile(profileDraft.value)
      session.user = { ...session.user, ...r.user }
      notify('资料已保存')
    } catch (e) {
      notify(e.message)
    }
  }
  async function toggleOwn(p) {
    try {
      const status = p.status === 'available' ? 'hidden' : 'available'
      await endpoints.updateProduct(p.id, { status })
      p.status = status
      notify(status === 'hidden' ? '内容已暂时下架' : '内容已重新上架')
      void loadProducts()
    } catch (e) {
      notify(e.message)
    }
  }
  function logout() {
    resetSession()
    notify('已安全退出')
    go('/')
  }
  function esc(e) {
    if (payment.value || reader.value) return
    if (e.key === 'Escape') {
      if (decision.value) {
        if (!busy.value) decision.value = null
      } else if (session.authOpen) cancelLogin()
      else if (publishOpen.value) publishOpen.value = false
      else cartOpen.value = false
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      const field = document.querySelector('.top-search input')
      if (field?.offsetWidth) field.focus()
      else go('/market').then(() => document.querySelector('.market-search input')?.focus())
    }
  }
  function backdrop(e, fn) {
    if (e.target === e.currentTarget) fn()
  }
  function changedAccount(e) {
    if (e.key === 'zhiyu-token') location.reload()
  }
  let poll
  onMounted(() => {
    window.addEventListener('keydown', esc)
    window.addEventListener('storage', changedAccount)
    poll = setInterval(() => {
      if (!document.hidden && session.user && !busy.value && !session.busy) void loadThread(true)
    }, 5000)
  })
  onUnmounted(() => {
    window.removeEventListener('keydown', esc)
    window.removeEventListener('storage', changedAccount)
    clearInterval(poll)
  })
  let sx = 0,
    sy = 0
  function gestureStart(e) {
    sx = e.clientX
    sy = e.clientY
  }
  function gestureEnd(e) {
    const dx = e.clientX - sx,
      dy = e.clientY - sy
    if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      const i = cats.findIndex((x) => x.id === selected.value)
      chooseCategory(cats[(i + (dx < 0 ? 1 : cats.length - 1)) % cats.length].id)
    }
  }
  return {
    spotlight,
    returnToMarket,
    route,
    router,
    nav,
    cats,
    catName,
    photo,
    page,
    isHome,
    isDemoMode,
    baseUrl,
    selected,
    query,
    sort,
    products,
    reviews,
    conversations,
    orders,
    ownProducts,
    activeProduct,
    activeConversation,
    messages,
    activeOrders,
    draft,
    cart,
    cartOpen,
    publishOpen,
    authOpen,
    authEmail,
    authName,
    authPassword,
    authError,
    publishForm,
    publishing,
    busy,
    profileTab,
    profileDraft,
    aboutOpen,
    session,
    cartProducts,
    favoriteProducts,
    category,
    filtered,
    featured,
    convId,
    formatDate,
    picFallback,
    go,
    chooseCategory,
    loadProducts,
    login,
    authSubmit,
    toggleFavorite,
    addCart,
    removeCart,
    contact,
    open,
    submitPublish,
    sendMessage,
    checkout,
    actOrder,
    reviewOrder,
    saveProfile,
    toggleOwn,
    logout,
    backdrop,
    gestureStart,
    gestureEnd,
    notify,
    reader,
    payment,
    decision,
    coverFor,
    cartItem,
    cartId,
    showCart,
    canBuy,
    threadQuery,
    threads,
    hasUnread,
    unread,
    peerRole,
    detailError,
    chatProduct,
    pendingReviews,
    statusOf,
    paid,
    refreshSale,
    cancelLogin,
    demoLogin,
    startPublish,
    previewDraft,
  }
}
