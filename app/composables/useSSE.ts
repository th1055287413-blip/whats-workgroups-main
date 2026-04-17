export interface SSEPayload {
  type: string;
  account_id: number;
  data: any;
  timestamp: string;
}

export type SSEHandler = (payload: SSEPayload) => void;

/**
 * @param accountIds - 單一 ID、逗號分隔的多個 ID、或響應式值
 */
export function useSSE(accountIds: MaybeRef<string | number>, handler: SSEHandler) {
  const config = useRuntimeConfig();
  const token = useCookie("auth_token");

  let controller: AbortController | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  const connected = ref(false);

  async function connect() {
    close();
    if (!token.value) return;

    const ids = String(toValue(accountIds));
    if (!ids) return;

    const base = config.public.apiBase.replace(/\/$/, "");
    const url = `${base}/api/agent/sse?account_ids=${ids}`;

    controller = new AbortController();

    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token.value}` },
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`SSE response ${res.status}`);
      }

      connected.value = true;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          parseSSE(part);
        }
      }
    } catch (e: unknown) {
      if ((e as DOMException)?.name === "AbortError") return;
    } finally {
      connected.value = false;
      if (controller && !controller.signal.aborted) {
        reconnectTimer = setTimeout(connect, 5000);
      }
    }
  }

  function parseSSE(raw: string) {
    let data = "";

    for (const line of raw.split("\n")) {
      if (line.startsWith("data:")) {
        data += line.slice(5).trim();
      }
    }

    if (!data) return;

    try {
      const payload: SSEPayload = JSON.parse(data);
      if (payload.type === "heartbeat") return;
      handler(payload);
    } catch {
      // malformed JSON, skip
    }
  }

  function close() {
    clearTimeout(reconnectTimer);
    if (controller) {
      controller.abort();
      controller = null;
    }
    connected.value = false;
  }

  onMounted(connect);
  onBeforeUnmount(close);

  return { connected, connect, close };
}
