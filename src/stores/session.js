import { reactive } from 'vue'
import { clearToken, endpoints, getToken, registerUnauthorized, saveToken } from '../lib/api.js'
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback))}catch{return fallback}}
export const session=reactive({user:null,ready:false,authOpen:false,authMode:'login',authReason:'登录知序',toast:'',busy:false,favorites:new Set(read('zhixu-local-favorites',[])),productCache:[]})
let toastTimer
export function notify(message){session.toast=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{session.toast=''},2600)}
export function storeFavorites(){localStorage.setItem('zhixu-local-favorites',JSON.stringify([...session.favorites]))}
export function requireLogin(reason='登录后继续'){if(session.user)return true;session.authReason=reason;session.authMode='login';session.authOpen=true;return false}
export async function restoreSession(){if(!getToken()){session.ready=true;return}
 try{const r=await endpoints.me();session.user=r.user;const {ids}=await endpoints.favorites();const local=new Set(session.favorites);session.favorites=new Set(ids);for(const id of local)if(!ids.includes(id)){try{const res=await endpoints.toggleFavorite(id);if(res.saved)session.favorites.add(id)}catch{}}storeFavorites()}
 catch{clearToken();session.user=null}finally{session.ready=true}}
export async function authenticate(values,isSignup){
 session.busy=true
 try{const r=isSignup?await endpoints.signUp(values):await endpoints.signIn(values.email,values.password);await saveToken(r.token);session.user=r.user
 const {ids}=await endpoints.favorites();const server=new Set(ids);for(const id of session.favorites)if(!server.has(id)){const result=await endpoints.toggleFavorite(id);if(result.saved)server.add(id)}
 session.favorites=server;storeFavorites();session.authOpen=false;notify(isSignup?'欢迎来到知序':'欢迎回来，'+r.user.name);return true}
 finally{session.busy=false}}
registerUnauthorized(()=>{session.user=null;session.authReason='登录状态已过期，请重新登录';notify('登录状态已过期')})
