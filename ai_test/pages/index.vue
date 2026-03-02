<script setup lang="ts">
import { 
  ShoppingBag, 
  DollarSign, 
  TrendingUp, 
  Clock,
  ChevronRight,
  Plus,
  Bell
} from 'lucide-vue-next'
import { useApi } from '~/composables/useApi'

const { request, toAbsoluteUrl } = useApi()

interface BackendOrder {
  id: string
  order_no: string
  table_id: string
  status: string
  total_amount: number
  created_at: string
}

interface BackendOrderItem {
  order_id: string
  qty: number
}

interface BackendTable {
  id: string
  code: string
  is_active: boolean
}

interface BackendCategory {
  id: string
  name: string
}

interface BackendProduct {
  id: string
  category_id: string
  name: string
  price_usd: number
  image_url: string | null
  is_active: boolean
}

const loading = ref(false)

const stats = ref([
  { name: 'Today Orders', value: '0', change: '0 today', icon: ShoppingBag, color: 'text-blue-600', bg: 'bg-blue-50', trend: 'none' },
  { name: 'Revenue', value: '$0.00', change: 'Today total', icon: DollarSign, color: 'text-emerald-600', bg: 'bg-emerald-50', trend: 'none' },
  { name: 'Active Tables', value: '0 / 0', change: '0% Utilization', icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-50', trend: 'none' },
  { name: 'Pending Orders', value: '0', change: 'Action required', icon: Clock, color: 'text-red-600', bg: 'bg-red-50', trend: 'none' },
])

const recentOrders = ref<Array<{ id: string; table: string; items: string; price: number; status: 'Pending' | 'Cooking' | 'Ready' }>>([])

const menuPreview = ref<Array<{ id: string; name: string; category: string; price: number; image: string; active: boolean; tag: string | null }>>([])

const fallbackFoodImage =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80'

function isSameDay(iso: string, day: Date) {
  const d = new Date(iso)
  return (
    d.getFullYear() === day.getFullYear() &&
    d.getMonth() === day.getMonth() &&
    d.getDate() === day.getDate()
  )
}

function minutesAgo(iso: string) {
  const delta = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  if (delta < 1) return 'just now'
  if (delta < 60) return `${delta} mins ago`
  const h = Math.floor(delta / 60)
  return `${h}h ago`
}

async function loadDashboard(force = false) {
  loading.value = true
  try {
    const [orders, orderItems, tables, categories, products] = await Promise.all([
      request<BackendOrder[]>('/order?skip=0&limit=300', 'GET', undefined, { ttlMs: 20_000, force }),
      request<BackendOrderItem[]>('/order_item?skip=0&limit=1000', 'GET', undefined, { ttlMs: 20_000, force }),
      request<BackendTable[]>('/table?skip=0&limit=300', 'GET', undefined, { ttlMs: 60_000, force }),
      request<BackendCategory[]>('/category?skip=0&limit=300', 'GET', undefined, { ttlMs: 60_000, force }),
      request<BackendProduct[]>('/product?skip=0&limit=300', 'GET', undefined, { ttlMs: 60_000, force }),
    ])

    const today = new Date()
    const todayOrders = orders.filter((o) => isSameDay(o.created_at, today))
    const pendingCount = orders.filter((o) => o.status === 'PENDING').length
    const todayRevenue = todayOrders.reduce((sum, o) => sum + (Number(o.total_amount || 0) / 4000), 0)
    const activeTableCount = tables.filter((t) => t.is_active).length
    const totalTableCount = tables.length
    const utilization = totalTableCount ? Math.round((activeTableCount / totalTableCount) * 100) : 0

    stats.value = [
      { name: 'Today Orders', value: String(todayOrders.length), change: `${todayOrders.length} today`, icon: ShoppingBag, color: 'text-blue-600', bg: 'bg-blue-50', trend: todayOrders.length > 0 ? 'up' : 'none' },
      { name: 'Revenue', value: `$${todayRevenue.toFixed(2)}`, change: 'Today total', icon: DollarSign, color: 'text-emerald-600', bg: 'bg-emerald-50', trend: todayRevenue > 0 ? 'up' : 'none' },
      { name: 'Active Tables', value: `${activeTableCount} / ${totalTableCount}`, change: `${utilization}% Utilization`, icon: TrendingUp, color: 'text-orange-600', bg: 'bg-orange-50', trend: 'none' },
      { name: 'Pending Orders', value: String(pendingCount), change: pendingCount > 0 ? 'Action required' : 'No pending orders', icon: Clock, color: 'text-red-600', bg: 'bg-red-50', trend: pendingCount > 0 ? 'down' : 'none' },
    ]

    const tableById = Object.fromEntries(tables.map((t) => [t.id, t.code]))
    const qtyByOrder = orderItems.reduce<Record<string, number>>((acc, item) => {
      acc[item.order_id] = (acc[item.order_id] || 0) + Number(item.qty || 0)
      return acc
    }, {})

    recentOrders.value = orders
      .filter((o) => ['PENDING', 'COOKING', 'READY'].includes(o.status))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 3)
      .map((o) => ({
        id: o.order_no || o.id,
        table: `Table Number ${tableById[o.table_id] || o.table_id}`,
        items: `${qtyByOrder[o.id] || 0} Items • ${minutesAgo(o.created_at)}`,
        price: Number(o.total_amount || 0) / 4000,
        status: o.status === 'PENDING' ? 'Pending' : o.status === 'COOKING' ? 'Cooking' : 'Ready',
      }))

    const categoryById = Object.fromEntries(categories.map((c) => [c.id, c.name]))
    menuPreview.value = products.map((p) => ({
      id: p.id,
      name: p.name,
      category: (categoryById[p.category_id] || 'Uncategorized').toUpperCase(),
      price: Number(p.price_usd || 0),
      image: toAbsoluteUrl(p.image_url) || fallbackFoodImage,
      active: Boolean(p.is_active),
      tag: p.is_active ? null : 'OUT OF STOCK',
    }))
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadDashboard()
})
</script>

