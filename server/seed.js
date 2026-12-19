import 'dotenv/config'
import {pool} from './db.js'
import {seedDemoData} from './seed-data.js'
await seedDemoData()
console.log('演示商品已就绪。')
await pool.end()
