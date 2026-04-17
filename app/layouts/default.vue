<script setup lang="ts">
const { t } = useI18n();
const { show: showDisabled, dismiss } = useWorkgroupDisabled();

const { register: globalSSERegister, updateAccountIds } = useGlobalSSE();
usePinnedNotification(globalSSERegister, updateAccountIds);

function handleDismiss() {
  dismiss();
  navigateTo("/login");
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950">
    <aside class="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col">
      <LayoutAppSidebar />
    </aside>

    <div class="lg:pl-60">
      <LayoutAppTopbar />
      <main class="p-4 lg:p-6 pb-20 lg:pb-6">
        <slot />
      </main>
    </div>

    <LayoutBottomNav />

    <UModal :open="showDisabled" :close="false">
      <template #content>
        <div class="p-6 text-center">
          <UIcon name="i-lucide-shield-ban" class="size-12 text-red-400 mx-auto mb-4" />
          <h3 class="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-2">
            {{ t('workgroup.disabledTitle') }}
          </h3>
          <p class="text-sm text-slate-400 mb-6">
            {{ t('workgroup.disabledMessage') }}
          </p>
          <UButton :label="t('common.confirm')" block @click="handleDismiss" />
        </div>
      </template>
    </UModal>
  </div>
</template>
