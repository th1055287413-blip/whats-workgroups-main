<script setup lang="ts">
import { LANGUAGES } from "~/composables/useTranslation";
import type { UserData } from "~/types/api";

import type { ChatSourceType } from "~/types/api";

const props = defineProps<{
  phone: string;
  aiSummary?: string | null;
  sourceType?: ChatSourceType;
  sourceAgentName?: string | null;
}>();
const emit = defineEmits<{ close: [] }>();

const { t } = useI18n();
const api = useApi();
const {
  config: translationConfig,
  configLoading: translationLoading,
  fetchConfig,
  updateConfig,
} = useTranslation();

const sourceLanguages = LANGUAGES;
const targetLanguages = LANGUAGES.filter((l) => l.value !== "auto");

onMounted(fetchConfig);

const userData = ref<UserData | null>(null);
const loading = ref(false);
const error = ref(false);
const openSections = ref<Set<string>>(new Set(["basic"]));

async function fetchUserData(phoneNumber: string) {
  if (!phoneNumber) return;
  loading.value = true;
  error.value = false;
  userData.value = null;
  try {
    const res = await api.getPaginated<UserData>("/user-data", {
      phone: phoneNumber,
      page: 1,
      page_size: 1,
    });
    userData.value = res.data.list?.[0] ?? null;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}

watch(() => props.phone, fetchUserData, { immediate: true });

const displayName = computed(() => userData.value?.basic_info?.name || props.phone);

function toggleSection(key: string) {
  if (openSections.value.has(key)) {
    openSections.value.delete(key);
  } else {
    openSections.value.add(key);
  }
}

function fmt(value: string | undefined | null): string {
  return value || t("userData.notFilled");
}
</script>

<template>
  <div class="flex flex-col h-full bg-white dark:bg-slate-900">
    <!-- Header -->
    <div class="flex items-center gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-700 shrink-0">
      <UIcon name="i-lucide-user" class="size-4 text-slate-500 dark:text-slate-400" />
      <span class="text-sm font-medium text-slate-700 dark:text-slate-200 flex-1 truncate">{{ t("chat.customerInfo") }}</span>
      <UButton
        icon="i-lucide-x"
        color="neutral"
        variant="ghost"
        size="xs"
        @click="emit('close')"
      />
    </div>

    <!-- Content -->
    <div class="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
      <!-- AI Summary -->
      <div v-if="props.aiSummary" class="px-4 py-3">
        <div class="flex items-start gap-2">
          <UIcon name="i-lucide-sparkles" class="size-4 text-primary-400 shrink-0 mt-0.5" />
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{{ props.aiSummary }}</p>
        </div>
      </div>

      <!-- Customer data area -->
      <div>
        <!-- Loading -->
        <div v-if="loading" class="flex justify-center py-10">
          <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-slate-500" />
        </div>

        <!-- Error -->
        <div v-else-if="error" class="flex flex-col items-center py-10 text-slate-500">
          <UIcon name="i-lucide-alert-circle" class="size-8 mb-2" />
          <p class="text-xs">{{ t("common.error") }}</p>
        </div>

        <!-- No data -->
        <div v-else-if="!userData" class="flex flex-col items-center py-10 text-slate-500">
          <UIcon name="i-lucide-user-x" class="size-8 mb-2" />
          <p class="text-xs">{{ t("chat.noUserData") }}</p>
        </div>

        <!-- User data sections -->
        <div v-else class="divide-y divide-slate-200 dark:divide-slate-800">
          <!-- Profile summary -->
          <div class="px-4 py-3 flex items-center gap-3">
            <UAvatar :alt="displayName" size="md" />
            <div class="min-w-0">
              <p class="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{{ displayName }}</p>
              <p class="text-xs text-slate-500">{{ phone }}</p>
              <div v-if="props.sourceType && props.sourceType !== 'organic'" class="mt-1">
                <span v-if="props.sourceType === 'referral'" class="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-500 dark:text-emerald-400">
                  <UIcon name="i-lucide-user-plus" class="size-3" />
                  {{ props.sourceAgentName ? t('chat.sourceReferralBy', { name: props.sourceAgentName }) : t('chat.sourceReferral') }}
                </span>
                <span v-else-if="props.sourceType === 'channel'" class="inline-flex items-center gap-0.5 rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] text-blue-500 dark:text-blue-400">
                  <UIcon name="i-lucide-radio" class="size-3" />
                  {{ t('chat.sourceChannel') }}
                </span>
              </div>
            </div>
          </div>

        <!-- Basic Info -->
        <InfoSection
          v-if="userData.basic_info"
          :title="t('userData.basicInfo')"
          icon="i-lucide-user"
          color="primary"
          :open="openSections.has('basic')"
          @toggle="toggleSection('basic')"
        >
          <dl class="grid grid-cols-2 gap-x-3 gap-y-2">
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.name") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.basic_info.name) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.idNumber") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.basic_info.idNumber) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.education") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.basic_info.education) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.maritalStatus") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.basic_info.maritalStatus) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.monthlyIncome") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.basic_info.monthlyIncome) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.occupation") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.basic_info.occupation) }}</dd>
            </div>
          </dl>
        </InfoSection>

        <!-- House Info -->
        <InfoSection
          v-if="userData.house_info"
          :title="t('userData.houseInfo')"
          icon="i-lucide-home"
          color="success"
          :open="openSections.has('house')"
          @toggle="toggleSection('house')"
        >
          <dl class="grid grid-cols-2 gap-x-3 gap-y-2">
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.hasHouse") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.house_info.hasHouse) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.propertyType") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.house_info.propertyType) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.area") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.house_info.area) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.purchasePrice") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.house_info.purchasePrice) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.currentValue") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.house_info.currentValue) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.loanStatus") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.house_info.loanStatus) }}</dd>
            </div>
            <div class="col-span-2">
              <dt class="text-[10px] text-slate-500">{{ t("userData.remainingLoan") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.house_info.remainingLoan) }}</dd>
            </div>
          </dl>
        </InfoSection>

        <!-- Credit Card Info -->
        <InfoSection
          v-if="userData.credit_card_info"
          :title="t('userData.creditCardInfo')"
          icon="i-lucide-credit-card"
          color="info"
          :open="openSections.has('credit')"
          @toggle="toggleSection('credit')"
        >
          <dl class="grid grid-cols-2 gap-x-3 gap-y-2">
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.hasCreditCard") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.credit_card_info.hasCreditCard) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.creditLimit") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.credit_card_info.creditLimit) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.cardUsageDuration") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.credit_card_info.cardUsageDuration) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.repaymentRecord") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.credit_card_info.repaymentRecord) }}</dd>
            </div>
          </dl>
        </InfoSection>

        <!-- Car Info -->
        <InfoSection
          v-if="userData.car_info"
          :title="t('userData.carInfo')"
          icon="i-lucide-car"
          color="warning"
          :open="openSections.has('car')"
          @toggle="toggleSection('car')"
        >
          <dl class="grid grid-cols-2 gap-x-3 gap-y-2">
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.hasVehicle") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.car_info.hasVehicle) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.brand") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.car_info.brand) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.model") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.car_info.model) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.carPurchasePrice") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.car_info.purchasePrice) }}</dd>
            </div>
            <div class="col-span-2">
              <dt class="text-[10px] text-slate-500">{{ t("userData.carCurrentValue") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.car_info.currentValue) }}</dd>
            </div>
          </dl>
        </InfoSection>

        <!-- Bank Info -->
        <InfoSection
          v-if="userData.bank_info"
          :title="t('userData.bankInfo')"
          icon="i-lucide-landmark"
          color="neutral"
          :open="openSections.has('bank')"
          @toggle="toggleSection('bank')"
        >
          <dl class="grid grid-cols-2 gap-x-3 gap-y-2">
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.bankName") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.bank_info.bankName) }}</dd>
            </div>
            <div>
              <dt class="text-[10px] text-slate-500">{{ t("userData.accountNumber") }}</dt>
              <dd class="text-xs text-slate-600 dark:text-slate-300">{{ fmt(userData.bank_info.accountNumber) }}</dd>
            </div>
          </dl>
        </InfoSection>
        </div>
      </div>

      <!-- Translation Settings (always visible) -->
      <InfoSection
          :title="t('chat.translation')"
          icon="i-lucide-languages"
          color="neutral"
          :open="openSections.has('translation')"
          @toggle="toggleSection('translation')"
        >
          <div v-if="translationLoading" class="flex justify-center py-3">
            <UIcon name="i-lucide-loader-2" class="size-4 animate-spin text-slate-500" />
          </div>
          <div v-else class="space-y-3">
            <!-- Auto-translate incoming -->
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs text-slate-600 dark:text-slate-300">{{ t("chat.autoTranslateIncoming") }}</span>
              <USwitch
                :model-value="translationConfig.auto_translate_incoming"
                size="sm"
                @update:model-value="updateConfig({ auto_translate_incoming: $event })"
              />
            </div>
            <!-- Auto-translate outgoing -->
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs text-slate-600 dark:text-slate-300">{{ t("chat.autoTranslateOutgoing") }}</span>
              <USwitch
                :model-value="translationConfig.auto_translate_outgoing"
                size="sm"
                @update:model-value="updateConfig({ auto_translate_outgoing: $event })"
              />
            </div>
            <!-- Source language -->
            <div>
              <label class="text-[10px] text-slate-500 mb-1 block">{{ t("chat.sourceLanguage") }}</label>
              <USelectMenu
                :model-value="translationConfig.source_language"
                :items="sourceLanguages.map((l) => ({ label: l.value === 'auto' ? t(l.label) : l.label, value: l.value }))"
                value-key="value"
                size="xs"
                class="w-full"
                :ui="{ content: 'w-[var(--reka-popper-anchor-width)] min-w-48' }"
                @update:model-value="updateConfig({ source_language: $event })"
              />
            </div>
            <!-- Target language -->
            <div>
              <label class="text-[10px] text-slate-500 mb-1 block">{{ t("chat.targetLanguage") }}</label>
              <USelectMenu
                :model-value="translationConfig.target_language"
                :items="targetLanguages.map((l) => ({ label: l.label, value: l.value }))"
                value-key="value"
                size="xs"
                class="w-full"
                :ui="{ content: 'w-[var(--reka-popper-anchor-width)] min-w-48' }"
                @update:model-value="updateConfig({ target_language: $event })"
              />
            </div>
          </div>
        </InfoSection>

        <!-- Placeholder: Notes -->
        <InfoSection
          :title="t('chat.notes')"
          icon="i-lucide-sticky-note"
          color="neutral"
          :open="openSections.has('notes')"
          @toggle="toggleSection('notes')"
        >
          <p class="text-xs text-slate-500 italic">{{ t("chat.comingSoon") }}</p>
        </InfoSection>

        <!-- Placeholder: Tags -->
        <InfoSection
          :title="t('chat.customerTags')"
          icon="i-lucide-tags"
          color="neutral"
          :open="openSections.has('tags')"
          @toggle="toggleSection('tags')"
        >
          <p class="text-xs text-slate-500 italic">{{ t("chat.comingSoon") }}</p>
        </InfoSection>
    </div>
  </div>
</template>
