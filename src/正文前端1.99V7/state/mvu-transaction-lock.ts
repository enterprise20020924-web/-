import { captureHostChatGuard } from './host-context';

/**
 * Shared host-window serial lock for MVU latest-message read-modify-write transactions.
 * Keeps maintenance script, opening iframe, docked phone, battle, and money runtime
 * serialized on a single promise chain so concurrent replaceMvuData calls never clobber each other.
 */
const SHARED_MVU_TX_KEY = '__amamiSharedLatestMvuTxTailV1';
let fallbackTail: Promise<void> = Promise.resolve();

function resolveSharedLockHost(): Record<string, any> | null {
  if (typeof window === 'undefined') {
    return null;
  }
  for (const key of ['top', 'parent'] as const) {
    try {
      const host = window[key] as Record<string, any> | null;
      if (host?.SillyTavern) return host;
    } catch {
      // 跨域外框不可读时继续查找同源宿主。
    }
  }
  return window as unknown as Record<string, any>;
}

export async function runSharedLatestMvuTransaction<T>(
  operationName: string,
  operation: () => T | Promise<T>,
): Promise<T> {
  const host = resolveSharedLockHost();
  const assertCurrentChat = captureHostChatGuard();
  const previousTransaction: Promise<void> =
    host && host[SHARED_MVU_TX_KEY] && typeof host[SHARED_MVU_TX_KEY].then === 'function'
      ? host[SHARED_MVU_TX_KEY]
      : fallbackTail;

  const transaction = previousTransaction
    .catch(() => undefined)
    .then(async () => {
      assertCurrentChat();
      const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      try {
        return await operation();
      } finally {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const elapsed = Math.round(now - startedAt);
        if (elapsed >= 250) {
          console.info(`[性斗学园] MVU事务完成：${operationName}（${elapsed}ms）`);
        }
      }
    });

  const nextTail = transaction.then(
    () => undefined,
    () => undefined,
  );
  if (host) {
    host[SHARED_MVU_TX_KEY] = nextTail;
  } else {
    fallbackTail = nextTail;
  }

  return transaction;
}
