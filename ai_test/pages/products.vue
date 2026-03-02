<script setup lang="ts">
import { Search, Plus, Upload, Pencil, Trash2, X } from 'lucide-vue-next'
import { useApi } from '~/composables/useApi'

interface BackendProduct {
  id: string
  category_id: string
  name: string
  name_lc: string | null
  price_usd: number | string
  price_khr: number
  image_url: string | null
  is_active: boolean
}

interface BackendCategory {
  id: string
  name: string
  name_lc: string
  is_active: boolean
  short_order: number
}

interface UiProduct {
  id: string
  categoryId: string
  categoryName: string
  name: string
  description: string
  priceUsd: number
  priceKhr: number
  isActive: boolean
  imageUrl: string
  stock: number
}

const { request } = useApi()
const STOCK_KEY = 'e_menu_product_stock_v1'

const products = ref<UiProduct[]>([])
const categories = ref<BackendCategory[]>([])
const loading = ref(false)
const loadError = ref('')
const feedback = ref('')

const searchQuery = ref('')
const categoryFilter = ref('all')
const activeFilter = ref<'all' | 'active' | 'inactive'>('all')
const sortFilter = ref<'newest' | 'name' | 'price_high' | 'price_low'>('newest')

const selectedProductId = ref<string | null>(null)
const saving = ref(false)
const deleting = ref(false)

const showCreateModal = ref(false)
const creating = ref(false)
const createImage = ref<File | null>(null)
const createImageName = ref('')
const createName = ref('')
const createDescription = ref('')
const createCategoryId = ref('')
const createPrice = ref<number>(0)
const createPriceKhr = ref<number>(0)
const createStock = ref<number>(0)
const createActive = ref(true)

const editName = ref('')
const editDescription = ref('')
const editCategoryId = ref('')
const editPrice = ref<number>(0)
const editPriceKhr = ref<number>(0)
const editStock = ref<number>(0)
const editActive = ref(true)
const editImage = ref<File | null>(null)
const editImageName = ref('')

const placeholderImage =
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80'

const selectedProduct = computed(() => products.value.find((x) => x.id === selectedProductId.value) || null)

const filteredProducts = computed(() => {
  let items = [...products.value]
  const q = searchQuery.value.toLowerCase().trim()
  if (q) {
    items = items.filter((p) =>
      [p.name, p.categoryName, p.description].join(' ').toLowerCase().includes(q),
    )
  }
  if (categoryFilter.value !== 'all') {
    items = items.filter((p) => p.categoryId === categoryFilter.value)
  }
  if (activeFilter.value === 'active') {
    items = items.filter((p) => p.isActive)
  }
  if (activeFilter.value === 'inactive') {
    items = items.filter((p) => !p.isActive)
  }
  if (sortFilter.value === 'name') {
    items.sort((a, b) => a.name.localeCompare(b.name))
  }
  if (sortFilter.value === 'price_high') {
    items.sort((a, b) => b.priceUsd - a.priceUsd)
  }
  if (sortFilter.value === 'price_low') {
    items.sort((a, b) => a.priceUsd - b.priceUsd)
  }
  return items
})

function toast(message: string) {
  feedback.value = message
  setTimeout(() => (feedback.value = ''), 1700)
}

function safeId() {
  if (typeof window !== 'undefined' && typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID().replace(/-/g, '')
  }
  return `${Date.now()}${Math.random().toString(16).slice(2)}`
}

function readStockMap(): Record<string, number> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STOCK_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, number>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeStockMap(map: Record<string, number>) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STOCK_KEY, JSON.stringify(map))
}

function getStoredStock(id: string, isActive: boolean, map: Record<string, number>) {
  if (typeof map[id] === 'number') return map[id]
  return isActive ? 1 : 0
}

function getCategoryName(id: string) {
  return categories.value.find((c) => c.id === id)?.name || 'Uncategorized'
}

function toNumber(value: number | string | null | undefined) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

