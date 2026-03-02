<script setup lang="ts">
import {
  ClipboardList,
  HelpCircle,
  Settings,
  Share2,
  ShoppingCart,
  UtensilsCrossed,
  User,
} from 'lucide-vue-next'

type TelegramWebApp = {
  ready?: () => void
  initDataUnsafe?: {
    start_param?: string
    user?: {
      id?: number
      first_name?: string
      last_name?: string
      username?: string
      language_code?: string
      photo_url?: string
    }
  }
}

type ApiTelegramUser = {
  id: string
  telegram_user_id: string
  telegram_username: string
}

const config = useRuntimeConfig()
const API = (config.public.apiBase as string) || 'http://127.0.0.1:8000'

const tgUser = ref({
  id: 0,
  first_name: '',
  last_name: '',
  username: '',
  language_code: 'en',
  photo_url: null as string | null,
})

const loadingProfile = ref(false)
const profileError = ref('')

function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null
  return (window as any)?.Telegram?.WebApp || null
}

function parseTableFromStartParam(value: string) {
  const v = value.trim()
  if (!v) return ''
  if (v.includes('=')) {
    const params = new URLSearchParams(v)
    return params.get('table') || ''
  }
  return v
}

const route = useRoute()
const tableCode = computed(() => {
  const fromQuery = String(route.query.table || '').trim()
  if (fromQuery) return fromQuery
  const fromStart = parseTableFromStartParam(
    String(getTelegramWebApp()?.initDataUnsafe?.start_param || '')
  )
  return fromStart || 'TB007'
})

const fullName = computed(() => `${tgUser.value.first_name} ${tgUser.value.last_name}`.trim())

function applyUser(unsafeUser?: TelegramWebApp['initDataUnsafe'] extends infer T
  ? T extends { user?: infer U } ? U : never
  : never) {
  if (!unsafeUser) return false
  tgUser.value = {
    id: Number(unsafeUser.id || tgUser.value.id || 0),
    first_name: String(unsafeUser.first_name || tgUser.value.first_name || 'Guest'),
    last_name: String(unsafeUser.last_name || tgUser.value.last_name || ''),
    username: String(unsafeUser.username || tgUser.value.username || 'guest'),
    language_code: String(unsafeUser.language_code || tgUser.value.language_code || 'en'),
    photo_url: unsafeUser.photo_url || tgUser.value.photo_url,
  }
  return true
}

function readUserFromHashOrSearch() {
  if (typeof window === 'undefined') return null
  const parts = [window.location.search, window.location.hash.replace(/^#/, '?')]
  for (const part of parts) {
    const params = new URLSearchParams(part)
    const data = params.get('tgWebAppData')
    if (!data) continue
    const userRaw = new URLSearchParams(decodeURIComponent(data)).get('user')
    if (!userRaw) continue
    try {
      return JSON.parse(userRaw)
    } catch {
      continue
    }
  }
  return null
}

async function loadProfile() {
  loadingProfile.value = true
  profileError.value = ''

  try {
    const webApp = getTelegramWebApp()
    webApp?.ready?.()
    let unsafeUser = webApp?.initDataUnsafe?.user
    let hasUser = applyUser(unsafeUser as any)

    if (!hasUser) {
      const userFromUrl = readUserFromHashOrSearch()
      hasUser = applyUser(userFromUrl as any)
    }

    if (!hasUser) {
      for (let i = 0; i < 5; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 200))
        unsafeUser = getTelegramWebApp()?.initDataUnsafe?.user
        if (applyUser(unsafeUser as any)) {
          hasUser = true
          break
        }
      }
    }

    const token = localStorage.getItem('access_token')
    const headers = token ? { Authorization: `Bearer ${token}` } : null

    if (headers) {
      const users = await $fetch<ApiTelegramUser[]>(`${API}/telegram_user?skip=0&limit=500`, {
        headers,
      })

      const currentTgId = String(tgUser.value.id || '')
      const currentUsername = String(tgUser.value.username || '').replace('@', '')
      const matched = (users || []).find(
        (u) =>
          String(u.telegram_user_id) === currentTgId ||
          String(u.telegram_username || '').replace('@', '') === currentUsername
      )

      if (matched) {
        tgUser.value = {
          ...tgUser.value,
          id: Number(matched.telegram_user_id || tgUser.value.id || 0),
          username: String(matched.telegram_username || tgUser.value.username).replace('@', ''),
        }
      }
    }

    if (!tgUser.value.first_name) {
      tgUser.value.first_name = 'Guest'
    }
    if (!tgUser.value.username) {
      tgUser.value.username = 'guest'
    }
  } catch (e: any) {
    const code = e?.status || e?.statusCode
    if (code !== 401 && code !== 403) {
      profileError.value = e?.data?.detail || e?.message || 'Failed to load telegram user'
    }
    if (!tgUser.value.first_name) tgUser.value.first_name = 'Guest'
    if (!tgUser.value.username) tgUser.value.username = 'guest'
  } finally {
    loadingProfile.value = false
  }
}

