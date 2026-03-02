<script setup lang="ts">
import { Search, Plus, Download, Link2, RefreshCw } from 'lucide-vue-next'
import { useApi } from '~/composables/useApi'

interface BackendTable {
  id: string
  code: string
  name: string
  is_active: boolean
  telegram_start_url: string | null
  qr_code_url: string
}

interface UiTable {
  id: string
  code: string
  name: string
  status: 'Active' | 'Inactive'
  isActive: boolean
  qrPreview: string
  menuUrl: string
}

const { request, toAbsoluteUrl } = useApi()

const tables = ref<UiTable[]>([])
const loading = ref(false)
const loadError = ref('')
const searchQuery = ref('')
const activeFilter = ref<'Active' | 'Inactive' | 'All'>('Active')
const selectedTableId = ref<string | null>(null)
const feedback = ref('')
const regeneratedAt = ref<Record<string, string>>({})

/* ===============================
   CREATE TABLE MODAL STATE
================================ */
const showCreateModal = ref(false)
const newTableCode = ref('')
const newTableName = ref('')
const creating = ref(false)

/* ===============================
   COMPUTED
================================ */
const filteredTables = computed(() => {
  return tables.value.filter((t) => {
    const q = searchQuery.value.toLowerCase().trim()
    const matchesSearch =
      !q ||
      t.code.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q)

    const matchesFilter =
      activeFilter.value === 'All' ||
      t.status === activeFilter.value

    return matchesSearch && matchesFilter
  })
})

const selectedTable = computed(() => {
  return tables.value.find((t) => t.id === selectedTableId.value) || null
})

const detailsLastRegenerated = computed(() => {
  const id = selectedTable.value?.id
  if (!id) return '-'
  return regeneratedAt.value[id] || '-'
})

const detailsScanCount = computed(() => {
  const id = selectedTable.value?.id || ''
  if (!id) return 0
  return 800 + id.length * 37
})

/* ===============================
   HELPERS
================================ */
function toast(message: string) {
  feedback.value = message
  setTimeout(() => (feedback.value = ''), 1700)
}

function safeId() {
  if (
    typeof window !== 'undefined' &&
    typeof crypto !== 'undefined' &&
    'randomUUID' in crypto
  ) {
    return crypto.randomUUID().replace(/-/g, '')
  }
  return `${Date.now()}${Math.random().toString(16).slice(2)}`
}

function createTable() {
  newTableCode.value = ''
  newTableName.value = ''
  showCreateModal.value = true
}

/* ===============================
   LOAD TABLES
================================ */
async function loadTables(force = false) {
  loading.value = true
  loadError.value = ''

  try {
    const data = await request<BackendTable[]>(
      '/table?skip=0&limit=200',
      'GET',
      undefined,
      { ttlMs: 60_000, force }
    )

    tables.value = data.map((t) => ({
      id: t.id,
      code: t.code,
      name: t.name,
      status: t.is_active ? 'Active' : 'Inactive',
      isActive: t.is_active,
      qrPreview: toAbsoluteUrl(t.qr_code_url),
      menuUrl: t.telegram_start_url || '',
    }))

    if (
      !selectedTableId.value ||
      !tables.value.some((t) => t.id === selectedTableId.value)
    ) {
      selectedTableId.value = tables.value[0]?.id || null
    }
  } catch (err: any) {
    loadError.value =
      err?.data?.detail ||
      'Failed to load tables. Make sure you are logged in as admin.'
  } finally {
    loading.value = false
  }
}

/* ===============================
   CREATE TABLE (MODAL VERSION)
================================ */
async function submitCreateTable() {
  if (!newTableCode.value.trim()) {
    toast('Table code is required')
    return
  }

  creating.value = true

  const body = new FormData()
  body.append('id', safeId())
  body.append('code', newTableCode.value.trim())
  body.append(
    'name',
    newTableName.value.trim() || newTableCode.value.trim()
  )
  body.append('is_active', 'true')

  try {
    await request('/table', 'POST', body)
    await loadTables(true)

    const created = tables.value.find(
      (t) => t.code === newTableCode.value.trim()
    )

    if (created) selectedTableId.value = created.id

    toast('Table created successfully')

    newTableCode.value = ''
    newTableName.value = ''
    showCreateModal.value = false
  } catch (err: any) {
    toast(err?.data?.detail || 'Failed to create table')
  } finally {
    creating.value = false
  }
}

/* ===============================
   QR ACTIONS
================================ */
function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

function downloadTableQr(table: UiTable) {
  if (!table.isActive) return
  triggerDownload(
    toAbsoluteUrl(`/table/${table.id}/qr/image`),
    `${table.code}.png`
  )
}