async function loadData(force = false) {
  loading.value = true
  loadError.value = ''
  try {
    const [catData, productData] = await Promise.all([
      request<BackendCategory[]>('/category?skip=0&limit=200', 'GET', undefined, { ttlMs: 60_000, force }),
      request<BackendProduct[]>('/product?skip=0&limit=300', 'GET', undefined, { ttlMs: 30_000, force }),
    ])

    const stockMap = readStockMap()

    categories.value = [...catData].sort((a, b) => (a.short_order || 0) - (b.short_order || 0))
    products.value = productData.map((p) => {
      const isActive = Boolean(p.is_active)
      return {
        id: p.id,
        categoryId: p.category_id,
        categoryName: getCategoryName(p.category_id),
        name: p.name,
        description: p.name_lc || '',
        priceUsd: toNumber(p.price_usd),
        priceKhr: toNumber(p.price_khr),
        isActive,
        imageUrl: p.image_url || placeholderImage,
        stock: getStoredStock(p.id, isActive, stockMap),
      }
    })

    if (!selectedProductId.value || !products.value.some((x) => x.id === selectedProductId.value)) {
      selectedProductId.value = products.value[0]?.id || null
    }
    syncEditForm()
  } catch (err: any) {
    loadError.value = err?.data?.detail || 'Failed to load products.'
  } finally {
    loading.value = false
  }
}

function syncEditForm() {
  const p = selectedProduct.value
  if (!p) return
  editName.value = p.name
  editDescription.value = p.description
  editCategoryId.value = p.categoryId
  editPrice.value = p.priceUsd
  editPriceKhr.value = p.priceKhr
  editStock.value = p.stock
  editActive.value = p.isActive
  editImage.value = null
  editImageName.value = ''
}

watch(selectedProductId, () => {
  syncEditForm()
})

function openCreateModal() {
  createImage.value = null
  createImageName.value = ''
  createName.value = ''
  createDescription.value = ''
  createCategoryId.value = categories.value[0]?.id || ''
  createPrice.value = 0
  createPriceKhr.value = 0
  createStock.value = 0
  createActive.value = true
  showCreateModal.value = true
}

function onPickCreateImage(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0] || null
  createImage.value = file
  createImageName.value = file?.name || ''
}

function onPickEditImage(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0] || null
  editImage.value = file
  editImageName.value = file?.name || ''
}

async function createProduct() {
  if (!createName.value.trim()) {
    toast('Product name is required')
    return
  }
  if (!createCategoryId.value) {
    toast('Select category')
    return
  }

  creating.value = true
  try {
    const body = new FormData()
    body.append('id', safeId())
    body.append('category_id', createCategoryId.value)
    body.append('name', createName.value.trim())
    body.append('name_lc', createDescription.value.trim())
    body.append('price_usd', String(Math.max(0, Math.round(createPrice.value))))
    body.append('price_khr', String(Math.max(0, Math.round(createPriceKhr.value))))
    body.append('is_active', String(createActive.value))
    if (createImage.value) body.append('image', createImage.value)

    await request('/product', 'POST', body)
    await loadData(true)
    const created = products.value.find((p) => p.name === createName.value.trim())
    if (created) {
      selectedProductId.value = created.id
      const stockMap = readStockMap()
      stockMap[created.id] = Math.max(0, Math.round(createStock.value))
      writeStockMap(stockMap)
      created.stock = stockMap[created.id]
    }
    showCreateModal.value = false
    toast('Product created')
  } catch (err: any) {
    toast(err?.data?.detail || 'Failed to create product')
  } finally {
    creating.value = false
  }
}

