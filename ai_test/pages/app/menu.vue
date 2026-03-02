<script setup lang="ts">
import {
  Beef,
  ClipboardList,
  Heart,
  Menu as MenuIcon,
  Plus,
  Search,
  ShoppingCart,
  Soup,
  Star,
  User,
  UtensilsCrossed,
} from 'lucide-vue-next'

type Category = { id: string; name: string }
type Product = {
  id: string
  name: string
  price: number
  image?: string | null
  description?: string | null
  category_id?: string | null
  is_recommended?: boolean
}

const config = useRuntimeConfig()
const API = (config.public.apiBase as string) || 'http://127.0.0.1:8000'
const CATEGORIES_ENDPOINTS = [`${API}/public/categories`, `${API}/categories`, `${API}/category`]
const PRODUCTS_ENDPOINTS = [`${API}/public/products`, `${API}/products`, `${API}/product`]

const cart = useCartStore()

const search = ref('')
const categories = ref<Category[]>([])
const products = ref<Product[]>([])
const activeCat = ref<string>('all')
const loading = ref(true)
const errorMsg = ref('')

const searched = computed(() => {
  const s = search.value.trim().toLowerCase()
  return products.value.filter((p) => {
    return !s
      ? true
      : p.name?.toLowerCase().includes(s) || (p.description || '').toLowerCase().includes(s)
  })
})

const filtered = computed(() =>
  searched.value.filter((p) =>
    activeCat.value === 'all' ? true : p.category_id === activeCat.value
  )
)

const recommended = computed(() => {
  const picks = filtered.value.filter((p) => p.is_recommended)
  return (picks.length ? picks : filtered.value).slice(0, 6)
})

const popular = computed(() => {
  const recommendedIds = new Set(recommended.value.map((p) => p.id))
  const rest = filtered.value.filter((p) => !recommendedIds.has(p.id))
  return (rest.length ? rest : filtered.value).slice(0, 20)
})

function goToProduct(id: string) {
  navigateTo(`/app/product/${id}`)
}

function addToCart(product: Product) {
  cart.add(product)
}

async function fetchFirstAvailable<T>(urls: string[], headers?: HeadersInit) {
  let lastError: any = null
  for (const url of urls) {
    try {
      return await $fetch<T>(url, { headers })
    } catch (e: any) {
      if (e?.status === 404 || e?.statusCode === 404) {
        lastError = e
        continue
      }
      throw e
    }
  }
  throw lastError || new Error(`No endpoint available: ${urls.join(', ')}`)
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
    name: String(raw?.name ?? ''),
    description: raw?.description ?? '',
    price: Number(raw?.price ?? raw?.price_usd ?? 0),
    image,
    category_id: raw?.category_id ?? null,
    is_recommended: Boolean(raw?.is_recommended),
  }
}

function money(n: number) {
  return `$${Number(n).toFixed(2)}`
}

function categoryIcon(name: string) {
  const n = name.toLowerCase()
  if (n.includes('appet')) return Soup
  if (n.includes('main')) return Beef
  return UtensilsCrossed
}

