<script setup lang="ts">
definePageMeta({
  layout: false,
})

const runtimeConfig = useRuntimeConfig()
const { setToken, syncFromStorage } = useAuth()

const username = ref("admin")
const password = ref("admin123")
const loading = ref(false)
const errorMessage = ref("")
const seeded = ref(false)

onMounted(() => {
  syncFromStorage()
  const token = localStorage.getItem("access_token")
  if (token) {
    navigateTo("/")
  }
})

async function login() {
  loading.value = true
  errorMessage.value = ""

  try {
    const response = await $fetch<{ access_token: string }>(`${runtimeConfig.public.apiBase}/auth/login`, {
      method: "POST",
      body: {
        username: username.value.trim(),
        password: password.value,
      },
    })

    setToken(response.access_token)
    await navigateTo("/")
  } catch (err: any) {
    errorMessage.value = err?.data?.detail || "Login failed"
  } finally {
    loading.value = false
  }
}

async function seedAdmin() {
  loading.value = true
  errorMessage.value = ""
  try {
    await $fetch(`${runtimeConfig.public.apiBase}/auth/seed-admin?force_reset=true`, {
      method: "POST",
    })
    seeded.value = true
  } catch (err: any) {
    errorMessage.value = err?.data?.detail || "Failed to seed admin"
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="relative min-h-screen flex items-center justify-center px-6 overflow-hidden">
    <img
      src="https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=2200&q=80"
      alt="Food background"
      class="absolute inset-0 w-full h-full object-cover"
    />
    <div class="absolute inset-0 bg-black/50"></div>

    <div class="relative z-10 w-full max-w-md rounded-3xl border border-white/30 bg-white/15 backdrop-blur-xl shadow-2xl p-8">
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-white tracking-tight">Admin Login</h1>
        <p class="text-slate-100/90 mt-2 font-medium">Sign in to access the E-Menu dashboard.</p>
      </div>

      <form class="space-y-5" @submit.prevent="login">
        <div>
          <label class="block text-sm font-semibold text-slate-100 mb-2">Username</label>
          <input
            v-model="username"
            type="text"
            required
            class="w-full rounded-xl border border-white/35 bg-white/20 px-4 py-3 font-medium text-white placeholder:text-slate-200/80 focus:outline-none focus:ring-4 focus:ring-white/25 focus:border-white/60"
          />
        </div>

        <div>
          <label class="block text-sm font-semibold text-slate-100 mb-2">Password</label>
          <input
            v-model="password"
            type="password"
            required
            class="w-full rounded-xl border border-white/35 bg-white/20 px-4 py-3 font-medium text-white placeholder:text-slate-200/80 focus:outline-none focus:ring-4 focus:ring-white/25 focus:border-white/60"
          />
        </div>

        <div v-if="errorMessage" class="rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm font-semibold">
          {{ errorMessage }}
        </div>

        <div v-if="seeded" class="rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 text-sm font-semibold">
          Default admin ensured. You can login with `admin / admin123`.
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full bg-primary-blue/95 text-white rounded-xl py-3 font-bold hover:bg-primary-blue transition-all disabled:opacity-60"
        >
          {{ loading ? 'Signing in...' : 'Login' }}
        </button>
      </form>

      <button
        class="w-full mt-4 text-sm text-slate-100 font-semibold hover:text-white underline underline-offset-2"
        :disabled="loading"
        @click="seedAdmin"
      >
        Seed default admin (dev)
      </button>
    </div>
  </div>
</template>
