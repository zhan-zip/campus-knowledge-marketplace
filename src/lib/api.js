const TOKEN='zhiyu-token'
let onUnauthorized=()=>{}
const demoMode=import.meta.env.VITE_DEMO_MODE==='true'
let demoHandler
export function registerUnauthorized(fn){onUnauthorized=fn}
export function getToken(){return localStorage.getItem(TOKEN)||''}
export async function saveToken(value){localStorage.setItem(TOKEN,value)}
export function clearToken(){localStorage.removeItem(TOKEN)}
async function useDemoApi(path,options){
 if(!demoHandler){const module=await import('./demo-api.js');demoHandler=module.demoApi}
 try{return await demoHandler(path,options)}catch(error){if(error.status===401 && path!=='/auth/login'){clearToken();onUnauthorized()}throw error}
}
export async function api(path,options={}){
 if(demoMode)return useDemoApi(path,options)
 const headers=new Headers(options.headers||{})
 if(options.body!==undefined)headers.set('Content-Type','application/json')
 const token=getToken();if(token)headers.set('Authorization','Bearer '+token)
 let response
 try{response=await fetch(path.startsWith('/api/')?path:'/api'+path,{...options,headers,body:options.body===undefined?undefined:JSON.stringify(options.body)})}
 catch{return failNetwork()}
 let data={}
 try{data=await response.json()}catch{}
 if(response.status===401 && path!=='/auth/login' && token===getToken()){clearToken();onUnauthorized()}
 if(!response.ok){const error=new Error(data.error||'暂时无法完成，请稍后重试。');error.status=response.status;throw error}
 return data
}
function failNetwork(){const error=new Error('连接暂时不可用，请稍后再试。');error.status=0;throw error}
export const endpoints={
 signIn:(email,password)=>api('/auth/login',{method:'POST',body:{email,password}}),
 signUp:(body)=>api('/auth/register',{method:'POST',body}),
 me:()=>api('/auth/me'),
 products:(params={})=>api('/products?'+new URLSearchParams(params)),
 product:(id,view=true)=>api('/products/'+encodeURIComponent(id)+(view?'':'?view=0')),
 publish:(body)=>api('/products',{method:'POST',body}),
 updateProduct:(id,body)=>api('/products/'+encodeURIComponent(id),{method:'PATCH',body}),
 hideProduct:(id)=>api('/products/'+encodeURIComponent(id),{method:'DELETE'}),
 myProducts:()=>api('/me/products'),
 favorites:()=>api('/favorites'),
 toggleFavorite:(id)=>api('/favorites/'+encodeURIComponent(id),{method:'PUT'}),
 conversations:()=>api('/conversations'),
 startConversation:(productId)=>api('/conversations',{method:'POST',body:{productId}}),
 messages:(id)=>api('/conversations/'+encodeURIComponent(id)+'/messages'),
 sendMessage:(id,content)=>api('/conversations/'+encodeURIComponent(id)+'/messages',{method:'POST',body:{content}}),
 checkout:body=>api('/checkout',{method:'POST',body}),
 createOrder:(id,body)=>api('/conversations/'+encodeURIComponent(id)+'/orders',{method:'POST',body}),
 payOrder:(id)=>api('/orders/'+encodeURIComponent(id)+'/pay',{method:'POST',body:{}}),
 confirmOrder:(id)=>api('/orders/'+encodeURIComponent(id)+'/confirm',{method:'POST',body:{}}),
 rejectOrder:(id)=>api('/orders/'+encodeURIComponent(id)+'/reject',{method:'POST',body:{}}),
 orders:()=>api('/orders'),
 reviews:()=>api('/tree'),
 review:(id,body)=>api('/orders/'+encodeURIComponent(id)+'/reviews',{method:'POST',body}),
 updateProfile:(body)=>api('/auth/me',{method:'PATCH',body}),
}
