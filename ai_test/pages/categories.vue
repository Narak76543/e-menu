<script setup lang="ts">
import { Plus, Search, Pencil, Trash2, UtensilsCrossed, Martini, Leaf } from 'lucide-vue-next'
import { useApi } from '~/composables/useApi'

interface BackendCategory {
  id: string
  name: string
  name_lc: string
  is_active: boolean
  short_order: number
}

interface UiCategory {
  id: string
  name: string
  description: string
  isActive: boolean
  shortOrder: number
}

const { request } = useApi()

const categories = ref<UiCategory[]>([])
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)
const deleting = ref(false)
const creating = ref(false)

const searchQuery = ref('')
const selectedId = ref<string | null>(null)
const showCreateModal = ref(false)
const feedback = ref('')

const formName = ref('')
const formDescription = ref('')
const formShortOrder = ref(1)
const formActive = ref(true)

const newName = ref('')
const newDescription = ref('')
const newShortOrder = ref(1)
const newActive = ref(true)

const filteredCategories = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()
  const source = [...categories.value].sort((a, b) => a.shortOrder - b.shortOrder)
  if (!q) return source
  return source.filter((x) => x.name.toLowerCase().includes(q) || x.description.toLowerCase().includes(q))
})

const selectedCategory = computed(() => categories.value.find((c) => c.id === selectedId.value) || null)

const currentEditingText = computed(() => selectedCategory.value?.name || 'None')

const iconFor = (name: string) => {
  const n = name.toLowerCase()
  if (n.includes('dessert') || n.includes('sweet')) return UtensilsCrossed
  if (n.includes('drink') || n.includes('beverage')) return Martini
  if (n.includes('salad') || n.includes('veg')) return Leaf
  return UtensilsCrossed
}

function toast(message: string) {
  feedback.value = message
  setTimeout(() => (feedback.value = ''), 1800)
}

