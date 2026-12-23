<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { BookOpen, ChevronLeft, ChevronRight, X, ArrowRight } from 'lucide-vue-next'
import { pagesFor } from '../lib/samples.js'
import { coverFor, picFallback } from '../lib/covers.js'

const props = defineProps({ product: Object, canBuy: Boolean, publishing: Boolean })
const emit = defineEmits(['close', 'detail', 'buy'])
const dialog = ref(null),
  paper = ref(null),
  page = ref(0)
const pages = computed(() => pagesFor(props.product))
const current = computed(() => pages.value[page.value])
onMounted(() => dialog.value.showModal())
function turn(delta) {
  page.value = Math.max(0, Math.min(page.value + delta, pages.value.length - 1))
  nextTick(() => {
    paper.value.scrollTop = 0
  })
}
let start
function swipe(e) {
  const end = e.changedTouches[0]
  if (!start) return
  const x = end.clientX - start.clientX
  if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(end.clientY - start.clientY) * 1.5) turn(x < 0 ? 1 : -1)
  start = null
}
</script>
<template>
  <dialog
    ref="dialog"
    class="flow-dialog reader"
    aria-label="内容预览"
    @cancel.prevent="emit('close')"
    @click.self="emit('close')"
    @keydown.left.prevent="turn(-1)"
    @keydown.right.prevent="turn(1)"
  >
    <div class="reader-layout">
      <div class="reader-side">
        <img :src="coverFor(product)" alt="" @error="picFallback" />
        <div>
          <small>{{ product.conditionLabel }} · ¥{{ Number(product.price || 0) }}</small>
          <h2>{{ product.title || '未命名资料' }}</h2>
          <span>{{ product.sellerName }} · {{ product.campus }}</span>
        </div>
        <button v-if="product.id" @click="emit('detail')">查看商品详情 <ArrowRight :size="15" /></button>
      </div>
      <div class="reader-main">
        <header>
          <BookOpen :size="17" />{{ product.preview ? '免费试读' : '介绍预览' }}
          <span>{{ page + 1 }} / {{ pages.length }}</span>
          <button class="modal-close" aria-label="关闭预览" @click="emit('close')"><X :size="18" /></button>
        </header>
        <section
          ref="paper"
          class="paper"
          aria-live="polite"
          @touchstart.passive="start = $event.touches[0]"
          @touchend.passive="swipe"
        >
          <div :key="page" class="paper-copy">
            <small
              >知遇　 /　{{ product.preview ? '试读选页' : '商品介绍' }}　
              {{ String(page + 1).padStart(2, '0') }}</small
            >
            <h3>{{ current.title }}</h3>
            <p v-for="(line, i) in current.text.split('\n')" :key="i">{{ line }}</p>
            <div v-if="current.title === '校园傍晚色卡'" style="display: flex; height: 34px">
              <i
                v-for="color in ['#233951', '#517563', '#E2CBA9', '#FFF0D6']"
                :key="color"
                :style="{ background: color, flex: 1 }"
              />
            </div>
          </div>
        </section>
        <footer>
          <template v-if="pages.length > 1">
            <button aria-label="上一页" class="page-turn" :disabled="!page" @click="turn(-1)">
              <ChevronLeft :size="18" />
            </button>
            <div class="page-track"><i :style="{ width: ((page + 1) / pages.length) * 100 + '%' }" /></div>
            <button aria-label="下一页" class="page-turn" :disabled="page === pages.length - 1" @click="turn(1)">
              <ChevronRight :size="18" />
            </button>
          </template>
          <button class="button-dark" @click="emit(publishing ? 'close' : canBuy ? 'buy' : 'detail')">
            {{ publishing ? '继续编辑' : canBuy ? '直接拍下' : '查看详情' }} <ArrowRight :size="15" />
          </button>
        </footer>
      </div>
    </div>
  </dialog>
</template>