onMounted(async () => {
  try {
    loading.value = true
    errorMsg.value = ''

    const token = localStorage.getItem('access_token')
    const headers = token ? { Authorization: `Bearer ${token}` } : undefined

    const [c, p] = await Promise.all([
      fetchFirstAvailable<any[]>(CATEGORIES_ENDPOINTS, headers),
      fetchFirstAvailable<any[]>(PRODUCTS_ENDPOINTS, headers),
    ])

    categories.value = (c || []).map((x: any) => ({
      id: String(x?.id ?? ''),
      name: String(x?.name ?? ''),
    }))
    products.value = (p || []).map(normalizeProduct)
  } catch (e: any) {
    errorMsg.value = e?.data?.detail || e?.message || 'Failed to load menu'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="min-h-screen bg-slate-50 pb-24">
    <div class="sticky top-0 z-20 bg-slate-50/95 backdrop-blur border-b border-slate-200">
      <div class="px-4 pt-4 pb-3 flex items-center justify-between">
        <button class="w-12 h-12 rounded-full bg-slate-200/70 text-blue-600 flex items-center justify-center">
          <MenuIcon :size="24" />
        </button>
        <h1 class="text-2xl sm:text-xl font-sm text-slate-900">rakk-e-menu</h1>
        <NuxtLink to="/app/cart" class="relative w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-300/60">
          <ShoppingCart :size="22" />
          <span
            v-if="cart.totalQty"
            class="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center"
          >
            {{ cart.totalQty }}
          </span>
        </NuxtLink>
      </div>

      <div class="px-4 pb-3">
        <div class="h-14 bg-slate-200/70 rounded-full px-5 flex items-center gap-2.5">
          <Search :size="20" class="text-blue-600" />
          <input
            v-model="search"
            class="w-full bg-transparent outline-none text-slate-700 placeholder:text-slate-400 text-base"
            placeholder="Search our delicious menu..."
          />
        </div>
      </div>

      <div class="px-4 pb-5">
        <div class="flex gap-3 overflow-x-auto no-scrollbar">
          <button
            class="shrink-0 h-11 px-5 rounded-full font-semibold text-sm sm:text-base border flex items-center gap-2"
            :class="activeCat === 'all'
              ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-300/60'
              : 'bg-slate-200/70 text-blue-600 border-transparent'"
            @click="activeCat = 'all'"
          >
            <UtensilsCrossed :size="18" />
            <span>All</span>
          </button>
          <button
            v-for="c in categories"
            :key="c.id"
            class="shrink-0 h-11 px-5 rounded-full font-semibold text-sm sm:text-base border flex items-center gap-2"
            :class="activeCat === c.id
              ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-300/60'
              : 'bg-slate-200/70 text-blue-600 border-transparent'"
            @click="activeCat = c.id"
          >
            <component :is="categoryIcon(c.name)" :size="18" />
            <span>{{ c.name }}</span>
          </button>
        </div>
      </div>
    </div>

    <div class="px-4 pt-5">
      <div v-if="loading" class="text-slate-600">Loading...</div>
      <div v-else-if="errorMsg" class="text-red-600">{{ errorMsg }}</div>
      <template v-else>
        <div class="flex items-center gap-2 mb-4">
          <Star :size="20" class="text-blue-600 fill-blue-600" />
          <h2 class="text-[20px] sm:text-[15px] font-sm text-slate-900">Recommended for You</h2>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div
            v-for="p in recommended"
            :key="p.id"
            class="bg-white border border-slate-200 rounded-[12px] overflow-hidden shadow-sm"
          >
            <NuxtLink :to="`/app/product/${p.id}`" class="block">
              <div class="relative h-32 sm:h-36 bg-slate-100">
                <img v-if="p.image" :src="p.image" class="w-full h-full object-cover" />
                <button class="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/30 backdrop-blur-md border border-white/20 text-slate-400 flex items-center justify-center shadow-lg">
                  <Heart :size="16" class="fill-current text-white-100" />
                </button>
              </div>
              <div class="px-4 py-3">
                <p class="text-[15px] sm:text-[17px] leading-tight text-slate-900 line-clamp-1">{{ p.name }}</p>
                <p class="mt-1 text-slate-500 text-[13px] sm:text-[14px] leading-tight line-clamp-2">{{ p.description }}</p>
                <div class="mt-2.5 flex items-center justify-between">
                  <p class="text-blue-500 text-[15px] sm:text-2xl leading-none font-sm">{{ money(p.price) }}</p>
                  <button
                    class="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shadow shadow-blue-300/60"
                    @click.prevent.stop="addToCart(p)"
                  >
                    <Plus :size="20" />
                  </button>
                </div>
              </div>
            </NuxtLink>
          </div>
        </div>

        <h2 class="text-[20px] sm:text-2xl font-sm text-slate-900 mt-8 mb-4">Popular Mains</h2>

        <div class="space-y-5">
          <div
            v-for="p in popular"
            :key="p.id"
            class="bg-white border border-slate-200 rounded-[10px] p-3.5 sm:p-4 flex gap-3 sm:gap-4 items-center cursor-pointer"
            @click="goToProduct(p.id)"
          >
            <div class="w-24 h-20 sm:w-28 sm:h-24 rounded-[12px] sm:rounded-[14px] bg-slate-100 overflow-hidden shrink-0 block">
              <img v-if="p.image" :src="p.image" class="w-full h-full object-cover" />
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <p class="text-[16px] sm:text-[17px] leading-tight font-sm text-slate-900 line-clamp-2">{{ p.name }}</p>
                <p class="text-blue-600 text-[18px] sm:text-xl leading-none font-sm">{{ money(p.price) }}</p>
              </div>
              <p class="mt-1 text-slate-500 text-sm sm:text-base leading-tight line-clamp-2">{{ p.description }}</p>
              <div class="mt-2.5 flex items-center justify-between">
                <p class="text-slate-500 text-sm  flex items-center gap-1">
                  <Star :size="14" class="text-blue-600 fill-blue-600" />
                  4.8 (120+)
                </p>
                <button class="h-10 px-5 sm:px-6 rounded-[7px] bg-blue-600 text-white  text-sm sm:text-base" @click.stop="addToCart(p)">
                  +Add
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>

    <div class="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200">
      <div class="px-8 py-3 flex items-center justify-between">
        <NuxtLink to="/app/menu" class="w-20 flex flex-col items-center gap-1 text-blue-600 font-bold">
          <UtensilsCrossed :size="22" />
          <span class="text-sm">Menu</span>
        </NuxtLink>
        <NuxtLink to="/app/cart" class="w-20 flex flex-col items-center gap-1 text-slate-400">
          <ShoppingCart :size="22" />
          <span class="text-sm">Cart</span>
        </NuxtLink>
        <NuxtLink to="/app/orders" class="w-20 flex flex-col items-center gap-1 text-slate-400">
          <ClipboardList :size="22" />
          <span class="text-sm">Orders</span>
        </NuxtLink>
        <NuxtLink to="/app/profile" class="w-20 flex flex-col items-center gap-1 text-slate-400">
          <User :size="22" />
          <span class="text-sm">Profile</span>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
