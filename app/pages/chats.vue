<script setup lang="ts">
import type { SSEPayload } from "~/composables/useSSE";
import type { Chat, UnifiedChat } from "~/types/api";

const { t } = useI18n();
const route = useRoute();
const api = useApi();
const toast = useToast();
const { isReadOnly } = storeToRefs(useAuthStore());
const refreshPinnedSSE = inject<() => Promise<void>>("refreshPinnedSSE");

const loading = ref(true);
const chats = ref<UnifiedChat[]>([]);

const activeChatId = computed(() => {
  const chatId = route.params.chatId as string | undefined;
  return chatId ? Number(chatId) : null;
});

const hasActiveChat = computed(() => !!activeChatId.value);
const activeChat = computed(() => chats.value.find((c) => c.id === activeChatId.value));

async function fetchPinnedChats() {
  loading.value = true;
  try {
    const res = await api.getPaginated<UnifiedChat>("/chats", {
      page: 1,
      page_size: 100,
      pinned: "true",
    });
    chats.value = res.data.list ?? [];
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loading.value = false;
  }
}

async function unpin(chat: Chat) {
  if (isReadOnly.value) return;
  try {
    await api.del(`/chats/${chat.id}/pin`);
    chats.value = chats.value.filter((c) => c.id !== chat.id);
    toast.add({ title: t("chat.unpinSuccess"), color: "success" });
    refreshPinnedSSE?.();
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  }
}

onMounted(async () => {
  await fetchPinnedChats();
});

provide("chats", chats);

// Right info panel
const {
  isOpen: infoPanelOpen,
  close: closeInfoPanel,
  toggle: toggleInfoPanel,
} = useChatInfoPanel();
const activePhone = computed(() => {
  if (!activeChat.value) return null;
  return jidToPhone(activeChat.value.jid);
});
const isDesktop = ref(false);
let mqCleanup: (() => void) | undefined;
onMounted(() => {
  const mq = window.matchMedia("(min-width: 1024px)");
  isDesktop.value = mq.matches;
  const handler = (e: MediaQueryListEvent) => {
    isDesktop.value = e.matches;
  };
  mq.addEventListener("change", handler);
  mqCleanup = () => mq.removeEventListener("change", handler);
});
onBeforeUnmount(() => mqCleanup?.());

provide("toggleInfoPanel", toggleInfoPanel);

// SSE — subscribe via global SSE from layout
const sseCallbacks = new Set<(payload: SSEPayload) => void>();
provide("onSSE", (cb: (payload: SSEPayload) => void) => {
  sseCallbacks.add(cb);
  onBeforeUnmount(() => sseCallbacks.delete(cb));
});

useGlobalSSEListener((payload) => {
  // Forward to child pages (e.g. chats/[chatId].vue)
  for (const cb of sseCallbacks) cb(payload);

  if (payload.type === "new_message" && payload.data) {
    const msg = payload.data;
    const chatJid = msg.is_from_me ? msg.to_jid : msg.from_jid;
    const chat = chats.value.find((c) => c.jid === chatJid && c.account_id === payload.account_id);
    if (chat) {
      chat.last_message = msg.content || "";
      chat.last_time = msg.timestamp;
      if (!msg.is_from_me && chat.id !== activeChatId.value) {
        chat.unread_count = (chat.unread_count || 0) + 1;
      }
    }
  }
});
</script>

<template>
  <div class="flex h-[calc(100dvh-3.5rem)] -mx-4 -mt-4 -mb-20 lg:-mx-6 lg:-mt-6 lg:-mb-6 bg-white dark:bg-slate-900 overflow-hidden">
    <!-- Left panel: pinned chats -->
    <div
      class="w-full lg:w-80 shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
      :class="hasActiveChat ? 'hidden lg:flex' : 'flex'"
    >
      <!-- Header -->
      <div class="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700 shrink-0">
        <UIcon name="i-lucide-pin" class="size-4 text-primary-400" />
        <h2 class="font-medium text-slate-700 dark:text-slate-200 text-sm flex-1">{{ t("chat.pinnedList") }}</h2>
      </div>

      <!-- Chat list -->
      <div class="flex-1 overflow-y-auto scrollbar-hidden">
        <div v-if="loading">
          <ListSkeleton />
        </div>

        <div v-else-if="chats.length === 0" class="flex flex-col items-center justify-center py-20 text-slate-500">
          <UIcon name="i-lucide-pin" class="size-12 mb-3" />
          <p class="text-sm">{{ t("chat.noPinned") }}</p>
        </div>

        <template v-else>
          <NuxtLink
            v-for="(chat, idx) in chats"
            :key="chat.id"
            :to="`/chats/${chat.id}`"
            class="block transition-colors duration-200"
            :class="idx < chats.length - 1 ? 'border-b border-slate-200 dark:border-slate-800' : ''"
          >
            <ChatListItem
              :chat="chat"
              :active="activeChatId === chat.id"
              :account-name="chat.account_name || `#${chat.account_id}`"
              :pinned="true"
              :on-pin-toggle="isReadOnly ? undefined : unpin"
            />
          </NuxtLink>
        </template>
      </div>
    </div>

    <!-- Middle panel: conversation or empty state -->
    <div
      class="flex-1 min-w-0 h-full"
      :class="hasActiveChat ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'"
    >
      <NuxtPage />
    </div>

    <!-- Right panel: info (desktop only) -->
    <div
      v-if="isDesktop && hasActiveChat && infoPanelOpen && activePhone"
      class="flex flex-col w-80 shrink-0 border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 h-full"
    >
      <ChatInfoPanel :key="activePhone" :phone="activePhone" :ai-summary="activeChat?.ai_summary" :source-type="activeChat?.source_type" :source-agent-name="activeChat?.source_agent_name" @close="closeInfoPanel" />
    </div>
  </div>
</template>
