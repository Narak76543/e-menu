<script setup lang="ts">
import { ArrowLeft, ClipboardList, RefreshCcw, ShoppingCart, User, UtensilsCrossed } from 'lucide-vue-next'

type ApiOrder = {
  order: {
    id: string
    order_no?: string | null
    status: string
    note?: string | null
    created_at?: string | null
    table?: { code?: string | null }
  }
  items: Array<{
    qty: number
    product?: { name?: string | null }
  }>
  summary?: {
    total?: { usd?: number }
    item_count?: number
  }
}

type UiOrder = {
  id: string
  time: string
  status: string
  total: number
  note?: string
  items: Array<{ name: string; qty: number }>
}

type TelegramWebApp = {
  initDataUnsafe?: {
    start_param?: string
    user?: { username?: string }
  }
}

const config = useRuntimeConfig()
const API = (config.public.apiBase as string) || 'http://127.0.0.1:8000'

const route = useRoute()
const loading = ref(true)
const errorMsg = ref('')
const orders = ref<UiOrder[]>([])

function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null
  return (window as any)?.Telegram?.WebApp || null
}

function parseTableFromStartParam(value: string) {
  const v = value.trim()
  if (!v) return ''
  if (v.includes('=')) {
    const params = new URLSearchParams(v)
    return params.get('table') || ''
  }
  return v
}

const tableCode = computed(() => {
  const fromQuery = String(route.query.table || '').trim()
  if (fromQuery) return fromQuery
  const fromStart = parseTableFromStartParam(String(getTelegramWebApp()?.initDataUnsafe?.start_param || ''))
  if (fromStart) return fromStart
  return localStorage.getItem('last_table_code') || 'TB007'
})

const username = computed(() => {
  const u = String(getTelegramWebApp()?.initDataUnsafe?.user?.username || '').trim()
  return u ? `@${u}` : '@username'
})

function money(n: number) {
  return `$${Number(n || 0).toFixed(2)}`
}

function back() {
  if (window.history.length > 1) {
    window.history.back()
    return
  }
  navigateTo('/app/menu')
}

function formatTime(value?: string | null) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d)
}

function statusClass(status: string) {
  const s = status.toUpperCase()
  if (s === 'PENDING') return 'bg-blue-100 text-blue-700'
  if (s === 'ACCEPTED') return 'bg-cyan-100 text-cyan-700'
  if (s === 'CANCELLED') return 'bg-slate-200 text-slate-600'
  return 'bg-blue-100 text-blue-700'
}

function mapOrder(x: ApiOrder): UiOrder {
  return {
    id: x.order.order_no || x.order.id,
    time: formatTime(x.order.created_at),
    status: x.order.status || 'PENDING',
    total: Number(x.summary?.total?.usd || 0),
    note: x.order.note || '',
    items: (x.items || []).map((line) => ({
      name: line.product?.name || 'Item',
      qty: line.qty || 0,
    })),
  }
}

async function fetchOrders() {
  loading.value = true
  errorMsg.value = ''
  try {
    const customerToken = localStorage.getItem('customer_token') || ''
    if (!customerToken) {
      orders.value = []
      errorMsg.value = 'No customer token yet. Place an order first.'
      return
    }
    const query = new URLSearchParams({ customer_token: customerToken, table_code: tableCode.value }).toString()
    const data = await $fetch<ApiOrder[]>(`${API}/public/orders?${query}`)
    orders.value = (data || []).map(mapOrder)
  } catch (e: any) {
    errorMsg.value = e?.data?.detail || e?.message || 'Failed to load orders'
  } finally {
    loading.value = false
  }
}

onMounted(fetchOrders)
</script>

