<script setup lang="ts">
import type { Account, Member } from "~/types/api";

const { t } = useI18n();
const route = useRoute();
const api = useApi();
const toast = useToast();

const memberId = route.params.id as string;

const loading = ref(true);
const member = ref<Member | null>(null);
const members = ref<Member[]>([]);
const assignedAccounts = ref<Account[]>([]);
const allAccounts = ref<Account[]>([]);
const accountAssignments = ref<Map<number, string[]>>(new Map());

// Assign modal
const showAssignModal = ref(false);
const selectedIds = ref<Set<number>>(new Set());
const assigning = ref(false);
const searchKeyword = ref("");

const unassignedAccounts = computed(() => {
  const assignedIds = new Set(assignedAccounts.value.map((a) => a.id));
  return allAccounts.value.filter((a) => !assignedIds.has(a.id));
});

const filteredUnassigned = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase();
  if (!kw) return unassignedAccounts.value;
  return unassignedAccounts.value.filter(
    (a) => (a.push_name || "").toLowerCase().includes(kw) || a.phone_number.includes(kw),
  );
});

const freeAccounts = computed(() =>
  filteredUnassigned.value.filter((a) => !getAssignedMembers(a.id).length),
);
const otherAssignedAccounts = computed(() =>
  filteredUnassigned.value.filter((a) => getAssignedMembers(a.id).length > 0),
);

function getAssignedMembers(accountId: number): string[] {
  return accountAssignments.value.get(accountId) ?? [];
}

