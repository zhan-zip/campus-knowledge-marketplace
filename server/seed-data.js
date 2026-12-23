import { sampleText } from '../src/lib/samples.js'
import bcrypt from 'bcryptjs'
import { createHash } from 'node:crypto'
import { pool } from './db.js'
import { catalog } from '../src/lib/catalog.js'
// 保留首版的 ID 命名空间，避免升级后重复写入商品或破坏原有订单关联。
const uuid=(text)=>{const b=createHash('sha1').update('zhixu:'+text).digest().subarray(0,16);b[6]=(b[6]&15)|80;b[8]=(b[8]&63)|128;const h=b.toString('hex');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
const sellers=[
 ['沈予安','sya'],['林望舒','lws'],['周以宁','zyn'],['陈知夏','czx'],['许闻溪','xwx'],['顾明川','gmc'],
]
export async function seedDemoData(){
 const passwordHash=await bcrypt.hash(createHash('sha256').update('zhiyu-demo-disabled').digest('hex'),10)
 for(let i=0;i<sellers.length;i++){const [name,code]=sellers[i];await pool.execute('INSERT IGNORE INTO users(id,name,email,password_hash,campus,bio) VALUES(?,?,?,?,?,?)',[uuid('user:'+code),name,code+'@seed.zhiyu.local',passwordHash,'知遇大学',['喜欢把一门课整理成能复用的笔记。','边学边做，边做边记录。','想让好用的学习资料继续流动。','持续整理课堂里最重要的那一点。'][i%4]])}
 for (const [i,p] of catalog.entries()) {
  const id = uuid('product:'+i+':'+p.title)
  const seller = uuid('user:'+sellers[i%sellers.length][1])
  await pool.execute('INSERT IGNORE INTO products(id,seller_id,title,category,description,price,cover_url,condition_label,campus,preview) VALUES(?,?,?,?,?,?,?,?,?,?)',
   [id,seller,p.title,p.category,p.description,p.price,p.cover,p.condition,'知遇大学',sampleText(i)])
  await pool.execute('UPDATE products SET preview=? WHERE id=? AND preview IS NULL',[sampleText(i),id])
 }
}
