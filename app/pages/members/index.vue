<script setup lang="ts">
import type { CreateMemberRequest, Member } from "~/types/api";

const { t } = useI18n();
const api = useApi();
const toast = useToast();
const { formatRelativeTime } = useRelativeTime();

const loading = ref(true);
const members = ref<Member[]>([]);

// Create modal
const showFormModal = ref(false);
const formLoading = ref(false);
const formError = ref("");
const form = reactive({
  username: "",
  password: "",
});

// Reset password modal
const showResetPwdModal = ref(false);
const resetPwdMember = ref<Member | null>(null);
const resetPwdLoading = ref(false);
const newPassword = ref("");

// Delete confirm modal
const showDeleteModal = ref(false);
const deletingMember = ref<Member | null>(null);
const deleteLoading = ref(false);

async function fetchMembers() {
  loading.value = true;
  try {
    const res = await api.get<{ list: Member[]; total: number }>("/members");
    members.value = res.data.list;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  form.username = "";
  form.password = "";
  formError.value = "";
  showFormModal.value = true;
}

async function handleSubmitForm() {
  formError.value = "";
  formLoading.value = true;
  try {
    const body: CreateMemberRequest = {
      username: form.username,
      password: form.password,
    };
    await api.post("/members", body);
    toast.add({ title: t("members.created"), color: "success" });
    showFormModal.value = false;
    await fetchMembers();
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    formError.value = msg || t("common.error");
  } finally {
    formLoading.value = false;
  }
}

function openResetPwdModal(member: Member) {
  resetPwdMember.value = member;
  newPassword.value = "";
  showResetPwdModal.value = true;
}

async function handleResetPassword() {
  if (!resetPwdMember.value || newPassword.value.length < 6) return;
  resetPwdLoading.value = true;
  try {
    await api.post(`/members/${resetPwdMember.value.id}/reset-password`, {
      new_password: newPassword.value,
    });
    toast.add({ title: t("members.passwordReset"), color: "success" });
    showResetPwdModal.value = false;
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    resetPwdLoading.value = false;
  }
}

function openDeleteModal(member: Member) {
  deletingMember.value = member;
  showDeleteModal.value = true;
}

async function handleDelete() {
  if (!deletingMember.value) return;
  deleteLoading.value = true;
  try {
    await api.del(`/members/${deletingMember.value.id}`);
    toast.add({ title: t("members.deleted"), color: "success" });
    showDeleteModal.value = false;
    await fetchMembers();
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  } finally {
    deleteLoading.value = false;
  }
}

async function toggleReadOnly(member: Member) {
  const newVal = !member.read_only;
  try {
    await api.put(`/members/${member.id}`, { read_only: newVal });
    member.read_only = newVal;
    toast.add({
      title: t(newVal ? "members.readOnlyEnabled" : "members.readOnlyDisabled"),
      color: "success",
    });
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  }
}

async function toggleStatus(member: Member) {
  const newStatus = member.status === "active" ? "inactive" : "active";
  try {
    await api.put(`/members/${member.id}`, { status: newStatus });
    member.status = newStatus;
    toast.add({
      title: newStatus === "active" ? t("members.enabled") : t("members.disabled"),
      color: "success",
    });
  } catch (e: unknown) {
    const msg = (e as { data?: { message?: string } })?.data?.message;
    toast.add({ title: msg || t("common.error"), color: "error" });
  }
}

function getActions(member: Member) {
  return [
    [
      {
        label: t("members.resetPassword"),
        icon: "i-lucide-key-round",
        onSelect: () => openResetPwdModal(member),
      },
      {
        label: t("members.assignAccounts"),
        icon: "i-lucide-smartphone",
        onSelect: () => navigateTo(`/members/${member.id}/accounts`),
      },
      {
        label: member.read_only ? t("members.cancelReadOnly") : t("members.setReadOnly"),
        icon: member.read_only ? "i-lucide-lock-open" : "i-lucide-lock",
        onSelect: () => toggleReadOnly(member),
      },
    ],
    [
      {
        label: member.status === "active" ? t("members.disable") : t("members.enable"),
        icon: member.status === "active" ? "i-lucide-user-x" : "i-lucide-user-check",
        onSelect: () => toggleStatus(member),
      },
      {
        label: t("members.removeMember"),
        icon: "i-lucide-trash-2",
        color: "error" as const,
        onSelect: () => openDeleteModal(member),
      },
    ],
  ];
}

onMounted(fetchMembers);
</script>

<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-xl font-semibold text-slate-700 dark:text-slate-200 lg:hidden">
        {{ t("members.title") }}
      </h1>
      <UButton
        :label="t('members.addMember')"
        icon="i-lucide-plus"
        color="primary"
        size="sm"
        @click="openCreateModal"
      />
    </div>

    <!-- Loading -->
    <div v-if="loading" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      <ListSkeleton />
    </div>

    <!-- Empty -->
    <div v-else-if="members.length === 0" class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center py-20 text-slate-500">
      <UIcon name="i-lucide-user-cog" class="size-12 mb-3" />
      <p class="text-sm">{{ t("common.noData") }}</p>
    </div>

    <!-- Member Table -->
    <div v-else class="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-200 dark:border-slate-700 text-left text-xs text-slate-500 uppercase tracking-wider">
            <th class="px-4 py-3 font-medium">{{ t("auth.username") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("accounts.status") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("members.readOnly") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("members.lastLogin") }}</th>
            <th class="px-4 py-3 font-medium">{{ t("members.assignAccounts") }}</th>
            <th class="px-4 py-3 w-10" />
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="member in members"
            :key="member.id"
            class="border-b border-slate-200 dark:border-slate-800 last:border-b-0 transition-colors duration-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <td class="px-4 py-3">
              <div class="flex items-center gap-3">
                <UAvatar :alt="member.username" size="sm" />
                <span class="font-medium text-slate-700 dark:text-slate-200 truncate">{{ member.username }}</span>
              </div>
            </td>
            <td class="px-4 py-3">
              <UBadge
                :color="member.status === 'active' ? 'success' : 'neutral'"
                variant="subtle"
                size="xs"
                :label="member.status === 'active' ? t('members.enable') : t('members.disable')"
              />
            </td>
            <td class="px-4 py-3">
              <UBadge
                :color="member.read_only ? 'warning' : 'neutral'"
                variant="subtle"
                size="xs"
                :label="member.read_only ? t('members.readOnly') : '-'"
              />
            </td>
            <td class="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs whitespace-nowrap">
              {{ member.last_login_at ? formatRelativeTime(member.last_login_at) : '-' }}
            </td>
            <td class="px-4 py-3">
              <UButton
                :label="t('members.assignAccounts')"
                icon="i-lucide-smartphone"
                color="neutral"
                variant="ghost"
                size="xs"
                :to="`/members/${member.id}/accounts`"
              />
            </td>
            <td class="px-4 py-3 text-right">
              <UDropdownMenu :items="getActions(member)">
                <UButton icon="i-lucide-more-vertical" color="neutral" variant="ghost" size="sm" />
              </UDropdownMenu>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create / Edit Modal -->
    <UModal v-model:open="showFormModal">
      <template #content>
        <div class="p-6">
          <h3 class="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4">
            {{ t("members.addMember") }}
          </h3>

          <form class="space-y-4" @submit.prevent="handleSubmitForm">
            <UAlert
              v-if="formError"
              color="error"
              :title="formError"
              icon="i-lucide-alert-circle"
            />

            <div class="space-y-1.5">
              <label class="text-sm font-medium text-slate-500 dark:text-slate-400">{{ t("auth.username") }} *</label>
              <UInput v-model="form.username" :placeholder="t('auth.username')" icon="i-lucide-user" />
            </div>

            <div class="space-y-1.5">
              <label class="text-sm font-medium text-slate-500 dark:text-slate-400">{{ t("auth.password") }} *</label>
              <UInput v-model="form.password" type="password" :placeholder="t('auth.password')" icon="i-lucide-lock" />
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <UButton :label="t('common.cancel')" color="neutral" variant="ghost" @click="showFormModal = false" />
              <UButton type="submit" :label="t('common.confirm')" color="primary" :loading="formLoading" />
            </div>
          </form>
        </div>
      </template>
    </UModal>

    <!-- Reset Password Modal -->
    <UModal v-model:open="showResetPwdModal">
      <template #content>
        <div class="p-6">
          <h3 class="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4">
            {{ t("members.resetPassword") }}
          </h3>
          <p class="text-sm text-slate-500 mb-4">
            {{ resetPwdMember?.username }}
          </p>

          <form class="space-y-4" @submit.prevent="handleResetPassword">
            <div class="space-y-1.5">
              <label class="text-sm font-medium text-slate-500 dark:text-slate-400">{{ t("auth.newPassword") }}</label>
              <UInput v-model="newPassword" type="password" :placeholder="t('auth.newPassword')" icon="i-lucide-key-round" />
            </div>

            <div class="flex justify-end gap-2 pt-2">
              <UButton :label="t('common.cancel')" color="neutral" variant="ghost" @click="showResetPwdModal = false" />
              <UButton type="submit" :label="t('common.confirm')" color="primary" :loading="resetPwdLoading" :disabled="newPassword.length < 6" />
            </div>
          </form>
        </div>
      </template>
    </UModal>

    <!-- Delete Confirm Modal -->
    <UModal v-model:open="showDeleteModal">
      <template #content>
        <div class="p-6">
          <h3 class="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-2">
            {{ t("members.removeMember") }}
          </h3>
          <p class="text-sm text-slate-500 mb-4">
            {{ t("members.removeConfirm") }}
          </p>
          <div class="flex justify-end gap-2">
            <UButton :label="t('common.cancel')" color="neutral" variant="ghost" @click="showDeleteModal = false" />
            <UButton :label="t('common.delete')" color="error" :loading="deleteLoading" @click="handleDelete" />
          </div>
        </div>
      </template>
    </UModal>
  </div>
</template>
