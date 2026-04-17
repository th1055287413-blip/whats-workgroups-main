<script setup lang="ts">
import type { SSEPayload } from "~/composables/useSSE";
import type { UnifiedChat } from "~/types/api";

const { t } = useI18n();
const route = useRoute();

const chats = inject<Ref<UnifiedChat[]>>("chats", ref([]));
const currentChat = computed(() => {
  const id = Number(route.params.chatId);
  return chats.value.find((c) => c.id === id);
});

const accountId = computed(() => String(currentChat.value?.account_id ?? ""));
const jid = computed(() => currentChat.value?.jid ?? "");
const accountName = computed(() => {
  if (!currentChat.value) return "";
  return currentChat.value.account_name || `#${currentChat.value.account_id}`;
});
const accountChatsLink = computed(() =>
  currentChat.value ? `/accounts/${currentChat.value.account_id}/chats` : "",
);

const {
  messages,
  loading,
  loadingMore,
  hasMore,
  inputText,
  sending,
  sendError,
  scrollContainer,
  fileInput,
  pendingFile,
  pendingPreview,
  pendingMediaType,
  uploading,
  caption,
  chatName,
  isReadOnly,
  acceptTypes,
  showReferralDialog,
  referralProfile,
  referralLoading,
  referralError,
  selectedReferralLanguage,
  referralLanguageOptions,
  finalReferralShareUrl,
  fetchMessages,
  loadMore,
  sendMessage,
  sendMedia,
  onFileSelect,
  cancelMedia,
  revokeMessage,
  deleteMessage,
  handleKeydown,
  handleShowReferralLink,
  handleCopyLink,
  handleGenerateReferralCode,
  handleSSE,
  fetchConfig,
} = useChatMessages(accountId, jid);

const registerSSE = inject<(cb: (payload: SSEPayload) => void) => void>("onSSE");
registerSSE?.(handleSSE);

onMounted(() => {
  if (accountId.value && jid.value) {
    fetchConfig();
    fetchMessages();
  }
});

watch(
  () => route.params.chatId,
  () => {
    if (accountId.value && jid.value) {
      fetchMessages();
    }
  },
);

