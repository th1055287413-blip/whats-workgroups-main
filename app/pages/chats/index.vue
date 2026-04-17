<script setup lang="ts">
const { t } = useI18n();
</script>

<template>
  <div class="flex flex-col items-center justify-center h-full text-slate-500 bg-gray-50 dark:bg-slate-950">
    <UIcon name="i-lucide-message-circle" class="size-16 mb-4" />
    <p class="text-sm">{{ t("chat.selectChat") }}</p>
  </div>
</template>
