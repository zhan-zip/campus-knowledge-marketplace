import { describe,it,expect } from 'vitest'
import {getToken,saveToken,clearToken} from './lib/api.js'
describe('登录令牌存储',()=>{
 it('写入和清除令牌',async()=>{
  localStorage.clear()
  expect(getToken()).toBe('')
  await saveToken('temporary-test-token')
  expect(getToken()).toBe('temporary-test-token')
  clearToken()
  expect(getToken()).toBe('')
 })
})
