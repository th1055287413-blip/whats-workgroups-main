<script setup lang="ts">
import type { Account, AccountPlatform, AccountStats, Member } from "~/types/api";

const { t } = useI18n();
const api = useApi();
const toast = useToast();
const { formatRelativeTime } = useRelativeTime();
const authStore = useAuthStore();

function isBusiness(platform: AccountPlatform) {
  return platform === "smba" || platform === "smbi";
}

const route = useRoute();
const router = useRouter();

const page = ref(Number(route.query.page) || 1);
const pageSize = 20;
const loading = ref(true);
const accounts = ref<Account[]>([]);
const total = ref(0);
const stats = ref<AccountStats | null>(null);
const accountAssignments = ref<Map<number, string[]>>(new Map());

async function fetchAccounts() {
  loading.value = true;
  try {
    const res = await api.getPaginated<Account>("/accounts", {
      page: page.value,
      page_size: pageSize,
    });
    accounts.value = res.data.list;
    total.value = res.data.total;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loading.value = false;
  }
}

async function fetchStats() {
  if (!authStore.isLeader) return;
  try {
    const res = await api.get<AccountStats>("/workgroup/account-stats");
    stats.value = res.data;
  } catch {
    // silent fail
  }
}

async function fetchAccountAssignments() {
  if (!authStore.isLeader) return;
  try {
    const membersRes = await api.get<{ list: Member[] }>("/members");
    const members = membersRes.data.list;

    const results = await Promise.all(
      members.map((m) =>
        api
          .getPaginated<Account>(`/members/${m.id}/accounts`, { page: 1, page_size: 100 })
          .then((res) => ({ username: m.username, accounts: res.data.list ?? [] }))
          .catch(() => ({ username: m.username, accounts: [] as Account[] })),
      ),
    );

    const map = new Map<number, string[]>();
    for (const r of results) {
      for (const a of r.accounts) {
        const accountId = (a as any).account_id ?? a.id;
        const names = map.get(accountId) ?? [];
        names.push(r.username);
        map.set(accountId, names);
      }
    }
    accountAssignments.value = map;
  } catch {
    // silent fail
  }
}

function getAssignedMembers(accountId: number): string[] {
  return accountAssignments.value.get(accountId) ?? [];
}