function safeId() {
  if (typeof window !== 'undefined' && typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID().replace(/-/g, '')
  }
  return `${Date.now()}${Math.random().toString(16).slice(2)}`
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function loadCategories(force = false) {
  loading.value = true
  loadError.value = ''
  try {
    const data = await request<BackendCategory[]>('/category?skip=0&limit=200', 'GET', undefined, {
      ttlMs: 60_000,
      force,
    })
    categories.value = data.map((x) => ({
      id: x.id,
      name: x.name,
      description: x.name_lc || '',
      isActive: Boolean(x.is_active),
      shortOrder: Number(x.short_order || 0),
    }))

    if (!selectedId.value || !categories.value.some((x) => x.id === selectedId.value)) {
      selectedId.value = categories.value[0]?.id || null
    }
    syncFormWithSelected()
  } catch (err: any) {
    loadError.value = err?.data?.detail || 'Failed to load categories.'
  } finally {
    loading.value = false
  }
}

function syncFormWithSelected() {
  const c = selectedCategory.value
  if (!c) return
  formName.value = c.name
  formDescription.value = c.description
  formShortOrder.value = c.shortOrder
  formActive.value = c.isActive
}

watch(selectedId, () => {
  syncFormWithSelected()
})

async function submitCreateCategory() {
  if (!newName.value.trim()) {
    toast('Category name is required')
    return
  }
  creating.value = true
  try {
    const body = new FormData()
    body.append('id', safeId())
    body.append('name', newName.value.trim())
    body.append('name_lc', (newDescription.value.trim() || slugify(newName.value)).slice(0, 120))
    body.append('short_order', String(newShortOrder.value || 1))
    body.append('is_active', String(newActive.value))

    await request('/category', 'POST', body)
    await loadCategories(true)
    const created = categories.value.find((x) => x.name === newName.value.trim())
    if (created) selectedId.value = created.id
    toast('Category created')
    showCreateModal.value = false
    newName.value = ''
    newDescription.value = ''
    newShortOrder.value = 1
    newActive.value = true
  } catch (err: any) {
    toast(err?.data?.detail || 'Failed to create category')
  } finally {
    creating.value = false
  }
}

async function saveChanges() {
  if (!selectedCategory.value) return
  if (!formName.value.trim()) {
    toast('Category name is required')
    return
  }
  saving.value = true
  try {
    const body = new FormData()
    body.append('name', formName.value.trim())
    body.append('name_lc', (formDescription.value.trim() || slugify(formName.value)).slice(0, 120))
    body.append('short_order', String(formShortOrder.value || 1))
    body.append('is_active', String(formActive.value))

    await request(`/category/${selectedCategory.value.id}`, 'PUT', body)
    await loadCategories(true)
    toast('Category updated')
  } catch (err: any) {
    toast(err?.data?.detail || 'Failed to update category')
  } finally {
    saving.value = false
  }
}

async function deleteSelected() {
  if (!selectedCategory.value) return
  const ok = confirm(`Delete category "${selectedCategory.value.name}"?`)
  if (!ok) return
  deleting.value = true
  try {
    await request(`/category/${selectedCategory.value.id}`, 'DELETE')
    await loadCategories(true)
    toast('Category deleted')
  } catch (err: any) {
    toast(err?.data?.detail || 'Failed to delete category')
  } finally {
    deleting.value = false
  }
}

onMounted(() => {
  loadCategories()
})
</script>

<template>
  <div class="space-y-6">
    <div class="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-8 items-start">
      <section class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <h1 class="text-4xl font-bold text-slate-900 tracking-tight">Categories</h1>
          <div class="flex items-center gap-3">
            <div class="relative w-[340px] max-w-full">
              <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                v-model="searchQuery"
                placeholder="Search categories..."
                class="w-full rounded-xl border border-slate-200 bg-white px-12 py-3 font-medium focus:outline-none focus:ring-4 focus:ring-blue-100"
              />
            </div>
            <button
              class="rounded-xl bg-primary-blue text-white px-6 py-3 font-bold hover:bg-blue-600 transition-colors"
              @click="showCreateModal = true"
            >
              <span class="inline-flex items-center gap-2">
                <Plus class="w-4 h-4" />
                Add Category
              </span>
            </button>
          </div>
        </div>

        <div v-if="loadError" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 font-semibold">
          {{ loadError }}
        </div>
        <div v-if="loading" class="text-slate-500 font-semibold">Loading categories...</div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <article
            v-for="cat in filteredCategories"
            :key="cat.id"
            class="relative rounded-3xl border bg-white p-6 shadow-sm transition-all cursor-pointer"
            :class="selectedId === cat.id ? 'border-primary-blue ring-2 ring-blue-100' : 'border-slate-200 hover:border-blue-200'"
            @click="selectedId = cat.id"
          >
            <div
              v-if="selectedId === cat.id"
              class="absolute -top-3 left-4 rounded-full bg-primary-blue text-white text-xs font-bold px-3 py-1"
            >
              SELECTED
            </div>

            <div class="w-11 h-11 rounded-xl bg-blue-50 text-primary-blue flex items-center justify-center mb-4">
              <component :is="iconFor(cat.name)" class="w-5 h-5" />
            </div>

            <div class="flex items-start justify-between gap-2">
              <h3 class="text-3xl font-bold text-slate-900 leading-tight">{{ cat.name }}</h3>
              <div v-if="selectedId === cat.id" class="flex gap-2 text-slate-400">
                <Pencil class="w-4 h-4" />
                <Trash2 class="w-4 h-4" />
              </div>
            </div>
            <p class="text-slate-500 mt-2 line-clamp-2">{{ cat.description || 'No description' }}</p>

            <span
              class="mt-4 inline-flex rounded-full px-3 py-1 text-xs font-bold tracking-wide"
              :class="cat.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'"
            >
              {{ cat.isActive ? 'ACTIVE' : 'INACTIVE' }}
            </span>
          </article>
        </div>
      </section>

      <aside class="rounded-3xl border border-slate-200 bg-white overflow-hidden">
        <div class="px-6 py-5 border-b border-slate-100">
          <h2 class="text-3xl font-bold text-slate-900">Category Details</h2>
          <p class="text-slate-500 mt-1">Editing: {{ currentEditingText }}</p>
        </div>

        <div v-if="selectedCategory" class="p-6 space-y-5">
          <div>
            <label class="block text-xs tracking-[0.18em] text-slate-400 font-bold mb-2">CATEGORY NAME</label>
            <input
              v-model="formName"
              class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium focus:outline-none focus:ring-4 focus:ring-blue-100"
            />
          </div>

          <div>
            <label class="block text-xs tracking-[0.18em] text-slate-400 font-bold mb-2">DESCRIPTION</label>
            <textarea
              v-model="formDescription"
              rows="4"
              class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium focus:outline-none focus:ring-4 focus:ring-blue-100 resize-none"
            />
          </div>

          <div class="grid grid-cols-[1fr_auto] gap-4 items-end">
            <div>
              <label class="block text-xs tracking-[0.18em] text-slate-400 font-bold mb-2">SORT ORDER</label>
              <input
                v-model.number="formShortOrder"
                type="number"
                min="1"
                class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium focus:outline-none focus:ring-4 focus:ring-blue-100"
              />
            </div>
            <label class="inline-flex items-center gap-2 mb-3">
              <input v-model="formActive" type="checkbox" class="accent-blue-600 w-5 h-5" />
              <span class="font-semibold text-slate-700">Active</span>
            </label>
          </div>

          <button
            class="w-full rounded-xl bg-primary-blue text-white font-bold py-3 hover:bg-blue-600 transition-colors disabled:opacity-60"
            :disabled="saving"
            @click="saveChanges"
          >
            {{ saving ? 'Saving...' : 'Save Changes' }}
          </button>

          <button
            class="w-full rounded-xl bg-red-50 text-red-600 font-bold py-3 hover:bg-red-100 transition-colors disabled:opacity-60"
            :disabled="deleting"
            @click="deleteSelected"
          >
            {{ deleting ? 'Deleting...' : 'Delete Category' }}
          </button>
        </div>

        <div v-else class="p-6 text-slate-500 font-medium">No category selected.</div>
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
        <div class="relative z-10 w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-2xl p-6 space-y-4">
          <h3 class="text-2xl font-bold text-slate-900">Add Category</h3>

          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Category Name</label>
            <input
              v-model="newName"
              class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-blue-100"
              placeholder="Main Course"
            />
          </div>
          <div>
            <label class="block text-sm font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              v-model="newDescription"
              rows="3"
              class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-blue-100 resize-none"
              placeholder="Primary dishes and entrees..."
            />
          </div>
          <div class="grid grid-cols-[1fr_auto] gap-3 items-end">
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-1">Sort Order</label>
              <input
                v-model.number="newShortOrder"
                type="number"
                min="1"
                class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-blue-100"
              />
            </div>
            <label class="inline-flex items-center gap-2 mb-3">
              <input v-model="newActive" type="checkbox" class="accent-blue-600 w-5 h-5" />
              <span class="font-semibold text-slate-700">Active</span>
            </label>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button
              class="rounded-xl border border-slate-200 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
              @click="showCreateModal = false"
            >
              Cancel
            </button>
            <button
              class="rounded-xl bg-primary-blue text-white px-5 py-2.5 font-bold hover:bg-blue-600 disabled:opacity-60"
              :disabled="creating"
              @click="submitCreateCategory"
            >
              {{ creating ? 'Creating...' : 'Create' }}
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
