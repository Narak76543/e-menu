<script setup lang="ts">
defineProps<{
  status: 'Active' | 'Inactive' | 'Pending' | 'Cooking' | 'Ready' | 'Accepted'
}>()

const statusConfig = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  Inactive: 'bg-red-50 text-red-700 border-red-100',
  Pending: 'bg-orange-50 text-orange-700 border-orange-100',
  Cooking: 'bg-blue-50 text-blue-700 border-blue-100',
  Ready: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  Accepted: 'bg-slate-50 text-slate-700 border-slate-200',
}
</script>

<template>
  <span 
    class="px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border flex items-center gap-2 shadow-sm"
    :class="statusConfig[status]"
  >
    <span class="w-1.5 h-1.5 rounded-full" :class="statusConfig[status].split(' ')[1].replace('text-', 'bg-')"></span>
    {{ status }}
  </span>
</template>
