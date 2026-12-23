import { catalog } from './catalog.js'

// 保留旧版无封面商品的存储值，让本地演示和数据库沿用同一份商品记录。
export const defaultCover =
  'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1000&q=85'
const localImage = (name) => `${import.meta.env.BASE_URL}art/products/${name}.webp`
const fallback = localImage('notebook')
const samples = new Map(catalog.map((item) => [item.title, item]))

export function coverFor(product) {
  const item = samples.get(product.title || product.productTitle)
  // 同名但由用户自行选图的商品保留原封面。
  if (item?.localCover && item.cover === product.coverUrl) return localImage(item.localCover)
  return product.coverUrl && product.coverUrl !== defaultCover ? product.coverUrl : fallback
}

export function picFallback(event) {
  const img = event.target
  if (img.getAttribute('src') !== fallback) img.src = fallback
}