const toggleInfoPanel = inject<() => void>("toggleInfoPanel");
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 shrink-0">
      <UButton
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        size="sm"
        class="lg:hidden"
        to="/chats"
      />
      <p class="truncate font-medium text-slate-700 dark:text-slate-200 flex-1">{{ chatName }}</p>
      <NuxtLink
        v-if="accountName"
        :to="accountChatsLink"
        class="shrink-0 inline-flex items-center gap-1 rounded-full bg-slate-200/60 dark:bg-slate-700/60 px-2 py-0.5 text-[11px] text-slate-500 dark:text-slate-400 hover:bg-primary-500/15 hover:text-primary-400 transition-colors"
      >
        <UIcon name="i-lucide-smartphone" class="size-3" />
        {{ accountName }}
      </NuxtLink>
      <UButton
        icon="i-lucide-share-2"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="handleShowReferralLink"
      />
      <UButton
        icon="i-lucide-panel-right"
        color="neutral"
        variant="ghost"
        size="sm"
        class="hidden lg:inline-flex"
        @click="toggleInfoPanel?.()"
      />
    </div>

    <!-- Messages area -->
    <div ref="scrollContainer" class="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950">
      <div class="py-3 space-y-1 min-h-full flex flex-col justify-end">
      <!-- Load more -->
      <div v-if="hasMore" class="flex justify-center py-2">
        <UButton
          :label="t('chat.loadMore')"
          color="neutral"
          variant="ghost"
          size="xs"
          :loading="loadingMore"
          @click="loadMore"
        />
      </div>

      <!-- Loading -->
      <div v-if="loading" class="flex justify-center py-10">
        <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-slate-500" />
      </div>

      <!-- Empty -->
      <div v-else-if="messages.length === 0" class="flex flex-col items-center justify-center py-20 text-slate-500">
        <UIcon name="i-lucide-message-circle" class="size-12 mb-3" />
        <p class="text-sm">{{ t("chat.messagesEmpty") }}</p>
      </div>

      <!-- Messages -->
      <MessageBubble v-for="msg in messages" :key="msg.id" :message="msg" :read-only="isReadOnly" @revoke="revokeMessage" @delete="deleteMessage" />
      </div>
    </div>

    <!-- Input area -->
    <div class="shrink-0 border-t border-slate-200 dark:border-slate-700 px-4 py-3 bg-white dark:bg-slate-900">
      <p v-if="sendError" class="mb-2 text-xs text-red-400">{{ sendError }}</p>

      <!-- Media preview -->
      <div v-if="pendingFile" class="mb-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-3">
        <div class="flex items-start gap-3">
          <img
            v-if="pendingPreview"
            :src="pendingPreview"
            alt=""
            class="size-20 rounded-lg object-cover shrink-0"
          />
          <div v-else class="flex items-center justify-center size-20 rounded-lg bg-slate-200 dark:bg-slate-700 shrink-0">
            <UIcon
              :name="pendingMediaType === 'video' ? 'i-lucide-play-circle' : pendingMediaType === 'audio' ? 'i-lucide-headphones' : 'i-lucide-file-text'"
              class="size-8 text-slate-500 dark:text-slate-400"
            />
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ pendingFile.name }}</p>
            <p class="text-xs text-slate-500 mt-0.5">{{ (pendingFile.size / 1024 / 1024).toFixed(1) }} MB</p>
            <input
              v-model="caption"
              type="text"
              :placeholder="t('chat.caption')"
              class="mt-2 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm text-slate-700 dark:text-slate-200 placeholder-slate-500 outline-none focus:border-primary-500"
            />
          </div>
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="xs"
            @click="cancelMedia"
          />
        </div>
        <div class="flex justify-end mt-2">
          <UButton
            icon="i-lucide-send"
            :label="t('chat.sendMessage')"
            color="primary"
            size="sm"
            :loading="uploading"
            :disabled="isReadOnly"
            @click="sendMedia"
          />
        </div>
      </div>

      <!-- Text input -->
      <div v-else class="flex items-end gap-2">
        <input
          ref="fileInput"
          type="file"
          :accept="acceptTypes"
          class="hidden"
          @change="onFileSelect"
        />
        <UButton
          icon="i-lucide-paperclip"
          color="neutral"
          variant="ghost"
          size="sm"
          :disabled="isReadOnly"
          @click="fileInput?.click()"
        />
        <textarea
          v-model="inputText"
          :placeholder="isReadOnly ? t('chat.readOnlyHint') : t('chat.inputPlaceholder')"
          rows="1"
          :disabled="isReadOnly"
          class="flex-1 resize-none rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 placeholder-slate-500 outline-none transition-colors duration-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30 bg-slate-100 dark:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
          @keydown="handleKeydown"
        />
        <UButton
          icon="i-lucide-send"
          color="primary"
          size="sm"
          :loading="sending"
          :disabled="isReadOnly || !inputText.trim()"
          @click="sendMessage"
        />
      </div>
    </div>

    <!-- Referral Dialog -->
    <UModal v-model:open="showReferralDialog" :ui="{ content: 'sm:max-w-2xl' }">
      <template #content>
        <div class="flex flex-col max-h-[80dvh]">
          <!-- Header -->
          <div class="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
            <h3 class="text-lg font-semibold text-slate-700 dark:text-slate-200">{{ t("chat.shareReferralLink") }}</h3>
            <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="xs" @click="showReferralDialog = false" />
          </div>

          <!-- Content -->
          <div class="px-4 py-4 overflow-y-auto">
            <div v-if="referralLoading" class="flex justify-center py-10">
              <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-slate-500" />
            </div>

            <div v-else-if="referralError" class="py-4">
              <UAlert color="error" :title="referralError" />
            </div>

            <div v-else-if="referralProfile" class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {{ t("chat.referralCode") }}
                </label>
                <UBadge color="success" size="lg">{{ referralProfile.referral_code }}</UBadge>
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {{ t("chat.promotionLanguage") }}
                </label>
                <USelectMenu
                  v-model="selectedReferralLanguage"
                  :items="referralLanguageOptions"
                  value-key="value"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {{ t("chat.shareLink") }}
                </label>
                <div class="flex gap-2">
                  <UInput
                    :model-value="finalReferralShareUrl"
                    readonly
                    class="flex-1"
                  />
                  <UButton
                    icon="i-lucide-copy"
                    color="primary"
                    @click="handleCopyLink"
                  >
                    {{ t("chat.copy") }}
                  </UButton>
                </div>
              </div>
            </div>

            <div v-else class="flex flex-col items-center justify-center py-10 text-slate-500">
              <UIcon name="i-lucide-link-2-off" class="size-12 mb-3" />
              <p class="text-sm mb-4">{{ t("chat.noReferralCode") }}</p>
              <UButton
                color="primary"
                :loading="referralLoading"
                @click="handleGenerateReferralCode"
              >
                {{ t("chat.generateReferralCode") }}
              </UButton>
            </div>
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
