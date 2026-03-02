import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

type CartProduct = {
  id: string
  name: string
  price: number
  image?: string | null
}

type CartAddOptions = {
  qty?: number
  spiceLevel?: string
  toppings?: Array<{ id: string; name: string; price: number }>
  note?: string
  unitPrice?: number
  totalPrice?: number
}

type CartItem = {
  product: CartProduct
  qty: number
  spiceLevel?: string
  toppings?: Array<{ id: string; name: string; price: number }>
  note?: string
  unitPrice?: number
  totalPrice?: number
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([])
  const orderNote = ref('')

  const totalQty = computed(() =>
    items.value.reduce((sum, item) => sum + item.qty, 0)
  )
  const subtotal = computed(() =>
    items.value.reduce(
      (sum, item) => sum + Number(item.unitPrice ?? item.product.price) * item.qty,
      0
    )
  )

  function add(product: CartProduct, options: CartAddOptions = {}) {
    const qty = Math.max(1, Number(options.qty || 1))
    const unitPrice = Number(options.unitPrice ?? product.price)
    const totalPrice = Number(options.totalPrice ?? unitPrice * qty)
    const toppings = options.toppings || []
    const spiceLevel = options.spiceLevel
    const note = options.note?.trim() || ''
    const variantKey = JSON.stringify({
      id: product.id,
      spiceLevel: spiceLevel || '',
      toppings: toppings.map((x) => x.id).sort(),
      note,
      unitPrice,
    })

    const existing = items.value.find(
      (item) =>
        JSON.stringify({
          id: item.product.id,
          spiceLevel: item.spiceLevel || '',
          toppings: (item.toppings || []).map((x) => x.id).sort(),
          note: item.note || '',
          unitPrice: Number(item.unitPrice ?? item.product.price),
        }) === variantKey
    )
    if (existing) {
      existing.qty += qty
      existing.totalPrice = Number(existing.unitPrice ?? existing.product.price) * existing.qty
      return
    }

    items.value.push({
      product,
      qty,
      spiceLevel,
      toppings,
      note,
      unitPrice,
      totalPrice,
    })
  }

  function resolveIndex(key: number | string) {
    if (typeof key === 'number') {
      if (key >= 0 && key < items.value.length) return key
      return -1
    }
    return items.value.findIndex((item) => item.product.id === key)
  }

  function inc(key: number | string) {
    const index = resolveIndex(key)
    if (index < 0) return
    const item = items.value[index]
    item.qty += 1
    item.totalPrice = Number(item.unitPrice ?? item.product.price) * item.qty
  }

  function dec(key: number | string) {
    const index = resolveIndex(key)
    if (index < 0) return
    const item = items.value[index]
    if (item.qty <= 1) {
      items.value.splice(index, 1)
      return
    }
    item.qty -= 1
    item.totalPrice = Number(item.unitPrice ?? item.product.price) * item.qty
  }

  function clear() {
    items.value = []
    orderNote.value = ''
  }

  return {
    items,
    orderNote,
    totalQty,
    subtotal,
    add,
    inc,
    dec,
    clear,
  }
})
