<script setup lang="ts">
const { t } = useI18n();
const auth = useAuthStore();

const navItems = computed(() => {
  const items = [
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
  <nav class="lg:hidden fixed bottom-0 inset-x-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border-t border-slate-200 dark:border-slate-700 z-50">
    <div class="flex justify-around items-center h-14 pb-[env(safe-area-inset-bottom)]">
      <NuxtLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="flex flex-col items-center gap-0.5 text-[11px] text-slate-500 transition-colors duration-200"
        active-class="!text-primary-400"
      >
        <UIcon :name="item.icon" class="size-5" />
        {{ item.label }}
      </NuxtLink>
    </div>
  </nav>
</template>
