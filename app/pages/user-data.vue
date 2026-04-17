<script setup lang="ts">
import type { UserData } from "~/types/api";

const { t } = useI18n();
const api = useApi();
const toast = useToast();

const page = ref(1);
const pageSize = 20;
const loading = ref(true);
const users = ref<UserData[]>([]);
const total = ref(0);
const search = ref("");

const expandedId = ref<number | null>(null);

async function fetchUsers() {
  loading.value = true;
  try {
    const res = await api.getPaginated<UserData>("/user-data", {
      page: page.value,
      page_size: pageSize,
    });
    users.value = res.data.list;
    total.value = res.data.total;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loading.value = false;
  }
}

const filteredUsers = computed(() => {
  if (!search.value.trim()) return users.value;
  const q = search.value.trim().toLowerCase();
  return users.value.filter((u) => {
    const name = u.basic_info?.name?.toLowerCase() || "";
    const phone = u.phone?.toLowerCase() || "";
    return name.includes(q) || phone.includes(q);
  });
});

function toggleExpand(id: number) {
  expandedId.value = expandedId.value === id ? null : id;
}

function getDisplayName(user: UserData) {
  return user.basic_info?.name || user.phone;
}

function formatInfoValue(value: string | undefined | null): string {
  return value || t("userData.notFilled");
}