<template>
  <div class="min-h-screen bg-blue-50 pb-24">
    <div class="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-blue-100">
      <div class="h-14 px-4 flex items-center justify-between">
        <button class="w-10 h-10 rounded-full bg-white border border-blue-100 shadow-sm flex items-center justify-center text-blue-700" @click="back">
          <ArrowLeft :size="18" />
        </button>
        <h1 class="text-xl font-bold text-blue-900">Your Orders</h1>
        <button class="w-10 h-10 rounded-full bg-white border border-blue-100 shadow-sm flex items-center justify-center text-blue-700" @click="fetchOrders">
          <RefreshCcw :size="18" />
        </button>
      </div>

      <div class="px-4 py-2 border-t border-blue-50 text-xs">
        <div class="flex items-center justify-between text-blue-600">
          <div class="flex items-center gap-1.5">
            <UtensilsCrossed :size="14" />
            <span>Table: <strong class="text-blue-900">{{ tableCode }}</strong></span>
          </div>
          <div class="flex items-center gap-1.5">
            <User :size="14" />
            <span>User: <strong class="text-blue-900">{{ username }}</strong></span>
          </div>
        </div>
      </div>
    </div>

    <div class="max-w-md mx-auto px-4 py-4 space-y-3">
      <div v-if="loading" class="text-sm text-blue-600">Loading orders...</div>
      <div v-else-if="errorMsg" class="text-sm text-red-600">{{ errorMsg }}</div>
      <div v-else-if="!orders.length" class="text-sm text-blue-600">No orders yet.</div>

      <article
        v-for="o in orders"
        :key="o.id"
        class="rounded-3xl bg-white border border-blue-100 shadow-sm p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="text-2xl font-bold text-blue-900">{{ o.id }}</h2>
            <p class="mt-1 text-xs text-blue-400">{{ o.time }}</p>
          </div>
          <span
            class="px-3 py-1 rounded-full text-[11px] font-bold tracking-wide"
            :class="statusClass(o.status)"
          >
            {{ o.status }}
          </span>
        </div>

        <div class="mt-3 flex items-end justify-between">
          <p class="text-sm text-blue-700">Items: <span class="font-semibold">{{ o.items.length }}</span></p>
          <p class="text-3xl leading-none font-bold text-blue-600">{{ money(o.total) }}</p>
        </div>

        <div v-if="o.status.toUpperCase() === 'CANCELLED' && o.note" class="mt-3 rounded-full bg-blue-50 border-l-4 border-blue-300 px-3 py-2 text-blue-500 italic text-xs">
          "Note: {{ o.note }}"
        </div>

        <div class="mt-3 border-t border-blue-100 pt-3 space-y-1.5">
          <div
            v-for="line in o.items"
            :key="`${o.id}-${line.name}`"
            class="flex items-center justify-between text-sm"
            :class="o.status.toUpperCase() === 'CANCELLED' ? 'text-blue-300 line-through' : 'text-blue-700'"
          >
            <span>{{ line.name }}</span>
            <span class="text-blue-400">x{{ line.qty }}</span>
          </div>
        </div>
      </article>
    </div>

    <div class="fixed bottom-0 left-0 right-0 bg-white border-t border-blue-100">
      <div class="max-w-md mx-auto px-8 py-3 flex items-center justify-between">
        <NuxtLink to="/app/menu" class="w-20 flex flex-col items-center gap-1 text-blue-300">
          <UtensilsCrossed :size="20" />
          <span class="text-xs">Menu</span>
        </NuxtLink>
        <NuxtLink to="/app/cart" class="w-20 flex flex-col items-center gap-1 text-blue-300">
          <ShoppingCart :size="20" />
          <span class="text-xs">Cart</span>
        </NuxtLink>
        <NuxtLink to="/app/orders" class="w-20 flex flex-col items-center gap-1 text-blue-600 font-bold">
          <ClipboardList :size="20" />
          <span class="text-xs">Orders</span>
        </NuxtLink>
        <NuxtLink to="/app/profile" class="w-20 flex flex-col items-center gap-1 text-blue-300">
          <User :size="20" />
          <span class="text-xs">Profile</span>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
