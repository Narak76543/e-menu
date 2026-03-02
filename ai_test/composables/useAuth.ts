const ACCESS_TOKEN_KEY = "access_token"

export function useAuth() {
  const token = useState<string | null>("auth_token", () => null)

  const syncFromStorage = () => {
    if (typeof window === "undefined") return
    token.value = localStorage.getItem(ACCESS_TOKEN_KEY)
  }

  const setToken = (value: string) => {
    token.value = value
    if (typeof window !== "undefined") {
      localStorage.setItem(ACCESS_TOKEN_KEY, value)
    }
  }

  const clearToken = () => {
    token.value = null
    if (typeof window !== "undefined") {
      localStorage.removeItem(ACCESS_TOKEN_KEY)
    }
  }

  const isAuthenticated = computed(() => Boolean(token.value))

  return {
    token,
    isAuthenticated,
    syncFromStorage,
    setToken,
    clearToken,
  }
}
