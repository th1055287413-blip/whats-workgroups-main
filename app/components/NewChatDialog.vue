<script setup lang="ts">
import type { TabsItem } from "@nuxt/ui";
import type { Chat, Contact } from "~/types/api";

const props = defineProps<{ accountId: string }>();
const emit = defineEmits<{ sent: [jid: string, name: string] }>();

const open = defineModel<boolean>("open", { default: false });

const { t } = useI18n();
const api = useApi();
const toast = useToast();

// Tabs
const tabs: TabsItem[] = [
  {
    label: t("chat.manualInput"),
    icon: "i-lucide-keyboard",
    value: "manual",
    slot: "manual" as const,
  },
  {
    label: t("chat.fromContacts"),
    icon: "i-lucide-contact",
    value: "contacts",
    slot: "contacts" as const,
  },
];
const activeTab = ref("manual");

// Country codes
const countryCodes = [
  { code: "+852", label: "🇭🇰 +852" },
  { code: "+86", label: "🇨🇳 +86" },
  { code: "+886", label: "🇹🇼 +886" },
  { code: "+1", label: "🇺🇸 +1" },
  { code: "+44", label: "🇬🇧 +44" },
  { code: "+81", label: "🇯🇵 +81" },
  { code: "+82", label: "🇰🇷 +82" },
  { code: "+65", label: "🇸🇬 +65" },
  { code: "+60", label: "🇲🇾 +60" },
  { code: "+66", label: "🇹🇭 +66" },
  { code: "+84", label: "🇻🇳 +84" },
  { code: "+62", label: "🇮🇩 +62" },
  { code: "+63", label: "🇵🇭 +63" },
  { code: "+91", label: "🇮🇳 +91" },
  { code: "+61", label: "🇦🇺 +61" },
  { code: "+33", label: "🇫🇷 +33" },
  { code: "+49", label: "🇩🇪 +49" },
  { code: "+39", label: "🇮🇹 +39" },
  { code: "+34", label: "🇪🇸 +34" },
  { code: "+7", label: "🇷🇺 +7" },
  { code: "+55", label: "🇧🇷 +55" },
  { code: "+52", label: "🇲🇽 +52" },
  { code: "+971", label: "🇦🇪 +971" },
  { code: "+966", label: "🇸🇦 +966" },
  { code: "+234", label: "🇳🇬 +234" },
  { code: "+27", label: "🇿🇦 +27" },
  { code: "+254", label: "🇰🇪 +254" },
];

// Manual input state
const selectedCode = ref("+852");
const phoneNumber = ref("");

// Contact state
const contacts = ref<Contact[]>([]);
const contactSearch = ref("");
const loadingContacts = ref(false);
const selectedContact = ref<Contact | null>(null);

// Shared state
const message = ref("");
const sending = ref(false);

const filteredContacts = computed(() => {
  if (!contactSearch.value) return contacts.value;
  const q = contactSearch.value.toLowerCase();
  return contacts.value.filter(
    (c) =>
      c.push_name?.toLowerCase().includes(q) ||
      c.full_name?.toLowerCase().includes(q) ||
      c.phone?.includes(q),
  );
});

const resolvedPhone = computed(() => {
  if (activeTab.value === "contacts") {
    return selectedContact.value ? jidToPhone(selectedContact.value.jid) : "";
  }
  const digits = phoneNumber.value.replace(/\D/g, "");
  if (!digits) return "";
  const code = selectedCode.value.replace("+", "");
  return `${code}${digits}`;
});

const resolvedName = computed(() => {
  if (activeTab.value === "contacts" && selectedContact.value) {
    return (
      selectedContact.value.push_name ||
      selectedContact.value.full_name ||
      selectedContact.value.phone
    );
  }
  return resolvedPhone.value;
});

async function fetchContacts() {
  loadingContacts.value = true;
  try {
    const res = await api.getPaginated<Contact>(`/accounts/${props.accountId}/contacts`, {
      page: 1,
      page_size: 200,
    });
    contacts.value = res.data.list ?? [];
  } catch {
    contacts.value = [];
  } finally {
    loadingContacts.value = false;
  }
}

function onTabChange(val: string | number) {
  activeTab.value = String(val);
  if (activeTab.value === "contacts" && contacts.value.length === 0) {
    fetchContacts();
  }
}

function validate(): string | null {
  if (activeTab.value === "manual") {
    if (!phoneNumber.value.replace(/\D/g, "")) return t("chat.phoneRequired");
  } else {
    if (!selectedContact.value) return t("chat.contactRequired");
  }
  if (!message.value.trim()) return t("chat.messageRequired");
  return null;
}

