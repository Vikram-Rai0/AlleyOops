const DEADLOCK_CODES = new Set(["ER_LOCK_DEADLOCK", "ER_LOCK_WAIT_TIMEOUT"]);

/**
 * Retry an async fn up to `retries` times on MySQL deadlock/timeout.
 * Backs off linearly: delayMs, delayMs*2, delayMs*3…
 */
export async function withDeadlockRetry(fn, retries = 3, delayMs = 100) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (DEADLOCK_CODES.has(err.code) && attempt < retries) {
        await new Promise((r) => setTimeout(r, delayMs * attempt));
        continue;
      }
      throw err;
    }
  }
}