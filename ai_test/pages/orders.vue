<script setup lang="ts">
import { Search, Bell, Filter, LayoutPanelLeft } from 'lucide-vue-next'
import { useDashboardStore } from '~/stores/dashboard'
import { useApi } from '~/composables/useApi'

const store = useDashboardStore()
const { request, toAbsoluteUrl } = useApi()

interface BackendOrder {
  id: string
  order_no: string
  table_id: string
  telegram_user_id: string
  status: string
  payment_method: 'COD' | 'KHQR'
  payment_status: 'PAID' | 'UNPAID'
  subtotal_amount: number
  total_amount: number
  note: string | null
  created_at: string
}

interface BackendOrderItem {
  id: string
  order_id: string
  product_id: string
  product_name: string
  unit_price_usd: number
  qty: number
}

interface BackendTable {
  id: string
  code: string
}

interface BackendTelegramUser {
  id: string
  telegram_username: string
}

interface BackendProduct {
  id: string
  image_url: string | null
}

type UiStatus = 'Pending' | 'Accepted' | 'Cooking' | 'Ready'

interface UiOrder {
  id: string
  orderNumber: string
  tableName: string
  itemsCount: number
  time: string
  amount: number
  status: UiStatus
  user: string
  paymentMethod: 'COD' | 'KHQR'
  paymentStatus: 'Paid' | 'Unpaid'
  items: Array<{
    id: string
    name: string
    price: number
    quantity: number
    note?: string
    image: string
  }>
  subtotal: number
  serviceTax: number
  total: number
}

const orders = ref<UiOrder[]>([])
const loading = ref(false)
const loadError = ref('')
const searchQuery = ref('')

const columns = [
  { name: 'Pending Orders', status: 'Pending' },
  { name: 'In Preparation', status: 'Accepted' },
  { name: 'Now Cooking', status: 'Cooking' },
  { name: 'Ready for Pickup', status: 'Ready' },
]

const placeholderItemImage =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=120&q=80'

function toUiStatus(status: string): UiStatus | null {
  const map: Record<string, UiStatus> = {
    PENDING: 'Pending',
    ACCEPTED: 'Accepted',
    COOKING: 'Cooking',
    READY: 'Ready',
  }
  return map[status] || null
}

