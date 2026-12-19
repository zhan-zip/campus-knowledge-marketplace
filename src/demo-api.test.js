import { beforeEach,describe,expect,it } from 'vitest'
import { demoApi } from './lib/demo-api.js'

describe('Pages 本地演示交易流程',()=>{
 beforeEach(()=>localStorage.clear())

 it('无需服务端即可注册、协商、下单、付款并互评',async()=>{
  const registration=await demoApi('/api/auth/register',{method:'POST',body:{name:'演示买家',email:`buyer-${Date.now()}@example.test`,password:'demo-pass-123'}})
  localStorage.setItem('zhixu-token',registration.token)
  const market=await demoApi('/api/products?limit=40')
  expect(market.products).toHaveLength(10)
  const product=market.products[0]
  expect((await demoApi(`/api/favorites/${product.id}`,{method:'PUT'})).saved).toBe(true)
  const conversation=await demoApi('/api/conversations',{method:'POST',body:{productId:product.id}})
  await demoApi(`/api/conversations/${conversation.conversationId}/messages`,{method:'POST',body:{content:'你好，想了解校内交接。'}})
  const created=await demoApi(`/api/conversations/${conversation.conversationId}/orders`,{method:'POST',body:{campus:'知序大学',meetupNote:'图书馆门口'}})
  expect(created.order.status).toBe('awaiting-payment')

  const seller=await demoApi('/api/auth/login',{method:'POST',body:{email:'seller-1@demo.zhixu.local',password:'demo123456'}})
  localStorage.setItem('zhixu-token',seller.token)
  expect((await demoApi(`/api/orders/${created.order.id}/confirm`,{method:'POST',body:{}})).ok).toBe(true)
  localStorage.setItem('zhixu-token',registration.token)
  expect((await demoApi(`/api/orders/${created.order.id}/pay`,{method:'POST',body:{}})).simulated).toBe(true)
  localStorage.setItem('zhixu-token',seller.token)
  await demoApi(`/api/orders/${created.order.id}/confirm`,{method:'POST',body:{}})
  localStorage.setItem('zhixu-token',registration.token)
  await demoApi(`/api/orders/${created.order.id}/reviews`,{method:'POST',body:{rating:5,content:'交接顺利。'}})
  localStorage.setItem('zhixu-token',seller.token)
  await demoApi(`/api/orders/${created.order.id}/reviews`,{method:'POST',body:{rating:5,content:'沟通顺畅。'}})
  expect((await demoApi('/api/tree')).reviews).toHaveLength(2)
 })
})