async function send() {
  const err = validate();
  if (err) {
    toast.add({ title: err, color: "error" });
    return;
  }
  sending.value = true;
  try {
    // Step 1: create or get existing chat
    const chatRes = await api.post<Chat>(`/accounts/${props.accountId}/chats`, {
      phone: resolvedPhone.value,
    });
    const chat = chatRes.data;

    // Step 2: send message
    await api.post(`/accounts/${props.accountId}/send`, {
      to_jid: chat.jid,
      content: message.value.trim(),
    });

    toast.add({ title: t("chat.newChatSuccess"), color: "success" });
    emit("sent", chat.jid, chat.name || resolvedName.value);
    open.value = false;
    resetState();
  } catch {
    toast.add({ title: t("chat.sendError"), color: "error" });
  } finally {
    sending.value = false;
  }
}

function resetState() {
  phoneNumber.value = "";
  message.value = "";
  selectedContact.value = null;
  contactSearch.value = "";
}

function handlePhoneKeydown(e: KeyboardEvent) {
  if (e.key === "Enter") {
    e.preventDefault();
    send();
  }
}
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'sm:max-w-lg' }">
    <template #content>
      <div class="flex flex-col max-h-[80dvh]">
        <!-- Header -->
        <div class="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <h3 class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ t("chat.newChat") }}</h3>
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="xs" @click="open = false" />
        </div>

        <!-- Tabs -->
        <UTabs
          :items="tabs"
          :model-value="activeTab"
          variant="link"
          :ui="{ trigger: 'grow' }"
          class="px-4 pt-3"
          @update:model-value="onTabChange"
        >
          <template #manual>
            <div class="py-3 space-y-3">
              <label class="block text-xs text-slate-500 dark:text-slate-400">{{ t("chat.phoneNumber") }}</label>
              <div class="flex gap-2">
                <select
                  v-model="selectedCode"
                  class="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2 py-2 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-primary-500 w-28 shrink-0"
                >
                  <option v-for="cc in countryCodes" :key="cc.code" :value="cc.code">
                    {{ cc.label }}
                  </option>
                </select>
                <input
                  v-model="phoneNumber"
                  type="tel"
                  inputmode="numeric"
                  :placeholder="t('chat.phoneNumber')"
                  class="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 placeholder-slate-500 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30"
                  @keydown="handlePhoneKeydown"
                />
              </div>
            </div>
          </template>

          <template #contacts>
            <div class="py-3 space-y-3">
              <!-- Search -->
              <div class="relative">
                <UIcon name="i-lucide-search" class="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
                <input
                  v-model="contactSearch"
                  type="text"
                  :placeholder="t('chat.searchContacts')"
                  class="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 py-2 pl-8 pr-3 text-sm text-slate-700 dark:text-slate-200 placeholder-slate-500 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30"
                />
              </div>

              <!-- Contact list -->
              <div class="max-h-52 overflow-y-auto -mx-1">
                <div v-if="loadingContacts" class="flex justify-center py-6">
                  <UIcon name="i-lucide-loader-2" class="size-5 animate-spin text-slate-500" />
                </div>

                <div v-else-if="filteredContacts.length === 0" class="py-6 text-center text-sm text-slate-500">
                  {{ t("chat.noContacts") }}
                </div>

                <button
                  v-for="contact in filteredContacts"
                  :key="contact.jid"
                  type="button"
                  class="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-left transition-colors"
                  :class="selectedContact?.jid === contact.jid
                    ? 'bg-green-500/10 border border-green-500/30'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'"
                  @click="selectedContact = selectedContact?.jid === contact.jid ? null : contact"
                >
                  <UAvatar :src="contact.avatar" :alt="contact.push_name || contact.phone" size="sm" />
                  <div class="min-w-0 flex-1">
                    <p class="text-sm text-slate-700 dark:text-slate-200 truncate">
                      {{ contact.push_name || contact.full_name || contact.phone }}
                    </p>
                    <p class="text-xs text-slate-500 truncate">{{ contact.phone }}</p>
                  </div>
                  <UIcon
                    v-if="selectedContact?.jid === contact.jid"
                    name="i-lucide-check-circle"
                    class="size-5 text-green-400 shrink-0"
                  />
                </button>
              </div>
            </div>
          </template>
        </UTabs>

        <!-- Message input + send (shared) -->
        <div class="px-4 pb-4 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-3">
          <label class="block text-xs text-slate-500 dark:text-slate-400">{{ t("chat.messageContent") }}</label>
          <textarea
            v-model="message"
            rows="3"
            :placeholder="t('chat.messagePlaceholder')"
            class="w-full resize-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 placeholder-slate-500 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/30"
          />
          <div class="flex justify-end">
            <UButton
              icon="i-lucide-send"
              :label="t('chat.sendMessage')"
              color="primary"
              :loading="sending"
              @click="send"
            />
          </div>
        </div>
      </div>
    </template>
  </UModal>
</template>
