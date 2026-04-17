# Activity Logs Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a leader-only "Activity Logs" page showing audit trails of workgroup member operations.

**Architecture:** Single page at `/activity-logs` with server-side filtered/paginated table, expandable rows for detail. Reuses existing `useApi().getPaginated()` pattern. Filter bar with member dropdown, operation type dropdown, date inputs.

**Tech Stack:** Nuxt 3, Nuxt UI, TypeScript, i18n

---

### Task 1: Add TypeScript types

**Files:**
- Modify: `app/types/api.ts`

**Step 1: Add ActivityLog interface**

Append to `app/types/api.ts`:

```typescript
// Activity Log
export type OperationType = "send" | "revoke" | "delete" | "archive" | "unarchive";

export interface ActivityLog {
  id: number;
  operation_type: OperationType;
  agent_id: number;
  workgroup_id: number;
  agent_name: string;
  resource_type: string;
  resource_id: string;
  after_value: Record<string, unknown>;
  ip_address: string;
  status: string;
  created_at: string;
}
```

**Step 2: Commit**

```bash
git add app/types/api.ts
git commit -m "feat: add ActivityLog type definition"
```

---

### Task 2: Add i18n translations

**Files:**
- Modify: `i18n/locales/zh-TW.json`
- Modify: `i18n/locales/en.json`

**Step 1: Add zh-TW translations**

Add `"activityLogs"` key and `"nav.activityLogs"` to `zh-TW.json`:

In `nav` section add:
```json
"activityLogs": "操作紀錄"
```

Add new top-level section:
```json
"activityLogs": {
  "title": "操作紀錄",
  "agent": "操作者",
  "operationType": "操作類型",
  "summary": "摘要",
  "ip": "IP 位址",
  "status": "狀態",
  "time": "時間",
  "startDate": "開始日期",
  "endDate": "結束日期",
  "allMembers": "全部組員",
  "allTypes": "全部類型",
  "query": "查詢",
  "success": "成功",
  "failed": "失敗",
  "send": "發送訊息",
  "revoke": "收回訊息",
  "delete": "刪除訊息",
  "archive": "封存聊天",
  "unarchive": "解封聊天",
  "sendSummary": "發送 {mediaType} 訊息到 ...{jid}",
  "revokeSummary": "收回訊息 #{messageId}",
  "deleteSummary": "刪除訊息 #{messageId}",
  "archiveSummary": "封存聊天 ...{jid}",
  "unarchiveSummary": "解封聊天 ...{jid}",
  "detail": "詳細資訊"
}
```

**Step 2: Add en translations**

In `nav` section add:
```json
"activityLogs": "Activity Logs"
```

Add new top-level section:
```json
"activityLogs": {
  "title": "Activity Logs",
  "agent": "Agent",
  "operationType": "Operation",
  "summary": "Summary",
  "ip": "IP Address",
  "status": "Status",
  "time": "Time",
  "startDate": "Start Date",
  "endDate": "End Date",
  "allMembers": "All Members",
  "allTypes": "All Types",
  "query": "Search",
  "success": "Success",
  "failed": "Failed",
  "send": "Send Message",
  "revoke": "Revoke Message",
  "delete": "Delete Message",
  "archive": "Archive Chat",
  "unarchive": "Unarchive Chat",
  "sendSummary": "Send {mediaType} message to ...{jid}",
  "revokeSummary": "Revoke message #{messageId}",
  "deleteSummary": "Delete message #{messageId}",
  "archiveSummary": "Archive chat ...{jid}",
  "unarchiveSummary": "Unarchive chat ...{jid}",
  "detail": "Details"
}
```

**Step 3: Commit**

```bash
git add i18n/locales/zh-TW.json i18n/locales/en.json
git commit -m "feat: add activity logs i18n translations"
```

---

### Task 3: Add route guard and sidebar entry

**Files:**
- Modify: `app/middleware/auth.global.ts` (add leader guard for `/activity-logs`)
- Modify: `app/components/layout/AppSidebar.vue` (add nav item)
- Modify: `app/components/layout/BottomNav.vue` (add nav item)

**Step 1: Update auth middleware**

In `app/middleware/auth.global.ts`, after the existing `/members` guard (line 15-17), add:

```typescript
  if (to.path.startsWith("/activity-logs") && !auth.isLeader) {
    return navigateTo("/accounts");
  }
```

**Step 2: Update sidebar and bottom nav**

In both `AppSidebar.vue` and `BottomNav.vue`, in the `navItems` computed, inside the `if (auth.isLeader)` block (after the members push), add:

```typescript
    items.push({ label: t("nav.activityLogs"), icon: "i-lucide-file-text", to: "/activity-logs" });
```

The `if (auth.isLeader)` block should now push two items (members + activityLogs).

**Step 3: Commit**

```bash
git add app/middleware/auth.global.ts app/components/layout/AppSidebar.vue app/components/layout/BottomNav.vue
git commit -m "feat: add activity-logs route guard and sidebar entry"
```

---

### Task 4: Create the activity-logs page

**Files:**
- Create: `app/pages/activity-logs.vue`

**Step 1: Create page file**

Create `app/pages/activity-logs.vue` with the full implementation:

```vue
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
const selectedAgentId = ref<number | undefined>(undefined);
const selectedType = ref<OperationType | undefined>(undefined);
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
  page.value = 1;
  fetchLogs();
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
          <option :value="undefined">{{ t("activityLogs.allMembers") }}</option>
          <option v-for="m in members" :key="m.id" :value="m.id">{{ m.username }}</option>
        </select>
      </div>

      <!-- Operation type select -->
      <div class="w-36">
        <select
          v-model="selectedType"
          class="w-full h-9 px-3 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-700 dark:text-slate-200"
        >
          <option :value="undefined">{{ t("activityLogs.allTypes") }}</option>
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
```

**Step 2: Commit**

```bash
git add app/pages/activity-logs.vue
git commit -m "feat: add activity logs page"
```

---

### Task 5: Verify

**Step 1: Run dev server and verify**

```bash
pnpm dev
```

Check:
- [ ] `/activity-logs` page loads for leader
- [ ] Non-leader is redirected to `/accounts`
- [ ] Sidebar shows "操作紀錄" only for leader
- [ ] Filter bar renders (member dropdown, type dropdown, dates, search button)
- [ ] Table renders with correct columns
- [ ] Clicking a row expands to show after_value details
- [ ] Pagination works and syncs to URL
- [ ] i18n switching works (zh-TW / en)
