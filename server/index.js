import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { pool,connectDatabase } from './db.js'

const uuid=()=>randomUUID()
const categories=['study-notes','exam-prep','ebooks','skills','creative']
const productSelect='p.id,p.seller_id AS sellerId,p.title,p.category,p.description,p.preview,p.price,p.cover_url AS coverUrl,p.condition_label AS conditionLabel,p.campus,p.status,p.views,p.created_at AS createdAt,u.name AS sellerName'
function denied(reply,status,error){return reply.code(status).send({error})}
function validate(reply,schema,body){const r=schema.safeParse(body);if(!r.success){reply.code(400);return {error:'请检查填写内容和长度后重试。'}}return r.data}
export async function buildApp(){
 const app=Fastify({logger:process.env.NODE_ENV!=='test',bodyLimit:65536})
 await app.register(cors,{origin:true,credentials:true})
 await app.register(jwt,{secret:process.env.JWT_SECRET||'development-secret-not-for-production-only-000000'})
 app.decorate('authenticate',async function(req,reply){try{await req.jwtVerify()}catch{return reply.code(401).send({error:'请先登录后再继续。'})}})
 const privateRoute={onRequest:[app.authenticate]}
 function token(user){return app.jwt.sign({sub:user.id,name:user.name,email:user.email},{expiresIn:'14d'})}
 async function account(id){const [rows]=await pool.execute('SELECT id,name,email,campus,bio,created_at AS createdAt FROM users WHERE id=?',[id]);return rows[0]||null}
 app.get('/api/health',async()=>({ok:true,service:'zhiyu-campus-marketplace',database:await connectDatabase(),time:new Date().toISOString()}))
 app.post('/api/auth/register',async(req,reply)=>{
  const d=validate(reply,z.object({name:z.string().trim().min(2).max(48),email:z.string().trim().email().max(191),password:z.string().min(8).max(100)}),req.body);if(d.error)return d
  const email=d.email.toLowerCase(),[found]=await pool.execute('SELECT id FROM users WHERE email=?',[email])
  if(found.length)return denied(reply,409,'这个邮箱已注册，请直接登录。')
  const id=uuid();await pool.execute('INSERT INTO users(id,name,email,password_hash,campus) VALUES(?,?,?,?,?)',[id,d.name,email,await bcrypt.hash(d.password,12),'知遇大学'])
  const user=await account(id);reply.code(201);return {token:token(user),user}
 })
 app.post('/api/auth/login',async(req,reply)=>{
  const d=validate(reply,z.object({email:z.string().trim().email(),password:z.string().min(1).max(100)}),req.body);if(d.error)return d
  const [rows]=await pool.execute('SELECT id,password_hash FROM users WHERE email=?',[d.email.toLowerCase()])
  if(!rows[0]||!(await bcrypt.compare(d.password,rows[0].password_hash)))return denied(reply,401,'邮箱或密码不正确。')
  const user=await account(rows[0].id);return {token:token(user),user}
 })
 app.get('/api/auth/me',{...privateRoute},async req=>({user:await account(req.user.sub)}))
 app.patch('/api/auth/me',{...privateRoute},async(req,reply)=>{
  const d=validate(reply,z.object({name:z.string().trim().min(2).max(48),campus:z.string().trim().min(2).max(96),bio:z.string().trim().max(240)}),req.body);if(d.error)return d
  await pool.execute('UPDATE users SET name=?,campus=?,bio=? WHERE id=?',[d.name,d.campus,d.bio,req.user.sub]);return {user:await account(req.user.sub)}
 })
 app.get('/api/products',async(req)=>{
  const q=req.query||{},where=['p.status=?'],args=['available'],offset=Math.max(0,Math.min(1000000,Math.floor(Number(q.offset)||0))),limit=Math.max(1,Math.min(60,Math.floor(Number(q.limit)||40)))
  if(categories.includes(q.category)){where.push('p.category=?');args.push(q.category)}
  if(String(q.q||'').trim()){const term='%'+String(q.q).trim().slice(0,80)+'%';where.push('(p.title LIKE ? OR p.description LIKE ? OR u.name LIKE ?)');args.push(term,term,term)}
  const sort=q.sort==='price-asc'?'p.price ASC,p.created_at DESC,p.id DESC':q.sort==='price-desc'?'p.price DESC,p.created_at DESC,p.id DESC':'p.created_at DESC,p.id DESC'
  const [products]=await pool.execute('SELECT '+productSelect+' FROM products p JOIN users u ON p.seller_id=u.id WHERE '+where.join(' AND ')+' ORDER BY '+sort+' LIMIT '+limit+' OFFSET '+offset,args)
  return {products}
 })
 app.get('/api/products/:id',async(req,reply)=>{
  const [rows]=await pool.execute('SELECT '+productSelect+' FROM products p JOIN users u ON p.seller_id=u.id WHERE p.id=? AND p.status<>"hidden"',[req.params.id])
  if(!rows[0])return denied(reply,404,'这件知识商品已下架或不存在。')
  if(req.query.view!=='0'){
   await pool.execute('UPDATE products SET views=views+1 WHERE id=?',[req.params.id])
   rows[0].views=Number(rows[0].views)+1
  }
  return {product:rows[0]}
 })
 const productSchema=z.object({title:z.string().trim().min(3).max(120),category:z.enum(categories),description:z.string().trim().min(12).max(6000),preview:z.string().trim().max(1200).default(''),price:z.coerce.number().min(0).max(99999),coverUrl:z.string().url().max(500),conditionLabel:z.string().trim().min(2).max(48).default('原创整理')})
 app.post('/api/products',{...privateRoute},async(req,reply)=>{
  const d=validate(reply,productSchema,req.body);if(d.error)return d
  const id=uuid();await pool.execute('INSERT INTO products(id,seller_id,title,category,description,preview,price,cover_url,condition_label,campus) VALUES(?,?,?,?,?,?,?,?,?,?)',[id,req.user.sub,d.title,d.category,d.description,d.preview,d.price,d.coverUrl,d.conditionLabel,(await account(req.user.sub)).campus])
  const [rows]=await pool.execute('SELECT '+productSelect+' FROM products p JOIN users u ON p.seller_id=u.id WHERE p.id=?',[id]);reply.code(201);return {product:rows[0]}
 })
 app.patch('/api/products/:id',{...privateRoute},async(req,reply)=>{
  const allowed=productSchema.partial().extend({status:z.enum(['available','hidden']).optional()}),d=validate(reply,allowed,req.body);if(d.error)return d
  const map={title:'title',category:'category',description:'description',preview:'preview',price:'price',coverUrl:'cover_url',conditionLabel:'condition_label',status:'status'},entries=Object.entries(d).filter(([key])=>map[key]&&Object.hasOwn(req.body,key))
  const [owned]=await pool.execute('SELECT id,status FROM products WHERE id=? AND seller_id=?',[req.params.id,req.user.sub]),own=owned[0];if(!own)return denied(reply,404,'只可以管理自己发布的商品。')
  if(d.status&&!['available','hidden'].includes(own.status))return denied(reply,409,'有人正在交易或这件内容已完成，暂时不能更改上架状态。')
  const statusChanged=d.status!==undefined&&d.status!==own.status,updates=entries.filter(([key,value])=>key!=='status'||value!==own.status)
  if(updates.length){const guard=statusChanged?' AND status IN ("available","hidden")':'';const [result]=await pool.execute('UPDATE products SET '+updates.map(x=>map[x[0]]+'=?').join(',')+' WHERE id=?'+guard,[...updates.map(x=>x[1]),req.params.id]);if(statusChanged&&!result.affectedRows)return denied(reply,409,'商品状态已变化，请刷新后再试。')}
  return {ok:true}
 })
 app.delete('/api/products/:id',{...privateRoute},async(req,reply)=>{
  const [owned]=await pool.execute('SELECT status FROM products WHERE id=? AND seller_id=?',[req.params.id,req.user.sub]),own=owned[0];if(!own)return denied(reply,404,'只可以管理自己发布的商品。');if(own.status==='hidden')return {ok:true};if(own.status!=='available')return denied(reply,409,'有人正在交易或这件内容已完成，暂时不能下架。')
  const [r]=await pool.execute('UPDATE products SET status="hidden" WHERE id=? AND seller_id=? AND status="available"',[req.params.id,req.user.sub]);if(!r.affectedRows)return denied(reply,409,'商品状态已变化，请刷新后再试。');return {ok:true}
 })
 app.get('/api/me/products',{...privateRoute},async req=>{const [products]=await pool.execute('SELECT '+productSelect+' FROM products p JOIN users u ON p.seller_id=u.id WHERE p.seller_id=? ORDER BY p.created_at DESC,p.id DESC',[req.user.sub]);return {products}})
 app.get('/api/favorites',{...privateRoute},async req=>{const [rows]=await pool.execute('SELECT product_id AS productId FROM favorites WHERE user_id=? ORDER BY created_at DESC',[req.user.sub]);return {ids:rows.map(x=>x.productId)}})
 app.put('/api/favorites/:id',{...privateRoute},async(req,reply)=>{
  const [old]=await pool.execute('SELECT 1 FROM favorites WHERE user_id=? AND product_id=?',[req.user.sub,req.params.id])
  if(old.length){await pool.execute('DELETE FROM favorites WHERE user_id=? AND product_id=?',[req.user.sub,req.params.id]);return {saved:false}}
  const [p]=await pool.execute('SELECT id FROM products WHERE id=? AND status="available"',[req.params.id]);if(!p.length)return denied(reply,404,'这件商品暂时无法收藏。')
  await pool.execute('INSERT INTO favorites(user_id,product_id) VALUES(?,?)',[req.user.sub,req.params.id]);return {saved:true}
 })
 app.get('/api/conversations',{...privateRoute},async req=>{
  const [conversations]=await pool.execute('SELECT c.id,c.product_id AS productId,p.title AS productTitle,p.status AS productStatus,p.cover_url AS coverUrl,p.price,c.buyer_id AS buyerId,c.seller_id AS sellerId,CASE WHEN c.buyer_id=? THEN seller.name ELSE buyer.name END AS otherName,(SELECT m.content FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS lastMessage,(SELECT m.created_at FROM messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC LIMIT 1) AS lastMessageAt,(SELECT COUNT(*) FROM messages m WHERE m.conversation_id=c.id AND m.sender_id<>?) AS unread FROM conversations c JOIN products p ON p.id=c.product_id JOIN users buyer ON buyer.id=c.buyer_id JOIN users seller ON seller.id=c.seller_id WHERE c.buyer_id=? OR c.seller_id=? ORDER BY c.updated_at DESC',[req.user.sub,req.user.sub,req.user.sub,req.user.sub]);return {conversations}
 })
 app.post('/api/conversations',{...privateRoute},async(req,reply)=>{
  const d=validate(reply,z.object({productId:z.string().uuid()}),req.body);if(d.error)return d
  const [ps]=await pool.execute('SELECT id,seller_id,title,status FROM products WHERE id=?',[d.productId]),p=ps[0]
  if(!p||p.status!=='available')return denied(reply,404,'这件商品已下架。');if(p.seller_id===req.user.sub)return denied(reply,400,'这是你发布的商品，来看看其他同学的内容吧。')
  const [old]=await pool.execute('SELECT id FROM conversations WHERE product_id=? AND buyer_id=? AND seller_id=?',[p.id,req.user.sub,p.seller_id])
  let conversationId
  if(old.length)conversationId=old[0].id
  else{conversationId=uuid();await pool.execute('INSERT INTO conversations(id,product_id,buyer_id,seller_id) VALUES(?,?,?,?)',[conversationId,p.id,req.user.sub,p.seller_id]);await pool.execute('INSERT INTO messages(id,conversation_id,sender_id,content) VALUES(?,?,?,?)',[uuid(),conversationId,req.user.sub,'你好，我想了解一下「'+p.title+'」。'])}
  reply.code(old.length?200:201);return {conversationId}
 })
 app.get('/api/conversations/:id/messages',{...privateRoute},async(req,reply)=>{
  const [cs]=await pool.execute('SELECT id FROM conversations WHERE id=? AND (buyer_id=? OR seller_id=?)',[req.params.id,req.user.sub,req.user.sub]);if(!cs.length)return denied(reply,404,'没有找到这条会话。')
  const [messages]=await pool.execute('SELECT m.id,m.sender_id AS senderId,m.content,m.kind,m.created_at AS createdAt,u.name AS senderName FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.conversation_id=? ORDER BY m.created_at',[req.params.id])
  const [orders]=await pool.execute('SELECT id,title,price,campus,meetup_note AS meetupNote,status,payment_reference AS paymentReference,buyer_id AS buyerId,seller_id AS sellerId,created_at AS createdAt,EXISTS(SELECT 1 FROM reviews r WHERE r.order_id=orders.id AND r.author_id=?) AS hasReviewed FROM orders WHERE conversation_id=? ORDER BY (status="rejected") ASC,created_at DESC',[req.user.sub,req.params.id]);return {messages,orders}
 })
 app.post('/api/conversations/:id/messages',{...privateRoute},async(req,reply)=>{
  const d=validate(reply,z.object({content:z.string().trim().min(1).max(1200)}),req.body);if(d.error)return d
  const [cs]=await pool.execute('SELECT id FROM conversations WHERE id=? AND (buyer_id=? OR seller_id=?)',[req.params.id,req.user.sub,req.user.sub]);if(!cs.length)return denied(reply,404,'没有找到这条会话。')
  await pool.execute('INSERT INTO messages(id,conversation_id,sender_id,content) VALUES(?,?,?,?)',[uuid(),req.params.id,req.user.sub,d.content])
  await pool.execute('UPDATE conversations SET updated_at=NOW() WHERE id=?',[req.params.id]);reply.code(201);return {ok:true}
 })
 // 付款前的确认和失败重试在浏览器完成。成功时在同一个事务中锁定商品、落单和通知卖家。
 app.post('/api/checkout',{...privateRoute},async(req,reply)=>{
  const d=validate(reply,z.object({
   productId:z.string().uuid(), campus:z.string().trim().min(2).max(96),
   meetupNote:z.string().trim().min(2).max(240), amount:z.number().min(0).max(99999)
  }),req.body)
  if(d.error)return d
  const c=await pool.getConnection()
  try{
   await c.beginTransaction()
   const [[p]]=await c.execute('SELECT id,title,price,seller_id,status FROM products WHERE id=? FOR UPDATE',[d.productId])
   if(!p||p.status!=='available'){await c.rollback();return denied(reply,409,'这份内容已下架或正在交易，请重新选择。')}
   if(p.seller_id===req.user.sub){await c.rollback();return denied(reply,403,'不能购买自己发布的内容。')}
   if(Number(p.price)!==d.amount){await c.rollback();return denied(reply,409,'价格已变动，请重新打开详情核对金额。')}
   await c.execute('INSERT INTO conversations(id,product_id,buyer_id,seller_id) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE updated_at=NOW()',[uuid(),p.id,req.user.sub,p.seller_id])
   const [[thread]]=await c.execute('SELECT id FROM conversations WHERE product_id=? AND buyer_id=? AND seller_id=?',[p.id,req.user.sub,p.seller_id])
   const id=uuid(),paymentReference='SIM-'+id.toUpperCase()
   await c.execute('INSERT INTO orders(id,product_id,conversation_id,buyer_id,seller_id,title,price,campus,meetup_note,status,payment_reference) VALUES(?,?,?,?,?,?,?,?,?,"paid",?)',
    [id,p.id,thread.id,req.user.sub,p.seller_id,p.title,p.price,d.campus,d.meetupNote,paymentReference])
   await c.execute('UPDATE products SET status="reserved" WHERE id=?',[p.id])
   await c.execute('INSERT INTO messages(id,conversation_id,sender_id,content,kind) VALUES(?,?,?,?,"system")',
    [uuid(),thread.id,req.user.sub,'买家已模拟付款 ¥'+p.price+' · '+d.campus+' · '+d.meetupNote+'。请在当面交接后确认。'])
   await c.commit()
   return reply.code(201).send({simulated:true,order:{id,conversationId:thread.id,status:'paid',paymentReference,price:Number(p.price)}})
  }catch(e){await c.rollback();throw e}finally{c.release()}
 })
 // 兼容仍在使用旧版页面的用户及历史订单。
 app.post('/api/conversations/:id/orders',{...privateRoute},async(req,reply)=>{
  const d=validate(reply,z.object({meetupNote:z.string().trim().max(240).default(''),campus:z.string().trim().min(2).max(96).default('知遇大学')}),req.body||{});if(d.error)return d
  const c=await pool.getConnection()
  try{
   await c.beginTransaction()
   const [rows]=await c.execute('SELECT c.*,p.title,p.price,p.status FROM conversations c JOIN products p ON p.id=c.product_id WHERE c.id=? AND c.buyer_id=? FOR UPDATE',[req.params.id,req.user.sub]);const t=rows[0]
   if(!t){await c.rollback();return denied(reply,403,'只有对话中的买家可以发起订单。')}
   if(t.status!=='available'){await c.rollback();return denied(reply,409,'商品状态已经变化，暂时不能下单。')}
   const id=uuid();await c.execute('INSERT INTO orders(id,product_id,conversation_id,buyer_id,seller_id,title,price,campus,meetup_note) VALUES(?,?,?,?,?,?,?,?,?)',[id,t.product_id,t.id,t.buyer_id,t.seller_id,t.title,t.price,d.campus,d.meetupNote])
   await c.execute('UPDATE products SET status="reserved" WHERE id=?',[t.product_id])
   await c.execute('INSERT INTO messages(id,conversation_id,sender_id,content,kind) VALUES(?,?,?,?,"system")',[uuid(),t.id,req.user.sub,'已发起订单 · '+d.campus+' 校内自提 · '+t.title+' ¥'+t.price])
   await c.commit();reply.code(201);return {order:{id,title:t.title,price:t.price,status:'awaiting-payment',campus:d.campus,meetupNote:d.meetupNote}}
  }catch(e){await c.rollback();throw e}finally{c.release()}
 })
 app.post('/api/orders/:id/pay',{...privateRoute},async(req,reply)=>{
  const c=await pool.getConnection()
  try{
   await c.beginTransaction();const [rows]=await c.execute('SELECT * FROM orders WHERE id=? AND buyer_id=? FOR UPDATE',[req.params.id,req.user.sub]);const o=rows[0]
   if(!o){await c.rollback();return denied(reply,404,'没有找到这笔订单。')}
   if(o.status!=='accepted'){await c.rollback();return denied(reply,409,'卖家确认交易后，买家即可完成模拟付款。')}
   await c.execute('UPDATE orders SET status="paid",payment_reference=? WHERE id=?',['SIM-'+Date.now().toString(36).toUpperCase(),o.id])
   await c.execute('UPDATE products SET status="reserved" WHERE id=?',[o.product_id])
   await c.execute('INSERT INTO messages(id,conversation_id,sender_id,content,kind) VALUES(?,?,?,?,"system")',[uuid(),o.conversation_id,req.user.sub,'订单已付款（演示环境模拟），请通过校内私信确认自提时间。'])
   await c.commit();return {ok:true,simulated:true,orderId:o.id}
  }catch(e){await c.rollback();throw e}finally{c.release()}
 })
 app.post('/api/orders/:id/confirm',{...privateRoute},async(req,reply)=>{
  const c=await pool.getConnection()
  try{
   await c.beginTransaction();const [rows]=await c.execute('SELECT * FROM orders WHERE id=? AND seller_id=? FOR UPDATE',[req.params.id,req.user.sub]);const o=rows[0]
   if(!o){await c.rollback();return denied(reply,403,'只有本次交易的卖家可以确认。')}
   if(o.status==='accepted'){await c.rollback();return {ok:true,accepted:true}}
   if(!['awaiting-payment','paid'].includes(o.status)){await c.rollback();return denied(reply,409,'订单状态已变化，无法确认。')}
   const nextStatus=o.status==='awaiting-payment'?'accepted':'confirmed'
   await c.execute('UPDATE orders SET status=? WHERE id=?',[nextStatus,o.id])
   if(nextStatus==='confirmed')await c.execute('UPDATE products SET status="sold" WHERE id=?',[o.product_id])
   await c.execute('INSERT INTO messages(id,conversation_id,sender_id,content,kind) VALUES(?,?,?,?,"system")',[uuid(),o.conversation_id,req.user.sub,nextStatus==='confirmed'?'交接完成，可以前往口碑树互相评价。':'卖家已确认交易信息，等待买家模拟付款。'])
   await c.execute('UPDATE conversations SET updated_at=NOW() WHERE id=?',[o.conversation_id])
   await c.commit();return {ok:true}
  }catch(e){await c.rollback();throw e}finally{c.release()}
 })
 app.post('/api/orders/:id/reject',{...privateRoute},async(req,reply)=>{
  const c=await pool.getConnection()
  try{
   await c.beginTransaction();const [rows]=await c.execute('SELECT * FROM orders WHERE id=? AND seller_id=? FOR UPDATE',[req.params.id,req.user.sub]);const o=rows[0]
   if(!o){await c.rollback();return denied(reply,403,'只有本次交易的卖家可以拒绝。')}
   if(!['awaiting-payment','accepted','paid'].includes(o.status)){await c.rollback();return denied(reply,409,'订单状态已经变化，无法拒绝。')}
   await c.execute('UPDATE orders SET status="rejected" WHERE id=?',[o.id]);await c.execute('UPDATE products SET status="available" WHERE id=? AND status IN ("reserved","sold")',[o.product_id])
   await c.execute('INSERT INTO messages(id,conversation_id,sender_id,content,kind) VALUES(?,?,?,?,"system")',[uuid(),o.conversation_id,req.user.sub,o.status==='paid'?'卖家拒绝交易，模拟款项已退回，商品已重新开放。':'卖家拒绝了本次交易，商品已重新开放。'])
   await c.execute('UPDATE conversations SET updated_at=NOW() WHERE id=?',[o.conversation_id])
   await c.commit();return {ok:true}
  }catch(e){await c.rollback();throw e}finally{c.release()}
 })
 app.get('/api/orders',{...privateRoute},async req=>{
  const [orders]=await pool.execute('SELECT o.id,o.product_id AS productId,o.title,o.price,o.campus,o.meetup_note AS meetupNote,o.status,o.payment_reference AS paymentReference,o.buyer_id AS buyerId,o.seller_id AS sellerId,o.created_at AS createdAt,o.conversation_id AS conversationId,CASE WHEN o.buyer_id=? THEN s.name ELSE b.name END AS otherName,EXISTS(SELECT 1 FROM reviews r WHERE r.order_id=o.id AND r.author_id=?) AS hasReviewed FROM orders o JOIN users b ON b.id=o.buyer_id JOIN users s ON s.id=o.seller_id WHERE o.buyer_id=? OR o.seller_id=? ORDER BY o.created_at DESC',[req.user.sub,req.user.sub,req.user.sub,req.user.sub]);return {orders}
 })
 app.get('/api/tree',async()=>{
  const [reviews]=await pool.execute('SELECT r.id,r.rating,r.content,r.created_at AS createdAt,a.name AS authorName,u.name,u.campus,o.title,(SELECT AVG(x.rating) FROM reviews x WHERE x.recipient_id=u.id) AS averageRating,(SELECT COUNT(*) FROM reviews x WHERE x.recipient_id=u.id) AS reviewCount FROM reviews r JOIN users a ON a.id=r.author_id JOIN users u ON u.id=r.recipient_id JOIN orders o ON o.id=r.order_id ORDER BY r.created_at DESC LIMIT 60');return {reviews}
 })
 app.post('/api/orders/:id/reviews',{...privateRoute},async(req,reply)=>{
  const d=validate(reply,z.object({rating:z.number().int().min(1).max(5),content:z.string().trim().max(360).default('')}),req.body);if(d.error)return d
  const [rows]=await pool.execute('SELECT * FROM orders WHERE id=? AND status="confirmed" AND (buyer_id=? OR seller_id=?)',[req.params.id,req.user.sub,req.user.sub]);const o=rows[0]
  if(!o)return denied(reply,409,'交易完成并经卖家确认后，双方就能互相评价。')
  const recipient=o.buyer_id===req.user.sub?o.seller_id:o.buyer_id
  try{await pool.execute('INSERT INTO reviews(id,order_id,author_id,recipient_id,rating,content) VALUES(?,?,?,?,?,?)',[uuid(),o.id,req.user.sub,recipient,d.rating,d.content])}
  catch(e){if(e.code==='ER_DUP_ENTRY')return denied(reply,409,'这笔交易已经留下过评价了。');throw e}
  reply.code(201);return {ok:true}
 })
 app.setErrorHandler((err,req,reply)=>{
  req.log.error(err)
  if(err.code==='ER_DUP_ENTRY')return reply.code(409).send({error:'这条记录已经存在。'})
  if(err.code==='ECONNREFUSED')return reply.code(503).send({error:'数据库暂不可用，请检查 MySQL 服务及连接设置。'})
  return reply.code(err.statusCode&&err.statusCode<500?err.statusCode:500).send({error:err.statusCode&&err.statusCode<500?err.message:'服务暂时遇到问题，请稍后重试。'})
 })
 return app
}

