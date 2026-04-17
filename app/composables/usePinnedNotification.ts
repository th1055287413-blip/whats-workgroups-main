import type { GlobalSSERegister } from "~/composables/useGlobalSSE";
import type { SSEPayload } from "~/composables/useSSE";
import type { UnifiedChat } from "~/types/api";

export function usePinnedNotification(
  register: GlobalSSERegister,
  updateAccountIds: (ids: Set<number>) => void,
) {
  const api = useApi();
  const route = useRoute();
  const toast = useToast();
  const { t } = useI18n();

  // key: "accountId:jid" → chat data
  const pinnedMap = ref(new Map<string, UnifiedChat>());

  function chatKey(accountId: number, jid: string) {
    return `${accountId}:${jid}`;
  }

  async function fetchPinnedChats() {
    try {
      const res = await api.getPaginated<UnifiedChat>("/chats", {
        page: 1,
        page_size: 100,
        pinned: "true",
      });
      const map = new Map<string, UnifiedChat>();
      const accountIds = new Set<number>();
      for (const c of res.data.list ?? []) {
        map.set(chatKey(c.account_id, c.jid), c);
        if (c.phone_jid && c.phone_jid !== c.jid) {
          map.set(chatKey(c.account_id, c.phone_jid), c);
        }
        accountIds.add(c.account_id);
      }
      pinnedMap.value = map;
      updateAccountIds(accountIds);
    } catch {}
  }

  function playSound() {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    } catch {}
  }

  function truncate(text: string, max = 50) {
    return text.length > max ? `${text.slice(0, max)}...` : text;
  }

  function handleSSE(payload: SSEPayload) {
    if (payload.type !== "new_message" || !payload.data) return;
    const msg = payload.data;
    if (msg.is_from_me) return;

    const jid = msg.from_jid;
    const key = chatKey(payload.account_id, jid);
    const chat = pinnedMap.value.get(key);
    if (!chat) return;

    // 用戶正在查看該對話時不重複通知
    const activeChatId = route.params.chatId ? Number(route.params.chatId) : null;
    if (activeChatId === chat.id) return;

    playSound();

    const chatName = chat.name || jidToPhone(chat.jid);
    const preview = msg.content ? truncate(msg.content) : t("chat.newChat");

    toast.add({
      title: chatName,
      description: preview,
      color: "primary",
      duration: 4000,
      onClick: () => {
        navigateTo(`/chats/${chat.id}`);
      },
    });
  }

  onMounted(fetchPinnedChats);

  const refreshTimer = setInterval(fetchPinnedChats, 60_000);
  onBeforeUnmount(() => clearInterval(refreshTimer));

  register(handleSSE);

  provide("refreshPinnedSSE", fetchPinnedChats);

  return { pinnedMap, fetchPinnedChats };
}