watch(page, (v) => {
  router.replace({ query: { ...route.query, page: v > 1 ? String(v) : undefined } });
  fetchAccounts();
});
onMounted(() => {
  fetchAccounts();
  fetchStats();
  fetchAccountAssignments();
});
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-semibold text-slate-700 dark:text-slate-200 lg:hidden">
        {{ t("accounts.title") }}
      </h1>
    </div>

    <!-- Account stats (leader only) -->
    <div v-if="stats" class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3">
        <p class="text-xs text-slate-500">{{ t("accounts.statsTotal") }}</p>
        <p class="text-xl font-semibold text-slate-700 dark:text-slate-200 tabular-nums mt-0.5">{{ stats.total }}</p>
      </div>
      <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3">
        <p class="text-xs text-slate-500">{{ t("accounts.statsConnected") }}</p>
        <p class="text-xl font-semibold text-green-400 tabular-nums mt-0.5">{{ stats.connected }}</p>
      </div>
      <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3">
        <p class="text-xs text-slate-500">{{ t("accounts.statsOnline") }}</p>
        <p class="text-xl font-semibold text-blue-400 tabular-nums mt-0.5">{{ stats.online }}</p>
      </div>
      <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3">
        <p class="text-xs text-slate-500">{{ t("accounts.statsLoggedOut") }}</p>
        <p class="text-xl font-semibold text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">{{ stats.logged_out }}</p>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <ListSkeleton />
    </div>

    <!-- Empty -->
    <div v-else-if="accounts.length === 0" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center py-20 text-slate-500">
      <UIcon name="i-lucide-smartphone" class="size-12 mb-3" />
      <p class="text-sm">{{ t("accounts.empty") }}</p>
    </div>

    <!-- Mobile card list -->
    <div v-else class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden lg:hidden">
      <div
        v-for="(account, idx) in accounts"
        :key="account.id"
        class="flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors duration-200 hover:bg-slate-100/50 dark:hover:bg-slate-800/50"
        :class="idx < accounts.length - 1 ? 'border-b border-slate-200 dark:border-slate-800' : ''"
        @click="navigateTo(`/accounts/${account.id}/chats`)"
      >
        <div class="relative shrink-0">
          <UAvatar :src="account.avatar" :alt="account.push_name" size="sm" />
          <span
            class="absolute bottom-0 right-0 size-2 rounded-full border-2 border-white dark:border-slate-900"
            :class="account.status === 'connected' ? 'bg-green-500' : 'bg-slate-600'"
          />
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <p class="truncate font-medium text-slate-700 dark:text-slate-200 text-sm">{{ account.push_name || account.phone_number }}</p>
            <UBadge
              :color="isBusiness(account.platform) ? 'primary' : 'neutral'"
              variant="subtle"
              size="xs"
              :label="isBusiness(account.platform) ? t('accounts.business') : t('accounts.regular')"
            />
          </div>
          <div class="flex items-center gap-2 mt-0.5">
            <span class="text-xs text-slate-500">#{{ account.id }}</span>
            <span class="text-xs text-slate-600">&middot;</span>
            <span class="text-xs text-slate-500">{{ account.phone_number }}</span>
            <span class="text-xs text-slate-600">&middot;</span>
            <span class="text-xs" :class="account.status === 'connected' ? 'text-green-400' : 'text-slate-500'">
              {{ account.status === 'connected' ? t('accounts.connected') : t('accounts.disconnected') }}
            </span>
            <span class="text-xs text-slate-600">&middot;</span>
            <span v-if="account.is_online" class="text-xs text-green-400">{{ t('accounts.online') }}</span>
            <span v-else class="text-xs text-slate-500">{{ account.last_seen ? formatRelativeTime(account.last_seen) : '-' }}</span>
            <span class="text-xs text-slate-600">&middot;</span>
            <span class="text-xs" :class="account.keep_chats_archived ? 'text-amber-400' : 'text-slate-500'">
              {{ t('accounts.keepChatsArchived') }}: {{ account.keep_chats_archived ? t('accounts.keepChatsArchivedOn') : t('accounts.keepChatsArchivedOff') }}
            </span>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span v-if="account.message_count" class="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{{ account.message_count }}</span>
          <UIcon name="i-lucide-chevron-right" class="size-4 text-slate-600" />
        </div>
      </div>

      <div v-if="total > pageSize" class="flex justify-center py-3 border-t border-slate-200 dark:border-slate-800">
        <UPagination v-model:page="page" :total="total" :items-per-page="pageSize" />
      </div>
    </div>

    <!-- Desktop table -->
    <div v-if="!loading && accounts.length > 0" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto hidden lg:block">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-200 dark:border-slate-700 text-left text-xs text-slate-500 uppercase tracking-wider">
            <th class="px-4 py-3 font-medium">ID</th>
            <th class="px-4 py-3 font-medium">{{ t("accounts.pushName") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("accounts.phoneNumber") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("accounts.status") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("accounts.lastSeen") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("accounts.accountType") }}</th>
            <th v-if="authStore.isLeader" class="px-4 py-3 font-medium">{{ t("accounts.assignedMembers") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("accounts.tags") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("accounts.keepChatsArchived") }}</th>
            <th class="px-4 py-3 font-medium text-right">{{ t("accounts.messageCount") }}</th>
            <th class="px-4 py-3 w-10" />
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="account in accounts"
            :key="account.id"
            class="border-b border-slate-200 dark:border-slate-800 last:border-b-0 transition-colors duration-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            @click="navigateTo(`/accounts/${account.id}/chats`)"
          >
            <td class="px-4 py-3 text-slate-500 dark:text-slate-400 tabular-nums">{{ account.id }}</td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-3">
                <div class="relative shrink-0">
                  <UAvatar :src="account.avatar" :alt="account.push_name" size="sm" />
                  <span
                    class="absolute bottom-0 right-0 size-2 rounded-full border-2 border-white dark:border-slate-900"
                    :class="account.status === 'connected' ? 'bg-green-500' : 'bg-slate-600'"
                  />
                </div>
                <span class="font-medium text-slate-700 dark:text-slate-200 truncate">{{ account.push_name || account.phone_number }}</span>
              </div>
            </td>
            <td class="px-4 py-3 text-slate-500 dark:text-slate-400">{{ account.phone_number }}</td>
            <td class="px-4 py-3">
              <UBadge
                :color="account.status === 'connected' ? 'success' : 'neutral'"
                variant="subtle"
                size="sm"
                :label="account.status === 'connected' ? t('accounts.connected') : t('accounts.disconnected')"
              />
            </td>
            <td class="px-4 py-3 text-xs whitespace-nowrap">
              <span v-if="account.is_online" class="text-green-400">{{ t('accounts.online') }}</span>
              <span v-else class="text-slate-500 dark:text-slate-400">{{ account.last_seen ? formatRelativeTime(account.last_seen) : '-' }}</span>
            </td>
            <td class="px-4 py-3">
              <UBadge
                :color="isBusiness(account.platform) ? 'primary' : 'neutral'"
                variant="subtle"
                size="sm"
                :label="isBusiness(account.platform) ? t('accounts.business') : t('accounts.regular')"
              />
            </td>
            <td v-if="authStore.isLeader" class="px-4 py-3">
              <div v-if="getAssignedMembers(account.id).length > 0" class="flex flex-wrap gap-1">
                <UBadge
                  v-for="memberName in getAssignedMembers(account.id)"
                  :key="memberName"
                  color="primary"
                  variant="subtle"
                  size="xs"
                  :label="memberName"
                />
              </div>
              <span v-else class="text-slate-500 text-xs">{{ t("accounts.unassigned") }}</span>
            </td>
            <td class="px-4 py-3">
              <div class="flex flex-wrap gap-1">
                <UBadge
                  v-for="tag in account.tags"
                  :key="tag"
                  color="neutral"
                  variant="subtle"
                  size="xs"
                  :label="tag"
                />
                <span v-if="!account.tags?.length" class="text-slate-600">-</span>
              </div>
            </td>
            <td class="px-4 py-3">
              <UBadge
                :color="account.keep_chats_archived ? 'warning' : 'neutral'"
                variant="subtle"
                size="sm"
                :label="account.keep_chats_archived ? t('accounts.keepChatsArchivedOn') : t('accounts.keepChatsArchivedOff')"
              />
            </td>
            <td class="px-4 py-3 text-right text-slate-500 dark:text-slate-400 tabular-nums">{{ account.message_count }}</td>
            <td class="px-4 py-3 text-right">
              <UIcon name="i-lucide-chevron-right" class="size-4 text-slate-600" />
            </td>
          </tr>
        </tbody>
      </table>

      <div v-if="total > pageSize" class="flex justify-center py-3 border-t border-slate-200 dark:border-slate-800">
        <UPagination v-model:page="page" :total="total" :items-per-page="pageSize" />
      </div>
    </div>
  </div>
</template>
