<script setup lang="ts">
import type { SSEPayload } from "~/composables/useSSE";
import type { Account, Chat, Contact, UnifiedChat } from "~/types/api";

const { t } = useI18n();
const route = useRoute();
const api = useApi();
const toast = useToast();
const { isReadOnly } = storeToRefs(useAuthStore());
const refreshPinnedSSE = inject<() => Promise<void>>("refreshPinnedSSE");

const accountId = route.params.id as string;

const pageSize = 20;
const loading = ref(true);
const loadingMore = ref(false);
const hasMore = ref(true);
const page = ref(1);
const account = ref<Account | null>(null);
const chats = ref<Chat[]>([]);
const keyword = ref("");
const chatFilter = ref<"all" | "chats" | "archived" | "contacts">("all");
const newChatOpen = ref(false);
const archivedCount = ref(0);
const unarchivedCount = ref(0);

// Contacts state
const contacts = ref<Contact[]>([]);
const contactsPage = ref(1);
const contactsHasMore = ref(true);
const loadingContacts = ref(false);
const loadingMoreContacts = ref(false);

const sentinel = ref<HTMLElement | null>(null);

const activeJid = computed(() => {
  const jid = route.params.jid as string | undefined;
  return jid ? decodeURIComponent(jid) : null;
});

const hasActiveChat = computed(() => !!activeJid.value);
const activeChat = computed(() => chats.value.find((c) => c.jid === activeJid.value));

const archivedParam = computed(() => {
  if (chatFilter.value === "archived") return "true";
  if (chatFilter.value === "chats") return "false";
  return undefined;
});

const filteredChats = computed(() => chats.value);

let searchTimer: ReturnType<typeof setTimeout> | undefined;

watch(keyword, () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    if (chatFilter.value === "contacts") {
      contactsPage.value = 1;
      contacts.value = [];
      contactsHasMore.value = true;
      fetchContacts(true);
    } else {
      page.value = 1;
      chats.value = [];
      hasMore.value = true;
      fetchChats(true);
    }
  }, 300);
});

watch(chatFilter, (newVal) => {
  if (newVal === "contacts") {
    if (contacts.value.length === 0) fetchContacts(true);
  } else {
    page.value = 1;
    chats.value = [];
    hasMore.value = true;
    fetchChats(true);
  }
});

async function fetchChatCounts() {
  try {
    const res = await api.get<{ archived: number; unarchived: number }>(
      `/accounts/${accountId}/chats/counts`,
    );
    archivedCount.value = res.data.archived;
    unarchivedCount.value = res.data.unarchived;
  } catch {}
}

async function fetchData() {
  loading.value = true;
  try {
    const [accountRes, chatsRes] = await Promise.all([
      api.get<Account>(`/accounts/${accountId}`),
      api.getPaginated<Chat>(`/accounts/${accountId}/chats`, {
        page: 1,
        page_size: pageSize,
        ...(keyword.value && { keyword: keyword.value }),
        ...(archivedParam.value != null && { archived: archivedParam.value }),
      }),
      fetchChatCounts(),
    ]);
    account.value = accountRes.data;
    chats.value = chatsRes.data.list ?? [];
    hasMore.value = 1 < chatsRes.data.total_pages;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loading.value = false;
  }
}

async function fetchChats(reset = false) {
  if (reset) loading.value = true;
  try {
    const res = await api.getPaginated<Chat>(`/accounts/${accountId}/chats`, {
      page: reset ? 1 : page.value,
      page_size: pageSize,
      ...(keyword.value && { keyword: keyword.value }),
      ...(archivedParam.value != null && { archived: archivedParam.value }),
    });
    const list = res.data.list ?? [];
    if (reset) {
      chats.value = list;
      page.value = 1;
    } else {
      chats.value.push(...list);
    }
    hasMore.value = (reset ? 1 : page.value) < res.data.total_pages;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loading.value = false;
  }
}