watch(page, fetchUsers);
onMounted(fetchUsers);
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-semibold text-slate-700 dark:text-slate-200 lg:hidden">
        {{ t("userData.title") }}
      </h1>
    </div>

    <!-- Search -->
    <div class="mb-4">
      <UInput
        v-model="search"
        :placeholder="t('userData.searchPlaceholder')"
        icon="i-lucide-search"
        size="lg"
        class="w-full"
      />
    </div>

    <!-- Loading -->
    <div v-if="loading" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <ListSkeleton />
    </div>

    <!-- Empty -->
    <div v-else-if="filteredUsers.length === 0" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center py-20 text-slate-500">
      <UIcon name="i-lucide-users" class="size-12 mb-3" />
      <p class="text-sm">{{ t("common.noData") }}</p>
    </div>

    <!-- User Table -->
    <div v-else class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-200 dark:border-slate-700 text-left text-xs text-slate-500 uppercase tracking-wider">
            <th class="px-4 py-3 font-medium">{{ t("userData.name") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("profile.phone") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("userData.occupation") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("userData.monthlyIncome") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("common.noData") }}</th>
            <th class="px-4 py-3 w-10" />
          </tr>
        </thead>
        <tbody>
          <template v-for="user in filteredUsers" :key="user.id">
            <tr
              class="border-b border-slate-200 dark:border-slate-800 last:border-b-0 transition-colors duration-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              @click="toggleExpand(user.id)"
            >
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <UAvatar :alt="getDisplayName(user)" size="sm" />
                  <span class="font-medium text-slate-700 dark:text-slate-200 truncate">{{ getDisplayName(user) }}</span>
                </div>
              </td>
              <td class="px-4 py-3 text-slate-500 dark:text-slate-400">{{ user.phone }}</td>
              <td class="px-4 py-3 text-slate-500 dark:text-slate-400">{{ user.basic_info?.occupation || '-' }}</td>
              <td class="px-4 py-3 text-slate-500 dark:text-slate-400">{{ user.basic_info?.monthlyIncome || '-' }}</td>
              <td class="px-4 py-3">
                <div class="flex flex-wrap gap-1">
                  <UBadge v-if="user.basic_info" color="primary" variant="subtle" size="xs" :label="t('userData.basicInfo')" />
                  <UBadge v-if="user.house_info" color="success" variant="subtle" size="xs" :label="t('userData.houseInfo')" />
                  <UBadge v-if="user.credit_card_info" color="info" variant="subtle" size="xs" :label="t('userData.creditCardInfo')" />
                  <UBadge v-if="user.car_info" color="warning" variant="subtle" size="xs" :label="t('userData.carInfo')" />
                  <UBadge v-if="user.bank_info" color="neutral" variant="subtle" size="xs" :label="t('userData.bankInfo')" />
                </div>
              </td>
              <td class="px-4 py-3 text-right">
                <UIcon
                  name="i-lucide-chevron-down"
                  class="size-4 text-slate-500 transition-transform duration-200"
                  :class="expandedId === user.id ? 'rotate-180' : ''"
                />
              </td>
            </tr>

            <!-- Expanded detail row -->
            <tr v-if="expandedId === user.id">
              <td colspan="6" class="bg-slate-50 dark:bg-slate-950 px-6 py-4">
                <div class="space-y-4">
                  <!-- Basic Info -->
                  <div v-if="user.basic_info">
                    <h3 class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{{ t("userData.basicInfo") }}</h3>
                    <dl class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-2">
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.name") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.basic_info.name) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.idNumber") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.basic_info.idNumber) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.education") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.basic_info.education) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.maritalStatus") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.basic_info.maritalStatus) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.monthlyIncome") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.basic_info.monthlyIncome) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.occupation") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.basic_info.occupation) }}</dd>
                      </div>
                    </dl>
                  </div>

                  <!-- House Info -->
                  <div v-if="user.house_info">
                    <h3 class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{{ t("userData.houseInfo") }}</h3>
                    <dl class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-2">
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.hasHouse") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.house_info.hasHouse) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.propertyType") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.house_info.propertyType) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.area") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.house_info.area) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.purchasePrice") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.house_info.purchasePrice) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.currentValue") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.house_info.currentValue) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.loanStatus") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.house_info.loanStatus) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.remainingLoan") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.house_info.remainingLoan) }}</dd>
                      </div>
                    </dl>
                  </div>

                  <!-- Credit Card Info -->
                  <div v-if="user.credit_card_info">
                    <h3 class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{{ t("userData.creditCardInfo") }}</h3>
                    <dl class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2">
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.hasCreditCard") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.credit_card_info.hasCreditCard) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.creditLimit") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.credit_card_info.creditLimit) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.cardUsageDuration") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.credit_card_info.cardUsageDuration) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.repaymentRecord") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.credit_card_info.repaymentRecord) }}</dd>
                      </div>
                    </dl>
                  </div>

                  <!-- Car Info -->
                  <div v-if="user.car_info">
                    <h3 class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{{ t("userData.carInfo") }}</h3>
                    <dl class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-2">
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.hasVehicle") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.car_info.hasVehicle) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.brand") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.car_info.brand) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.model") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.car_info.model) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.carPurchasePrice") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.car_info.purchasePrice) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.carCurrentValue") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.car_info.currentValue) }}</dd>
                      </div>
                    </dl>
                  </div>

                  <!-- Bank Info -->
                  <div v-if="user.bank_info">
                    <h3 class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{{ t("userData.bankInfo") }}</h3>
                    <dl class="grid grid-cols-2 gap-x-4 gap-y-2">
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.bankName") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.bank_info.bankName) }}</dd>
                      </div>
                      <div>
                        <dt class="text-xs text-slate-500 dark:text-slate-400">{{ t("userData.accountNumber") }}</dt>
                        <dd class="text-sm text-slate-600 dark:text-slate-300">{{ formatInfoValue(user.bank_info.accountNumber) }}</dd>
                      </div>
                    </dl>
                  </div>

                  <!-- No data sections -->
                  <div v-if="!user.basic_info && !user.house_info && !user.credit_card_info && !user.car_info && !user.bank_info"
                    class="text-center py-4 text-sm text-slate-500 dark:text-slate-400"
                  >
                    {{ t("userData.notFilled") }}
                  </div>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>

      <div v-if="total > pageSize" class="flex justify-center py-3 border-t border-slate-200 dark:border-slate-800">
        <UPagination v-model:page="page" :total="total" :items-per-page="pageSize" />
      </div>
    </div>
  </div>
</template>
