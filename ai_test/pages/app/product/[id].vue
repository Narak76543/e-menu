<script setup lang="ts">
import { ArrowLeft, Check, Flame, Share2 } from 'lucide-vue-next'

type Product = {
  id: string
  name: string
  description?: string | null
  price: number
  image?: string | null
  is_popular?: boolean
}

type Topping = {
  id: string
  name: string
  price: number
}

const route = useRoute()
const config = useRuntimeConfig()
const API = (config.public.apiBase as string) || 'http://127.0.0.1:8000'
const cart = useCartStore()

const product = ref<Product | null>(null)
const loading = ref(true)
const errorMsg = ref('')

const spiceOptions = ['Mild', 'Medium', 'Hot', 'Fire']
const selectedSpice = ref('Medium')

const toppings = ref<Topping[]>([
  { id: 'green-onions', name: 'Extra Green Onions', price: 0.5 },
  { id: 'coriander', name: 'Coriander', price: 0.5 },
  { id: 'peanuts', name: 'Peanuts', price: 1.0 },
])
const selectedToppingIds = ref<string[]>([])
const note = ref('')
const qty = ref(1)

const selectedToppings = computed(() =>
  toppings.value.filter((t) => selectedToppingIds.value.includes(t.id))
)

const unitPrice = computed(() => {
  const base = Number(product.value?.price || 0)
  const extra = selectedToppings.value.reduce((sum, t) => sum + t.price, 0)
  return base + extra
})

const totalPrice = computed(() => unitPrice.value * qty.value)

function money(n: number) {
  return `$${Number(n).toFixed(2)}`
}

function decQty() {
  qty.value = Math.max(1, qty.value - 1)
}

function incQty() {
  qty.value += 1
}

function toggleTopping(id: string) {
  if (selectedToppingIds.value.includes(id)) {
    selectedToppingIds.value = selectedToppingIds.value.filter((x) => x !== id)
  } else {
    selectedToppingIds.value.push(id)
  }
}

function back() {
  if (window.history.length > 1) {
    window.history.back()
    return
  }
  navigateTo('/app/menu')
}

async function shareItem() {
  const title = product.value?.name || 'Item Details'
  const url = window.location.href
  try {
    if (navigator.share) {
      await navigator.share({ title, url })
      return
    }
    await navigator.clipboard.writeText(url)
  } catch {
    // no-op
  }
}

function addToCart() {
  if (!product.value) return
  cart.add(
    {
      id: product.value.id,
      name: product.value.name,
      price: product.value.price,
      image: product.value.image || null,
    },
    {
      qty: qty.value,
      spiceLevel: selectedSpice.value,
      toppings: selectedToppings.value,
      note: note.value,
      unitPrice: unitPrice.value,
      totalPrice: totalPrice.value,
    }
  )
  navigateTo('/app/cart')
}

function normalizeProduct(raw: any): Product {
  const sourceImage = raw?.image ?? raw?.image_url ?? null
  const image =
    !sourceImage
      ? null
      : String(sourceImage).startsWith('http://') || String(sourceImage).startsWith('https://')
        ? sourceImage
        : `${API}${String(sourceImage).startsWith('/') ? '' : '/'}${String(sourceImage)}`
  return {
    id: String(raw?.id ?? ''),
    name: String(raw?.name ?? 'Unnamed Item'),
    description: raw?.description ?? '',
    price: Number(raw?.price ?? raw?.price_usd ?? 0),
    image,
    is_popular: Boolean(raw?.is_popular),
  }
}

async function fetchProduct() {
  const id = String(route.params.id || '')
  if (!id) {
    errorMsg.value = 'Invalid product id'
    loading.value = false
    return
  }

  const token = localStorage.getItem('access_token')
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const urls = [`${API}/public/products/${id}`, `${API}/products/${id}`, `${API}/product/${id}`]

  let lastError: any = null
  for (const url of urls) {
    try {
      const res = await $fetch<any>(url, { headers })
      product.value = normalizeProduct(res)
      loading.value = false
      return
    } catch (e: any) {
      if (e?.status === 404 || e?.statusCode === 404) {
        lastError = e
        continue
      }
      errorMsg.value = e?.data?.detail || e?.message || 'Failed to load item details'
      loading.value = false
      return
    }
  }

  errorMsg.value = lastError?.data?.detail || 'Product not found'
  loading.value = false
}

onMounted(fetchProduct)
</script>

