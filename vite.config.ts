import { defineConfig,loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import type { RuntimeCaching } from 'workbox-build'

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),'')
  const base=env.VITE_BASE_PATH||'/'
  const demoMode=env.VITE_DEMO_MODE==='true'
  const icon=(name:string)=>`${base}icons/${name}`
  const runtimeCaching:RuntimeCaching[]=[
    { urlPattern: /^https:\/\/images\.unsplash\.com\//, handler: 'CacheFirst', options: { cacheName: 'campus-product-images', expiration: { maxEntries: 64, maxAgeSeconds: 30 * 24 * 3600 } } }
  ]
  if(!demoMode)runtimeCaching.push({ urlPattern: /\/api\/(?:products(?:\/[^/?]+)?|tree)(?:\?.*)?$/, method: 'GET', handler: 'NetworkFirst', options: { cacheName: 'campus-public-api', networkTimeoutSeconds: 3, cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 50, maxAgeSeconds: 12 * 3600 } } })
  return {
  base,
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon.png', 'icons/apple-touch-icon.png'],
      manifest: {
        id: base,
        name: '知遇 · 校园知识集市',
        short_name: '知遇',
        description: '校园里的知识商品集市，让好内容流动起来。',
        theme_color: '#f4f6f3',
        background_color: '#f4f6f3',
        lang: 'zh-CN',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait-primary',
        categories: ['education', 'books', 'shopping'],
        icons: [
          { src: icon('icon-192.png'), sizes: '192x192', type: 'image/png' },
          { src: icon('icon-512.png'), sizes: '512x512', type: 'image/png' },
          { src: icon('icon-512-maskable.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ],
        shortcuts: [
          { name: '知识集市', url: base+(demoMode?'#/':'')+'market', icons: [{ src: icon('icon-192.png'), sizes: '192x192' }] },
          { name: '发布商品', url: base+(demoMode?'#/':'')+'profile?publish=1', icons: [{ src: icon('icon-192.png'), sizes: '192x192' }] }
        ]
      },
      workbox: {
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        runtimeCaching
      },
      devOptions: { enabled: true, type: 'module' }
    })
  ],
  server: {
    proxy: { '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true } }
  },
  preview: { host: '0.0.0.0' }
  }
})