async function fetchData() {
  loading.value = true;
  try {
    const [membersRes, assignedRes, allRes] = await Promise.all([
      api.get<{ list: Member[] }>("/members"),
      api.getPaginated<Account>(`/members/${memberId}/accounts`, { page: 1, page_size: 100 }),
      api.getPaginated<Account>("/accounts", { page: 1, page_size: 100 }),
    ]);
    members.value = membersRes.data.list;
    member.value = members.value.find((m) => String(m.id) === memberId) || null;
    allAccounts.value = allRes.data.list ?? [];

    // Cross-reference: member accounts endpoint may return sparse objects,
    // use full account data from /accounts by matching IDs
    const assignedRaw = assignedRes.data.list ?? [];
    const assignedIds = new Set(assignedRaw.map((a: any) => a.account_id ?? a.id));
    assignedAccounts.value = allAccounts.value.filter((a) => assignedIds.has(a.id));

    // Fetch other members' assignments to show who else has each account
    const otherMembers = members.value.filter((m) => String(m.id) !== memberId);
    const results = await Promise.all(
      otherMembers.map((m) =>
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
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loading.value = false;
  }
}

async function removeAccount(accountId: number) {
  try {
    await api.del(`/members/${memberId}/accounts`, { account_ids: [accountId] });
    assignedAccounts.value = assignedAccounts.value.filter((a) => a.id !== accountId);
    toast.add({ title: t("memberAccounts.removed"), color: "success" });
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  }
}

function openAssignModal() {
  selectedIds.value = new Set();
  searchKeyword.value = "";
  showAssignModal.value = true;
}

function toggleSelection(id: number) {
  const s = new Set(selectedIds.value);
  if (s.has(id)) s.delete(id);
  else s.add(id);
  selectedIds.value = s;
}

async function handleAssign() {
  if (selectedIds.value.size === 0) return;
  assigning.value = true;
  try {
    await api.post(`/members/${memberId}/accounts`, {
      account_ids: Array.from(selectedIds.value),
    });
    toast.add({ title: t("memberAccounts.assigned"), color: "success" });
    showAssignModal.value = false;
    await fetchData();
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    assigning.value = false;
  }
}

onMounted(fetchData);
</script>

<template>
  <div>
    <!-- Header -->
    <div class="flex items-center gap-3 mb-4">
      <UButton
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        size="sm"
        to="/members"
      />
      <h1 class="text-xl font-semibold text-slate-700 dark:text-slate-200">
        {{ t("memberAccounts.title", { name: member?.username || memberId }) }}
      </h1>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      <ListSkeleton />
    </div>

    <template v-else>
      <!-- Assigned Accounts -->
      <div class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden mb-4">
        <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 class="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {{ t("memberAccounts.assigned") }} ({{ assignedAccounts.length }})
          </h2>
          <UButton
            :label="t('memberAccounts.addAssign')"
            icon="i-lucide-plus"
            color="primary"
            variant="soft"
            size="xs"
            @click="openAssignModal"
          />
        </div>

        <div v-if="assignedAccounts.length === 0" class="flex flex-col items-center justify-center py-12 text-slate-500">
          <UIcon name="i-lucide-smartphone" class="size-10 mb-2" />
          <p class="text-sm">{{ t("common.noData") }}</p>
        </div>

        <div
          v-for="(account, idx) in assignedAccounts"
          :key="account.id"
          class="flex items-center gap-3 px-4 py-3 transition-colors duration-200 hover:bg-slate-100/50 dark:hover:bg-slate-800/50"
          :class="idx < assignedAccounts.length - 1 ? 'border-b border-slate-200 dark:border-slate-800' : ''"
        >
          <div class="relative shrink-0">
            <UAvatar :src="account.avatar" :alt="account.push_name" size="sm" />
            <span
              class="absolute bottom-0 right-0 size-2 rounded-full border-2 border-white dark:border-slate-900"
              :class="account.status === 'connected' ? 'bg-green-500' : 'bg-slate-600'"
            />
          </div>
          <div class="flex-1 min-w-0">
            <p class="truncate font-medium text-slate-700 dark:text-slate-200 text-sm">{{ account.push_name || account.phone_number }}</p>
            <p class="truncate text-xs text-slate-500">{{ account.phone_number }}</p>
          </div>
          <UButton
            :label="t('memberAccounts.remove')"
            color="error"
            variant="ghost"
            size="xs"
            icon="i-lucide-x"
            @click="removeAccount(account.id)"
          />
        </div>
      </div>
    </template>

    <!-- Assign Modal -->
    <UModal v-model:open="showAssignModal">
      <template #content>
        <div class="p-6">
          <h3 class="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4">
            {{ t("memberAccounts.addAssign") }}
          </h3>

          <!-- Search -->
          <UInput
            v-model="searchKeyword"
            :placeholder="t('memberAccounts.searchAccounts')"
            icon="i-lucide-search"
            class="mb-3"
          />

          <div v-if="unassignedAccounts.length === 0" class="py-8 text-center text-slate-500 text-sm">
            {{ t("memberAccounts.allAssigned") }}
          </div>

          <div v-else-if="filteredUnassigned.length === 0" class="py-8 text-center text-slate-500 text-sm">
            {{ t("common.noData") }}
          </div>

          <div v-else class="max-h-80 overflow-y-auto">
            <!-- Free accounts -->
            <template v-if="freeAccounts.length">
              <p class="px-3 pt-2 pb-1 text-xs font-medium text-slate-500 uppercase tracking-wider">
                {{ t("memberAccounts.unassigned") }} ({{ freeAccounts.length }})
              </p>
              <div class="space-y-0.5">
                <div
                  v-for="account in freeAccounts"
                  :key="account.id"
                  class="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors duration-200"
                  :class="selectedIds.has(account.id) ? 'bg-primary-500/10' : 'hover:bg-slate-100 dark:hover:bg-slate-800'"
                  @click="toggleSelection(account.id)"
                >
                  <UCheckbox :model-value="selectedIds.has(account.id)" @click.stop="toggleSelection(account.id)" />
                  <UAvatar :src="account.avatar" :alt="account.push_name" size="xs" />
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{{ account.push_name || account.phone_number }}</p>
                    <span class="truncate text-xs text-slate-500">{{ account.phone_number }}</span>
                  </div>
                  <UBadge
                    :color="account.status === 'connected' ? 'success' : 'neutral'"
                    variant="subtle"
                    size="xs"
                    :label="account.status === 'connected' ? t('accounts.connected') : t('accounts.disconnected')"
                  />
                </div>
              </div>
            </template>

            <!-- Assigned to others -->
            <template v-if="otherAssignedAccounts.length">
              <p class="px-3 pt-3 pb-1 text-xs font-medium text-slate-500 uppercase tracking-wider">
                {{ t("memberAccounts.assignedToOthers") }} ({{ otherAssignedAccounts.length }})
              </p>
              <div class="space-y-0.5">
                <div
                  v-for="account in otherAssignedAccounts"
                  :key="account.id"
                  class="flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors duration-200"
                  :class="selectedIds.has(account.id) ? 'bg-primary-500/10' : 'hover:bg-slate-100 dark:hover:bg-slate-800'"
                  @click="toggleSelection(account.id)"
                >
                  <UCheckbox :model-value="selectedIds.has(account.id)" @click.stop="toggleSelection(account.id)" />
                  <UAvatar :src="account.avatar" :alt="account.push_name" size="xs" />
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{{ account.push_name || account.phone_number }}</p>
                    <div class="flex items-center gap-2">
                      <span class="truncate text-xs text-slate-500">{{ account.phone_number }}</span>
                      <span class="shrink-0 text-xs text-amber-400">
                        {{ t("memberAccounts.assignedTo", { names: getAssignedMembers(account.id).join(", ") }) }}
                      </span>
                    </div>
                  </div>
                  <UBadge
                    :color="account.status === 'connected' ? 'success' : 'neutral'"
                    variant="subtle"
                    size="xs"
                    :label="account.status === 'connected' ? t('accounts.connected') : t('accounts.disconnected')"
                  />
                </div>
              </div>
            </template>
          </div>

          <div class="flex justify-end gap-2 pt-4 mt-4 border-t border-slate-200 dark:border-slate-700">
            <UButton :label="t('common.cancel')" color="neutral" variant="ghost" @click="showAssignModal = false" />
            <UButton
              :label="t('memberAccounts.confirmAssign', { count: selectedIds.size })"
              color="primary"
              :loading="assigning"
              :disabled="selectedIds.size === 0"
              @click="handleAssign"
            />
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