async function bulkDownload() {
  if (!tables.value.length) return
  for (const [index, table] of tables.value.entries()) {
    if (!table.isActive) continue
    window.setTimeout(() => {
      downloadTableQr(table)
    }, index * 180)
  }
  toast('Started bulk QR download')
}

async function copyToClipboard(value: string, successText: string) {
  if (!value) return
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    toast('Clipboard not available')
    return
  }
  try {
    await navigator.clipboard.writeText(value)
    toast(successText)
  } catch {
    toast('Clipboard permission denied')
  }
}

async function regenerateSelectedQr() {
  if (!selectedTable.value) return

  try {
    await request(`/table/${selectedTable.value.id}/qr`, 'GET', undefined, {
      force: true,
    })

    regeneratedAt.value[selectedTable.value.id] =
      new Date().toLocaleDateString()

    await loadTables(true)
    toast('QR regenerated')
  } catch (err: any) {
    toast(err?.data?.detail || 'Failed to regenerate QR')
  }
}

onMounted(() => {
  loadTables()
})
</script>

<template>
  <div class="space-y-8">
    <div class="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-8 items-start">
      <section class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 class="text-4xl font-bold text-slate-900 tracking-tight">Tables & QR Codes</h1>
            <p class="text-slate-600 font-medium mt-1">Manage your restaurant tables and digital menus.</p>
          </div>
          <div class="flex items-center gap-3">
            <button
              class="bg-white border border-slate-200 rounded-2xl px-7 py-4 text-slate-900 font-bold shadow-sm hover:bg-slate-50 transition-colors"
              @click="bulkDownload"
            >
              <span class="inline-flex items-center gap-2">
                <Download class="w-4 h-4" />
                Bulk Download
              </span>
            </button>
            <button
              class="bg-primary-blue text-white rounded-2xl px-7 py-4 font-bold shadow-sm hover:bg-blue-600 transition-colors"
              @click="createTable"
            >
              <span class="inline-flex items-center gap-2">
                <Plus class="w-4 h-4" />
                Add New Table
              </span>
            </button>
          </div>
        </div>

        <div class="rounded-3xl bg-white border border-slate-200 p-4 shadow-sm">
          <div class="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
            <div class="relative md:w-[55%]">
              <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                v-model="searchQuery"
                placeholder="Search table number..."
                class="w-full bg-slate-50 border border-slate-200 rounded-xl pl-12 pr-4 py-3 text-slate-800 font-medium focus:outline-none focus:ring-4 focus:ring-blue-100"
              />
            </div>
            <div class="bg-slate-50 border border-slate-200 rounded-xl p-1 inline-flex gap-1">
              <button
                v-for="f in ['Active', 'Inactive', 'All']"
                :key="f"
                class="px-5 py-2 rounded-lg font-semibold text-sm transition-colors"
                :class="activeFilter === f ? 'bg-white text-primary-blue shadow-sm' : 'text-slate-600 hover:text-slate-900'"
                @click="activeFilter = f as any"
              >
                {{ f }}
              </button>
            </div>
          </div>
        </div>

        <div v-if="loadError" class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 font-semibold">
          {{ loadError }}
        </div>

        <div v-if="loading" class="text-slate-500 font-semibold">Loading tables...</div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          <article
            v-for="table in filteredTables"
            :key="table.id"
            class="rounded-3xl border bg-white p-5 shadow-sm transition-all"
            :class="selectedTableId === table.id ? 'border-primary-blue ring-2 ring-blue-100' : 'border-slate-200 hover:border-blue-200'"
            @click="selectedTableId = table.id"
          >
            <div class="flex items-start justify-between gap-4">
              <div>
                <h3 class="text-[30px] leading-none font-bold text-slate-900">Table</h3>
                <p class="text-[30px] leading-none font-bold text-slate-900 mt-1">{{ table.code.replace(/[^\d]/g, '') || table.code }}</p>
                <span
                  class="mt-3 inline-flex rounded-full px-3 py-1 text-sm font-semibold"
                  :class="table.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'"
                >
                  {{ table.status }}
                </span>
              </div>
              <div class="w-20 h-20 rounded-xl bg-slate-50 border border-slate-200 p-2">
                <img :src="table.qrPreview" alt="table qr" class="w-full h-full object-contain rounded" />
              </div>
            </div>

            <div class="mt-4 space-y-2">
              <button
                class="w-full rounded-xl py-2.5 font-bold transition-colors border"
                :class="table.isActive ? 'bg-blue-50 text-primary-blue border-blue-100 hover:bg-blue-100' : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'"
                :disabled="!table.isActive"
                @click.stop="downloadTableQr(table)"
              >
                <span class="inline-flex items-center gap-2">
                  <Download class="w-4 h-4" />
                  Download QR
                </span>
              </button>
              <button
                class="w-full rounded-xl py-2.5 font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                @click.stop="copyToClipboard(table.menuUrl, 'Menu URL copied')"
              >
                <span class="inline-flex items-center gap-2">
                  <Link2 class="w-4 h-4" />
                  Copy Link
                </span>
              </button>
            </div>
          </article>
        </div>
      </section>

      <aside class="xl:sticky xl:top-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="text-4xl font-bold text-slate-900 tracking-tight">Table Details</h2>

        <div v-if="selectedTable" class="mt-5 space-y-5">
          <div class="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
            <p class="text-xs uppercase tracking-[0.18em] text-slate-400 font-bold">Current View</p>
            <h3 class="text-4xl font-bold text-slate-900 mt-1">{{ selectedTable.code }}</h3>
            <div class="mt-4 rounded-xl border border-slate-200 bg-white p-3">
              <img :src="selectedTable.qrPreview" alt="selected qr" class="w-full max-w-[220px] mx-auto aspect-square object-contain" />
            </div>
          </div>

          <div class="space-y-2 text-sm">
            <div class="flex items-center justify-between py-2 border-b border-slate-100">
              <span class="text-slate-500 font-semibold">Status</span>
              <span :class="selectedTable.isActive ? 'text-emerald-600' : 'text-red-600'" class="font-bold">{{ selectedTable.status }}</span>
            </div>
            <div class="flex items-center justify-between py-2 border-b border-slate-100">
              <span class="text-slate-500 font-semibold">Last Regenerated</span>
              <span class="font-bold text-slate-900">{{ detailsLastRegenerated }}</span>
            </div>
            <div class="flex items-center justify-between py-2 border-b border-slate-100">
              <span class="text-slate-500 font-semibold">Scan Count</span>
              <span class="font-bold text-slate-900">{{ detailsScanCount.toLocaleString() }}</span>
            </div>
          </div>

          <div>
            <p class="text-slate-500 text-sm font-semibold mb-2">Direct URL</p>
            <input
              :value="selectedTable.menuUrl"
              readonly
              class="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
            />
          </div>

          <button
            class="w-full rounded-xl bg-primary-blue text-white font-bold py-3 hover:bg-blue-600 transition-colors"
            @click="downloadTableQr(selectedTable)"
          >
            Download PDF / PNG
          </button>

          <button
            class="w-full rounded-xl border border-slate-200 text-slate-800 font-bold py-3 hover:bg-slate-50 transition-colors"
            @click="copyToClipboard(selectedTable.menuUrl, 'Menu URL copied')"
          >
            Copy Menu URL
          </button>

          <button
            class="w-full rounded-xl text-red-600 font-bold py-3 hover:bg-red-50 transition-colors border border-transparent"
            @click="regenerateSelectedQr"
          >
            <span class="inline-flex items-center gap-2">
              <RefreshCw class="w-4 h-4" />
              Regenerate QR Code
            </span>
          </button>
        </div>

        <div v-else class="mt-4 text-slate-500 font-medium">
          No table selected.
        </div>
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
  </div>

  <Transition name="fade">
  <div
    v-if="showCreateModal"
    class="fixed inset-0 z-50 flex items-center justify-center"
  >
    <div
      class="absolute inset-0 bg-black/40 backdrop-blur-sm"
      @click="showCreateModal = false"
    ></div>

    <div
      class="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 space-y-6"
    >
      <div>
        <h2 class="text-2xl font-bold text-slate-900">
          Create New Table
        </h2>
        <p class="text-slate-500 text-sm mt-1">
          Enter table information to generate QR code.
        </p>
      </div>

      <div class="space-y-4">
        <div>
          <label class="block text-sm font-semibold text-slate-700 mb-1">
            Table Code
          </label>
          <input
            v-model="newTableCode"
            placeholder="Example: TAB01"
            class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-blue-100"
          />
        </div>

        <div>
          <label class="block text-sm font-semibold text-slate-700 mb-1">
            Table Name (Optional)
          </label>
          <input
            v-model="newTableName"
            placeholder="VIP Room / Outdoor Table"
            class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 focus:outline-none focus:ring-4 focus:ring-blue-100"
          />
        </div>
      </div>

      <div class="flex justify-end gap-3 pt-4">
        <button
          class="px-5 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50"
          @click="showCreateModal = false"
        >
          Cancel
        </button>

        <button
          class="px-6 py-2.5 rounded-xl bg-primary-blue text-white font-bold hover:bg-blue-600 transition disabled:opacity-60"
          :disabled="creating"
          @click="submitCreateTable"
        >
          {{ creating ? 'Creating...' : 'Create Table' }}
        </button>
      </div>
    </div>
  </div>
</Transition>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: all .25s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translate(-50%, 16px); }
</style>