<template>
  <div class="flex flex-col gap-12">
    <!-- Header -->
    <div class="flex items-center justify-between">
       <div class="space-y-1">
          <h1 class="text-4xl font-bold text-slate-900 tracking-tight">Overview Dashboard</h1>
          <p class="text-slate-600 font-medium">Welcome back, John. Here's what's happening today.</p>
       </div>
       <div class="flex items-center gap-4">
          <button class="bg-white p-3 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 shadow-sm transition-all">
             <Bell class="w-6 h-6" :stroke-width="1.5" />
          </button>
          <button class="bg-primary-blue text-white py-4 px-8 rounded-lg font-bold shadow-md hover:bg-blue-600 transition-all flex items-center gap-3">
             <Plus class="w-6 h-6" :stroke-width="1.5" />
             New Product
          </button>
       </div>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-4 gap-8">
      <div v-for="s in stats" :key="s.name" class="bg-white p-8 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between h-48 group hover:shadow-md transition-all">
        <div class="flex justify-between items-start">
          <div class="space-y-1">
             <p class="text-xs font-bold text-slate-500 uppercase tracking-widest">{{ s.name }}</p>
             <h4 class="text-4xl font-bold text-slate-900 tracking-tight">{{ s.value }}</h4>
          </div>
          <div :class="[s.bg, s.color, 'p-4 rounded-lg shadow-sm group-hover:scale-105 transition-transform']">
            <component :is="s.icon" class="w-6 h-6" :stroke-width="1.5" />
          </div>
        </div>
        <p class="text-sm font-semibold" :class="s.trend === 'up' ? 'text-emerald-600' : s.trend === 'down' ? 'text-red-600' : 'text-slate-500'">
          {{ s.change }}
        </p>
      </div>
    </div>

    <!-- Live Orders Section -->
    <section>
       <div class="flex items-center justify-between mb-8">
          <h2 class="text-3xl font-bold text-slate-900 tracking-tight">Live Orders</h2>
          <NuxtLink to="/orders" :prefetch="false" class="text-primary-blue text-sm font-bold uppercase tracking-widest flex items-center gap-2 hover:translate-x-1 transition-transform">
             View All Orders <ChevronRight class="w-5 h-5" />
          </NuxtLink>
       </div>
       <div class="grid grid-cols-3 gap-8">
          <div v-for="order in recentOrders" :key="order.id" 
               class="bg-white rounded-xl p-8 border border-slate-200 hover:border-blue-200 shadow-sm flex flex-col gap-8 relative overflow-hidden group transition-all">
             <div class="absolute inset-y-0 left-0 w-1.5" 
                  :class="order.status === 'Pending' ? 'bg-orange-500' : order.status === 'Cooking' ? 'bg-blue-500' : 'bg-emerald-500'"></div>
             <div class="flex justify-between items-start">
                <DashboardStatusBadge :status="order.status as any" />
                <span class="text-xs font-bold text-slate-400">#{{ order.id }}</span>
             </div>
             <div>
                <h3 class="font-bold text-slate-900 text-2xl tracking-tight mb-2">{{ order.table }}</h3>
                <p class="text-slate-600 font-medium">{{ order.items }}</p>
             </div>
             <div class="flex items-center justify-between mt-2">
                <span class="text-3xl font-bold text-slate-900">${{ order.price.toFixed(2) }}</span>
                <button v-if="order.status === 'Pending'" class="bg-primary-blue text-white py-3 px-6 rounded-lg font-bold hover:bg-blue-600 transition-all">Accept</button>
             </div>
          </div>
       </div>
    </section>

    <!-- Menu Preview -->
    <!-- <section class="pb-12">
       <div class="flex items-center justify-between mb-8">
          <h2 class="text-3xl font-bold text-slate-900 tracking-tight">Menu Preview</h2>
          <NuxtLink to="/products" :prefetch="false" class="text-primary-blue text-sm font-bold flex items-center gap-2"> Manage Products <ChevronRight class="w-5 h-5" /></NuxtLink>
       </div>
       <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-10 justify-items-start">
          <div v-for="item in menuPreview" :key="item.id" 
               class="w-full max-w-[380px] bg-white rounded-xl overflow-hidden border border-slate-200 hover:shadow-lg transition-all">
             <div class="relative h-80 overflow-hidden bg-slate-50">
                <img :src="item.image" :alt="item.name" class="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105" />
                <div v-if="item.tag" class="absolute top-6 right-6 bg-slate-900/80 backdrop-blur-sm text-white px-4 py-2 rounded-lg text-xs font-bold tracking-wider">
                   {{ item.tag }}
                </div>
             </div>
             <div class="p-8 space-y-6">
                <div class="flex justify-between items-start">
                   <div class="space-y-1">
                      <span class="text-xs font-bold text-blue-600 uppercase tracking-widest">{{ item.category }}</span>
                      <h4 class="font-bold text-slate-900 text-xl tracking-tight">{{ item.name }}</h4>
                   </div>
                   <span class="text-2xl font-bold text-slate-900">${{ item.price.toFixed(2) }}</span>
                </div>
                <div class="flex items-center justify-between pt-4 border-t border-slate-100">
                   <div class="flex items-center gap-3">
                      <span class="text-sm text-slate-600 font-bold uppercase">Status:</span>
                      <div class="flex items-center gap-2">
                         <div :class="item.active ? 'bg-emerald-500' : 'bg-slate-300'" class="w-3 h-3 rounded-full"></div>
                         <span class="text-sm font-bold text-slate-900">{{ item.active ? 'Active' : 'Inactive' }}</span>
                      </div>
                   </div>
                   <button class="text-slate-400 hover:text-slate-900 transition-colors">
                      <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                   </button>
                </div>
             </div>
          </div>
       </div>
    </section> -->

    <section class="pb-12">
  <div class="flex items-center justify-between mb-8">
    <h2 class="text-3xl font-bold text-slate-900 tracking-tight">
      Menu Preview
    </h2>

    <NuxtLink
      to="/products"
      :prefetch="false"
      class="text-primary-blue text-sm font-bold flex items-center gap-2 hover:gap-3 transition-all"
    >
      Manage Products
      <ChevronRight class="w-5 h-5" />
    </NuxtLink>
  </div>

  <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
    <div
      v-for="item in menuPreview"
      :key="item.id"
      class="group w-full max-w-[340px] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg"
    >
      <!-- Image -->
      <div class="relative h-60 bg-slate-100 overflow-hidden">
        <img
          :src="item.image"
          :alt="item.name"
          class="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />

        <!-- Tag -->
        <div
          v-if="item.tag"
          class="absolute top-4 right-4 bg-slate-900/80 backdrop-blur-sm text-white px-3 py-1 rounded-lg text-xs font-bold tracking-wider"
        >
          {{ item.tag }}
        </div>
      </div>

      <!-- Content -->
      <div class="p-5 space-y-3">
        <div class="flex justify-between items-start">
          <div class="space-y-1">
            <span
              class="text-[11px] font-bold text-blue-600 uppercase tracking-[0.14em]"
            >
              {{ item.category }}
            </span>

            <h4 class="font-bold text-[26px] tracking-tight leading-tight">
              {{ item.name }}
            </h4>
          </div>

          <span class="text-[20px] font-bold text-slate-900">
            ${{ item.price.toFixed(2) }}
          </span>
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-between pt-3 border-t border-slate-100">
          <div class="flex items-center gap-3">
            <span class="text-sm text-slate-600 font-semibold uppercase">
              Status:
            </span>

            <div class="flex items-center gap-2">
              <div
                :class="item.active ? 'bg-emerald-500' : 'bg-slate-300'"
                class="w-2.5 h-2.5 rounded-full"
              ></div>

              <span class="text-sm font-semibold text-slate-900">
                {{ item.active ? 'Active' : 'Inactive' }}
              </span>
            </div>
          </div>

          <!-- Edit Button -->
          <button
            class="text-slate-400 hover:text-primary-blue transition-colors"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</section>
  </div>
</template>
