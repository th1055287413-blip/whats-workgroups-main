<script setup lang="ts">
defineProps<{
  title: string;
  icon: string;
  color?: string;
  open: boolean;
}>();

defineEmits<{ toggle: [] }>();
</script>

<template>
  <div>
    <button
      class="w-full flex items-center gap-2 px-4 py-2.5 text-left hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors"
      @click="$emit('toggle')"
    >
      <UIcon :name="icon" class="size-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
      <span class="text-xs font-medium text-slate-600 dark:text-slate-300 flex-1">{{ title }}</span>
      <UIcon
        name="i-lucide-chevron-down"
        class="size-3.5 text-slate-500 transition-transform duration-200"
        :class="open ? 'rotate-180' : ''"
      />
    </button>
    <div v-if="open" class="px-4 pb-3">
      <slot />
    </div>
  </div>
</template>
