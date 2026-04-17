<script setup lang="ts">
import type { ActivityLog, Member, OperationType } from "~/types/api";

const { t } = useI18n();
const api = useApi();
const toast = useToast();
const route = useRoute();
const router = useRouter();

// Pagination
const page = ref(Number(route.query.page) || 1);
const pageSize = 20;
const total = ref(0);
const loading = ref(true);
const logs = ref<ActivityLog[]>([]);

// Filters
const members = ref<Member[]>([]);
const selectedAgentId = ref<number | "">("");
const selectedType = ref<OperationType | "">("");
const startDate = ref("");
const endDate = ref("");

// Expand
const expandedId = ref<number | null>(null);

const operationTypes: OperationType[] = ["send", "revoke", "delete", "archive", "unarchive"];

const operationBadgeColor: Record<OperationType, string> = {
  send: "info",
  revoke: "warning",
  delete: "error",
  archive: "neutral",
  unarchive: "neutral",
};

function toggleExpand(id: number) {
  expandedId.value = expandedId.value === id ? null : id;
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${mm}/${dd} ${hh}:${mi}`;
}

function tailJid(jid: string | undefined): string {
  if (!jid) return "";
  const phone = jid.replace(/@.*$/, "");
  return phone.slice(-4);
}

function getSummary(log: ActivityLog): string {
  const v = log.after_value || {};
  switch (log.operation_type) {
    case "send":
      return t("activityLogs.sendSummary", {
        mediaType: (v.media_type as string) || "text",
        jid: tailJid(v.to_jid as string),
      });
    case "revoke":
      return t("activityLogs.revokeSummary", {
        messageId: (v.message_id as string) || "?",
      });
    case "delete":
      return t("activityLogs.deleteSummary", {
        messageId: (v.message_id as string) || "?",
      });
    case "archive":
      return t("activityLogs.archiveSummary", {
        jid: tailJid(v.jid as string),
      });
    case "unarchive":
      return t("activityLogs.unarchiveSummary", {
        jid: tailJid(v.jid as string),
      });
    default:
      return "";
  }
}

async function fetchMembers() {
  try {
    const res = await api.get<{ list: Member[] }>("/members");
    members.value = res.data.list;
  } catch {
    // silent
  }
}

async function fetchLogs() {
  loading.value = true;
  try {
    const params: Record<string, unknown> = {
      page: page.value,
      page_size: pageSize,
    };
    if (selectedAgentId.value) params.agent_id = selectedAgentId.value;
    if (selectedType.value) params.operation_type = selectedType.value;
    if (startDate.value) params.start_time = startDate.value;
    if (endDate.value) params.end_time = endDate.value;

    const res = await api.getPaginated<ActivityLog>("/activity-logs", params);
    logs.value = res.data.list;
    total.value = res.data.total;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  if (page.value === 1) {
    fetchLogs();
  } else {
    page.value = 1;
  }
}

watch(page, (v) => {
  router.replace({ query: { ...route.query, page: v > 1 ? String(v) : undefined } });
  fetchLogs();
});

onMounted(() => {
  fetchMembers();
  fetchLogs();
});
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-semibold text-slate-700 dark:text-slate-200 lg:hidden">
        {{ t("activityLogs.title") }}
      </h1>
    </div>

    <!-- Filter bar -->
    <div class="flex flex-wrap items-end gap-3 mb-4">
      <!-- Member select -->
      <div class="w-40">
        <select
          v-model="selectedAgentId"
          class="w-full h-9 px-3 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200"
        >
          <option value="">{{ t("activityLogs.allMembers") }}</option>
          <option v-for="m in members" :key="m.id" :value="m.id">{{ m.username }}</option>
        </select>
      </div>

      <!-- Operation type select -->
      <div class="w-36">
        <select
          v-model="selectedType"
          class="w-full h-9 px-3 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200"
        >
          <option value="">{{ t("activityLogs.allTypes") }}</option>
          <option v-for="op in operationTypes" :key="op" :value="op">{{ t(`activityLogs.${op}`) }}</option>
        </select>
      </div>

      <!-- Start date -->
      <div>
        <input
          v-model="startDate"
          type="date"
          class="h-9 px-3 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200"
        />
      </div>

      <!-- End date -->
      <div>
        <input
          v-model="endDate"
          type="date"
          class="h-9 px-3 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200"
        />
      </div>

      <!-- Search button -->
      <UButton :label="t('activityLogs.query')" icon="i-lucide-search" size="sm" @click="handleSearch" />
    </div>

    <!-- Loading -->
    <div v-if="loading" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <ListSkeleton />
    </div>

    <!-- Empty -->
    <div
      v-else-if="logs.length === 0"
      class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center py-20 text-slate-500"
    >
      <UIcon name="i-lucide-file-text" class="size-12 mb-3" />
      <p class="text-sm">{{ t("common.noData") }}</p>
    </div>

    <!-- Table -->
    <div v-else class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-200 dark:border-slate-700 text-left text-xs text-slate-500 uppercase tracking-wider">
            <th class="px-4 py-3 font-medium">{{ t("activityLogs.time") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("activityLogs.agent") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("activityLogs.operationType") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("activityLogs.summary") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("activityLogs.ip") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("activityLogs.status") }}</th>
            <th class="px-4 py-3 w-10" />
          </tr>
        </thead>
        <tbody>
          <template v-for="log in logs" :key="log.id">
            <tr
              class="border-b border-slate-200 dark:border-slate-800 last:border-b-0 transition-colors duration-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              @click="toggleExpand(log.id)"
            >
              <td class="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{{ formatTime(log.created_at) }}</td>
              <td class="px-4 py-3 font-medium text-slate-700 dark:text-slate-200">{{ log.agent_name }}</td>
              <td class="px-4 py-3">
                <UBadge :color="operationBadgeColor[log.operation_type]" variant="subtle" size="xs" :label="t(`activityLogs.${log.operation_type}`)" />
              </td>
              <td class="px-4 py-3 text-slate-500 dark:text-slate-400 max-w-xs truncate">{{ getSummary(log) }}</td>
              <td class="px-4 py-3 text-slate-500 dark:text-slate-400 font-mono text-xs">{{ log.ip_address }}</td>
              <td class="px-4 py-3">
                <UBadge
                  :color="log.status === 'success' ? 'success' : 'error'"
                  variant="subtle"
                  size="xs"
                  :label="log.status === 'success' ? t('activityLogs.success') : t('activityLogs.failed')"
                />
              </td>
              <td class="px-4 py-3 text-right">
                <UIcon
                  name="i-lucide-chevron-down"
                  class="size-4 text-slate-500 transition-transform duration-200"
                  :class="expandedId === log.id ? 'rotate-180' : ''"
                />
              </td>
            </tr>

            <!-- Expanded detail -->
            <tr v-if="expandedId === log.id">
              <td colspan="7" class="bg-slate-50 dark:bg-slate-950 px-6 py-4">
                <h3 class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{{ t("activityLogs.detail") }}</h3>
                <dl class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2">
                  <div v-for="(val, key) in log.after_value" :key="key">
                    <dt class="text-xs text-slate-500 dark:text-slate-400">{{ key }}</dt>
                    <dd class="text-sm text-slate-600 dark:text-slate-300 break-all">{{ val }}</dd>
                  </div>
                </dl>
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
