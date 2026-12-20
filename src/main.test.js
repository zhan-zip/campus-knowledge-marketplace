import { describe,it,expect } from 'vitest'
import {getToken,saveToken,clearToken} from './lib/api.js'
describe('登录令牌存储',()=>{
 it('升级到知遇时保留登录、收藏和交易，只更新平台生成的字段',async()=>{
  localStorage.clear()
  const seller={id:'demo-seller-1',email:'seller-1@demo.zhixu.local',campus:'知序大学'}
  const saved={
   users:[seller,{id:'custom',campus:'东校区',email:'student@example.org'}],
   products:[{id:'p1',campus:'知序大学'}],
   orders:[{id:'o1',campus:'知序大学'}],
   messages:[{kind:'system',content:'已发起订单 · 知序大学 校内自提 · 笔记 ¥12'},{kind:'text',content:'知序大学'}]
  }
  localStorage.setItem('zhixu-pages-demo-v1',JSON.stringify(saved))
  localStorage.setItem('zhixu-token',seller.id)
  localStorage.setItem('zhixu-local-favorites','["p1"]')
  localStorage.setItem('zhixu-cart','["p1"]')
  localStorage.setItem('zhiyu-cart','["p2"]')
  await import('./lib/migrate-storage.js')
  expect(getToken()).toBe(seller.id)
  expect(localStorage.getItem('zhixu-token')).toBeNull()
  expect(localStorage.getItem('zhiyu-local-favorites')).toBe('["p1"]')
  expect(localStorage.getItem('zhiyu-cart')).toBe('["p2"]')
  const migrated=JSON.parse(localStorage.getItem('zhiyu-pages-demo-v1'))
  expect(migrated.users[0]).toEqual({...seller,email:'seller-1@demo.zhiyu.local',campus:'知遇大学'})
  expect(migrated.users[1]).toEqual(saved.users[1])
  expect(migrated.products[0]).toEqual({id:'p1',campus:'知遇大学'})
  expect(migrated.orders[0]).toEqual({id:'o1',campus:'知遇大学'})
  expect(migrated.messages[0].content).toBe('已发起订单 · 知遇大学 校内自提 · 笔记 ¥12')
  expect(migrated.messages[1]).toEqual(saved.messages[1])
 })
 it('写入和清除令牌',async()=>{
  localStorage.clear()
  expect(getToken()).toBe('')
  await saveToken('temporary-test-token')
  expect(getToken()).toBe('temporary-test-token')
  clearToken()
  expect(getToken()).toBe('')
 })
})
