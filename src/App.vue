<script>
import Reader from './components/Reader.vue'
import Checkout from './components/Checkout.vue'
import { createView } from './app.js'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookCopy,
  BookMarked,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  Eye,
  Filter,
  Heart,
  Leaf,
  LockKeyhole,
  LogOut,
  MapPin,
  MessageCircle,
  PackageOpen,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Users,
  WalletCards,
  X,
} from 'lucide-vue-next'
export default {
  setup: createView,
  components: {
    Reader,
    Checkout,
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    BookCopy,
    BookMarked,
    BookOpen,
    Check,
    ChevronDown,
    ChevronRight,
    CircleHelp,
    Clock3,
    Compass,
    Eye,
    Filter,
    Heart,
    Leaf,
    LockKeyhole,
    LogOut,
    MapPin,
    MessageCircle,
    PackageOpen,
    Plus,
    Search,
    Send,
    ShieldCheck,
    ShoppingBag,
    ShoppingCart,
    Sparkles,
    Star,
    Store,
    Users,
    WalletCards,
    X,
  },
}
</script>
<template>
  <div class="site-shell">
    <header class="topbar">
      <div class="topbar-inner">
        <RouterLink to="/" class="brand"
          ><img class="brand-logo" :src="baseUrl + 'art/zhiyu-horizontal.png'" alt="知遇" width="414" height="144"
        /></RouterLink>
        <nav class="desktop-nav">
          <div v-for="n in nav" :key="n.to" class="nav-group">
            <RouterLink :to="n.to" :class="{ active: n.to === '/' ? isHome : route.path.startsWith(n.to) }">
              <component :is="n.icon" :size="15" />{{ n.label
              }}<ChevronDown v-if="n.to === '/market'" :size="12" />
              <i v-if="n.to === '/messages' && hasUnread" class="nav-dot" />
            </RouterLink>
            <div v-if="n.to === '/market'" class="drop">
              <RouterLink to="/market"><BookOpen :size="15" />买 · 浏览集市</RouterLink>
              <button @click="startPublish"><Plus :size="15" />卖 · 发布内容</button>
            </div>
          </div>
          <RouterLink class="about-link" to="/about" :class="{ active: page === 'about' }">关于知遇</RouterLink>
        </nav>
        <form class="top-search" @submit.prevent="go('/market')">
          <Search :size="16" /><input
            v-model="query"
            aria-label="搜索知识商品"
            placeholder="搜笔记、课程或同学"
          /><kbd>Ctrl K</kbd>
        </form>
        <div class="header-actions">
          <button class="icon-button bag-button" aria-label="打开购物车" @click="showCart()">
            <ShoppingBag :size="19" /><span v-if="cart.length" class="count-bubble">{{ cart.length }}</span>
          </button>
          <div v-if="session.user" class="nav-group user-menu">
            <button class="user-chip" @click="go('/profile')">
              <span class="avatar avatar-small">{{ session.user.name?.slice(-1) }}</span
              ><span>{{ session.user.name }}</span
              ><ChevronDown :size="13" />
            </button>
            <div class="drop">
              <RouterLink to="/profile">我的发布</RouterLink
              ><RouterLink to="/profile?tab=orders">我的订单</RouterLink>
              <RouterLink to="/profile?tab=saved">收藏夹</RouterLink
              ><button @click="showCart">购物车（{{ cart.length }}）</button>
              <button @click="startPublish">发布内容</button
              ><button v-if="isDemoMode" @click="login('切换演示身份')">切换演示身份</button>
            </div>
          </div>
          <button v-else class="sign-in" @click="login()">登录 <ArrowUpRight :size="15" /></button
          ><button class="publish-top" aria-label="发布内容" @click="startPublish()">
            <Plus :size="17" />发布内容
          </button>
        </div>
      </div>
      <nav class="mobile-nav">
        <RouterLink
          v-for="n in nav"
          :key="n.to"
          :to="n.to"
          :class="{ active: n.to === '/' ? isHome : route.path.startsWith(n.to) }"
          ><component :is="n.icon" :size="18" /><span>{{ n.label }}</span
          ><i v-if="n.to === '/messages' && hasUnread" class="nav-dot"
        /></RouterLink>
        <RouterLink to="/profile" :class="{ active: page === 'profile' }"><Users :size="18" />我的</RouterLink>
      </nav>
    </header>
    <main :class="['main-content', { 'home-main': isHome }]">
      <template v-if="isHome">
        <section class="hero" @pointerdown="gestureStart" @pointerup="gestureEnd">
          <div class="hero-copy">
            <div class="hero-note"><span class="live-pulse"></span><span>知遇 · 校园知识集市</span></div>
            <h1>好内容，<br /><span>值得再流转。</span></h1>
            <p class="hero-intro">
              课堂笔记、备考资料、读书心得。<br
                class="desktop-only"
              />把花心思整理过的知识，分享给下一位需要它的人。
            </p>
            <div class="hero-cta">
              <button class="button-dark" @click="go('/market')">逛逛知识集市 <ArrowRight :size="16" /></button
              ><button class="button-text" @click="go('/tree')">
                <span class="mini-tree"><Leaf :size="15" /></span>认识这棵口碑树
              </button>
            </div>
            <div class="hero-facts">
              <span><b>免费试读</b>了解内容</span><i></i><span><b>校内交接</b>当面核对</span>
            </div>
          </div>
          <div class="hero-art">
            <div class="art-ambient"></div>
            <img class="hero-image" :src="baseUrl + 'art/hero.svg'" alt="" fetchpriority="high" />
            <div class="floating-stamp"><BookMarked :size="21" /><span>以知相遇</span></div>
            <button v-if="spotlight" class="hero-sample" @click="reader = spotlight">
              <img :src="coverFor(spotlight)" @error="picFallback" alt="" />
              <span
                ><small><BookOpen :size="13" /> 精选试读</small><b>{{ spotlight.title }}</b></span
              ><ArrowUpRight :size="20" />
            </button>
          </div>
        </section>
        <section class="home-tags">
          <div class="tag-intro"><span>从这里开始</span><small>五类知识专题</small></div>
          <button
            v-for="(c, i) in cats.slice(1)"
            :key="c.id"
            class="home-tag"
            @click="go('/market?category=' + c.id)"
          >
            <span :class="['tag-glyph', 'glyph-' + i]">{{ ['摘', '考', '读', '练', '做'][i] }}</span
            ><span>{{ c.name }}</span
            ><ArrowUpRight :size="14" /></button
          ><button class="all-topics" @click="go('/market')">全部内容 <ArrowRight :size="15" /></button>
        </section>
        <section class="featured-section">
          <div class="section-heading">
            <div>
              <span class="section-overline"><span class="live-pulse"></span> 同学精选</span>
              <h2>今天，<em>知识正流动</em></h2>
            </div>
            <div class="heading-side">
              <p>由同学认真整理，在校园里彼此找到。</p>
              <button class="link-arrow" @click="go('/market')">看看全部 <ArrowRight :size="15" /></button>
            </div>
          </div>
          <div v-if="!featured.length" class="home-empty">
            <BookCopy :size="24" /><span>集市正在整理中，来发布第一份好内容吧。</span
            ><button @click="startPublish()">发布一份内容 <ArrowRight :size="14" /></button>
          </div>
          <div v-else class="product-grid">
            <article v-for="(p, i) in featured" :key="p.id" class="product-card" @click="open(p)">
              <div :class="['product-cover', photo[i % 5]]">
                <img :src="coverFor(p)" :alt="p.title" loading="lazy" @error="picFallback" /><button
                  v-if="p.status !== 'hidden'"
                  class="read-tag"
                  @click.stop="reader = p"
                >
                  <BookOpen :size="14" />{{ p.preview ? '免费试读' : '预览' }}</button
                ><span class="cover-kind">{{ catName[p.category] }}</span
                ><button
                  class="favorite-toggle"
                  :class="{ saved: session.favorites.has(p.id) }"
                  :aria-label="session.favorites.has(p.id) ? '取消收藏' : '收藏'"
                  @click.stop="toggleFavorite(p)"
                >
                  <Heart :size="17" :fill="session.favorites.has(p.id) ? 'currentColor' : 'none'" />
                </button>
              </div>
              <div class="product-info">
                <div class="product-info-top">
                  <span class="author-dot">{{ p.sellerName?.slice(-1) || '知' }}</span
                  ><span>{{ p.sellerName || '知遇同学' }}</span
                  ><span class="dot-sep">·</span><span>{{ p.conditionLabel }}</span
                  ><span class="price">¥{{ p.price }}</span>
                </div>
                <h3>
                  <button @click.stop="open(p)">{{ p.title }}</button>
                </h3>
                <p class="product-description">{{ p.description }}</p>
              </div>
              <div class="card-bottom">
                <span><MapPin :size="12" />{{ p.campus || '知遇大学' }}</span
                ><button @click.stop="open(p)">了解内容 <ArrowUpRight :size="14" /></button>
              </div>
            </article>
          </div>
          <div class="market-trailer">
            <div class="trailer-mark">±</div>
            <p><b>把学过的这一段，留给下一位同学。</b></p>
            <button class="text-link" @click="go('/about')">认识知遇 <ArrowUpRight :size="14" /></button>
          </div>
        </section>
      </template>

      <template v-else-if="page === 'market'"
        ><section class="page-intro">
          <div class="breadcrumbs"><RouterLink to="/">知遇</RouterLink><ChevronRight :size="13" />知识集市</div>
          <div class="intro-row">
            <div>
              <span class="section-overline">校园知识集市</span>
              <h1>给好内容，<em>找下一位同学。</em></h1>
              <p>先免费试读，再私信商量或直接拍下。</p>
            </div>
            <button class="button-dark" @click="startPublish()"><Plus :size="16" />分享一份内容</button>
          </div>
        </section>
        <section class="market-tools">
          <div class="category-scroll">
            <button
              v-for="c in cats"
              :key="c.id"
              class="filter-pill"
              :class="{ chosen: selected === c.id }"
              @click="chooseCategory(c.id)"
            >
              {{ c.name
              }}<span>{{
                c.id === 'all' ? products.length : products.filter((p) => p.category === c.id).length
              }}</span>
            </button>
          </div>
          <div class="sort-row">
            <label class="market-search"
              ><Search :size="16" /><input v-model="query" placeholder="搜标题、主题或同学" /></label
            ><label class="sort-select"
              ><Filter :size="14" /><select v-model="sort">
                <option value="newest">最近分享</option>
                <option value="price-asc">价格从低到高</option>
                <option value="price-desc">价格从高到低</option></select
              ><ChevronDown :size="14"
            /></label>
          </div>
        </section>
        <section class="market-results" @pointerdown="gestureStart" @pointerup="gestureEnd">
          <div class="results-caption">
            <span
              >找到 <b>{{ filtered.length }}</b> 份与「{{ category }}」有关的好内容</span
            ><button v-if="query" @click="query = ''">清除搜索 <X :size="13" /></button>
          </div>
          <div class="product-grid">
            <article v-for="(p, i) in filtered" :key="p.id" class="product-card" @click="open(p)">
              <div :class="['product-cover', photo[i % 5]]">
                <img :src="coverFor(p)" :alt="p.title" loading="lazy" @error="picFallback" /><button
                  v-if="p.status !== 'hidden'"
                  class="read-tag"
                  @click.stop="reader = p"
                >
                  <BookOpen :size="14" />{{ p.preview ? '免费试读' : '预览' }}</button
                ><span class="cover-kind">{{ catName[p.category] }}</span
                ><button
                  class="favorite-toggle"
                  :class="{ saved: session.favorites.has(p.id) }"
                  :aria-label="session.favorites.has(p.id) ? '取消收藏' : '收藏'"
                  @click.stop="toggleFavorite(p)"
                >
                  <Heart :size="17" :fill="session.favorites.has(p.id) ? 'currentColor' : 'none'" />
                </button>
              </div>
              <div class="product-info">
                <div class="product-info-top">
                  <span class="author-dot">{{ p.sellerName?.slice(-1) }}</span
                  ><span>{{ p.sellerName }}</span
                  ><span class="dot-sep">·</span><span>{{ p.conditionLabel }}</span
                  ><span class="price">¥{{ p.price }}</span>
                </div>
                <h3>
                  <button @click.stop="open(p)">{{ p.title }}</button>
                </h3>
                <p class="product-description">{{ p.description }}</p>
              </div>
              <div class="card-bottom">
                <span><MapPin :size="12" />{{ p.campus }}</span
                ><button @click.stop="open(p)">看看详情 <ArrowUpRight :size="14" /></button>
              </div>
            </article>
          </div>
          <div v-if="!filtered.length" class="empty-state">
            <Search :size="25" />
            <h3>暂时没找到这份内容</h3>
            <p>换个关键词看看，或者让同学先分享一份。</p>
            <button
              class="button-dark"
              @click="(query = '', chooseCategory('all'))"
            >
              浏览全部内容
            </button>
          </div>
        </section>
      </template>

      <template v-else-if="page === 'product'"
        ><section v-if="activeProduct" class="detail-page">
          <div class="breadcrumbs">
            <button @click="returnToMarket"><ArrowLeft :size="14" />返回</button
            ><ChevronRight :size="13" /><RouterLink to="/market">知识集市</RouterLink><ChevronRight :size="13" />{{
              catName[activeProduct.category]
            }}
          </div>
          <div class="detail-layout">
            <div class="detail-image-wrap">
              <img :src="coverFor(activeProduct)" :alt="activeProduct.title" @error="picFallback" /><span
                class="detail-image-note"
                ><button @click="reader = activeProduct">
                  <BookOpen :size="16" />{{ activeProduct.preview ? '免费试读' : '预览介绍' }}
                  <ArrowRight :size="15" /></button
              ></span>
            </div>
            <div class="detail-body">
              <span class="section-overline"
                >{{ catName[activeProduct.category] }} <span>/</span> {{ activeProduct.conditionLabel }}</span
              >
              <h1>{{ activeProduct.title }}</h1>
              <div class="seller-line">
                <span class="seller-avatar">{{ activeProduct.sellerName?.slice(-1) }}</span
                ><span
                  >整理自 <b>{{ activeProduct.sellerName }}</b> 的学习笔记</span
                ><span><MapPin :size="13" />{{ activeProduct.campus }}</span>
              </div>
              <div class="detail-price">
                <span>¥</span><b>{{ activeProduct.price }}</b
                ><i>一次分享</i><span>· 无额外平台费用</span>
              </div>
              <div class="detail-separator"></div>
              <h2>内容介绍</h2>
              <p class="detail-description">{{ activeProduct.description }}</p>
              <div class="detail-pill">
                <ShieldCheck :size="16" /><span>校内同学发布 · 可先私信 · 当面交接</span>
              </div>
              <div class="detail-actions" v-if="canBuy(activeProduct)">
                <button class="button-dark" @click="checkout(activeProduct)">
                  直接拍下 <ArrowRight :size="16" />
                </button>
                <button class="button-outline" @click="addCart(activeProduct)">
                  <ShoppingCart :size="16" />{{ cart.includes(activeProduct.id) ? '查看购物车' : '加入购物车' }}
                </button>
                <button class="button-outline" :disabled="busy" @click="contact(activeProduct)">
                  <MessageCircle :size="16" />私信
                </button>
                <button
                  class="only-icon"
                  :class="{ saved: session.favorites.has(activeProduct.id) }"
                  aria-label="收藏这份内容"
                  @click="toggleFavorite(activeProduct)"
                >
                  <Heart :size="19" :fill="session.favorites.has(activeProduct.id) ? 'currentColor' : 'none'" />
                </button>
              </div>
              <div v-else class="detail-actions">
                <button
                  class="button-dark"
                  @click="go(activeProduct.sellerId === session.user?.id ? '/profile' : '/market')"
                >
                  {{
                    activeProduct.sellerId === session.user?.id
                      ? '管理我的发布'
                      : activeProduct.status === 'sold'
                        ? '已售出，看看其他内容'
                        : '交易中，看看其他内容'
                  }}
                </button>
              </div>
              <p class="safety-note"><LockKeyhole :size="13" />演示支付不会产生真实扣款。线下当面核对内容。</p>
            </div>
          </div>
          <div class="detail-footnote">
            <span>同学之间 · 当面交接</span><span>好内容，遇见懂它的人。</span
            ><RouterLink to="/market">继续逛逛 <ArrowRight :size="14" /></RouterLink>
          </div>
        </section>
        <div v-else class="detail-loading">
          <div v-if="!detailError" class="loader-orbit"></div>
          <p>{{ detailError || '正在找这份知识' }}</p>
          <button @click="go('/market')">回到集市 <ArrowLeft :size="14" /></button></div
      ></template>

      <template v-else-if="page === 'tree'"
        ><section class="page-intro">
          <div class="breadcrumbs"><RouterLink to="/">知遇</RouterLink><ChevronRight :size="13" />口碑树</div>
        </section>
        <section class="tree-hero">
          <div>
            <span class="section-overline"><span class="live-pulse"></span> 知遇 · 口碑树</span>
            <h1>每一次真诚交接，<br /><em>都会留下新的枝叶。</em></h1>
            <p>好好分享、认真对待，也给下一次相遇一点安心。</p>
            <button class="button-dark" @click="go('/profile?tab=orders')"><Leaf :size="16" />看看我的交易</button>
          </div>
          <div class="tree-illustration">
            <img :src="baseUrl + 'art/tree.svg'" alt="" />
          </div>
        </section>
        <section v-if="pendingReviews.length" class="tree-write">
          <span class="section-overline">我的待评价订单</span>
          <h2>给刚刚的相遇，<em>留一片叶子。</em></h2>
          <article
            v-for="o in pendingReviews"
            :key="o.id"
            class="review-write-card"
            :class="{ targeted: o.id === route.query.review }"
          >
            <span class="review-write-item"
              ><BookMarked :size="17" />{{ o.title }}<small>和 {{ o.otherName }} 的交易</small></span
            >
            <div class="review-compose">
              <select :id="'rating-' + o.id" aria-label="评价星级">
                <option value="5">★★★★★ 很棒</option>
                <option value="4">★★★★ 令人满意</option>
                <option value="3">★★★ 正常</option>
                <option value="2">★★ 需要改进</option>
                <option value="1">★ 不太满意</option></select
              ><input :id="'review-' + o.id" placeholder="写一句真诚的感受，可留空" maxlength="360" /><button
                :disabled="busy"
                @click="reviewOrder(o)"
              >
                发布评价 <ArrowRight :size="14" />
              </button>
            </div>
          </article>
        </section>
        <section class="tree-content">
          <div class="section-heading">
            <div>
              <span class="section-overline">交接后的评价</span>
              <h2>最近的新枝 <em>与回响</em></h2>
            </div>
            <span class="tree-explain"><ShieldCheck :size="14" />校内交接完成后，买卖双方均可评价。</span>
          </div>
          <div v-if="reviews.length" class="review-grid">
            <article v-for="r in reviews" :key="r.id" class="review-card">
              <div class="review-top">
                <span class="avatar">{{ r.name?.slice(-1) }}</span>
                <div>
                  <b>{{ r.authorName }} 评价了 {{ r.name }}</b
                  ><span><MapPin :size="11" />{{ r.campus || '知遇大学' }}</span>
                </div>
                <span class="review-stars"
                  ><Star
                    v-for="i in 5"
                    :key="i"
                    :size="12"
                    :fill="i <= r.rating ? 'currentColor' : 'none'"
                    :class="{ muted: i > r.rating }"
                /></span>
              </div>
              <p class="review-quote">“{{ r.content || '仅留下星级评价' }}”</p>
              <div class="review-footer">
                <span><BookOpen :size="13" />{{ r.title }}</span
                ><span>{{ formatDate(r.createdAt) }}</span>
              </div>
            </article>
          </div>
          <div v-else class="tree-empty">
            <div class="sapling"><Leaf :size="24" /></div>
            <b>这棵树正在长出第一片叶子。</b><span>完成一次校内交易后，和同学互相写下真实评价。</span
            ><button class="text-link" @click="go('/market')">
              先去集市认识几份好内容 <ArrowRight :size="14" />
            </button>
          </div>
        </section>
        <section class="mutual-note">
          <div><Users :size="19" /></div>
          <b>口碑不是星星的数量，是一段被认真对待的经历。</b
          ><span>只展示已完成交易的声音。卖家确认交接后，双方都可以互相评价。</span
          ><span class="mutual-seal"><ShieldCheck :size="16" />交接后互评</span>
        </section></template
      >

      <template v-else-if="page === 'messages'"
        ><section class="inbox-shell">
          <aside class="inbox-sidebar">
            <div class="inbox-heading">
              <div>
                <span class="section-overline">站内私信</span>
                <h1>消息</h1>
              </div>
              <span class="live-status"><span class="live-pulse"></span>{{ conversations.length }} 段相遇</span>
            </div>
            <label class="inbox-search"
              ><Search :size="15" /><input v-model="threadQuery" placeholder="查找对话"
            /></label>
            <div v-if="!conversations.length" class="conversation-empty">
              <span class="empty-chat"><MessageCircle :size="20" /></span><b>还没有私信</b>
              <p>从一份感兴趣的资料开始，向整理它的同学问个好。</p>
              <button class="button-dark" @click="go('/market')">去认识新内容 <ArrowRight :size="14" /></button>
            </div>
            <p v-if="threadQuery && !threads.length" class="order-hint">没有匹配的对话</p>
            <button
              v-for="c in threads"
              :key="c.id"
              class="conversation-item"
              :class="{ selected: c.id === convId }"
              @click="go('/messages/' + c.id)"
            >
              <span class="conv-avatar">{{ c.otherName?.slice(-1) }}</span
              ><span class="conv-main"
                ><span class="conv-line"
                  ><b>{{ c.otherName }}</b
                  ><time>{{ formatDate(c.lastMessageAt) }}</time></span
                ><span class="conv-product"><BookOpen :size="11" />{{ c.productTitle }}</span
                ><span class="conv-preview">{{ c.lastMessage || '一份新内容，等你们聊聊。' }}</span></span
              ><i v-if="unread(c)" class="unread-dot"></i>
            </button>
          </aside>
          <section class="chat-panel">
            <template v-if="activeConversation"
              ><div class="chat-top">
                <button class="chat-back" aria-label="返回消息列表" @click="go('/messages')">
                  <ArrowLeft :size="17" /></button
                ><span class="conv-avatar">{{ activeConversation.otherName?.slice(-1) }}</span
                ><span class="chat-peer"
                  ><b>{{ activeConversation.otherName }}</b
                  ><small><i />一起讨论 {{ activeConversation.productTitle }}</small></span
                ><button
                  v-if="activeConversation.productStatus !== 'hidden'"
                  class="chat-item"
                  @click="open(chatProduct)"
                >
                  <ShoppingBag :size="15" />查看内容
                </button>
              </div>
              <div class="chat-product-brief" @click="open(chatProduct)">
                <img :src="coverFor(activeConversation)" alt="" @error="picFallback" /><span
                  ><small>正在讨论</small><b>{{ activeConversation.productTitle }}</b></span
                ><strong>¥{{ activeConversation.price }}</strong
                ><ChevronRight :size="14" />
              </div>
              <div v-if="peerRole" class="role-switch">
                本机演示 · 当前为{{ peerRole.label === '卖家' ? '买家' : '卖家'
                }}<button :disabled="session.busy || busy" @click="demoLogin(peerRole.index)">
                  切换为{{ peerRole.label }} <ArrowRight :size="13" />
                </button>
              </div>
              <div class="message-list">
                <div class="message-day"><span>校内的知识，从一声你好开始</span></div>
                <div
                  v-for="m in messages"
                  :key="m.id"
                  :class="[
                    'message-row',
                    m.kind === 'system' ? 'system-row' : m.senderId === session.user?.id ? 'mine-row' : '',
                  ]"
                >
                  <div v-if="m.kind === 'system'" class="system-chip"><Sparkles :size="12" />{{ m.content }}</div>
                  <template v-else
                    ><span v-if="m.senderId !== session.user?.id" class="message-avatar">{{
                      m.senderName?.slice(-1)
                    }}</span>
                    <div class="bubble-wrap">
                      <small v-if="m.senderId !== session.user?.id">{{ m.senderName }}</small>
                      <div class="message-bubble">{{ m.content }}</div>
                      <time>{{ formatDate(m.createdAt) }}</time>
                    </div></template
                  >
                </div>
                <article v-for="o in activeOrders" :key="o.id" class="order-card">
                  <div class="order-card-head">
                    <span class="order-icon"><ShoppingBag :size="15" /></span
                    ><span
                      ><b>校内交易订单</b><small> · {{ o.campus }} 当面交接</small></span
                    ><em :class="'status-' + o.status">{{ statusOf(o) }}</em>
                  </div>
                  <div class="order-content">
                    <b>{{ o.title }}</b
                    ><span
                      >¥{{ o.price }} <small>| {{ o.meetupNote || '和整理者确认具体时间地点' }}</small></span
                    >
                  </div>
                  <div class="payment-safety" :title="o.paymentReference">
                    <ShieldCheck :size="13" />{{
                      o.paymentReference
                        ? '模拟流水 · ' + o.paymentReference.slice(0, 12) + '…' + o.paymentReference.slice(-6)
                        : '模拟交易，不会真实扣款。'
                    }}
                  </div>
                  <div v-if="['awaiting-payment', 'accepted'].includes(o.status)" class="order-actions">
                    <button
                      v-if="o.buyerId === session.user?.id && o.status === 'accepted'"
                      class="button-dark pay-button"
                      :disabled="busy"
                      @click="actOrder(o, 'pay')"
                    >
                      <WalletCards :size="15" />模拟完成支付</button
                    ><span v-else-if="o.buyerId === session.user?.id" class="order-hint">等待卖家确认交易信息</span
                    ><template v-else-if="o.status === 'awaiting-payment'"
                      ><button
                        class="button-outline reject-button"
                        :disabled="busy"
                        @click="actOrder(o, 'reject')"
                      >
                        拒绝本次交易</button
                      ><button class="button-dark pay-button" :disabled="busy" @click="actOrder(o, 'confirm')">
                        <Check :size="15" />确认并等待付款
                      </button></template
                    ><span v-else class="order-hint">已确认，等待买家付款</span>
                  </div>
                  <div v-else-if="o.status === 'paid' && o.sellerId === session.user?.id" class="order-actions">
                    <button
                      class="button-outline reject-button"
                      :disabled="busy"
                      @click="decision = { o, action: 'reject' }"
                    >
                      拒绝并模拟退款
                    </button>
                    <button
                      class="button-dark pay-button"
                      :disabled="busy"
                      @click="decision = { o, action: 'confirm' }"
                    >
                      <Check :size="15" />确认校内交接
                    </button>
                  </div>
                  <div v-else-if="o.status === 'paid'" class="order-hint">
                    <Clock3 :size="14" />等待卖家确认交接，完成后双方可评价
                  </div>
                  <div v-else-if="o.status === 'confirmed'" class="order-hint">
                    <Leaf :size="14" />{{ o.hasReviewed ? '已评价' : '交接已完成'
                    }}<button @click="go(o.hasReviewed ? '/tree' : '/tree?review=' + o.id)">
                      {{ o.hasReviewed ? '查看口碑树' : '写下评价' }} <ArrowRight :size="13" />
                    </button>
                  </div>
                  <div v-else-if="o.status === 'rejected'" class="order-hint">
                    <button @click="go('/market')">返回集市 <ArrowRight :size="13" /></button>
                  </div>
                </article>
                <div class="message-end"></div>
              </div>
              <div v-if="activeConversation.productStatus === 'available'" class="trade-prompt">
                <button class="text-link" @click="go('/market')">返回集市</button>
                <template v-if="canBuy(chatProduct)">
                  <button v-if="cart.includes(chatProduct.id)" class="text-link" @click="showCart">
                    回购物车
                  </button>
                  <button class="button-dark" :disabled="busy" @click="checkout(chatProduct)">
                    <ShoppingCart :size="14" />商量好了，拍下
                  </button>
                </template>
                <span v-else class="seller-trade-hint">约好校内交接时间和地点</span>
              </div>
              <form class="message-composer" @submit.prevent="sendMessage">
                <button
                  type="button"
                  class="composer-action"
                  aria-label="填入打招呼"
                  @click="!draft && (draft = '你好，想了解一下这份内容。')"
                >
                  <Sparkles :size="17" /></button
                ><input
                  v-model="draft"
                  aria-label="输入私信"
                  placeholder="问问对方这份内容适不适合自己……"
                  maxlength="1200"
                /><button
                  class="send-button"
                  aria-label="发送消息"
                  type="submit"
                  :disabled="!draft.trim() || busy"
                >
                  <Send :size="16" />
                </button>
              </form>
              <div class="chat-assurance">
                <ShieldCheck :size="12" />只在知遇站内沟通 · 不要分享密码、验证码或支付码
              </div>
            </template>
            <div v-else class="chat-welcome">
              <div class="welcome-orbit"><MessageCircle :size="31" /></div>
              <span class="section-overline">在知遇，遇见同学</span>
              <h2>一份好笔记，<br /><em>值得聊上两句。</em></h2>
              <p>选择左侧的同学，继续了解一份认真整理的内容。<br />没有合适的？去集市，遇见新的启发。</p>
              <button class="button-dark" @click="go('/market')">发现下一份好内容 <ArrowRight :size="15" /></button
              ><span class="chat-welcome-footer"><LockKeyhole :size="12" />站内私信 · 校内当面交接</span>
            </div>
          </section>
        </section></template
      >

      <template v-else-if="page === 'profile'"
        ><section class="profile-page">
          <div class="breadcrumbs"><RouterLink to="/">知遇</RouterLink><ChevronRight :size="13" />我的</div>
          <div class="profile-banner">
            <div class="profile-avatar">{{ session.user?.name?.slice(-1) }}</div>
            <div class="profile-name">
              <span class="section-overline">我的知遇</span>
              <h1>{{ session.user?.name }}</h1>
              <p><MapPin :size="13" />{{ session.user?.campus || '知遇大学' }} · 在这里，持续分享与发现</p>
            </div>
            <button class="button-outline" aria-label="退出登录" @click="logout">
              <LogOut :size="15" />退出登录</button
            ><i class="profile-orbit p-orbit-one"></i><i class="profile-orbit p-orbit-two"></i>
          </div>
          <div class="profile-shortcuts">
            <button @click="showCart"><ShoppingBag :size="15" />购物车（{{ cart.length }}）</button
            ><button v-if="isDemoMode" @click="login('切换演示身份')">切换演示身份</button
            ><RouterLink to="/about">关于知遇</RouterLink>
          </div>
          <div class="profile-tabs">
            <button
              v-for="t in ['作品', '收藏夹', '订单', '我的资料']"
              :key="t"
              :class="{ selected: profileTab === t }"
              @click="
                go('/profile' + { 作品: '', 订单: '?tab=orders', 收藏夹: '?tab=saved', 我的资料: '?tab=edit' }[t])
              "
            >
              {{ t }} <span v-if="t === '作品'">{{ ownProducts.length }}</span
              ><span v-if="t === '收藏夹'">{{ favoriteProducts.length }}</span
              ><span v-if="t === '订单'">{{ orders.length }}</span></button
            ><button class="button-dark add-content" @click="startPublish()"><Plus :size="15" />发布新内容</button>
          </div>
          <div v-if="profileTab === '作品'" class="profile-products">
            <article v-for="p in ownProducts" :key="p.id" class="my-product-row">
              <img :src="coverFor(p)" :alt="p.title" @error="picFallback" /><span class="my-product-title"
                ><small>{{ catName[p.category] }}</small
                ><b>{{ p.title }}</b
                ><small>¥{{ p.price }} · {{ formatDate(p.createdAt) }}</small></span
              ><span class="product-status" :class="'status-' + p.status">{{
                { available: '正在流动', reserved: '待交接', sold: '已完成', hidden: '暂时收起' }[p.status]
              }}</span
              ><button v-if="p.status !== 'hidden'" class="text-link" @click="open(p)">
                查看 <ArrowRight :size="13" /></button
              ><button
                v-if="p.status === 'available' || p.status === 'hidden'"
                class="text-link"
                @click="toggleOwn(p)"
              >
                {{ p.status === 'available' ? '下架' : '重新上架' }}
              </button>
            </article>
            <div v-if="!ownProducts.length" class="empty-state">
              <BookCopy :size="25" />
              <h3>这里还没有你的作品</h3>
              <p>把一次认真整理，变成下一位同学的灵感。</p>
              <button class="button-dark" @click="startPublish()">分享第一份内容 <ArrowRight :size="14" /></button>
            </div>
          </div>
          <div v-else-if="profileTab === '收藏夹'" class="product-grid profile-saved">
            <article v-for="(p, i) in favoriteProducts" :key="p.id" class="product-card" @click="open(p)">
              <div :class="['product-cover', photo[i % 5]]">
                <img :src="coverFor(p)" :alt="p.title" /><button
                  v-if="p.status !== 'hidden'"
                  class="read-tag"
                  @click.stop="reader = p"
                >
                  <BookOpen :size="14" />{{ p.preview ? '免费试读' : '预览' }}</button
                ><span class="cover-kind">{{ catName[p.category] }}</span
                ><button class="favorite-toggle saved" aria-label="取消收藏" @click.stop="toggleFavorite(p)">
                  <Heart :size="17" fill="currentColor" />
                </button>
              </div>
              <div class="product-info">
                <div class="product-info-top">
                  <span class="author-dot">{{ p.sellerName?.slice(-1) }}</span
                  >{{ p.sellerName }}<span v-if="p.price != null" class="price">¥{{ p.price }}</span>
                </div>
                <h3>
                  <button @click.stop="open(p)">{{ p.title }}</button>
                </h3>
              </div>
              <div class="card-bottom">
                <span>{{
                  p.status === 'available'
                    ? p.conditionLabel
                    : p.status === 'sold'
                      ? '已售出'
                      : p.status === 'hidden'
                        ? '已下架'
                        : '交易中'
                }}</span
                ><button v-if="canBuy(p)" @click.stop="contact(p)">问问整理者 <ArrowRight :size="14" /></button>
              </div>
            </article>
            <div v-if="!favoriteProducts.length" class="empty-state">
              <Heart :size="25" />
              <h3>收藏夹还留着空位</h3>
              <p>遇见喜欢的内容时，先存起来慢慢了解。</p>
              <button class="button-dark" @click="go('/market')">逛逛集市 <ArrowRight :size="14" /></button>
            </div>
          </div>
          <div v-else-if="profileTab === '订单'" class="order-history">
            <article v-for="o in orders" :key="o.id" class="history-order">
              <span class="history-mark"><ShoppingBag :size="16" /></span>
              <div>
                <b>{{ o.title }}</b>
                <p>
                  {{ o.buyerId === session.user?.id ? '我买入' : '我卖出' }} · {{ o.otherName }} ·
                  {{ formatDate(o.createdAt) }}
                </p>
              </div>
              <span :class="'status-' + o.status">{{ statusOf(o) }}</span
              ><strong>¥{{ o.price }}</strong
              ><button
                v-if="o.status === 'confirmed' && !o.hasReviewed"
                class="text-link"
                @click="go('/tree?review=' + o.id)"
              >
                去评价</button
              ><button class="text-link" @click="go('/messages/' + o.conversationId)">
                打开对话 <ArrowUpRight :size="13" />
              </button>
            </article>
            <div v-if="!orders.length" class="empty-state">
              <PackageOpen :size="25" />
              <h3>还没有发生过的交易</h3>
              <p>从找到一份好内容开始，慢慢认识同学。</p>
              <button class="button-dark" @click="go('/market')">去集市看看 <ArrowRight :size="14" /></button>
            </div>
          </div>
          <form v-else class="profile-edit" @submit.prevent="saveProfile">
            <span class="section-overline">个人资料</span>
            <h2>让新的同学，<em>记得你。</em></h2>
            <label
              >在知遇使用的名字<input
                v-model.trim="profileDraft.name"
                minlength="2"
                maxlength="48"
                required /></label
            ><label
              >学校 / 校区<input v-model.trim="profileDraft.campus" minlength="2" maxlength="96" required /></label
            ><label
              >留一句介绍<textarea
                v-model="profileDraft.bio"
                rows="3"
                maxlength="240"
                placeholder="你最近在整理什么知识？"
              /></label
            ><button class="button-dark"><Check :size="15" />保存个人资料</button>
          </form>
        </section></template
      >

      <template v-else-if="page === 'about'"
        ><section class="about-page">
          <div class="breadcrumbs"><RouterLink to="/">知遇</RouterLink><ChevronRight :size="13" />关于知遇</div>
          <div class="about-hero">
            <span class="section-overline"><span class="live-pulse"></span> 关于知遇</span>
            <h1>一份好笔记<br />不应该<strong>只帮过一个人。</strong></h1>
            <p>
              知遇从一件很小的事开始——<br />把学长画过的那张图、同学整理的那份大纲，<br
                class="desktop-only"
              />好好交给下一个需要它的人。
            </p>
            <button class="button-dark" @click="go('/market')">从集市开始认识 <ArrowRight :size="15" /></button>
            <div class="about-mark">
              <img :src="baseUrl + 'art/zhiyu.png'" alt="知遇" width="516" height="612" /><i
                class="about-orbit"
              ></i>
            </div>
          </div>
          <div class="principle-grid">
            <article>
              <span>01 / 认真整理</span>
              <h3>经验，也是知识。</h3>
              <p>这里流动的不只是文件，还有把它整理好的时间和心意。</p>
            </article>
            <article>
              <span>02 / 自愿分享</span>
              <h3>彼此尊重，坦诚沟通。</h3>
              <p>讲清内容与边界，直接私信，协商双方都觉得合适的方式。</p>
            </article>
            <article>
              <span>03 / 校内相遇</span>
              <h3>线上认识，线下交接。</h3>
              <p>知遇不经手真实支付，也不安排快递。双方当面约好时间地点。</p>
            </article>
          </div>
          <section class="about-faq">
            <span class="section-overline">常见问题</span>
            <h2>刚好想问的，<em>说清楚。</em></h2>
            <button
              v-for="(f, i) in [
                {
                  q: '这里真的会收走我的钱吗？',
                  a: '不会。演示中的支付只更新订单状态，不请求真实支付平台，也不产生资金往来。',
                },
                {
                  q: '我可以分享哪些内容？',
                  a: '请分享自己整理、制作，或确定拥有分享权的课堂笔记、学习提纲、原创练习。尊重作者版权，不分享盗版资料或未经授权的扫描件。',
                },
                {
                  q: '怎么完成交易？',
                  a: '可以先私信，也可以直接拍下。填写见面安排，模拟支付后会通知卖家。校内交接后由卖家确认，双方即可评价。若卖家拒绝，将模拟退款并重新上架。',
                },
                {
                  q: '为什么不安排快递？',
                  a: '知遇是校内分享的起点，不托管物流或真实付款。请双方当面确认资料、时间与地点。',
                },
              ]"
              :key="f.q"
              class="faq-item"
              :class="{ expanded: aboutOpen === i }"
              @click="aboutOpen = aboutOpen === i ? -1 : i"
            >
              <span
                ><i>0{{ i + 1 }}</i
                ><b>{{ f.q }}</b></span
              ><Plus :size="17" />
              <p>{{ f.a }}</p>
            </button>
          </section>
          <div class="about-endnote">
            <span>课与课之间，知识继续流动。</span
            ><button class="text-link" @click="go('/market')">
              去遇见下一份好内容 <ArrowUpRight :size="14" />
            </button>
          </div></section
      ></template>
    </main>
    <footer v-if="page !== 'messages' && page !== 'product'" class="site-footer">
      <RouterLink class="footer-brand" to="/"
        ><img class="brand-logo" :src="baseUrl + 'art/zhiyu-horizontal.png'" alt="知遇" width="414" height="144"
      /></RouterLink>
      <p>课与课之间，知识继续流动。</p>
      <div>
        <RouterLink to="/about">关于知遇</RouterLink><RouterLink to="/tree">口碑树</RouterLink
        ><span>© 2026 知遇 · 校园知识集市</span
        ><span v-if="isDemoMode" class="demo-footnote">演示模式 · 数据只保存在此浏览器</span>
      </div>
    </footer>
    <Transition
      ><div v-if="session.toast" class="toast" role="status">{{ session.toast }}</div></Transition
    >

    <Transition name="veil"
      ><div
        v-if="cartOpen"
        class="modal-backdrop cart-backdrop"
        @click="backdrop($event, () => (cartOpen = false))"
      >
        <section class="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">
          <div class="panel-head">
            <div>
              <span class="section-overline">校内交接 · 逐件结算</span>
              <h2 id="cart-title">购物车</h2>
            </div>
            <button class="modal-close" aria-label="关闭购物车" @click="cartOpen = false"><X :size="19" /></button>
          </div>
          <p class="cart-intro">选择一份资料，单独与卖家约定交接。其他资料会留在车里。</p>
          <div v-if="cartProducts.length" class="cart-list">
            <article v-for="p in cartProducts" :key="p.id" class="cart-item">
              <input
                type="radio"
                name="cart"
                v-model="cartId"
                :value="p.id"
                :disabled="!canBuy(p)"
                :aria-label="'选择' + p.title"
              />
              <img :src="coverFor(p)" alt="" @error="picFallback" @click="open(p)" />
              <span
                ><small>{{ p.sellerName }} · {{ canBuy(p) ? p.conditionLabel : '暂不可购买' }}</small
                ><b
                  ><button @click="open(p)">{{ p.title }}</button></b
                ><em v-if="p.price != null">¥{{ p.price }}</em></span
              >
              <button class="only-icon" :aria-label="'移除' + p.title" @click="removeCart(p.id)">
                <X :size="16" />
              </button>
            </article>
          </div>
          <div v-else class="cart-empty">
            <div><ShoppingBag :size="25" /></div>
            <b>购物车里还没有内容</b><span>试读感兴趣的资料，再加入购物车。</span
            ><button
              class="button-dark"
              @click="(cartOpen = false, go('/market'))"
            >
              逛逛知识集市 <ArrowRight :size="14" />
            </button>
          </div>
          <div v-if="cartProducts.length" class="cart-footer">
            <div class="cart-count">
              <span>{{ cartItem ? '已选 1 份' : '请选一份在售内容' }}</span
              ><b>¥{{ Number(cartItem?.price || 0).toFixed(2) }}</b>
            </div>
            <div class="cart-choices">
              <button class="button-outline" :disabled="busy || !cartItem" @click="contact(cartItem)">
                私信卖家
              </button>
              <button class="button-dark" :disabled="busy || !cartItem" @click="checkout(cartItem)">
                拍下所选 <ArrowRight :size="15" />
              </button>
            </div>
          </div>
        </section></div
    ></Transition>

    <Transition name="veil"
      ><div v-if="authOpen" class="modal-backdrop auth-backdrop" @click="backdrop($event, cancelLogin)">
        <section class="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
          <button class="modal-close auth-close" aria-label="关闭登录" @click="cancelLogin">
            <X :size="19" />
          </button>
          <div class="auth-logo"><img :src="baseUrl + 'art/zhiyu.png'" alt="知遇" width="516" height="612" /></div>
          <span class="section-overline">{{ session.authMode === 'login' ? '欢迎回来' : '创建账号' }}</span>
          <h2 id="auth-title">{{ session.authMode === 'login' ? '登录知遇' : '加入这场知识的流动。' }}</h2>
          <p>{{ session.authReason === '登录知遇' ? '登录后可收藏、发布和交易。' : session.authReason }}</p>
          <div v-if="isDemoMode && session.authMode === 'login'" class="demo-roles">
            <small>本机演示 · 可在对话中切换买卖双方</small>
            <div>
              <button :disabled="session.busy" @click="demoLogin(2)">体验买家</button
              ><button :disabled="session.busy" @click="demoLogin(1)">体验卖家</button>
            </div>
          </div>
          <p v-else-if="isDemoMode">仅在本机保存，请勿使用真实密码。</p>
          <form class="auth-form" @submit.prevent="authSubmit()">
            <label v-if="session.authMode === 'register'"
              ><span>怎么称呼你</span
              ><input
                v-model.trim="authName"
                autocomplete="name"
                minlength="2"
                maxlength="48"
                placeholder="写下你在校园里的名字"
                required /></label
            ><label
              ><span>校园邮箱</span
              ><input
                v-model.trim="authEmail"
                type="email"
                autocomplete="email"
                maxlength="191"
                placeholder="name@university.edu"
                required /></label
            ><label
              ><span>登录密码</span
              ><input
                v-model="authPassword"
                type="password"
                :autocomplete="session.authMode === 'login' ? 'current-password' : 'new-password'"
                minlength="8"
                maxlength="100"
                placeholder="至少 8 个字符"
                required
            /></label>
            <p v-if="authError" class="inline-error"><CircleHelp :size="14" />{{ authError }}</p>
            <button class="button-dark auth-submit" type="submit" :disabled="session.busy">
              {{ session.busy ? '正在为你准备……' : session.authMode === 'login' ? '登录知遇' : '创建我的账号' }}
              <ArrowRight :size="15" />
            </button>
          </form>
          <div class="auth-switch">
            {{ session.authMode === 'login' ? '第一次来？' : '已经有了账号？'
            }}<button
              @click="(session.authMode = session.authMode === 'login' ? 'register' : 'login', authError = '')"
            >
              {{ session.authMode === 'login' ? '创建一个账号' : '返回登录' }}
            </button>
          </div>
          <div class="auth-safety"><LockKeyhole :size="12" />我们不会处理真实付款。</div>
        </section>
      </div></Transition
    >

    <Transition name="veil"
      ><div v-if="publishOpen" class="modal-backdrop" @click="backdrop($event, () => (publishOpen = false))">
        <section class="publish-modal" role="dialog" aria-modal="true" aria-labelledby="publish-title">
          <div class="panel-head">
            <div>
              <span class="section-overline">发布知识商品</span>
              <h2 id="publish-title">分享一份认真整理。</h2>
            </div>
            <button class="modal-close" aria-label="关闭发布" @click="publishOpen = false">
              <X :size="19" />
            </button>
          </div>
          <p class="publish-intro">写清内容和适合的学习阶段，试读片段将公开展示。</p>
          <form class="publish-form" @submit.prevent="submitPublish">
            <label
              >给它一个具体的名字<input
                v-model.trim="publishForm.title"
                minlength="3"
                maxlength="120"
                placeholder="例如数据结构 · 期末高分导图"
                required
            /></label>
            <div class="form-split">
              <label
                >最适合哪一类<select v-model="publishForm.category">
                  <option v-for="c in cats.slice(1)" :key="c.id" :value="c.id">{{ c.name }}</option>
                </select></label
              ><label
                >为内容设个价格
                <div class="price-field">
                  <span>¥</span
                  ><input
                    v-model="publishForm.price"
                    type="number"
                    min="0"
                    max="99999"
                    step=".01"
                    placeholder="0"
                    required
                  /></div
              ></label>
            </div>
            <label
              >这是一份怎样的内容<textarea
                v-model.trim="publishForm.description"
                minlength="12"
                maxlength="6000"
                rows="4"
                placeholder="告诉同学内容覆盖哪些知识，适合怎样的学习阶段……"
                required
              /></label
            ><label
              >免费试读（选填，空一行即可分页）<textarea
                v-model.trim="publishForm.preview"
                rows="4"
                maxlength="1200"
                placeholder="放一段原创笔记或例题，方便同学判断是否合适。"
              />
            </label>
            <label
              >封面网址（选填）<input
                v-model.trim="publishForm.coverUrl"
                type="url"
                pattern="https?://.+"
                maxlength="500"
                placeholder="留空使用知遇封面" /></label
            ><label
              >补充内容形式<input
                v-model.trim="publishForm.conditionLabel"
                minlength="2"
                maxlength="48"
                placeholder="电子版 · 约 30 页"
                required
            /></label>
            <div class="publish-note">
              <ShieldCheck :size="15" />只分享你拥有权利的内容。交易请提前约好校内交接方式。
            </div>
            <button type="button" class="button-outline" @click="previewDraft"><Eye :size="15" />发布前预览</button
            ><button class="button-dark publish-submit" type="submit" :disabled="publishing || !session.user">
              {{ publishing ? '正在上架……' : '发布这份内容' }} <ArrowUpRight :size="16" />
            </button>
          </form>
        </section></div
    ></Transition>

    <Reader
      v-if="reader"
      :product="reader"
      :publishing="publishOpen"
      :can-buy="canBuy(reader)"
      @close="reader = null"
      @detail="open(reader)"
      @buy="checkout(reader)"
    />
    <Checkout v-if="payment" :product="payment" @close="payment = null" @paid="paid" @refresh="refreshSale" />
    <div v-if="decision" class="modal-backdrop" @click.self="!busy && (decision = null)">
      <section class="auth-modal decision" role="alertdialog" aria-modal="true">
        <h2>{{ decision.action === 'reject' ? '拒绝这笔交易？' : '已当面完成交接？' }}</h2>
        <p>{{ decision.o.title }} · ¥{{ decision.o.price }}</p>
        <p>
          {{
            decision.action === 'reject'
              ? '买家将收到模拟退款，商品会立即重新上架。'
              : '确认后商品标为已售出，双方都可以在口碑树评价。'
          }}
        </p>
        <div class="cart-choices">
          <button class="button-outline" :disabled="busy" @click="decision = null">再想想</button>
          <button class="button-dark" :disabled="busy" @click="actOrder(decision.o, decision.action)">
            {{ decision.action === 'reject' ? '确认退款' : '确认已交接' }}
          </button>
        </div>
      </section>
    </div>
  </div>
</template>
