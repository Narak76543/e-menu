type ApiMethod = "GET" | "POST" | "PUT" | "DELETE"
type CacheEntry<T> = { data: T; expiresAt: number }

const apiCache = new Map<string, CacheEntry<unknown>>()

function getAccessToken(): string | null {
  const { token, syncFromStorage } = useAuth()
  if (!token.value) syncFromStorage()
  return token.value
}

export function useApi() {
  const config = useRuntimeConfig()
  const apiBase = config.public.apiBase as string
  const { clearToken } = useAuth()

  const request = async <T>(
    path: string,
    method: ApiMethod = "GET",
    body?: any,
    options?: { ttlMs?: number; force?: boolean },
  ) => {
    const cacheKey = `${method}:${path}`
    const ttlMs = options?.ttlMs ?? 30_000
    const force = options?.force ?? false

    if (method === "GET" && !force) {
      const cached = apiCache.get(cacheKey) as CacheEntry<T> | undefined
      if (cached && cached.expiresAt > Date.now()) {
        return cached.data
      }
    }

    const headers: Record<string, string> = {}
    const token = getAccessToken()
    if (token) headers.Authorization = `Bearer ${token}`

    let data: T
    try {
      data = await $fetch<T>(`${apiBase}${path}`, {
        method,
        headers,
        body,
      })
    } catch (err: any) {
      if (err?.status === 401 || err?.response?.status === 401) {
        clearToken()
        if (typeof window !== "undefined") {
          await navigateTo("/login")
        }
      }
      throw err
    }

    if (method === "GET") {
      apiCache.set(cacheKey, { data, expiresAt: Date.now() + ttlMs })
    } else {
      // Any write invalidates related GET cache entries.
      for (const key of Array.from(apiCache.keys())) {
        if (key.startsWith("GET:")) {
          apiCache.delete(key)
        }
      }
    }

    return data
  }

  const toAbsoluteUrl = (path?: string | null) => {
    if (!path) return ""
    if (path.startsWith("http://") || path.startsWith("https://")) return path
    return `${apiBase}${path}`
  }

  return {
    apiBase,
    request,
    toAbsoluteUrl,
  }
}
