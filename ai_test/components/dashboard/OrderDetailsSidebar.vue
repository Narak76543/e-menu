<script setup lang="ts">
import { X, Trash2, Printer, CheckCircle2, ChevronRight, User, CreditCard } from 'lucide-vue-next'

interface OrderItem {
  id: string
  name: string
  price: number
  quantity: number
  note?: string
  image: string
}

interface OrderDetails {
  id: string
  orderNumber: string
  tableName: string
  user: string
  status: string
  items: OrderItem[]
  subtotal: number
  serviceTax: number
  total: number
  paymentMethod: 'COD' | 'KHQR'
  paymentStatus: 'Paid' | 'Unpaid'
}

const props = defineProps<{
  order: OrderDetails | null
}>()

const emit = defineEmits(['close', 'accept', 'cooking', 'ready', 'complete', 'cancel'])
</script>

<template>
  <div class="fixed top-0 right-0 h-screen w-[480px] bg-white border-l border-slate-200 flex flex-col z-[60] transform transition-transform duration-500 shadow-2xl"
       :class="order ? 'translate-x-0' : 'translate-x-full'">
    
    <div v-if="order" class="flex flex-col h-full">
      <!-- Header -->
      <div class="p-10 flex items-center justify-between border-b border-slate-100 bg-white sticky top-0 z-10">
        <div class="space-y-1">
          <h2 class="font-bold text-3xl text-slate-900 tracking-tight">Order Details</h2>
          <div class="flex items-center gap-3">
            <span class="bg-slate-100 text-slate-700 text-xs font-bold px-3 py-1 rounded-md uppercase tracking-wider border border-slate-200">#{{ order.orderNumber }}</span>
            <span class="text-slate-500 text-sm font-medium">Logged at 12:45 PM Today</span>
          </div>
        </div>
        <button @click="emit('close')" class="p-4 hover:bg-slate-50 rounded-lg text-slate-400 border border-slate-200 transition-colors shadow-sm">
          <X class="w-6 h-6" :stroke-width="1.5" />
        </button>
      </div>

      <!-- Scrollable Content -->
      <div class="flex-1 overflow-y-auto p-10 space-y-10 flex flex-col scrollbar-hide">
        <!-- Table & User -->
        <div class="p-8 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-2 gap-6">
          <div class="space-y-4">
             <div class="flex items-center gap-3 text-slate-500">
                <LayoutPanelLeft class="w-5 h-5 text-primary-blue" :stroke-width="1.5" />
                <span class="text-xs font-bold uppercase tracking-widest leading-none">Service Location</span>
             </div>
             <h4 class="font-bold text-slate-900 text-3xl tracking-tight leading-none">{{ order.tableName }}</h4>
          </div>
          <div class="space-y-4">
             <div class="flex items-center gap-3 text-slate-500">
                <User class="w-5 h-5 text-primary-blue" :stroke-width="1.5" />
                <span class="text-xs font-bold uppercase tracking-widest leading-none">Customer Entity</span>
             </div>
             <p class="font-bold text-slate-900 text-xl tracking-tight leading-none">@{{ order.user }}</p>
          </div>
        </div>

        <!-- Payment Insight -->
        <div class="flex items-center justify-between p-6 rounded-lg border border-slate-100 bg-white shadow-sm">
           <div class="flex items-center gap-4">
              <div class="w-12 h-12 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600">
                 <CreditCard class="w-6 h-6" :stroke-width="1.5" />
              </div>
              <div class="space-y-1">
                 <p class="text-xs font-bold text-slate-400 uppercase tracking-widest">Transaction Method</p>
                 <p class="font-bold text-slate-900 leading-none">{{ order.paymentMethod }} — {{ order.paymentStatus }}</p>
              </div>
           </div>
           <ChevronRight class="w-5 h-5 text-slate-300" />
        </div>

        <!-- Items list -->
        <div class="space-y-8">
          <h3 class="text-xs font-bold text-slate-500 uppercase tracking-[0.2em]">Procurement Items ({{ order.items.length }})</h3>
          <div class="space-y-8">
            <div v-for="item in order.items" :key="item.id" class="flex gap-6 items-start">
              <div class="w-20 h-20 bg-slate-50 rounded-lg overflow-hidden border border-slate-200 relative shrink-0">
                <img :src="item.image" :alt="item.name" class="w-full h-full object-cover" />
                <div class="absolute -top-2 -right-2 bg-slate-900 text-white w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-4 border-white shadow-md">
                   {{ item.quantity }}
                </div>
              </div>
              <div class="flex-1 min-w-0 space-y-2">
                <div class="flex justify-between items-start">
                   <h5 class="font-bold text-slate-900 text-lg tracking-tight truncate">{{ item.name }}</h5>
                   <div class="font-bold text-slate-900 text-lg">${{ (item.price * item.quantity).toFixed(2) }}</div>
                </div>
                <p v-if="item.note" class="text-sm text-slate-600 font-medium leading-relaxed bg-orange-50/50 p-3 rounded-md border-l-4 border-orange-200">{{ item.note }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Summary -->
        <div class="mt-auto space-y-5 pt-10 border-t border-slate-100">
          <div class="flex justify-between items-center">
            <span class="text-slate-600 font-semibold text-base">Order Subtotal</span>
            <span class="text-slate-900 font-bold text-lg">${{ order.subtotal.toFixed(2) }}</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-600 font-semibold text-base">Service Surcharge (5%)</span>
            <span class="text-slate-900 font-bold text-lg">${{ order.serviceTax.toFixed(2) }}</span>
          </div>
          <div class="flex justify-between items-center py-4 px-6 bg-slate-50 rounded-xl border border-slate-200">
            <span class="text-slate-900 font-bold text-xl uppercase tracking-widest">Payable Total</span>
            <span class="text-primary-blue font-bold text-4xl tracking-tight">${{ order.total.toFixed(2) }}</span>
          </div>
        </div>
      </div>

      <!-- Footer Actions -->
      <div class="p-10 pt-0 bg-white grid grid-cols-1 gap-4">
        <button 
          @click="emit('complete')"
          class="w-full bg-emerald-600 text-white font-bold py-5 rounded-lg flex items-center justify-center gap-3 hover:bg-emerald-700 transition-all shadow-md text-base uppercase tracking-widest"
        >
          Finalize Transaction
        </button>
        <div class="grid grid-cols-2 gap-4">
          <button 
            @click="emit('cancel')"
            class="bg-white border border-slate-300 text-slate-600 font-bold py-4 rounded-lg text-sm uppercase tracking-widest hover:bg-slate-50 shadow-sm transition-all"
          >Cancel</button>
          <button 
            @click="emit('accept')"
            class="bg-primary-blue text-white font-bold py-4 rounded-lg text-sm uppercase tracking-widest hover:bg-blue-600 shadow-md shadow-blue-50 transition-all border border-transparent"
          >Process</button>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="flex-1 flex flex-col items-center justify-center p-20 text-center space-y-6">
       <div class="w-32 h-32 bg-slate-50 rounded-full flex items-center justify-center shadow-inner">
         <Trash2 class="w-16 h-16 text-slate-200" :stroke-width="1.5" />
       </div>
       <div class="space-y-2">
          <h3 class="font-bold text-xl text-slate-900">Queue is Clear</h3>
          <p class="text-slate-500 font-medium max-w-xs mx-auto">Select a prioritized order from the live board to evaluate full data sets.</p>
       </div>
    </div>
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
