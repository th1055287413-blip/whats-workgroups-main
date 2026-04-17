<script setup lang="ts">
import type { Message } from "~/types/api";

const props = defineProps<{ message: Message; readOnly?: boolean }>();
const emit = defineEmits<{
  revoke: [id: number];
  delete: [id: number];
}>();

const { config: translationConfig } = useTranslation();

const { t } = useI18n();
const { formatRelativeTime } = useRelativeTime();
const api = useApi();

const mediaIcons: Record<string, string> = {
  video: "i-lucide-play-circle",
  audio: "i-lucide-headphones",
  document: "i-lucide-file-text",
};

const isDeleted = computed(() => !!props.message.is_deleted);
const isRevoked = computed(() => props.message.is_revoked);
const isDisabled = computed(() => isRevoked.value || isDeleted.value);
const isAgentRevoked = computed(() => isRevoked.value && !!props.message.revoked_by);

const canRevoke = computed(() => {
  if (!props.message.is_from_me || isDisabled.value) return false;
  const sent = new Date(props.message.timestamp).getTime();
  return Date.now() - sent < 24 * 60 * 60 * 1000;
});

const menuItems = computed(() => {
  if (isDisabled.value || props.readOnly) return [];
  const actions: {
    label: string;
    icon: string;
    slot: string;
    onSelect: () => void;
    color?: string;
  }[] = [];

  if (canRevoke.value) {
    actions.push({
      label: t("chat.revoke"),
      icon: "i-lucide-undo-2",
      slot: "revoke",
      onSelect: () => emit("revoke", props.message.id),
    });
  }

  actions.push({
    label: t("chat.deleteMsg"),
    icon: "i-lucide-trash-2",
    slot: "delete",
    color: "error",
    onSelect: () => emit("delete", props.message.id),
  });

  return [actions];
});
</script>

