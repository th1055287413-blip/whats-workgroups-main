<script setup lang="ts">
defineProps<{ count?: number }>();
</script>

<template>
  <div class="divide-y divide-slate-800">
    <div v-for="i in (count ?? 5)" :key="i" class="flex items-center gap-3 px-4 py-3">
      <USkeleton class="size-10 shrink-0 rounded-full" />
      <div class="flex-1 space-y-2">
        <USkeleton class="h-4 w-32" />
        <USkeleton class="h-3 w-48" />
      </div>
    </div>
  </div>
</template>
