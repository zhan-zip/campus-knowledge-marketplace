import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { catalog } from './lib/catalog.js'
import { coverFor, defaultCover, picFallback } from './lib/covers.js'

describe('商品封面', () => {
  it('示例商品与消息引用相同的本地图片，且每件商品的图片独立存在', () => {
    const covers = catalog.map(({ title, cover }) => {
      const image = coverFor({ title, coverUrl: cover })
      expect(image).toMatch(/\/art\/products\/.+\.webp$/)
      expect(existsSync('public' + image.slice(image.indexOf('/art/')))).toBe(true)
      expect(coverFor({ productTitle: title, coverUrl: cover })).toBe(image)
      return image
    })
    expect(new Set(covers).size).toBe(catalog.length)
  })
  it('保留同名商品的自选图片，缺图和错误图片回退到本地照片', () => {
    const coverUrl = 'https://example.org/notes.jpg'
    expect(coverFor({ title: catalog[0].title, coverUrl })).toBe(coverUrl)
    const target = document.createElement('img')
    target.src = coverUrl
    picFallback({ target })
    expect(target.getAttribute('src')).toBe(coverFor({ coverUrl: defaultCover }))
    expect(coverFor({})).toMatch(/notebook\.webp$/)
  })
})