<template>
  <div class="group flex px-4 py-1" :class="message.is_from_me ? 'justify-end' : 'justify-start'">
    <!-- Sender avatar (others only) -->
    <UAvatar
      v-if="!message.is_from_me && message.sender"
      :src="message.sender.avatar"
      :alt="message.sender.name"
      size="xs"
      class="shrink-0 mt-1 mr-2"
    />

    <div class="relative flex items-center gap-1 max-w-[75%]" :class="message.is_from_me ? 'flex-row-reverse' : ''">
      <div
        class="rounded-2xl px-3 py-2 min-w-0"
        :class="[
          isRevoked
            ? 'bg-gray-100/50 dark:bg-slate-800/50 border border-dashed border-gray-400 dark:border-slate-600 text-gray-500 dark:text-slate-400 rounded-br-md rounded-bl-md'
            : isDeleted
              ? 'bg-red-950/30 border border-dashed border-red-900/50 text-red-400/70 rounded-br-md rounded-bl-md'
              : message.is_from_me
              ? 'bg-primary-600 text-white rounded-br-md'
              : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 border border-gray-200 dark:border-slate-700 rounded-bl-md',
        ]"
      >
        <!-- Sender name (others only) -->
        <p v-if="!message.is_from_me && message.sender?.name" class="text-xs font-medium text-primary-400 mb-1">
          {{ message.sender.name }}
        </p>

        <!-- Status label -->
        <div v-if="isDisabled" class="flex items-center gap-1 mb-1">
          <UIcon :name="isRevoked ? 'i-lucide-undo-2' : 'i-lucide-trash-2'" class="size-3 text-slate-500" />
          <span class="text-[10px] text-slate-500">
            {{ isRevoked ? (isAgentRevoked ? t("chat.revokedByAgent") : t("chat.revoked")) : t("chat.deleted") }}
          </span>
        </div>

        <!-- Content by type -->
        <!-- Text -->
        <p v-if="message.type === 'text'" class="text-sm whitespace-pre-wrap break-words">
          {{ message.content }}
        </p>

        <!-- Image -->
        <img
          v-else-if="message.type === 'image'"
          :src="api.mediaUrl(message.media_url)"
          alt=""
          loading="lazy"
          class="max-w-full max-h-80 rounded-lg object-cover"
          :class="isDisabled ? 'opacity-40' : 'cursor-pointer'"
          @click="!isDisabled && navigateTo(api.mediaUrl(message.media_url), { external: true, open: { target: '_blank' } })"
        />

        <!-- Sticker -->
        <img
          v-else-if="message.type === 'sticker'"
          :src="api.mediaUrl(message.media_url)"
          alt=""
          loading="lazy"
          class="size-24"
          :class="isDisabled ? 'opacity-40' : ''"
        />

        <!-- Video -->
        <video
          v-else-if="message.type === 'video'"
          :src="api.mediaUrl(message.media_url)"
          controls
          preload="metadata"
          class="max-w-full rounded-lg"
          :class="isDisabled ? 'opacity-40' : ''"
        />

        <!-- Audio -->
        <audio
          v-else-if="message.type === 'audio'"
          :src="api.mediaUrl(message.media_url)"
          controls
          preload="metadata"
          class="max-w-[240px]"
          :class="isDisabled ? 'opacity-40' : ''"
        />

        <!-- Document -->
        <a
          v-else-if="message.media_url"
          :href="isDisabled ? undefined : api.mediaUrl(message.media_url)"
          target="_blank"
          rel="noopener"
          class="flex items-center gap-2 text-sm"
          :class="isDisabled ? 'text-gray-500 dark:text-slate-500 pointer-events-none' : message.is_from_me ? 'text-white/90 hover:underline' : 'text-primary-400 hover:underline'"
        >
          <UIcon :name="mediaIcons[message.type] || 'i-lucide-file'" class="size-5" />
          <span class="capitalize">{{ message.type }}</span>
        </a>

        <!-- Caption for media messages -->
        <p v-if="message.type !== 'text' && message.content" class="mt-1 text-sm whitespace-pre-wrap wrap-break-word">
          {{ message.content }}
        </p>

        <!-- Translated text -->
        <div
          v-if="message.translated_text && !isDisabled && (
            translationConfig.auto_translate_incoming ||
            (message.is_from_me && translationConfig.auto_translate_outgoing)
          )"
          class="mt-1.5 pt-1.5 border-t"
          :class="message.is_from_me ? 'border-white/20' : 'border-gray-300 dark:border-slate-600'"
        >
          <p class="text-[10px] mb-0.5" :class="message.is_from_me ? 'text-white/50' : 'text-gray-500 dark:text-slate-500'">
            {{ (message.is_from_me && message.original_text) ? t("chat.originalText") : t("chat.translated") }}
          </p>
          <p class="text-sm whitespace-pre-wrap break-words" :class="message.is_from_me ? 'text-white/75' : 'text-gray-500 dark:text-slate-400'">
            {{ (message.is_from_me && message.original_text) ? message.original_text : message.translated_text }}
          </p>
        </div>

        <!-- Timestamp -->
        <p
          class="mt-1 text-[10px] flex items-center gap-1"
          :class="isDisabled ? 'text-gray-500 dark:text-slate-500' : message.is_from_me ? 'text-white/60 justify-end' : 'text-gray-500 dark:text-slate-500'"
        >
          <span v-if="message.is_edited" class="inline-flex items-center gap-0.5 italic">
            <UIcon name="i-lucide-pencil" class="size-2.5" />
            {{ t("chat.edited") }}
          </span>
          {{ formatRelativeTime(message.timestamp) }}
        </p>
      </div>

      <!-- Action menu -->
      <UDropdownMenu
        v-if="!isDisabled && !readOnly"
        :items="menuItems"
        :ui="{ content: 'w-52' }"
      >
        <UButton
          icon="i-lucide-chevron-down"
          color="neutral"
          variant="ghost"
          size="xs"
          class="opacity-60 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-150 shrink-0"
        />

        <template #revoke-trailing>
          <span class="text-[10px] text-slate-500 dark:text-slate-400">{{ t("chat.revokeDesc") }}</span>
        </template>
        <template #delete-trailing>
          <span class="text-[10px] text-slate-500 dark:text-slate-400">{{ t("chat.deleteMsgDesc") }}</span>
        </template>
      </UDropdownMenu>
    </div>
  </div>
</template>
