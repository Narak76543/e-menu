<script setup lang="ts">
import { ArrowLeft, ClipboardList, Heart, Plus, ShoppingBasket, Trash2, User, UtensilsCrossed } from 'lucide-vue-next'

type TelegramWebApp = {
  initDataUnsafe?: {
    start_param?: string
  }
  HapticFeedback?: {
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void
  }
  showPopup?: (params: { title?: string; message: string; buttons?: Array<{ type?: string; text?: string }> }) => void
}

const config = useRuntimeConfig()
const API = (config.public.apiBase as string) || 'http://127.0.0.1:8000'
const PLACE_ORDER_ENDPOINT = `${API}/public/orders`
const DEFAULT_TABLE_CODE = 'TB007'

const cart = useCartStore()
const route = useRoute()
const placingOrder = ref(false)
const errorMsg = ref('')

const vat = computed(() => cart.subtotal * 0.07)
const totalAmount = computed(() => cart.subtotal + vat.value)

function money(n: number) {
  return `$${Number(n).toFixed(2)}`
}

function back() {
  if (window.history.length > 1) {
    window.history.back()
    return
  }
  navigateTo('/app/menu')
}

function itemSubtitle(item: any) {
  const parts: string[] = []
  if (item.spiceLevel) parts.push(`${item.spiceLevel} Spice`)
  if (item.toppings?.length) parts.push(item.toppings.map((x: any) => x.name).join(', '))
  return parts.join(' • ') || 'Regular'
}

function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null
  return (window as any)?.Telegram?.WebApp || null
}

function getTableCode() {
  const fromQuery = String(route.query.table || '').trim()
  if (fromQuery) return fromQuery

  const webApp = getTelegramWebApp()
  const startParam = String(webApp?.initDataUnsafe?.start_param || '').trim()
  if (!startParam) return DEFAULT_TABLE_CODE

  if (startParam.includes('=')) {
    const param = new URLSearchParams(startParam)
    const table = param.get('table')
    if (table) return table
  }
  return startParam
}

