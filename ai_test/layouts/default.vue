<script setup lang="ts">
import { 
  Home, 
  QrCode, 
  LayoutGrid, 
  ShoppingBag, 
  Bell, 
  Users, 
  CreditCard,
  BarChart3,
  Settings,
  LogOut,
} from 'lucide-vue-next'

const navItems = [
  { name: 'Dashboard', icon: Home, path: '/' },
  { name: 'Tables (QR)', icon: QrCode, path: '/tables' },
  { name: 'Categories', icon: LayoutGrid, path: '/categories' },
  { name: 'Products', icon: ShoppingBag, path: '/products' },
  { name: 'Orders (Live)', icon: Bell, path: '/orders', badge: 5 },
  { name: 'Telegram Users', icon: Users, path: '/users' },
  { name: 'Payments', icon: CreditCard, path: '/payments' },
  { name: 'Reports', icon: BarChart3, path: '/reports' },
]

const route = useRoute()
const { clearToken } = useAuth()

const isLoginPage = computed(() => route.path === '/login')

const logout = async () => {
  clearToken()
  await navigateTo('/login')
}
</script>

<template>
  <div v-if="isLoginPage" class="min-h-screen bg-[#F8FAFC]">
    <slot />
  </div>

  <div v-else class="flex min-h-screen bg-[#F8FAFC]">
    <!-- Sidebar -->
    <aside class="fixed inset-y-0 left-0 w-64 bg-white border-r border-slate-200 flex flex-col z-50">
      <!-- Logo -->
      <div class="p-8 flex items-center gap-4">
        <div class="w-12 h-12 bg-primary-blue rounded-lg flex items-center justify-center text-white font-bold shadow-md">
           <span class="text-xl">EM</span>
        </div>
        <div class="flex flex-col">
           <span class="font-bold text-lg tracking-tight text-slate-900 leading-tight">E-Menu</span>
           <span class="font-medium text-sm text-primary-blue leading-tight">Administration</span>
        </div>
      </div>

      <!-- Nav Links -->
      <nav class="flex-1 px-4 mt-6 space-y-1 overflow-y-auto scrollbar-hide">
        <NuxtLink
          v-for="item in navItems"
          :key="item.name"
          :to="item.path"
          :prefetch="false"
          class="flex items-center gap-4 px-4 py-3 rounded-lg transition-all duration-200 group relative"
          :class="[
            route.path === item.path 
              ? 'bg-slate-50 text-primary-blue' 
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          ]"
        >
          <component 
            :is="item.icon" 
            class="w-6 h-6 transition-transform group-hover:scale-105" 
            :stroke-width="1.5"
            :class="route.path === item.path ? 'text-primary-blue' : 'text-slate-400 group-hover:text-slate-600'" 
          />
          <span class="font-semibold text-sm tracking-wide">{{ item.name }}</span>
          
          <span 
            v-if="item.badge" 
            class="ml-auto bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full"
          >
            {{ item.badge }}
          </span>
        </NuxtLink>
      </nav>

      <!-- Bottom Profile -->
      <div class="p-6 border-t border-slate-100">
         <NuxtLink 
            to="/settings"
            :prefetch="false"
            class="flex items-center gap-4 px-4 py-3 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all group mb-6"
            :class="route.path === '/settings' ? 'bg-slate-50 text-primary-blue' : ''"
         >
           <Settings class="w-6 h-6 transition-transform group-hover:rotate-45" :stroke-width="1.5" />
           <span class="font-semibold text-sm tracking-wide">Settings</span>
         </NuxtLink>

         <div class="bg-slate-50 rounded-xl p-4 flex items-center gap-3">
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=John" alt="Avatar" class="w-10 h-10 rounded-lg bg-orange-100 border border-slate-200" />
            <div class="min-w-0">
               <p class="text-sm font-bold text-slate-900 truncate">John Doe</p>
               <p class="text-xs text-slate-500 truncate">Manager</p>
            </div>
         </div>
         <button
            class="mt-4 w-full flex items-center justify-center gap-2 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-lg py-3 hover:bg-slate-50 transition-colors"
            @click="logout"
         >
            <LogOut class="w-4 h-4" :stroke-width="1.5" />
            Logout
         </button>
      </div>
    </aside>

    <!-- Main Content Area -->
    <main class="flex-1 ml-64 min-h-screen relative">
      <div class="p-12 h-full">
        <slot />
      </div>
    </main>
  </div>
</template>

<style scoped>
.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