onMounted(loadProfile)
</script>

<template>
  <div class="min-h-screen bg-slate-50 pb-28">
    <div class="sticky top-0 z-20 bg-slate-50/95 backdrop-blur border-b border-slate-200">
      <div class="max-w-md mx-auto h-16 px-4 flex items-center justify-between">
        <h1 class="text-4xl font-extrabold text-slate-900">Profile</h1>
        <button class="w-11 h-11 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center">
          <Settings :size="22" />
        </button>
      </div>
    </div>

    <div class="max-w-md mx-auto px-4 pt-5 space-y-5">
      <section class="rounded-3xl bg-white border border-slate-200 shadow-sm p-5">
        <div class="flex items-center gap-4">
          <div class="relative">
            <div class="w-24 h-24 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
              <img
                v-if="tgUser.photo_url"
                :src="tgUser.photo_url"
                alt="Avatar"
                class="w-full h-full object-cover"
              />
              <div v-else class="w-full h-full bg-gradient-to-b from-blue-100 to-blue-200 flex items-center justify-center text-4xl">
                👨🏻
              </div>
            </div>
            <span class="absolute right-0 bottom-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white" />
          </div>

          <div class="min-w-0">
            <h2 class="text-5xl font-extrabold text-slate-900 leading-none">{{ fullName }}</h2>
            <p class="mt-1 text-slate-400 text-2xl">@{{ tgUser.username }}</p>
            <div class="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 text-blue-600 text-xl font-semibold">
              <span>🍴</span>
              <span>Table: {{ tableCode }}</span>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h3 class="text-slate-400 text-xs tracking-[0.22em] font-bold uppercase mb-3">Account Info</h3>
        <div class="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div class="px-4 py-4 flex items-center justify-between border-b border-slate-100">
            <span class="text-slate-400 text-lg">Telegram ID</span>
            <span class="text-slate-900 text-lg font-bold">{{ tgUser.id }}</span>
          </div>
          <div class="px-4 py-4 flex items-center justify-between border-b border-slate-100">
            <span class="text-slate-400 text-lg">First Name</span>
            <span class="text-slate-900 text-lg font-bold">{{ tgUser.first_name }}</span>
          </div>
          <div class="px-4 py-4 flex items-center justify-between border-b border-slate-100">
            <span class="text-slate-400 text-lg">Last Name</span>
            <span class="text-slate-900 text-lg font-bold">{{ tgUser.last_name }}</span>
          </div>
          <div class="px-4 py-4 flex items-center justify-between border-b border-slate-100">
            <span class="text-slate-400 text-lg">Username</span>
            <span class="text-slate-900 text-lg font-bold">@{{ tgUser.username }}</span>
          </div>
          <div class="px-4 py-4 flex items-center justify-between border-b border-slate-100">
            <span class="text-slate-400 text-lg">Language</span>
            <span class="text-slate-900 text-lg font-bold">{{ tgUser.language_code }}</span>
          </div>
          <div class="px-4 py-4 flex items-center justify-between">
            <span class="text-slate-400 text-lg">Platform</span>
            <span class="text-slate-900 text-lg font-bold">Telegram WebApp</span>
          </div>
        </div>
      </section>

      <p v-if="loadingProfile" class="text-sm text-slate-400">Loading profile...</p>
      <p v-else-if="profileError" class="text-sm text-red-500">{{ profileError }}</p>

      <section class="space-y-3">
        <button class="w-full h-14 rounded-full bg-blue-600 text-white font-bold text-[28px] flex items-center justify-center gap-2 shadow-sm">
          <Share2 :size="20" />
          <span>Share Table Link</span>
        </button>
        <button class="w-full h-14 rounded-full bg-white border border-slate-200 text-slate-600 font-semibold text-[28px] flex items-center justify-center gap-2">
          <HelpCircle :size="20" />
          <span>Help / How to Order</span>
        </button>
        <button class="w-full h-12 text-red-500 font-medium text-2xl">
          Logout / Close
        </button>
      </section>
    </div>

    <div class="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200">
      <div class="max-w-md mx-auto px-8 py-3 flex items-center justify-between">
        <NuxtLink to="/app/menu" class="w-20 flex flex-col items-center gap-1 text-slate-400">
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
        <NuxtLink to="/app/profile" class="w-20 flex flex-col items-center gap-1 text-blue-600 font-bold">
          <User :size="22" />
          <span class="text-sm">Profile</span>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
