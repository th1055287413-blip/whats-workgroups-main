<script setup lang="ts">
import type { Chat } from "~/types/api";

const props = defineProps<{
  chat: Chat;
  active?: boolean;
  accountName?: string;
  pinned?: boolean;
  onArchiveToggle?: (chat: Chat) => void;
  onPinToggle?: (chat: Chat) => void;
}>();

const { t } = useI18n();
const { formatRelativeTime } = useRelativeTime();

const isArchived = computed(() => !!props.chat.archived_at);

function handleArchive(e: Event) {
  e.preventDefault();
  e.stopPropagation();
  props.onArchiveToggle?.(props.chat);
}

function handlePin(e: Event) {
  e.preventDefault();
  e.stopPropagation();
  props.onPinToggle?.(props.chat);
}
</script>

<template>
  <div
    class="group flex items-center gap-2.5 px-3 py-2 cursor-pointer transition-colors duration-200"
    :class="active ? 'bg-primary-500/15' : 'hover:bg-slate-100 dark:hover:bg-slate-800'"
  >
    <div class="shrink-0">
      <UAvatar :src="chat.avatar" :alt="chat.name || chat.jid" size="md" />
    </div>

    <div class="flex-1 min-w-0">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <UIcon v-if="chat.is_group" name="i-lucide-users" class="shrink-0 size-3.5 text-slate-500" />
          <span class="truncate font-medium text-slate-700 dark:text-slate-200">
            {{ chat.name || jidToPhone(chat.jid) }}
          </span>
          <span v-if="accountName" class="shrink-0 inline-block rounded-full bg-slate-200/60 dark:bg-slate-700/60 px-1.5 py-0.5 text-[10px] text-slate-500 dark:text-slate-400">
            {{ accountName }}
          </span>
          <span v-if="isArchived" class="shrink-0 inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-400">
            <UIcon name="i-lucide-archive" class="size-3" />
            {{ t('chat.archived') }}
          </span>
        </div>
        <span v-if="chat.last_time" class="shrink-0 text-xs text-slate-500">
          {{ formatRelativeTime(chat.last_time) }}
        </span>
      </div>
      <div class="flex items-center justify-between gap-2 mt-0.5">
        <p class="truncate text-sm text-slate-500 dark:text-slate-400">
          {{ chat.last_message || "&nbsp;" }}
        </p>
        <div class="flex items-center gap-1.5 shrink-0">
          <button
            v-if="onPinToggle && pinned"
            class="size-7 flex items-center justify-center rounded-md text-primary-400 hover:text-red-400 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-90 transition-all"
            :title="t('chat.unpin')"
            @click="handlePin"
          >
            <UIcon name="i-lucide-pin-off" class="size-4" />
          </button>
          <button
            v-else-if="onPinToggle"
            class="size-7 flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:text-primary-400 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-90 transition-all opacity-0 group-hover:opacity-100"
            :title="t('chat.pin')"
            @click="handlePin"
          >
            <UIcon name="i-lucide-pin" class="size-4" />
          </button>
          <button
            v-if="onArchiveToggle"
            class="size-7 flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:text-primary-400 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-90 transition-all"
            :class="!isArchived && 'opacity-0 group-hover:opacity-100'"
            :title="isArchived ? t('chat.unarchive') : t('chat.archive')"
            @click="handleArchive"
          >
            <UIcon :name="isArchived ? 'i-lucide-archive-restore' : 'i-lucide-archive'" class="size-4" />
          </button>
          <UBadge
            v-if="chat.unread_count > 0"
            color="primary"
            size="sm"
            :label="String(chat.unread_count)"
          />
        </div>
      </div>
      <div v-if="chat.tags?.length" class="flex flex-wrap gap-1 mt-1">
        <span
          v-for="tag in chat.tags"
          :key="tag"
          class="inline-block rounded-full bg-slate-200/60 dark:bg-slate-700/60 px-2 py-0.5 text-[10px] text-slate-500 dark:text-slate-400 leading-tight"
        >
          {{ tag }}
        </span>
      </div>
    </div>
  </div>
</template>
