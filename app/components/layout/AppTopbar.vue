<script setup lang="ts">
const { t } = useI18n();
const auth = useAuthStore();
const route = useRoute();

const colorMode = useColorMode();
const toggleTheme = () => {
  colorMode.preference = colorMode.value === "dark" ? "light" : "dark";
};

const pageTitle = computed(() => {
  const path = route.path;
  if (path === "/accounts") return t("nav.accounts");
  if (path.includes("/chats/")) return t("chat.chats");
  if (path.includes("/chats")) return t("chat.chats");
  if (path === "/user-data") return t("nav.userData");
  if (path === "/members") return t("nav.members");
  if (path.startsWith("/members/")) return t("members.title");
  if (path === "/profile") return t("nav.profile");
  return "";
});
</script>

<template>
  <header class="h-14 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200/80 dark:border-slate-700/80 hidden lg:flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
    <div class="flex items-center gap-3">
      <slot name="left" />
      <h2 class="text-base font-semibold text-slate-700 dark:text-slate-200 lg:block hidden">
        {{ pageTitle }}
      </h2>
    </div>
    <div class="flex items-center gap-2">
      <UButton
        :icon="colorMode.value === 'dark' ? 'i-lucide-sun' : 'i-lucide-moon'"
        variant="ghost"
        color="neutral"
        size="sm"
        @click="toggleTheme"
      />
      <UButton
        :label="t('common.logout')"
        variant="ghost"
        color="neutral"
        icon="i-lucide-log-out"
        size="sm"
        @click="auth.logout()"
      />
    </div>
  </header>
</template>
