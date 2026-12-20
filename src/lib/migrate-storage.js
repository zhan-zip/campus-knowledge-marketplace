// 必须早于会话模块读取收藏和登录状态。只迁移平台生成的字段，保留用户输入的内容。
function upgradeDemo(raw) {
  const data = JSON.parse(raw)
  for (const group of [data.users, data.products, data.orders]) {
    for (const item of group || []) {
      if (item.campus === '知序大学') item.campus = '知遇大学'
    }
  }
  for (const user of data.users) {
    const number = /^demo-seller-([1-6])$/.exec(user.id)?.[1]
    if (number && user.email === `seller-${number}@demo.zhixu.local`) {
      user.email = `seller-${number}@demo.zhiyu.local`
    }
  }
  for (const message of data.messages || []) {
    if (message.kind === 'system') {
      message.content = message.content.replace(/^已发起订单 · 知序大学 校内自提 · /, '已发起订单 · 知遇大学 校内自提 · ')
    }
  }
  return JSON.stringify(data)
}

for (const suffix of ['pages-demo-v1', 'cart', 'local-favorites', 'token']) {
  const previous = 'zhixu-' + suffix
  const current = 'zhiyu-' + suffix
  try {
    const value = localStorage.getItem(previous)
    if (value === null) continue
    if (localStorage.getItem(current) === null) {
      localStorage.setItem(current, suffix === 'pages-demo-v1' ? upgradeDemo(value) : value)
    }
    localStorage.removeItem(previous)
  } catch {
    console.warn('知遇未能迁移本地数据，已保留原记录。', suffix)
  }
}