async function fetchContacts(reset = false) {
  if (reset) loadingContacts.value = true;
  try {
    const res = await api.getPaginated<Contact>(`/accounts/${accountId}/contacts`, {
      page: reset ? 1 : contactsPage.value,
      page_size: pageSize,
      ...(keyword.value && { keyword: keyword.value }),
    });
    const list = res.data.list ?? [];
    if (reset) {
      contacts.value = list;
      contactsPage.value = 1;
    } else {
      contacts.value.push(...list);
    }
    contactsHasMore.value = (reset ? 1 : contactsPage.value) < res.data.total_pages;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loadingContacts.value = false;
  }
}

async function loadMoreContacts() {
  if (loadingMoreContacts.value || !contactsHasMore.value) return;
  loadingMoreContacts.value = true;
  try {
    const nextPage = contactsPage.value + 1;
    const res = await api.getPaginated<Contact>(`/accounts/${accountId}/contacts`, {
      page: nextPage,
      page_size: pageSize,
      ...(keyword.value && { keyword: keyword.value }),
    });
    contacts.value.push(...res.data.list);
    contactsPage.value = nextPage;
    contactsHasMore.value = nextPage < res.data.total_pages;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loadingMoreContacts.value = false;
  }
}

async function loadMore() {
  if (chatFilter.value === "contacts") {
    return loadMoreContacts();
  }
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  try {
    const nextPage = page.value + 1;
    const res = await api.getPaginated<Chat>(`/accounts/${accountId}/chats`, {
      page: nextPage,
      page_size: pageSize,
      ...(keyword.value && { keyword: keyword.value }),
      ...(archivedParam.value != null && { archived: archivedParam.value }),
    });
    chats.value.push(...res.data.list);
    page.value = nextPage;
    hasMore.value = nextPage < res.data.total_pages;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loadingMore.value = false;
  }
}