async function saveProduct() {
  if (!selectedProduct.value) return
  if (!editName.value.trim()) {
    toast('Product name is required')
    return
  }
  saving.value = true
  try {
    const body = new FormData()
    body.append('name', editName.value.trim())
    body.append('name_lc', editDescription.value.trim())
    body.append('category_id', editCategoryId.value)
    body.append('price_usd', String(Math.max(0, Math.round(editPrice.value))))
    body.append('price_khr', String(Math.max(0, Math.round(editPriceKhr.value))))
    body.append('is_active', String(editActive.value))
    if (editImage.value) body.append('image', editImage.value)

    await request(`/product/${selectedProduct.value.id}`, 'PUT', body)
    const stockMap = readStockMap()
    stockMap[selectedProduct.value.id] = Math.max(0, Math.round(editStock.value))
    writeStockMap(stockMap)
    await loadData(true)
    toast('Product updated')
  } catch (err: any) {
    toast(err?.data?.detail || 'Failed to update product')
  } finally {
    saving.value = false
  }
}

async function removeProduct() {
  if (!selectedProduct.value) return
  const ok = confirm(`Delete "${selectedProduct.value.name}"?`)
  if (!ok) return
  deleting.value = true
  try {
    await request(`/product/${selectedProduct.value.id}`, 'DELETE')
    await loadData(true)
    toast('Product deleted')
  } catch (err: any) {
    toast(err?.data?.detail || 'Failed to delete product')
  } finally {
    deleting.value = false
  }
}

async function quickToggleActive(p: UiProduct) {
  const body = new FormData()
  body.append('is_active', String(!p.isActive))
  try {
    await request(`/product/${p.id}`, 'PUT', body)
    await loadData(true)
  } catch (err: any) {
    toast(err?.data?.detail || 'Failed to update status')
  }
}

onMounted(() => {
  loadData()
})
</script>

