<script setup lang="ts">
import { Download, Link2 } from 'lucide-vue-next'

interface Table {
  id: string
  number: string
  status: 'Active' | 'Inactive'
  qrPreview: string
}

defineProps<{
  table: Table
  isActive?: boolean
}>()

const emit = defineEmits(['select', 'copy', 'download'])
</script>

<template>
  <div 
    @click="emit('select', table.id)"
    class="bg-white rounded-xl p-8 shadow-sm cursor-pointer transition-all duration-300 border border-slate-200 flex flex-col gap-8 group"
    :class="isActive ? 'ring-2 ring-primary-blue border-transparent bg-blue-50/10' : 'hover:border-blue-300 hover:shadow-md'"
  >
    <div class="flex justify-between items-start">
      <div class="space-y-1">
        <h3 class="font-bold text-slate-500 text-xs uppercase tracking-widest">Table</h3>
        <span class="text-4xl font-bold text-slate-900 leading-none">{{ table.number }}</span>
      </div>
      <div class="w-16 h-16 bg-slate-50 rounded-lg flex items-center justify-center p-3 border border-slate-100 group-hover:bg-white transition-colors">
        <img :src="table.qrPreview" alt="QR Mini" class="w-full h-full object-contain opacity-90" />
      </div>
    </div>
    
    <div>
      <DashboardStatusBadge :status="table.status" />
    </div>

    <div class="flex flex-col gap-3">
      <button 
        @click.stop="emit('download', table)"
        class="w-full flex items-center justify-center gap-2 bg-slate-900 text-white py-4 rounded-lg text-sm font-bold hover:bg-slate-800 transition-all shadow-sm"
      >
        <Download class="w-5 h-5" :stroke-width="1.5" />
        Download Code
      </button>
      <button 
        @click.stop="emit('copy', table)"
        class="w-full flex items-center justify-center gap-2 bg-white text-slate-600 py-4 rounded-lg text-sm font-bold hover:bg-slate-50 transition-all border border-slate-200"
      >
        <Link2 class="w-5 h-5" :stroke-width="1.5" />
        Copy Menu Link
      </button>
    </div>
  </div>
</template>
