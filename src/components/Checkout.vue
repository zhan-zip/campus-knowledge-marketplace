<script setup>
import { ref, computed, onMounted } from 'vue'
import { X, ArrowRight, ShieldCheck, Check, MapPin, Clock3, WalletCards, TriangleAlert } from 'lucide-vue-next'
import { endpoints } from '../lib/api.js'
import { coverFor, picFallback } from '../lib/covers.js'

const props = defineProps({ product: Object })
const emit = defineEmits(['close', 'paid', 'refresh'])
const dialog = ref(null),
  step = ref(1),
  pending = ref(false),
  error = ref(''),
  locked = ref(false)
const campus = ref(props.product.campus || ''),
  place = ref('图书馆南门'),
  note = ref('')
function localTime(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const tomorrow = new Date()
tomorrow.setDate(tomorrow.getDate() + 1)
tomorrow.setHours(12, 30, 0, 0)
const when = ref(localTime(tomorrow)),
  minimum = ref(localTime(new Date()))
const amount = Number(props.product.price)
const meetup = computed(() => [when.value.replace('T', ' '), place.value, note.value].filter(Boolean).join(' · '))
onMounted(() => dialog.value.showModal())
function close() {
  if (!pending.value) emit('close')
}
function check() {
  if (!when.value || when.value <= localTime(new Date())) return '交接时间已过，请重新选择。'
  if (place.value.length < 2 || campus.value.length < 2) return '请填写校区和具体的见面地点。'
  return ''
}
function proceed() {
  error.value = check()
  if (!error.value) step.value = 2
}
function fail() {
  step.value = 1
  error.value = '模拟支付失败，未生成订单。交接信息已保留，可以重新支付。'
}
async function pay() {
  if (pending.value || locked.value) return
  if (check()) {
    step.value = 1
    error.value = check()
    return
  }
  pending.value = true
  error.value = ''
  try {
    const { order } = await endpoints.checkout({
      productId: props.product.id,
      campus: campus.value,
      meetupNote: meetup.value,
      amount,
    })
    emit('paid', order)
  } catch (e) {
    locked.value = e.status === 409 || e.status === 403
    error.value = e.status === 0 ? '网络中断，付款结果未知。请先到我的订单核对。' : e.message
    if (locked.value) emit('refresh')
  } finally {
    pending.value = false
  }
}
</script>
<template>
  <dialog
    ref="dialog"
    class="flow-dialog payment"
    aria-label="校内交易"
    @cancel.prevent="close"
    @click.self="close"
  >
    <div class="pay-wrap">
      <button class="modal-close" aria-label="取消结算" :disabled="pending" @click="close">
        <X :size="18" />
      </button>
      <div class="step-meter">
        <i :class="{ done: step === 2 }">1</i>确认信息<span /><i :class="{ inactive: step === 1 }">2</i>模拟支付
      </div>
      <h2>{{ step === 1 ? '约好校内交接' : '确认模拟付款' }}</h2>
      <div class="pay-summary">
        <img :src="coverFor(product)" alt="" @error="picFallback" />
        <div>
          <b>{{ product.title }}</b
          ><small>卖家 · {{ product.sellerName }}</small>
        </div>
        <strong>¥{{ amount.toFixed(2) }}</strong>
      </div>
      <form v-if="step === 1" @submit.prevent="proceed">
        <div class="pay-fields">
          <label>交接校区<input v-model.trim="campus" maxlength="96" minlength="2" required /></label>
          <label>见面时间<input v-model="when" type="datetime-local" :min="minimum" required /></label>
        </div>
        <label
          >具体地点<input v-model.trim="place" minlength="2" maxlength="80" required placeholder="例如图书馆南门"
        /></label>
        <label
          >给卖家留言（选填）<input v-model.trim="note" maxlength="120" placeholder="方便辨认的标志或特别说明"
        /></label>
        <p v-if="error" class="payment-error" role="alert"><TriangleAlert :size="16" />{{ error }}</p>
        <div class="pay-note"><ShieldCheck :size="16" />仅模拟交易，付款成功后生成订单并通知卖家。</div>
        <button class="button-dark" type="submit">
          {{ error.startsWith('模拟支付失败') ? '重新支付' : '下一步，模拟支付' }} <ArrowRight :size="16" />
        </button>
      </form>
      <template v-else>
        <div class="pay-total">
          <small>本次模拟支付金额</small><strong>¥ {{ amount.toFixed(2) }}</strong>
        </div>
        <div class="pay-line"><MapPin :size="16" />{{ campus }} · {{ place }}</div>
        <div class="pay-line"><Clock3 :size="16" />{{ when.replace('T', ' ') }}</div>
        <div v-if="note" class="pay-line">留言 · {{ note }}</div>
        <div class="demo-wallet">
          <WalletCards :size="21" />
          <div><b>知遇模拟钱包</b><small>无需输入密码，不会产生真实扣款</small></div>
          <Check :size="17" />
        </div>
        <p v-if="error" class="payment-error" role="alert">{{ error }}</p>
        <button v-if="locked" class="button-dark" @click="close">关闭并重新选择</button>
        <template v-else>
          <button class="button-dark" :disabled="pending" @click="pay">
            {{ pending ? '正在提交…' : '确认模拟支付 ¥' + amount.toFixed(2) }}
          </button>
          <div class="pay-links">
            <button
              :disabled="pending"
              @click="(step = 1, error = '')"
            >
              修改交接信息</button
            ><button :disabled="pending" @click="fail">演示支付失败</button>
          </div>
        </template>
      </template>
    </div>
  </dialog>
</template>
