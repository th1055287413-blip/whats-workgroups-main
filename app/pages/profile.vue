<script setup lang="ts">
import type { AccountVisibility, WorkgroupSettings } from "~/types/api";

const { t } = useI18n();
const auth = useAuthStore();
const api = useApi();
const toast = useToast();
const config = useRuntimeConfig();
const colorMode = useColorMode();
const toggleTheme = () => {
  colorMode.preference = colorMode.value === "dark" ? "light" : "dark";
};

const loading = ref(true);

const passwordForm = reactive({
  old_password: "",
  new_password: "",
  confirm_password: "",
});
const changingPassword = ref(false);
const passwordError = ref("");

// Workgroup settings (leader only)
const wgSettings = ref<WorkgroupSettings | null>(null);
const savingWg = ref(false);

async function fetchWorkgroupSettings() {
  if (!auth.isLeader) return;
  try {
    const res = await api.get<WorkgroupSettings>("/workgroup/settings");
    wgSettings.value = res.data;
  } catch {
    // ignore if not available
  }
}

async function setVisibility(value: AccountVisibility) {
  if (!wgSettings.value || savingWg.value) return;
  savingWg.value = true;
  try {
    await api.put("/workgroup/settings", { account_visibility: value });
    wgSettings.value.account_visibility = value;
    toast.add({ title: t("workgroup.saved"), color: "success" });
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    savingWg.value = false;
  }
}

onMounted(async () => {
  try {
    await Promise.all([auth.fetchProfile(), fetchWorkgroupSettings()]);
  } finally {
    loading.value = false;
  }
});

async function handleChangePassword() {
  passwordError.value = "";

  if (passwordForm.new_password.length < 6) {
    passwordError.value = t("profile.passwordMinLength");
    return;
  }
  if (passwordForm.new_password !== passwordForm.confirm_password) {
    passwordError.value = t("profile.passwordMismatch");
    return;
  }

  changingPassword.value = true;
  try {
    await auth.changePassword(passwordForm.old_password, passwordForm.new_password);
    toast.add({ title: t("profile.passwordChanged"), color: "success" });
    passwordForm.old_password = "";
    passwordForm.new_password = "";
    passwordForm.confirm_password = "";
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    passwordError.value = msg || t("profile.passwordChangeFailed");
  } finally {
    changingPassword.value = false;
  }
}
</script>

