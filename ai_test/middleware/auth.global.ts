export default defineNuxtRouteMiddleware((to) => {
  // ✅ Public routes (no login)
  if (to.path === '/login') return
  if (to.path.startsWith('/app')) return        // customer mini app
  if (to.path === '/') return                   // optional: if you want home public

  // SSR guard
  if (typeof window === 'undefined') return

  // 🔒 Admin routes require token
  const token = localStorage.getItem('access_token')
  if (!token) {
    return navigateTo('/login')
  }
})