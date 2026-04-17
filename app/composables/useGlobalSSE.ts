import type { SSEPayload } from "~/composables/useSSE";

export type GlobalSSERegister = (cb: (payload: SSEPayload) => void) => void;

export const GLOBAL_SSE_KEY = "onGlobalSSE" as const;

export function useGlobalSSE() {
  const callbacks = new Set<(payload: SSEPayload) => void>();

  const register: GlobalSSERegister = (cb) => {
    callbacks.add(cb);
    onBeforeUnmount(() => callbacks.delete(cb));
  };

  provide(GLOBAL_SSE_KEY, register);

  // 釘選帳號 IDs，由 usePinnedNotification 更新
  const pinnedAccountIds = ref("");

  const { connect, close } = useSSE(pinnedAccountIds, (payload) => {
    for (const cb of callbacks) cb(payload);
  });

  function updateAccountIds(ids: Set<number>) {
    const next = [...ids].sort((a, b) => a - b).join(",");
    if (next === pinnedAccountIds.value) return;
    pinnedAccountIds.value = next;
    if (next) {
      close();
      connect();
    } else {
      close();
    }
  }

  return { register, updateAccountIds };
}

export function useGlobalSSEListener(handler: (payload: SSEPayload) => void) {
  const register = inject<GlobalSSERegister>(GLOBAL_SSE_KEY);
  register?.(handler);
}
