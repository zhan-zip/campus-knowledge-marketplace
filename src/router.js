import { createRouter,createWebHashHistory,createWebHistory } from 'vue-router'
const routes=[
 {path:'/',name:'home',meta:{page:'home'}},
 {path:'/market',name:'market',meta:{page:'market'}},
 {path:'/product/:id',name:'product',meta:{page:'product'}},
 {path:'/tree',name:'tree',meta:{page:'tree'}},
 {path:'/messages',name:'messages',meta:{page:'messages'}},
 {path:'/messages/:id',name:'conversation',meta:{page:'messages'}},
 {path:'/profile',name:'profile',meta:{page:'profile'}},
 {path:'/about',name:'about',meta:{page:'about'}},
 {path:'/:pathMatch(.*)*',redirect:'/'}
]
const routePlaceholder={render:()=>null}
const history=import.meta.env.VITE_DEMO_MODE==='true'?createWebHashHistory(import.meta.env.BASE_URL):createWebHistory(import.meta.env.BASE_URL)
export const router=createRouter({history,routes:routes.map(route=>({...route,component:route.component||routePlaceholder})),scrollBehavior(to,from,saved){return saved||{top:0,behavior:'smooth'}}})
