<script setup lang="ts">
const { t } = useI18n();
const auth = useAuthStore();

const navItems = computed(() => {
  const items = [
    { label: t("chat.pinnedList"), icon: "i-lucide-pin", to: "/chats" },
    { label: t("nav.accounts"), icon: "i-lucide-smartphone", to: "/accounts" },
    { label: t("nav.userData"), icon: "i-lucide-users", to: "/user-data" },
  ];

  if (auth.isLeader) {
    items.push({ label: t("nav.members"), icon: "i-lucide-user-cog", to: "/members" });
    items.push({ label: t("nav.activityLogs"), icon: "i-lucide-file-text", to: "/activity-logs" });
  }

  items.push({ label: t("nav.profile"), icon: "i-lucide-settings", to: "/profile" });

  return items;
});
</script>

<template>
  <nav class="flex flex-col h-full w-60 border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
    <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-700">
      <div class="flex items-center gap-2.5">
        <div class="flex items-center justify-center size-9 rounded-lg bg-primary-600">
          <UIcon name="i-lucide-message-circle" class="size-5 text-white" />
        </div>
        <h1 class="text-sm font-bold text-slate-800 dark:text-slate-100">Workspace</h1>
      </div>
    </div>

    <ul class="flex-1 px-3 py-3 space-y-0.5">
      <li v-for="item in navItems" :key="item.to">
        <NuxtLink
          :to="item.to"
          class="group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-200"
          active-class="!bg-primary-500/15 !text-primary-400 font-medium"
        >
          <UIcon :name="item.icon" class="size-5 text-slate-500 group-[.router-link-active]:text-primary-400 transition-colors duration-200" />
          {{ item.label }}
        </NuxtLink>
      </li>
    </ul>

    <div class="px-3 pb-3">
      <div class="flex items-center gap-3 px-3 py-3 rounded-lg bg-gray-100 dark:bg-slate-800">
        <UAvatar :alt="auth.agent?.username || ''" size="sm" />
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
            {{ auth.agent?.username }}
          </p>
          <p class="text-xs text-slate-500 truncate">
            {{ auth.isLeader ? t('profile.leader') : t('profile.member') }}
          </p>
        </div>
      </div>
    </div>
  </nav>
</template>
