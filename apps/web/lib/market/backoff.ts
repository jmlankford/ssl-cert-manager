const DELAYS = [500, 1000, 2000]

export async function withBackoff<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastError = err
      if (attempt < maxRetries) {
        await new Promise((res) => setTimeout(res, DELAYS[attempt] ?? 2000))
      }
    }
  }
  throw lastError
}
