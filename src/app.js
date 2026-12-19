import {computed,nextTick,onMounted,onUnmounted,ref,watch} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {ArrowLeft,ArrowRight,ArrowUpRight,BookCopy,BookMarked,BookOpen,Check,ChevronDown,ChevronRight,CircleHelp,Clock3,Compass,Eye,Filter,Heart,Leaf,LockKeyhole,LogOut,MapPin,MessageCircle,PackageOpen,Plus,Search,Send,ShieldCheck,ShoppingBag,ShoppingCart,Sparkles,Star,Store,Users,WalletCards,X} from 'lucide-vue-next'
import {endpoints} from './lib/api.js'
import {authenticate,notify,requireLogin,session,storeFavorites} from './stores/session.js'
const cats=[{id:'all',name:'全部内容'},{id:'study-notes',name:'课堂笔记'},{id:'exam-prep',name:'考试资料'},{id:'ebooks',name:'电子读物'},{id:'skills',name:'技能手册'},{id:'creative',name:'创作灵感'}]
const catName=Object.fromEntries(cats.map(x=>[x.id,x.name]))
const photo=['cover-olive','cover-blue','cover-orange','cover-lilac','cover-ink']
export function createView(){
 const route=useRoute(),router=useRouter(),page=computed(()=>route.meta.page||'home')
 const baseUrl=import.meta.env.BASE_URL,isDemoMode=import.meta.env.VITE_DEMO_MODE==='true'
 const nav=[{label:'首页',to:'/'},{label:'知识集市',to:'/market'},{label:'口碑树',to:'/tree'},{label:'消息',to:'/messages'}]
 const selected=ref(route.query.category||'all'),query=ref(''),sort=ref('newest'),products=ref([]),reviews=ref([]),conversations=ref([]),orders=ref([]),ownProducts=ref([])
 const activeProduct=ref(null),activeConversation=ref(null),messages=ref([]),activeOrders=ref([]),draft=ref(''),meetup=ref('图书馆南门')
 const cart=ref(readCart()),cartOpen=ref(false),publishOpen=ref(false),authOpen=computed(()=>session.authOpen),authEmail=ref(''),authName=ref(''),authPassword=ref(''),authError=ref('')
 const publishForm=ref({title:'',category:'study-notes',description:'',price:'',coverUrl:'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1000&q=85',conditionLabel:'原创整理'})
 const publishing=ref(false),busy=ref(false),profileTab=ref('作品'),profileDraft=ref({name:'',campus:'',bio:''}),aboutOpen=ref(-1)
 let searchTimer
 const cartProducts=computed(()=>cart.value.map(id=>session.productCache.find(p=>p.id===id)||products.value.find(p=>p.id===id)).filter(Boolean))
 const favoriteProducts=computed(()=>session.productCache.filter(p=>session.favorites.has(p.id)))
 const category=computed(()=>catName[route.query.category||selected.value]||'全部内容')
 const filtered=computed(()=>{let a=products.value.filter(p=>selected.value==='all'||p.category===selected.value);if(query.value.trim()){const q=query.value.toLowerCase();a=a.filter(p=>(p.title+p.description+p.sellerName).toLowerCase().includes(q))}if(sort.value==='price-asc')a=a.slice().sort((x,y)=>x.price-y.price);if(sort.value==='price-desc')a=a.slice().sort((x,y)=>y.price-x.price);return a})
 const featured=computed(()=>products.value.slice(0,3))
 const cartTotal=computed(()=>cartProducts.value.reduce((s,p)=>s+Number(p.price),0).toFixed(2))
 const convId=computed(()=>route.params.id),isHome=computed(()=>page.value==='home')
 function readCart(){try{return JSON.parse(localStorage.getItem('zhixu-cart')||'[]')}catch{return []}}
 function saveCart(){localStorage.setItem('zhixu-cart',JSON.stringify(cart.value))}
 function go(url){router.push(url)}
 function chooseCategory(id){selected.value=id;go(id==='all'?'/market':'/market?category='+id)}
 function formatDate(v){if(!v)return'刚刚';const d=new Date(v),days=Math.floor((Date.now()-d)/86400000);return days<=0?d.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}):days===1?'昨天':days<6?days+' 天前':d.toLocaleDateString('zh-CN',{month:'short',day:'numeric'})}
 function picFallback(e){e.target.style.background='linear-gradient(145deg,#e5eaff,#f6f1e9)';e.target.style.opacity='.2'}
 async function loadProducts(){try{const p={limit:'40',sort:sort.value};if(selected.value!=='all')p.category=selected.value;if(query.value.trim())p.q=query.value.trim();const r=await endpoints.products(p);products.value=r.products.map(x=>({...x,price:Number(x.price)}));session.productCache=[...new Map([...products.value,...session.productCache].map(x=>[x.id,x])).values()]}catch(e){notify(e.message)}}
 async function loadDetail(){if(!convId.value)return;try{const p=(await endpoints.product(convId.value)).product;p.price=Number(p.price);activeProduct.value=p;session.productCache=[p,...session.productCache.filter(x=>x.id!==p.id)]}catch(e){activeProduct.value=null;notify(e.message)}}
 async function loadTree(){try{reviews.value=(await endpoints.reviews()).reviews}catch(e){notify(e.message)}}
 async function loadConversations(){if(!session.user)return;try{conversations.value=(await endpoints.conversations()).conversations}catch(e){if(e.status!==401)notify(e.message)}}
 async function loadOrders(){if(!session.user)return;try{orders.value=(await endpoints.orders()).orders;const f=await endpoints.favorites();session.favorites=new Set(f.ids);storeFavorites();if(page.value==='profile')ownProducts.value=(await endpoints.myProducts()).products}catch(e){if(e.status!==401)notify(e.message)}}
 async function loadThread(){if(!session.user||!convId.value)return;try{const [t,c]=await Promise.all([endpoints.messages(convId.value),endpoints.conversations()]);activeConversation.value=c.conversations.find(x=>x.id===convId.value)||null;if(activeConversation.value&&!session.productCache.some(p=>p.id===activeConversation.value.productId)){try{const d=(await endpoints.product(activeConversation.value.productId)).product;session.productCache=[d,...session.productCache]}catch{}}messages.value=t.messages;activeOrders.value=t.orders;await nextTick();document.querySelector('.message-end')?.scrollIntoView({behavior:'smooth',block:'end'})}catch(e){if(e.status!==401)notify(e.message)}}
 async function load(){if(page.value==='home'||page.value==='market'){selected.value=route.query.category||'all';await loadProducts()}if(page.value==='product')await loadDetail();if(page.value==='tree'){await loadTree();if(session.user)await loadOrders()}if(page.value==='messages'){if(!session.user){login('登录后查看站内私信');return}await loadConversations();if(convId.value)await loadThread()}if(page.value==='profile'){if(!session.user){login('登录后查看个人中心');return}await loadOrders();if(route.query.tab==='orders')profileTab.value='订单';profileDraft.value={name:session.user.name,campus:session.user.campus||'知序大学',bio:session.user.bio||''}}}
 watch(()=>route.fullPath,()=>void load(),{immediate:true})
 watch(()=>session.user?.id,()=>void load())
 watch([selected,sort],()=>{if(['home','market'].includes(page.value))void loadProducts()})
 watch(query,()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{if(['home','market'].includes(page.value))void loadProducts()},300)})
 function login(reason='登录知序'){session.authReason=reason;session.authMode='login';session.authOpen=true;authError.value=''}
 async function authSubmit(){if(session.busy)return;session.busy=true;authError.value='';try{await authenticate({name:authName.value,email:authEmail.value,password:authPassword.value},session.authMode==='register');authName.value='';authEmail.value='';authPassword.value='';await load()}catch(e){authError.value=e.message}finally{session.busy=false}}
 function toggleFavorite(p){if(session.favorites.has(p.id)){session.favorites.delete(p.id);notify('已移出收藏')}else{session.favorites.add(p.id);notify('已加入收藏')}session.productCache=[p,...session.productCache.filter(x=>x.id!==p.id)];storeFavorites();if(session.user)endpoints.toggleFavorite(p.id).catch(e=>notify(e.message))}
 function addCart(p){if(!p)return;session.productCache=[p,...session.productCache.filter(x=>x.id!==p.id)];if(cart.value.includes(p.id)){notify('这份内容已经在收藏夹里');return}cart.value.push(p.id);saveCart();notify('已加入收藏夹')}
 function removeCart(id){cart.value=cart.value.filter(x=>x!==id);saveCart()}
 async function contact(p){if(!requireLogin('登录后与内容整理者私信'))return;if(!p)return;busy.value=true;try{const c=await endpoints.startConversation(p.id);cartOpen.value=false;go('/messages/'+c.conversationId)}catch(e){notify(e.message)}finally{busy.value=false}}
 function open(p){if(p)go('/product/'+p.id)}
 async function submitPublish(){if(!session.user){login('登录后发布知识商品');return}publishing.value=true;try{const r=await endpoints.publish({...publishForm.value,price:Number(publishForm.value.price)});products.value.unshift(r.product);session.productCache=[r.product,...session.productCache];publishOpen.value=false;go('/product/'+r.product.id);notify('内容已上架，期待它遇见下一位同学')}catch(e){notify(e.message)}finally{publishing.value=false}}
 async function sendMessage(){if(!draft.value.trim()||busy.value)return;busy.value=true;try{await endpoints.sendMessage(convId.value,draft.value.trim());draft.value='';await loadThread();await loadConversations()}catch(e){notify(e.message)}finally{busy.value=false}}
 async function createOrder(){if(!requireLogin('登录后提交校园交易'))return;busy.value=true;try{await endpoints.createOrder(convId.value,{campus:session.user.campus||'知序大学',meetupNote:meetup.value.trim()});await loadThread();await loadOrders();notify('交易订单已生成')}catch(e){notify(e.message)}finally{busy.value=false}}
 async function checkout(){if(!requireLogin('登录后下单'))return;const p=cartProducts.value[0];if(!p){go('/market');cartOpen.value=false;return}if(cartProducts.value.length>1)notify('校园交易需要逐件确认，请先处理排在最前的一件');busy.value=true;try{const c=await endpoints.startConversation(p.id);const o=await endpoints.createOrder(c.conversationId,{campus:session.user.campus||'知序大学',meetupNote:meetup.value});cart.value=[];saveCart();cartOpen.value=false;go('/messages/'+c.conversationId);await loadThread();await loadOrders();notify('订单已生成，演示付款仅更新订单状态')}catch(e){notify(e.message)}finally{busy.value=false}}
 async function actOrder(o,action){busy.value=true;try{if(action==='pay')await endpoints.payOrder(o.id);if(action==='confirm')await endpoints.confirmOrder(o.id);if(action==='reject')await endpoints.rejectOrder(o.id);await Promise.all([loadThread(),loadOrders(),loadTree()]);notify(action==='pay'?'演示付款完成':action==='reject'?'已拒绝本次交易，内容重新开放':'交易已确认，欢迎写下评价')}catch(e){notify(e.message)}finally{busy.value=false}}
 async function reviewOrder(o){const rating=Number(document.getElementById('rating-'+o.id)?.value||5),content=document.getElementById('review-'+o.id)?.value||'';try{await endpoints.review(o.id,{rating,content});await loadOrders();await loadTree();notify('评价已写进这棵口碑树')}catch(e){notify(e.message)}}
 async function saveProfile(){try{const r=await endpoints.updateProfile(profileDraft.value);session.user={...session.user,...r.user};notify('资料已保存')}catch(e){notify(e.message)}}
 async function toggleOwn(p){try{const status=p.status==='available'?'hidden':'available';await endpoints.updateProduct(p.id,{status});p.status=status;notify(status==='hidden'?'内容已暂时下架':'内容已重新上架')}catch(e){notify(e.message)}}
 function logout(){localStorage.removeItem('zhixu-token');session.user=null;orders.value=[];notify('已安全退出');go('/')}
 function esc(e){if(e.key==='Escape'){session.authOpen=false;publishOpen.value=false;cartOpen.value=false}}
 function backdrop(e,fn){if(e.target===e.currentTarget)fn()}
 let poll
 onMounted(()=>{window.addEventListener('keydown',esc);loadProducts();loadTree();if(page.value==='messages')poll=setInterval(()=>{loadConversations();if(convId.value)loadThread()},7000)})
 onUnmounted(()=>{window.removeEventListener('keydown',esc);clearInterval(poll);clearTimeout(searchTimer)})
 let sx=0,sy=0
 function gestureStart(e){sx=e.clientX;sy=e.clientY}
 function gestureEnd(e){const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>68&&Math.abs(dx)>Math.abs(dy)*1.3){const i=cats.findIndex(x=>x.id===selected.value);chooseCategory(cats[(i+(dx<0?1:cats.length-1))%cats.length].id)}}
 return {ArrowLeft,ArrowRight,ArrowUpRight,BookCopy,BookMarked,BookOpen,Check,ChevronDown,ChevronRight,CircleHelp,Clock3,Compass,Eye,Filter,Heart,Leaf,LockKeyhole,LogOut,MapPin,MessageCircle,PackageOpen,Plus,Search,Send,ShieldCheck,ShoppingBag,ShoppingCart,Sparkles,Star,Store,Users,WalletCards,X,route,router,nav,cats,catName,photo,page,isHome,isDemoMode,baseUrl,selected,query,sort,products,reviews,conversations,orders,ownProducts,activeProduct,activeConversation,messages,activeOrders,draft,meetup,cart,cartOpen,publishOpen,authOpen,authEmail,authName,authPassword,authError,publishForm,publishing,busy,profileTab,profileDraft,aboutOpen,session,cartProducts,favoriteProducts,category,filtered,featured,cartTotal,convId,formatDate,picFallback,go,chooseCategory,loadProducts,login,authSubmit,toggleFavorite,addCart,removeCart,contact,open,submitPublish,sendMessage,createOrder,checkout,actOrder,reviewOrder,saveProfile,toggleOwn,logout,backdrop,gestureStart,gestureEnd,notify}
}
export {cats,catName,photo}
