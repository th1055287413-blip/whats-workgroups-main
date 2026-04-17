<script setup lang="ts">
definePageMeta({
  layout: "auth",
});

const { t } = useI18n();
const route = useRoute();
const auth = useAuthStore();

const codeFromUrl = computed(() => {
  const code = route.query.code;
  return typeof code === "string" ? code : "";
});

const savedCode = import.meta.client ? (localStorage.getItem("last_workgroup_code") ?? "") : "";
const savedUser = import.meta.client ? (localStorage.getItem("last_username") ?? "") : "";

const form = reactive({
  workgroup_code: codeFromUrl.value || savedCode,
  username: savedUser,
  password: "",
});
const loading = ref(false);
const error = ref("");

async function handleLogin() {
  loading.value = true;
  error.value = "";
  try {
    await auth.login(form);
    localStorage.setItem("last_workgroup_code", form.workgroup_code);
    localStorage.setItem("last_username", form.username);
    navigateTo("/accounts");
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    error.value = msg || t("auth.loginError");
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="w-full max-w-sm mx-auto px-4 relative z-10">
    <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-8 border border-slate-200 dark:border-slate-700">
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-600 mb-4">
          <UIcon name="i-lucide-message-circle" class="size-8 text-slate-900 dark:text-white" />
        </div>
        <h1 class="text-2xl font-bold text-slate-800 dark:text-slate-100">
          {{ t('auth.loginTitle') }}
        </h1>
        <p class="text-sm text-slate-500 mt-1">
          WhatsApp Agent Workspace
        </p>
      </div>

      <form class="space-y-4" @submit.prevent="handleLogin">
        <UAlert
          v-if="error"
          color="error"
          :title="error"
          icon="i-lucide-alert-circle"
        />

        <div class="space-y-1.5">
          <label class="block text-sm font-medium text-slate-500 dark:text-slate-400">{{ t('auth.workgroupCode') }}</label>
          <UInput
            v-model="form.workgroup_code"
            :placeholder="t('auth.workgroupCode')"
            icon="i-lucide-building-2"
            size="lg"
            class="w-full"
            :readonly="!!codeFromUrl"
            :autofocus="!codeFromUrl"
          />
        </div>

        <div class="space-y-1.5">
          <label class="block text-sm font-medium text-slate-500 dark:text-slate-400">{{ t('auth.username') }}</label>
          <UInput
            v-model="form.username"
            :placeholder="t('auth.username')"
            icon="i-lucide-user"
            size="lg"
            class="w-full"
            :autofocus="!!codeFromUrl"
          />
        </div>

        <div class="space-y-1.5">
          <label class="block text-sm font-medium text-slate-500 dark:text-slate-400">{{ t('auth.password') }}</label>
          <UInput
            v-model="form.password"
            type="password"
            :placeholder="t('auth.password')"
            icon="i-lucide-lock"
            size="lg"
            class="w-full"
          />
        </div>

        <UButton
          type="submit"
          :label="t('common.login')"
          block
          size="lg"
          :loading="loading"
          class="mt-2"
        />
      </form>
    </div>
  </div>
</template>