async function runMigration(file){
 const raw=await readFile(new URL('../migrations/'+file,import.meta.url),'utf8')
 for(const statement of raw.split(';').map(x=>x.trim()).filter(x=>x&&!x.startsWith('CREATE DATABASE')&&!x.startsWith('USE ')))await pool.query(statement)
}

async function start(){
 await runMigration('001_initial.sql')
 const [preview]=await pool.query("SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='products' AND column_name='preview'")
 if(!preview.length)await runMigration('003_product_preview.sql')
 // 旧库以校园字段默认值识别版本，新库及已完成迁移的库无需重复改表。
 const [legacy]=await pool.query(`SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE()
  AND table_name IN ('users','products') AND column_name='campus' AND column_default='知序大学' LIMIT 1`)
 if(legacy.length)await runMigration('002_zhiyu.sql')
 const {database,host,port}=await connectDatabase();const app=await buildApp()
 if(process.env.NODE_ENV!=='production'&&process.env.SEED_DEMO!=='false'){const {seedDemoData}=await import('./seed-data.js');await seedDemoData()}
 const address=await app.listen({host:process.env.HOST||'127.0.0.1',port:Number(process.env.PORT||3001)})
 console.log('知遇 API 已运行 '+address+' · MySQL '+host+':'+port+'/'+database)
}
if(process.env.NODE_ENV!=='test')start().catch(async e=>{console.error(e);await pool.end();process.exitCode=1})