<template>
  <div class="min-h-screen bg-slate-50 pb-28">
    <div class="sticky top-0 z-20 h-14 px-4 bg-slate-50/95 backdrop-blur border-b border-slate-200 flex items-center justify-between">
      <button class="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700" @click="back">
        <ArrowLeft :size="20" />
      </button>
      <h1 class="text-xl font-sm text-slate-900">Item Details</h1>
      <button class="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700" @click="shareItem">
        <Share2 :size="18" />
      </button>
    </div>

    <div v-if="loading" class="p-4 text-slate-500">Loading item...</div>
    <div v-else-if="errorMsg" class="p-4 text-red-600">{{ errorMsg }}</div>

    <template v-else-if="product">
      <div class="h-[280px] bg-slate-200">
        <img v-if="product.image" :src="product.image" :alt="product.name" class="w-full h-full object-cover" />
      </div>

      <div class="px-4 py-5 space-y-6">
        <div>
          <div class="flex items-start justify-between gap-3">
            <h2 class="text-xl leading-[1.08] font-sm text-slate-900 max-w-[75%]">{{ product.name }}</h2>
            <div class="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-600 font-semibold text-sm">
              <Flame :size="13" />
              Popular
            </div>
          </div>
          <p class="text-blue-600 text-[20px] leading-none font-sm mt-3">{{ money(product.price) }}</p>
          <p class="text-slate-500 text-[15px] leading-relaxed mt-4">
            {{ product.description || 'Delicious signature dish prepared fresh and served with bold flavors.' }}
          </p>
        </div>

        <div>
          <h3 class="text-[20px] font-extrabold text-slate-900 mb-3">Spiciness Level</h3>
          <div class="flex gap-3 overflow-x-auto no-scrollbar">
            <button
              v-for="level in spiceOptions"
              :key="level"
              class="shrink-0 h-12 px-6 rounded-[10px] border font-semibold"
              :class="selectedSpice === level
                ? 'border-blue-600 text-blue-600 bg-blue-50'
                : 'border-slate-200 text-slate-600 bg-white'"
              @click="selectedSpice = level"
            >
              {{ level }}
            </button>
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-[20px] font-bold text-slate-900">Extra Toppings</h3>
            <span class="text-slate-400 text-[13px] font-semibold">Optional</span>
          </div>
          <div class="bg-white rounded-[10px] border border-slate-200 overflow-hidden">
            <label
              v-for="(t, i) in toppings"
              :key="t.id"
              class="h-16 px-4 flex items-center gap-3 cursor-pointer"
              :class="i > 0 ? 'border-t border-slate-100' : ''"
            >
              <input
                type="checkbox"
                class="sr-only"
                :checked="selectedToppingIds.includes(t.id)"
                @change="toggleTopping(t.id)"
              />
              <span
                class="w-5 h-5 rounded-[10px] border-2 flex items-center justify-center"
                :class="selectedToppingIds.includes(t.id) ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'"
              >
                <Check v-if="selectedToppingIds.includes(t.id)" :size="14" />
              </span>
              <span class="flex-1 text-slate-800 text-[15px] leading-tight">{{ t.name }}</span>
              <span class="text-slate-400 text-[17px] leading-none">+{{ money(t.price) }}</span>
            </label>
          </div>
        </div>

        <div>
          <h3 class="text-[20px] font-bold text-slate-900 mb-3">Special Instructions</h3>
          <textarea
            v-model="note"
            rows="4"
            class="w-full rounded-[10px] border border-slate-200 bg-white px-4 py-3 text-base text-slate-700 placeholder:text-slate-400 outline-none"
            placeholder="Add a note (e.g. no peanuts, extra napkins)"
          />
        </div>
      </div>
    </template>

    <div class="fixed bottom-0 left-0 right-0 border-t border-slate-200 bg-white/95 backdrop-blur">
      <div class="mx-auto max-w-md px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-3">
        <div class="h-12 px-2 bg-slate-100 rounded-full flex items-center gap-1">
          <button class="w-10 h-10 rounded-full text-slate-600 text-2xl leading-none" @click="decQty">-</button>
          <span class="w-8 text-center font-bold text-slate-900">{{ qty }}</span>
          <button class="w-10 h-10 rounded-full text-slate-600 text-2xl leading-none" @click="incQty">+</button>
        </div>
        <button
          class="h-12 flex-1 rounded-full bg-blue-600 text-white font-bold text-lg px-5 flex items-center justify-center gap-2 shadow-lg shadow-blue-300/60 disabled:bg-slate-400"
          :disabled="!product"
          @click="addToCart"
        >
          <span>Add to Cart</span>
          <span class="text-white/60">|</span>
          <span>{{ money(totalPrice) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