<template>
  <div class="space-y-6">
    <div class="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-8 items-start">
      <section class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <h1 class="text-4xl font-bold text-slate-900 tracking-tight">Products</h1>
          <div class="flex items-center gap-3">
            <button class="rounded-xl bg-blue-50 text-primary-blue font-bold px-5 py-3 hover:bg-blue-100 transition-colors">
              Bulk Upload
            </button>
            <button class="rounded-xl bg-primary-blue text-white font-bold px-5 py-3 hover:bg-blue-600 transition-colors" @click="openCreateModal">
              <span class="inline-flex items-center gap-2">
                <Plus class="w-4 h-4" />
                Add Product
              </span>
            </button>
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div class="grid grid-cols-1 lg:grid-cols-[1fr_auto_auto_auto] gap-3">
            <div class="relative">
              <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                v-model="searchQuery"
                placeholder="Search by name, SKU or category..."
                class="w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 py-3 font-medium focus:outline-none focus:ring-4 focus:ring-blue-100"
              />
            </div>
            <select v-model="categoryFilter" class="rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700">
              <option value="all">All Categories</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
            <select v-model="activeFilter" class="rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700">
              <option value="all">Active Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select v-model="sortFilter" class="rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700">
              <option value="newest">Sort: Newest</option>
              <option value="name">Sort: Name</option>
              <option value="price_high">Sort: Price High</option>
              <option value="price_low">Sort: Price Low</option>
            </select>
          </div>
        </div>

        <div v-if="loadError" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 font-semibold">
          {{ loadError }}
        </div>
        <div v-if="loading" class="text-slate-500 font-semibold">Loading products...</div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <article
            v-for="p in filteredProducts"
            :key="p.id"
            class="rounded-3xl border bg-white overflow-hidden shadow-sm transition-all cursor-pointer"
            :class="selectedProductId === p.id ? 'border-primary-blue ring-2 ring-blue-100' : 'border-slate-200 hover:border-blue-200'"
            @click="selectedProductId = p.id"
          >
            <div class="relative p-4 pb-2">
              <div class="w-full h-44 rounded-2xl bg-slate-50 border border-slate-100 p-2">
                <img :src="p.imageUrl" alt="product image" class="w-full h-full object-contain rounded-xl" />
              </div>
              <span
                class="absolute top-6 right-6 px-3 py-1 rounded-full text-xs font-bold"
                :class="p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'"
              >
                {{ p.isActive ? 'ACTIVE' : 'OUT OF STOCK' }}
              </span>
            </div>

            <div class="px-5 pb-3">
              <p class="text-sm font-semibold text-primary-blue">{{ p.categoryName }}</p>
              <h3 class="text-[25px] font-bold text-slate-900 truncate mt-1">{{ p.name }}</h3>
              <div class="mt-2 flex items-center justify-between">
                <p class="text-[20px] font-bold text-blue-600">
                  ${{ p.priceUsd.toFixed(2) }} <span class="text-slate-400">|</span> ៛{{ p.priceKhr.toLocaleString() }}
                </p>
                <p class="text-sm font-semibold" :class="p.isActive && p.stock > 0 ? 'text-slate-500' : 'text-red-500'">
                  Stock: {{ p.isActive ? p.stock : 0 }}
                </p>
              </div>
            </div>

            <div class="px-5 py-4 border-t border-slate-100 flex items-center justify-between">
              <div class="flex items-center gap-3 text-slate-400">
                <Pencil class="w-4 h-4" />
                <Trash2 class="w-4 h-4" />
              </div>
              <button
                class="w-10 h-6 rounded-full transition-colors relative"
                :class="p.isActive ? 'bg-blue-500' : 'bg-slate-300'"
                @click.stop="quickToggleActive(p)"
              >
                <span
                  class="absolute left-0.5 top-0.5 w-5 h-5 rounded-full bg-white transition-transform"
                  :class="p.isActive ? 'translate-x-4' : 'translate-x-0.5'"
                />
              </button>
            </div>
          </article>
        </div>
      </section>

      <aside class="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div v-if="selectedProduct">
          <div class="p-4 pb-0">
            <div class="w-full h-52 rounded-2xl bg-slate-50 border border-slate-100 p-2">
              <img :src="selectedProduct.imageUrl" alt="selected image" class="w-full h-full object-contain rounded-xl" />
            </div>
          </div>
          <div class="p-6 space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-4xl font-bold text-slate-900">Edit Product Details</h2>
              <label class="cursor-pointer text-slate-400 hover:text-slate-700">
                <Upload class="w-5 h-5" />
                <input type="file" accept="image/*" class="hidden" @change="onPickEditImage" />
              </label>
            </div>

            <div>
              <label class="block text-xs tracking-[0.16em] text-slate-400 font-bold mb-2">PRODUCT NAME</label>
              <input v-model="editName" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium" />
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label class="block text-xs tracking-[0.16em] text-slate-400 font-bold mb-2">CATEGORY</label>
                <select v-model="editCategoryId" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium">
                  <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
                </select>
              </div>
              <div>
                <label class="block text-xs tracking-[0.16em] text-slate-400 font-bold mb-2">PRICE (USD)</label>
                <input v-model.number="editPrice" type="number" min="0" step="1" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium" />
              </div>
              <div>
                <label class="block text-xs tracking-[0.16em] text-slate-400 font-bold mb-2">PRICE (KHR)</label>
                <input v-model.number="editPriceKhr" type="number" min="0" step="100" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3 items-end">
              <div>
                <label class="block text-xs tracking-[0.16em] text-slate-400 font-bold mb-2">STOCK QUANTITY</label>
                <input v-model.number="editStock" type="number" min="0" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium" />
              </div>
              <label class="inline-flex items-center gap-2 mb-2">
                <input v-model="editActive" type="checkbox" class="accent-blue-600 w-5 h-5" />
                <span class="font-semibold text-slate-700">Active</span>
              </label>
            </div>

            <div>
              <label class="block text-xs tracking-[0.16em] text-slate-400 font-bold mb-2">DESCRIPTION</label>
              <textarea v-model="editDescription" rows="4" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium resize-none" />
            </div>

            <div class="grid grid-cols-2 gap-3 pt-2">
              <button
                class="rounded-xl bg-primary-blue text-white font-bold py-3 hover:bg-blue-600 disabled:opacity-60"
                :disabled="saving"
                @click="saveProduct"
              >
                {{ saving ? 'Saving...' : 'Save Changes' }}
              </button>
              <button class="rounded-xl bg-slate-100 text-slate-700 font-bold py-3 hover:bg-slate-200" @click="syncEditForm">
                Cancel
              </button>
            </div>

            <button
              class="w-full text-red-600 font-bold py-3 rounded-xl hover:bg-red-50 disabled:opacity-60"
              :disabled="deleting"
              @click="removeProduct"
            >
              {{ deleting ? 'Deleting...' : 'Delete This Product' }}
            </button>
          </div>
        </div>
        <div v-else class="p-6 text-slate-500 font-medium">No product selected.</div>
      </aside>
    </div>

    <Transition name="fade">
      <div
        v-if="feedback"
        class="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-xl shadow-2xl z-[99] font-semibold"
      >
        {{ feedback }}
      </div>
    </Transition>

    <Transition name="fade-scale">
      <div v-if="showCreateModal" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="showCreateModal = false" />
        <div class="relative z-10 w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
          <div class="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
            <h3 class="text-4xl font-bold text-slate-900">Add New Product</h3>
            <button class="text-slate-400 hover:text-slate-700" @click="showCreateModal = false">
              <X class="w-6 h-6" />
            </button>
          </div>

          <div class="p-8 space-y-5">
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">Product Image</label>
              <label class="block rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center cursor-pointer hover:border-blue-300">
                <Upload class="w-8 h-8 mx-auto text-orange-500 mb-3" />
                <p class="font-semibold text-slate-800">Click to upload or drag and drop</p>
                <p class="text-sm text-slate-500 mt-1">{{ createImageName || 'SVG, PNG, JPG or WEBP' }}</p>
                <input type="file" accept="image/*" class="hidden" @change="onPickCreateImage" />
              </label>
            </div>

            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-1">Product Name</label>
              <input v-model="createName" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3" placeholder="e.g. Truffle Mushroom Pasta" />
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-1">Category</label>
                <select v-model="createCategoryId" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <option value="" disabled>Select Category</option>
                  <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-1">Price (USD)</label>
                <input v-model.number="createPrice" type="number" min="0" step="1" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3" />
              </div>
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-1">Price (KHR)</label>
                <input v-model.number="createPriceKhr" type="number" min="0" step="100" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4 items-end">
              <div>
                <label class="block text-sm font-semibold text-slate-700 mb-1">Stock Quantity</label>
                <input v-model.number="createStock" type="number" min="0" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3" />
              </div>
              <label class="inline-flex items-center gap-2 mb-3">
                <input v-model="createActive" type="checkbox" class="accent-orange-500 w-5 h-5" />
                <span class="font-semibold text-slate-700">Active Status</span>
              </label>
            </div>

            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                v-model="createDescription"
                rows="3"
                class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 resize-none"
                placeholder="Describe the ingredients, taste, and allergens..."
              />
            </div>
          </div>

          <div class="px-8 py-5 border-t border-slate-100 flex justify-end gap-3">
            <button class="rounded-xl px-6 py-2.5 font-semibold text-slate-700 hover:bg-slate-50" @click="showCreateModal = false">
              Cancel
            </button>
            <button
              class="rounded-xl bg-orange-500 text-white font-bold px-7 py-2.5 hover:bg-orange-600 disabled:opacity-60"
              :disabled="creating"
              @click="createProduct"
            >
              {{ creating ? 'Creating...' : 'Create Product' }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: all .25s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translate(-50%, 16px); }
.fade-scale-enter-active, .fade-scale-leave-active { transition: all .2s ease; }
.fade-scale-enter-from, .fade-scale-leave-to { opacity: 0; transform: scale(.96); }
</style>