async function placeOrder() {
  if (!cart.items.length || placingOrder.value) return
  errorMsg.value = ''
  placingOrder.value = true

  try {
    const payload = {
      table_code: getTableCode(),
      items: cart.items.map((item) => ({
        product_id: item.product.id,
        qty: item.qty,
        spice: item.spiceLevel || '',
        note: item.note || '',
      })),
      note: cart.orderNote || '',
      subtotal: Number(cart.subtotal.toFixed(2)),
      vat: Number(vat.value.toFixed(2)),
      total: Number(totalAmount.value.toFixed(2)),
    }

    const response = await $fetch<{ customer_token?: string }>(PLACE_ORDER_ENDPOINT, {
      method: 'POST',
      body: payload,
    })
    if (response?.customer_token) {
      localStorage.setItem('customer_token', response.customer_token)
    }
    localStorage.setItem('last_table_code', payload.table_code)

    const webApp = getTelegramWebApp()
    webApp?.HapticFeedback?.notificationOccurred('success')
    if (webApp?.showPopup) {
      webApp.showPopup({
        title: 'Success',
        message: 'Order Sent ✅',
        buttons: [{ type: 'ok', text: 'OK' }],
      })
    } else {
      alert('Order Sent ✅')
    }

    cart.clear()
    navigateTo('/app/orders')
  } catch (e: any) {
    errorMsg.value = e?.data?.detail || e?.message || 'Failed to place order'
    const webApp = getTelegramWebApp()
    webApp?.HapticFeedback?.notificationOccurred('error')
  } finally {
    placingOrder.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 pb-44">
    <div class="sticky top-0 z-20 h-14 px-4 bg-slate-50/95 backdrop-blur border-b border-slate-200 flex items-center justify-between">
      <button class="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700" @click="back">
        <ArrowLeft :size="20" />
      </button>
      <h1 class="text-2xl font-semibold text-slate-900">Your Order</h1>
      <button class="w-10 h-10 rounded-full bg-white border border-red-200 flex items-center justify-center text-red-500" @click="cart.clear()">
        <Trash2 :size="19" />
      </button>
    </div>

    <div class="px-4 pt-4 space-y-5">
      <p class="text-slate-400 text-xs font-bold tracking-[0.2em]">ITEMS IN CART</p>

      <div v-if="!cart.items.length" class="bg-white border border-slate-200 rounded-[10px] p-5 text-slate-500 text-center">
        Your cart is empty.
      </div>

      <div v-else class="space-y-4">
        <div
          v-for="(item, index) in cart.items"
          :key="`${item.product.id}-${index}`"
          class="bg-white border border-slate-200 rounded-[10px] p-3 flex items-center gap-3 shadow-sm"
        >
          <div class="w-20 h-20 rounded-2xl bg-slate-100 overflow-hidden shrink-0">
            <img v-if="item.product.image" :src="item.product.image" :alt="item.product.name" class="w-full h-full object-cover" />
          </div>

          <div class="flex-1 min-w-0">
            <p class="text-[17px] leading-tight font-sm text-slate-900">{{ item.product.name }}</p>
            <p class="text-slate-500 text-sm line-clamp-2">{{ itemSubtitle(item) }}</p>
            <p class="text-blue-600 text-xl font-sm mt-1">{{ money(item.unitPrice ?? item.product.price) }}</p>
          </div>

          <div class="h-12 px-1.5 rounded-full bg-slate-100 border border-slate-200 flex items-center gap-1">
            <button class="w-9 h-9 rounded-full bg-white text-slate-500 text-xl leading-none flex items-center justify-center" @click="cart.dec(index)">-</button>
            <span class="w-7 text-center font-bold text-slate-900">{{ item.qty }}</span>
            <button class="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center" @click="cart.inc(index)">
              <Plus :size="16" />
            </button>
          </div>
        </div>
      </div>

      <div>
        <h3 class="text-slate-600 text-lg font-bold mb-2">Special Instructions</h3>
        <textarea
          v-model="cart.orderNote"
          rows="3"
          class="w-full rounded-[10px] border border-slate-200 bg-white px-4 py-3 text-base text-slate-700 placeholder:text-slate-400 outline-none"
          placeholder="Add a note (e.g., no peanuts, extra spicy)..."
        />
      </div>

      <div class="rounded-[10px] bg-white border border-slate-200 p-4 shadow-sm">
        <div class="flex items-center justify-between text-slate-600 text-[15px]">
          <span>Subtotal</span>
          <span class="font-semibold">{{ money(cart.subtotal) }}</span>
        </div>
        <div class="mt-2 flex items-center justify-between text-slate-600 text-[15px]">
          <span>VAT (7%)</span>
          <span class="font-semibold">{{ money(vat) }}</span>
        </div>
        <div class="my-3 border-t border-slate-200" />
        <div class="flex items-center justify-between">
          <span class="text-slate-900 text-[20px] font-semibold">Total Amount</span>
          <span class="text-blue-500 text-[25px] font-extrabold">{{ money(totalAmount) }}</span>
        </div>
      </div>

      <p v-if="errorMsg" class="text-red-600 text-sm">{{ errorMsg }}</p>
    </div>

    <div class="fixed bottom-20 left-0 right-0 z-20">
      <div class="mx-auto max-w-md px-4">
        <button
          class="w-full h-14 rounded-full bg-blue-600 text-white text-[25px] font-semibold shadow-lg shadow-blue-300/60 disabled:bg-slate-400 disabled:shadow-none"
          :disabled="placingOrder || !cart.items.length"
          @click="placeOrder"
        >
          {{ placingOrder ? 'Placing...' : 'Place Order' }}
        </button>
      </div>
    </div>

    <div class="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200">
      <div class="px-8 py-3 flex items-center justify-between">
        <NuxtLink to="/app/menu" class="w-20 flex flex-col items-center gap-1 text-slate-400">
          <UtensilsCrossed :size="22" />
          <span class="text-sm">Menu</span>
        </NuxtLink>
        <NuxtLink to="/app/cart" class="w-20 flex flex-col items-center gap-1 text-blue-600 font-bold">
          <ShoppingBasket :size="22" />
          <span class="text-sm">Cart</span>
        </NuxtLink>
        <NuxtLink to="/app/orders" class="w-20 flex flex-col items-center gap-1 text-slate-400">
          <ClipboardList :size="22" />
          <span class="text-sm">Orders</span>
        </NuxtLink>
        <NuxtLink to="/app/profile" class="w-20 flex flex-col items-center gap-1 text-slate-400">
          <User :size="22" />
          <span class="text-sm">Profile</span>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
