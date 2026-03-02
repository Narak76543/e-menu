export default defineNuxtRouteMiddleware((to) => {
  if (to.path.startsWith('/app')) {
    setPageLayout('customer')
  }
})