<script setup lang="ts">
import { Clock, Landmark } from 'lucide-vue-next'

interface Order {
  id: string
  orderNumber: string
  tableName: string
  itemsCount: number
  time: string
  amount: number
  status: 'Pending' | 'Cooking' | 'Ready' | 'Accepted'
  user?: string
}

const props = defineProps<{
  order: Order
  isActive?: boolean
}>()

const emit = defineEmits(['select', 'action'])

const statusColors = {
  Pending: 'bg-orange-500',
  Cooking: 'bg-blue-500',
  Ready: 'bg-emerald-500',
  Accepted: 'bg-indigo-500',
}
</script>

<template>
  <div 
    @click="emit('select', order.id)"
    class="bg-white rounded-xl p-8 shadow-sm cursor-pointer border border-slate-200 transition-all group relative"
    :class="[
      isActive ? 'ring-2 ring-primary-blue border-transparent shadow-md' : 'hover:border-blue-300 hover:shadow-md',
    ]"
  >
    <!-- Status Stripe -->
    <div class="absolute inset-y-0 left-0 w-1.5 rounded-l-xl" :class="statusColors[order.status]"></div>

    <div class="flex justify-between items-start mb-6 pl-2">
      <div class="space-y-2">
        <div class="flex items-center gap-3">
           <DashboardStatusBadge :status="order.status" />
           <span class="text-xs font-bold text-slate-400">#{{ order.orderNumber }}</span>
        </div>
        <h4 class="font-bold text-slate-900 text-2xl tracking-tight">{{ order.tableName }}</h4>
        <p v-if="order.user" class="text-sm font-semibold text-blue-600">Ordered by @{{ order.user }}</p>
      </div>
      <div class="flex items-center gap-2 text-slate-500 font-bold text-sm">
        <Clock class="w-5 h-5" :stroke-width="1.5" />
        {{ order.time }}
      </div>
    </div>

    <div class="flex items-center justify-between pt-6 border-t border-slate-100 pl-2">
      <div class="space-y-1">
        <span class="text-xs text-slate-500 font-bold uppercase tracking-widest">{{ order.itemsCount }} Items Total</span>
        <div class="text-3xl font-bold text-slate-900 tracking-tight">${{ order.amount.toFixed(2) }}</div>
      </div>
      
      <div class="flex gap-2">
        <button 
          v-if="order.status === 'Pending'"
          @click.stop="emit('action', { id: order.id, type: 'accept' })"
          class="bg-primary-blue text-white px-8 py-3.5 rounded-lg text-sm font-bold shadow-sm hover:bg-blue-600 transition-all"
        >
          Accept Order
        </button>
        <button 
          v-if="order.status === 'Cooking'"
          @click.stop="emit('action', { id: order.id, type: 'ready' })"
          class="bg-slate-900 text-white px-8 py-3.5 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-800 transition-all"
        >
          Mark Ready
        </button>
      </div>
    </div>
  </div>
</template>
