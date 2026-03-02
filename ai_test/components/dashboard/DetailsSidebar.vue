<script setup lang="ts">
import { Download, Copy, RefreshCw, X, QrCode, Monitor, BarChart3, Fingerprint } from 'lucide-vue-next'

interface TableDetails {
  id: string
  number: string
  status: 'Active' | 'Inactive'
  lastRegenerated: string
  scanCount: number
  url: string
  highResQr: string
}

const props = defineProps<{
  table: TableDetails | null
}>()

const emit = defineEmits(['close', 'regenerate', 'copy', 'download'])

const copyToClipboard = () => {
  if (!props.table) return
  navigator.clipboard.writeText(props.table.url)
  emit('copy')
}
</script>

<template>
  <div class="fixed top-0 right-0 h-screen w-[480px] bg-white border-l border-slate-200 flex flex-col z-[60] transform transition-transform duration-500 shadow-2xl"
       :class="table ? 'translate-x-0' : 'translate-x-full'">
    
    <div v-if="table" class="flex flex-col h-full">
      <!-- Header -->
      <div class="p-10 flex items-center justify-between border-b border-slate-100 bg-white">
        <h2 class="font-bold text-3xl text-slate-900 tracking-tight">System Properties</h2>
        <button @click="emit('close')" class="p-4 hover:bg-slate-50 rounded-lg text-slate-400 border border-slate-200 transition-colors shadow-sm">
          <X class="w-6 h-6" :stroke-width="1.5" />
        </button>
      </div>

      <!-- Scrollable Content -->
      <div class="flex-1 overflow-y-auto p-10 flex flex-col gap-12 scrollbar-hide">
        <!-- Main Target Insight -->
        <div class="space-y-8 text-center bg-slate-50 p-10 rounded-2xl border border-slate-100 shadow-inner">
          <div class="space-y-4">
             <p class="text-xs font-bold text-slate-500 uppercase tracking-widest">Target Deployment</p>
             <h3 class="text-5xl font-bold text-slate-900 tracking-tighter">Table #{{ table.number }}</h3>
          </div>
          
          <div class="aspect-square bg-white rounded-xl p-8 border border-slate-200 shadow-sm relative group overflow-hidden flex items-center justify-center">
             <img :src="table.highResQr" alt="QR Code Asset" class="w-full h-full object-contain filter grayscale-[0.2] transition-transform duration-700 group-hover:scale-105" />
             <div class="absolute inset-x-0 bottom-0 py-3 bg-slate-900/95 backdrop-blur-sm text-white text-[10px] font-bold uppercase tracking-[0.3em] opacity-0 group-hover:opacity-100 transition-opacity">
                Matrix Encrypted
             </div>
          </div>
        </div>

        <!-- Data Grid -->
        <div class="grid grid-cols-2 gap-8">
           <div class="p-8 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm">
              <div class="flex items-center gap-3 text-emerald-600">
                 <Monitor class="w-5 h-5" :stroke-width="1.5" />
                 <span class="text-xs font-bold uppercase tracking-widest leading-none">Status</span>
              </div>
              <p class="text-3xl font-bold text-slate-900 tracking-tight leading-none">{{ table.status }}</p>
           </div>
           <div class="p-8 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm">
              <div class="flex items-center gap-3 text-primary-blue">
                 <BarChart3 class="w-5 h-5" :stroke-width="1.5" />
                 <span class="text-xs font-bold uppercase tracking-widest leading-none">Total Hits</span>
              </div>
              <p class="text-4xl font-bold text-slate-900 tracking-tight leading-none">{{ table.scanCount.toLocaleString() }}</p>
           </div>
        </div>

        <!-- Meta Information -->
        <div class="space-y-6">
           <div class="flex justify-between items-center border-b border-slate-100 pb-5">
              <span class="text-slate-600 font-bold text-sm uppercase tracking-wider">Synchronization</span>
              <span class="text-slate-900 font-bold text-base px-3 py-1 bg-slate-50 rounded-md border border-slate-100 italic">{{ table.lastRegenerated }}</span>
           </div>
           
           <div class="space-y-4">
              <div class="flex items-center gap-3 text-slate-500">
                <Fingerprint class="w-5 h-5" :stroke-width="1.5" />
                <span class="text-xs font-bold uppercase tracking-widest">Application Endpoint</span>
              </div>
              <div @click="copyToClipboard" class="bg-slate-50 rounded-lg p-5 border border-slate-200 flex items-center gap-4 cursor-pointer hover:bg-white transition-all group">
                <input readonly :value="table.url" class="bg-transparent text-sm font-bold text-slate-500 flex-1 outline-none pointer-events-none group-hover:text-slate-900 transition-colors" />
                <Copy class="w-5 h-5 text-slate-300 group-hover:text-primary-blue transition-colors" />
              </div>
           </div>
        </div>

        <!-- Executable Actions -->
        <div class="flex flex-col gap-4 pt-4">
          <button 
            @click="emit('download', 'pdf')"
            class="w-full bg-slate-900 text-white font-bold py-5 rounded-lg flex items-center justify-center gap-4 hover:bg-slate-800 transition-all shadow-md group border border-transparent"
          >
            <Download class="w-6 h-6 transition-transform group-hover:-translate-y-1" :stroke-width="1.5" />
            Generate PDF Report
          </button>
          
          <button 
            @click="emit('regenerate')"
            class="w-full text-red-600 font-bold py-5 flex items-center justify-center gap-3 hover:bg-red-50 rounded-lg transition-all text-xs uppercase tracking-[0.2em] border border-transparent"
          >
            <RefreshCw class="w-4 h-4" :stroke-width="1.5" />
            Reset Matrix Key
          </button>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="flex-1 flex flex-col items-center justify-center p-20 text-center space-y-8">
      <div class="w-32 h-32 bg-slate-50 rounded-full flex items-center justify-center shadow-inner">
        <QrCode class="w-16 h-16 text-slate-200" :stroke-width="1.5" />
      </div>
      <div class="space-y-2">
         <h3 class="font-bold text-xl text-slate-900">Zero Target Selected</h3>
         <p class="text-slate-500 font-medium max-w-xs mx-auto">Initialize a system property by selecting a target table from the main dashboard.</p>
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