<template>
  <div class="max-w-2xl space-y-6">
    <h1 class="text-xl font-semibold text-slate-700 dark:text-slate-200 lg:hidden">
      {{ t("profile.title") }}
    </h1>

    <!-- Profile Info Card -->
    <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <h2 class="text-sm font-semibold text-slate-700 dark:text-slate-200">{{ t("profile.personalInfo") }}</h2>
      </div>

      <div v-if="loading" class="p-5">
        <ListSkeleton :count="3" />
      </div>

      <div v-else-if="auth.agent" class="p-5">
        <div class="flex items-center gap-4 mb-6">
          <UAvatar :alt="auth.agent.username" size="lg" />
          <div>
            <p class="text-lg font-semibold text-slate-700 dark:text-slate-200">
              {{ auth.agent.username }}
            </p>
            <UBadge
              :color="auth.isLeader ? 'primary' : 'neutral'"
              variant="subtle"
              size="sm"
              :label="auth.isLeader ? t('profile.leader') : t('profile.member')"
            />
          </div>
        </div>

        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <dt class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ t("auth.username") }}</dt>
            <dd class="text-sm font-medium text-slate-300">{{ auth.agent.username }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ t("profile.workgroup") }}</dt>
            <dd class="text-sm font-medium text-slate-300">{{ auth.workgroupName || "-" }}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-500 dark:text-slate-400 mb-1">{{ t("profile.role") }}</dt>
            <dd class="text-sm font-medium text-slate-300">
              {{ auth.isLeader ? t("profile.leader") : t("profile.member") }}
            </dd>
          </div>
        </dl>
      </div>
    </div>

    <!-- Change Password Card -->
    <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <h2 class="text-sm font-semibold text-slate-700 dark:text-slate-200">{{ t("auth.changePassword") }}</h2>
      </div>

      <form class="p-5 space-y-4" @submit.prevent="handleChangePassword">
        <UAlert
          v-if="passwordError"
          color="error"
          :title="passwordError"
          icon="i-lucide-alert-circle"
        />

        <div class="space-y-1.5">
          <label class="block text-sm font-medium text-slate-500 dark:text-slate-400">{{ t("auth.oldPassword") }}</label>
          <UInput
            v-model="passwordForm.old_password"
            type="password"
            :placeholder="t('auth.oldPassword')"
            icon="i-lucide-lock"
          />
        </div>

        <div class="space-y-1.5">
          <label class="block text-sm font-medium text-slate-500 dark:text-slate-400">{{ t("auth.newPassword") }}</label>
          <UInput
            v-model="passwordForm.new_password"
            type="password"
            :placeholder="t('auth.newPassword')"
            icon="i-lucide-key-round"
          />
        </div>

        <div class="space-y-1.5">
          <label class="block text-sm font-medium text-slate-500 dark:text-slate-400">{{ t("auth.confirmPassword") }}</label>
          <UInput
            v-model="passwordForm.confirm_password"
            type="password"
            :placeholder="t('auth.confirmPassword')"
            icon="i-lucide-key-round"
          />
        </div>

        <UButton
          type="submit"
          :label="t('auth.savePassword')"
          color="primary"
          :loading="changingPassword"
        />
      </form>
    </div>

    <!-- Workgroup Settings (leader only) -->
    <div v-if="auth.isLeader && wgSettings" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <h2 class="text-sm font-semibold text-slate-700 dark:text-slate-200">{{ t("workgroup.settings") }}</h2>
      </div>
      <div class="p-5 space-y-3">
        <p class="text-xs text-slate-500 dark:text-slate-400 mb-2">{{ t("workgroup.accountVisibility") }}</p>
        <div
          class="flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-colors duration-200"
          :class="wgSettings.account_visibility === 'assigned' ? 'border-primary-500 bg-primary-500/10' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'"
          @click="setVisibility('assigned')"
        >
          <UIcon name="i-lucide-user-check" class="size-5 shrink-0" :class="wgSettings.account_visibility === 'assigned' ? 'text-primary-400' : 'text-slate-500'" />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ t("workgroup.assigned") }}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400">{{ t("workgroup.assignedDesc") }}</p>
          </div>
          <UIcon v-if="wgSettings.account_visibility === 'assigned'" name="i-lucide-check" class="size-4 text-primary-400 shrink-0" />
        </div>
        <div
          class="flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-colors duration-200"
          :class="wgSettings.account_visibility === 'shared' ? 'border-primary-500 bg-primary-500/10' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'"
          @click="setVisibility('shared')"
        >
          <UIcon name="i-lucide-users" class="size-5 shrink-0" :class="wgSettings.account_visibility === 'shared' ? 'text-primary-400' : 'text-slate-500'" />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ t("workgroup.shared") }}</p>
            <p class="text-xs text-slate-500 dark:text-slate-400">{{ t("workgroup.sharedDesc") }}</p>
          </div>
          <UIcon v-if="wgSettings.account_visibility === 'shared'" name="i-lucide-check" class="size-4 text-primary-400 shrink-0" />
        </div>
        <div v-if="savingWg" class="flex justify-center py-1">
          <UIcon name="i-lucide-loader-2" class="size-4 animate-spin text-slate-500" />
        </div>
      </div>
    </div>

    <!-- Theme Toggle -->
    <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden lg:hidden">
      <div class="flex items-center justify-between px-5 py-4">
        <div class="flex items-center gap-3">
          <UIcon :name="colorMode.value === 'dark' ? 'i-lucide-moon' : 'i-lucide-sun'" class="size-5 text-slate-500" />
          <span class="text-sm font-medium text-slate-700 dark:text-slate-200">
            {{ colorMode.value === 'dark' ? t('profile.darkMode') : t('profile.lightMode') }}
          </span>
        </div>
        <UButton
          :icon="colorMode.value === 'dark' ? 'i-lucide-sun' : 'i-lucide-moon'"
          variant="soft"
          color="neutral"
          size="sm"
          @click="toggleTheme"
        />
      </div>
    </div>

    <!-- Logout -->
    <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
      <UButton
        :label="t('common.logout')"
        color="error"
        variant="soft"
        icon="i-lucide-log-out"
        block
        @click="auth.logout()"
      />
    </div>

    <p class="text-center text-xs text-slate-600">v{{ config.public.appVersion }}</p>
  </div>
</template>
