import './lib/migrate-storage.js'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router.js'
import './style.css'
import './flows.css'
import { restoreSession } from './stores/session.js'
import { api } from './lib/api.js'
const app=createApp(App)
app.use(router)
await restoreSession()
app.mount('#app')
api('/health').then(data=>{if(!data.ok)throw Error('API unavailable')}).catch(err=>console.warn('[知遇] API 尚未连接。',err.message))