function formatTime(iso?: string) {
  if (!iso) return '--:--'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '--:--'
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

async function loadOrders(force = false) {
  loading.value = true
  loadError.value = ''
  try {
    const [orderData, itemData, tableData, tgData, productData] = await Promise.all([
      request<BackendOrder[]>('/order?skip=0&limit=300', 'GET', undefined, { ttlMs: 15_000, force }),
      request<BackendOrderItem[]>('/order_item?skip=0&limit=1000', 'GET', undefined, { ttlMs: 15_000, force }),
      request<BackendTable[]>('/table?skip=0&limit=500', 'GET', undefined, { ttlMs: 60_000, force }),
      request<BackendTelegramUser[]>('/telegram_user?skip=0&limit=500', 'GET', undefined, { ttlMs: 60_000, force }),
      request<BackendProduct[]>('/product?skip=0&limit=1000', 'GET', undefined, { ttlMs: 60_000, force }),
    ])

    const tableById = Object.fromEntries(tableData.map((t) => [t.id, t]))
    const userById = Object.fromEntries(tgData.map((u) => [u.id, u]))
    const productById = Object.fromEntries(productData.map((p) => [p.id, p]))

    const itemsByOrderId = itemData.reduce<Record<string, BackendOrderItem[]>>((acc, item) => {
      if (!acc[item.order_id]) acc[item.order_id] = []
      acc[item.order_id].push(item)
      return acc
    }, {})

    const mapped = orderData
      .map<UiOrder | null>((o) => {
        const status = toUiStatus(o.status)
        if (!status) return null

        const rawItems = itemsByOrderId[o.id] || []
        const items = rawItems.map((item) => ({
          id: item.id,
          name: item.product_name,
          price: Number(item.unit_price_usd || 0),
          quantity: Number(item.qty || 0),
          note: o.note || undefined,
          image: toAbsoluteUrl(productById[item.product_id]?.image_url) || placeholderItemImage,
        }))

        const subtotal = Number(o.subtotal_amount || 0) / 4000
        const total = Number(o.total_amount || 0) / 4000

        return {
          id: o.id,
          orderNumber: o.order_no,
          tableName: `Table Number ${tableById[o.table_id]?.code || o.table_id}`,
          itemsCount: items.reduce((sum, it) => sum + it.quantity, 0),
          time: formatTime(o.created_at),
          amount: total,
          status,
          user: userById[o.telegram_user_id]?.telegram_username || 'guest',
          paymentMethod: o.payment_method || 'COD',
          paymentStatus: o.payment_status === 'PAID' ? 'Paid' : 'Unpaid',
          items,
          subtotal,
          serviceTax: Math.max(total - subtotal, 0),
          total,
        }
      })
      .filter((o): o is UiOrder => Boolean(o))

    orders.value = mapped

    if (store.selectedOrderId && !orders.value.some((o) => o.id === store.selectedOrderId)) {
      store.setSelectedOrder(null)
    }
  } catch (err: any) {
    loadError.value = err?.data?.detail || 'Failed to load orders.'
  } finally {
    loading.value = false
  }
}

const getOrdersByStatus = (status: string) => {
  const q = searchQuery.value.trim().toLowerCase()
  return orders.value.filter((o) => {
    const sameStatus = o.status === status
    if (!sameStatus) return false
    if (!q) return true
    return [o.orderNumber, o.tableName, o.user].join(' ').toLowerCase().includes(q)
  })
}

async function handleAction({ id, type }: { id: string, type: string }) {
  const order = orders.value.find((o) => o.id === id)
  if (!order) return

  const statusMap: Record<string, string> = {
    accept: 'ACCEPTED',
    ready: 'READY',
    cooking: 'COOKING',
    complete: 'COMPLETED',
    cancel: 'CANCELLED',
  }

  const next = statusMap[type]
  if (!next) return

  const body = new FormData()
  body.append('status', next)
  await request(`/order/${id}`, 'PUT', body)
  await loadOrders(true)
}

const selectedOrderData = computed(() => {
  return orders.value.find(o => o.id === store.selectedOrderId) || null
})

onMounted(() => {
  loadOrders()
})
</script>

<template>
  <div class="flex flex-col gap-12">
    <!-- Header -->
    <div class="flex items-center justify-between">
      <div class="space-y-1">
        <h1 class="text-4xl font-bold text-slate-900 tracking-tight">Live Orders Board</h1>
        <p class="text-slate-600 font-medium">Real-time order tracking and kitchen management.</p>
      </div>
      
      <div class="flex items-center gap-4">
        <div class="bg-emerald-50 text-emerald-700 px-4 py-2.5 rounded-lg border border-emerald-100 flex items-center gap-2 text-sm font-bold shadow-sm">
           <span class="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
           Active Connection
        </div>
        <button class="bg-white p-3.5 rounded-lg border border-slate-200 text-slate-600 shadow-sm hover:text-slate-900 transition-all">
          <LayoutPanelLeft class="w-6 h-6" :stroke-width="1.5" />
        </button>
      </div>
    </div>

    <!-- Toolbar -->
    <div class="flex items-center gap-8">
      <div class="flex-1 max-w-xl relative">
        <Search class="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 w-6 h-6" :stroke-width="1.5" />
        <input 
          v-model="searchQuery"
          type="text" 
          placeholder="Search items, tables or IDs..." 
          class="w-full bg-white border border-slate-200 rounded-lg py-4 pl-16 pr-6 text-base font-medium focus:outline-none focus:ring-4 focus:ring-blue-50 transition-all shadow-sm"
        />
      </div>
      <button class="bg-white px-6 py-4 rounded-lg border border-slate-200 text-slate-600 font-bold text-sm flex items-center gap-2 hover:bg-slate-50 shadow-sm">
         <Filter class="w-5 h-5" :stroke-width="1.5" />
         Order Filters
      </button>
    </div>

    <!-- Kanban Grid -->
    <div v-if="loadError" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 font-semibold">
      {{ loadError }}
    </div>
    <div v-if="loading" class="text-slate-500 font-semibold">Loading orders...</div>

    <div class="flex gap-10 overflow-x-auto pb-12 scrollbar-hide -mx-2 px-2">
      <div 
        v-for="col in columns" 
        :key="col.name"
        class="flex-shrink-0 w-96 flex flex-col gap-8"
      >
        <div class="flex items-center justify-between px-2 pt-1">
          <div class="flex items-center gap-3">
             <h2 class="font-bold text-slate-500 uppercase tracking-widest text-xs">
              {{ col.name }} 
            </h2>
            <span class="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{{ getOrdersByStatus(col.status).length }}</span>
          </div>
          <div :class="[getOrdersByStatus(col.status).length > 0 ? 'bg-primary-blue' : 'bg-slate-200']" class="w-1.5 h-1.5 rounded-full"></div>
        </div>

        <div class="flex-1 space-y-8 pr-1 py-1">
          <DashboardOrderCard 
            v-for="order in getOrdersByStatus(col.status)"
            :key="order.id"
            :order="order as any"
            :isActive="store.selectedOrderId === order.id"
            @select="store.setSelectedOrder"
            @action="handleAction"
          />
        </div>
      </div>
    </div>

    <!-- Full Details Sidebar Overlay -->
    <DashboardOrderDetailsSidebar 
      :order="selectedOrderData as any"
      @close="store.setSelectedOrder(null)"
      @accept="handleAction({ id: store.selectedOrderId!, type: 'accept' })"
      @cooking="handleAction({ id: store.selectedOrderId!, type: 'cooking' })"
      @ready="handleAction({ id: store.selectedOrderId!, type: 'ready' })"
      @complete="handleAction({ id: store.selectedOrderId!, type: 'complete' })"
      @cancel="handleAction({ id: store.selectedOrderId!, type: 'cancel' })"
    />
  </div>
</template>

<style scoped>
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
