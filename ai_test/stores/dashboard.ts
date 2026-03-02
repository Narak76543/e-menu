import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useDashboardStore = defineStore('dashboard', () => {
    const selectedTableId = ref<string | null>(null)
    const selectedOrderId = ref<string | null>(null)

    const setSelectedTable = (id: string | null) => {
        selectedTableId.value = id
    }

    const setSelectedOrder = (id: string | null) => {
        selectedOrderId.value = id
    }

    return {
        selectedTableId,
        selectedOrderId,
        setSelectedTable,
        setSelectedOrder
    }
})