async function exportContacts() {
  try {
    const config = useRuntimeConfig();
    const baseURL = config.public.apiBase.replace(/\/$/, "");
    const token = useCookie("auth_token").value;

    const response = await $fetch(`${baseURL}/api/agent/accounts/${accountId}/contacts/export`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: "blob",
    });

    const url = window.URL.createObjectURL(response as Blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `contacts_${accountId}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    toast.add({ title: t("contacts.exportSuccess"), color: "success" });
  } catch (e) {
    toast.add({ title: t("common.error"), color: "error" });
  }
}

async function toggleArchive(chat: Chat) {
  if (isReadOnly.value) return;
  const isArchived = !!chat.archived_at;
  const endpoint = `/chats/${chat.id}/${isArchived ? "unarchive" : "archive"}`;
  try {
    await api.post(endpoint);
    chat.archived_at = isArchived ? null : new Date().toISOString();
    chat.archived = !isArchived;
    archivedCount.value += isArchived ? -1 : 1;
    unarchivedCount.value += isArchived ? 1 : -1;
    toast.add({
      title: t(isArchived ? "chat.unarchiveSuccess" : "chat.archiveSuccess"),
      color: "success",
    });
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  }
}

async function togglePin(chat: Chat) {
  if (isReadOnly.value) return;
  const c = chat as UnifiedChat;
  try {
    if (c.is_pinned) {
      await api.del(`/chats/${chat.id}/pin`);
      c.is_pinned = false;
      c.pinned_at = null;
      toast.add({ title: t("chat.unpinSuccess"), color: "success" });
    } else {
      await api.post(`/chats/${chat.id}/pin`);
      c.is_pinned = true;
      c.pinned_at = new Date().toISOString();
      toast.add({ title: t("chat.pinSuccess"), color: "success" });
    }
    refreshPinnedSSE?.();
  } catch (e: unknown) {
    const err = e as { data?: { code?: number; message?: string } };
    if (err.data?.code === 5001) {
      toast.add({ title: t("chat.pinLimitReached"), color: "warning" });
    } else {
      toast.add({ title: err.data?.message || t("common.error"), color: "error" });
    }
  }
}

let observer: IntersectionObserver | null = null;

onMounted(async () => {
  await fetchData();
  await nextTick();
  if (sentinel.value) {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(sentinel.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

provide("chats", chats);

// Right info panel
const {
  isOpen: infoPanelOpen,
  close: closeInfoPanel,
  toggle: toggleInfoPanel,
} = useChatInfoPanel();
const activePhone = computed(() => (activeJid.value ? jidToPhone(activeJid.value) : null));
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

async function onNewChatSent(jid: string, name: string) {
  await fetchChats(true);
  navigateTo(
    `/accounts/${accountId}/chats/${encodeURIComponent(jid)}?name=${encodeURIComponent(name)}`,
  );
}

// SSE real-time updates
const sseCallbacks = new Set<(payload: SSEPayload) => void>();
provide("onSSE", (cb: (payload: SSEPayload) => void) => {
  sseCallbacks.add(cb);
  onBeforeUnmount(() => sseCallbacks.delete(cb));
});

useSSE(accountId, (payload) => {
  // forward to child pages
  for (const cb of sseCallbacks) cb(payload);

  if (payload.type === "new_message" && payload.data) {
    const msg = payload.data;
    const chatJid = msg.is_from_me ? msg.to_jid : msg.from_jid;
    const idx = chats.value.findIndex((c) => c.jid === chatJid);
    const chat = idx >= 0 ? chats.value[idx] : undefined;
    if (chat) {
      chat.last_message = msg.content || "";
      chat.last_time = msg.timestamp;
      if (!msg.is_from_me && chatJid !== activeJid.value) {
        chat.unread_count = (chat.unread_count || 0) + 1;
      }
      // move to top
      if (idx > 0) {
        chats.value.splice(idx, 1);
        chats.value.unshift(chat);
      }
    } else {
      // chat not in list yet, refresh
      fetchChats(true);
    }
  }
});
</script>

<template>
  <div class="flex h-[calc(100dvh-3.5rem)] -mx-4 -mt-4 -mb-20 lg:-mx-6 lg:-mt-6 lg:-mb-6 bg-white dark:bg-slate-900 overflow-hidden">
    <!-- Left panel: chat list -->
    <div
      class="w-full lg:w-80 shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
      :class="hasActiveChat ? 'hidden lg:flex' : 'flex'"
    >
      <!-- Account header -->
      <div class="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-700 shrink-0">
        <UButton
          icon="i-lucide-arrow-left"
          color="neutral"
          variant="ghost"
          size="sm"
          to="/accounts"
        />
        <template v-if="account">
          <div class="relative shrink-0">
            <UAvatar :src="account.avatar" :alt="account.push_name" size="sm" />
            <span
              class="absolute bottom-0 right-0 size-2 rounded-full border-2 border-white dark:border-slate-900"
              :class="account.status === 'connected' ? 'bg-green-500' : 'bg-slate-600'"
            />
          </div>
          <div class="min-w-0">
            <p class="truncate font-medium text-slate-700 dark:text-slate-200 text-sm">{{ account.push_name }}</p>
            <p class="truncate text-xs text-slate-500">{{ account.phone_number }}</p>
          </div>
        </template>
        <span class="ml-auto text-xs text-slate-500">{{ chatFilter === 'contacts' ? t("contacts.contacts") : t("chat.chats") }}</span>
        <UButton
          v-if="chatFilter === 'contacts'"
          icon="i-lucide-download"
          color="neutral"
          variant="ghost"
          size="sm"
          :aria-label="t('contacts.export')"
          @click="exportContacts"
        />
        <UButton
          icon="i-lucide-square-pen"
          color="neutral"
          variant="ghost"
          size="sm"
          :disabled="isReadOnly"
          :aria-label="t('chat.newChat')"
          @click="newChatOpen = true"
        />
      </div>

      <!-- Search -->
      <div class="px-3 py-2 border-b border-slate-200 dark:border-slate-700 shrink-0">
        <div class="relative">
          <UIcon name="i-lucide-search" class="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
          <input
            v-model="keyword"
            type="text"
            :placeholder="chatFilter === 'contacts' ? t('contacts.searchContacts') : t('chat.searchChats')"
            class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 py-1.5 pl-8 pr-3 text-sm text-slate-700 dark:text-slate-200 placeholder-slate-500 outline-none transition-colors duration-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30"
          />
        </div>
      </div>

      <!-- Filter toggle -->
      <div class="flex items-center gap-1 px-3 py-1.5 border-b border-slate-200 dark:border-slate-700 shrink-0">
        <button
          v-for="f in (['all', 'chats', 'archived', 'contacts'] as const)"
          :key="f"
          class="px-2.5 py-1 rounded-md text-xs font-medium transition-colors"
          :class="chatFilter === f ? (f === 'archived' ? 'bg-amber-500/20 text-amber-400' : 'bg-primary-500/20 text-primary-400') : 'text-slate-500 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'"
          @click="chatFilter = f"
        >
          {{ f === 'contacts' ? t('contacts.contacts') : t(`chat.${f}`) }}
          <span v-if="f === 'chats' && unarchivedCount > 0" class="ml-0.5 text-[10px] opacity-70">({{ unarchivedCount }})</span>
          <span v-if="f === 'archived' && archivedCount > 0" class="ml-0.5 text-[10px] opacity-70">({{ archivedCount }})</span>
        </button>
      </div>

      <!-- Chat list -->
      <div class="flex-1 overflow-y-auto scrollbar-hidden">
        <div v-if="loading || (chatFilter === 'contacts' && loadingContacts)">
          <ListSkeleton />
        </div>

        <template v-else-if="chatFilter === 'contacts'">
          <div v-if="contacts.length === 0" class="flex flex-col items-center justify-center py-20 text-slate-500">
            <UIcon name="i-lucide-users" class="size-12 mb-3" />
            <p class="text-sm">{{ t("contacts.empty") }}</p>
          </div>
          <template v-else>
            <div
              v-for="(contact, idx) in contacts"
              :key="contact.jid"
              class="flex items-center gap-2.5 px-3 py-2 cursor-pointer transition-colors duration-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              :class="idx < contacts.length - 1 ? 'border-b border-slate-200 dark:border-slate-800' : ''"
              @click="onNewChatSent(contact.jid, contact.push_name || contact.full_name || contact.phone)"
            >
              <UAvatar :src="contact.avatar" :alt="contact.push_name || contact.full_name" size="md" />
              <div class="flex-1 min-w-0">
                <p class="truncate font-medium text-slate-700 dark:text-slate-200">
                  {{ contact.push_name || contact.full_name || contact.phone }}
                </p>
                <p class="truncate text-xs text-slate-500">
                  {{ contact.phone }}
                </p>
              </div>
            </div>
          </template>
        </template>

        <div v-else-if="filteredChats.length === 0" class="flex flex-col items-center justify-center py-20 text-slate-500">
          <UIcon :name="chatFilter === 'archived' ? 'i-lucide-archive' : 'i-lucide-message-square'" class="size-12 mb-3" />
          <p class="text-sm">{{ chatFilter === 'archived' ? t("chat.noArchived") : t("chat.empty") }}</p>
        </div>

        <template v-else>
          <NuxtLink
            v-for="(chat, idx) in filteredChats"
            :key="chat.id"
            :to="`/accounts/${accountId}/chats/${encodeURIComponent(chat.jid)}?name=${encodeURIComponent(chat.name || '')}`"
            class="block transition-colors duration-200"
            :class="idx < filteredChats.length - 1 ? 'border-b border-slate-200 dark:border-slate-800' : ''"
          >
            <ChatListItem
              :chat="chat"
              :active="activeJid === chat.jid"
              :pinned="(chat as UnifiedChat).is_pinned"
              :on-archive-toggle="isReadOnly ? undefined : toggleArchive"
              :on-pin-toggle="isReadOnly ? undefined : togglePin"
            />
          </NuxtLink>
        </template>

        <!-- Infinite scroll sentinel -->
        <div ref="sentinel" class="flex justify-center py-3">
          <UIcon v-if="loadingMore || loadingMoreContacts" name="i-lucide-loader-2" class="size-5 animate-spin text-slate-500" />
        </div>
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
      <ChatInfoPanel :phone="activePhone" :ai-summary="activeChat?.ai_summary" :source-type="activeChat?.source_type" :source-agent-name="activeChat?.source_agent_name" @close="closeInfoPanel" />
    </div>

    <!-- New chat dialog -->
    <NewChatDialog v-model:open="newChatOpen" :account-id="accountId" @sent="onNewChatSent" />
  </div>
</template>
