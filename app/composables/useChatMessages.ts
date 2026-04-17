import type { SSEPayload } from "~/composables/useSSE";
import type { Message, ReferralProfile } from "~/types/api";

export function useChatMessages(accountId: Ref<string>, jid: Ref<string>) {
  const { t } = useI18n();
  const api = useApi();
  const toast = useToast();
  const { isReadOnly } = storeToRefs(useAuthStore());
  const {
    config: translationConfig,
    fetchConfig,
    translateMessage,
    translateText,
    translatePendingMessages,
  } = useTranslation();

  const config = useRuntimeConfig();
  const authToken = useCookie("auth_token");

  const chatName = computed(() => {
    const route = useRoute();
    return (route.query.name as string) || jidToPhone(jid.value);
  });

  const messages = ref<Message[]>([]);
  const page = ref(1);
  const pageSize = 30;
  const hasMore = ref(true);
  const loadingMore = ref(false);
  const loading = ref(true);

  const inputText = ref("");
  const sending = ref(false);
  const sendError = ref("");

  const scrollContainer = ref<HTMLElement | null>(null);
  const fileInput = ref<HTMLInputElement | null>(null);

  // Media upload state
  const pendingFile = ref<File | null>(null);
  const pendingPreview = ref<string | null>(null);
  const pendingMediaType = ref<"image" | "video" | "audio" | "document">("image");
  const uploading = ref(false);
  const caption = ref("");

  // Referral dialog state
  const showReferralDialog = ref(false);
  const referralProfile = ref<ReferralProfile | null>(null);
  const referralLoading = ref(false);
  const referralError = ref("");
  const selectedReferralLanguage = ref("ms");

  const referralLanguageOptions = [
    { label: "Bahasa Melayu (马来语)", value: "ms" },
    { label: "English (英语/新加坡)", value: "en" },
    { label: "简体中文", value: "zh" },
  ];

  const finalReferralShareUrl = computed(() => {
    if (!referralProfile.value?.share_url) return "";

    try {
      const url = new URL(referralProfile.value.share_url);
      url.searchParams.set("lang", selectedReferralLanguage.value);
      return url.toString();
    } catch {
      const separator = referralProfile.value.share_url.includes("?") ? "&" : "?";
      return `${referralProfile.value.share_url}${separator}lang=${selectedReferralLanguage.value}`;
    }
  });

  const acceptTypes =
    "image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar";

  function detectMediaType(file: File): "image" | "video" | "audio" | "document" {
    if (file.type.startsWith("image/")) return "image";
    if (file.type.startsWith("video/")) return "video";
    if (file.type.startsWith("audio/")) return "audio";
    return "document";
  }

  function onFileSelect(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    pendingFile.value = file;
    pendingMediaType.value = detectMediaType(file);
    caption.value = "";
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        pendingPreview.value = reader.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      pendingPreview.value = null;
    }
  }

  function cancelMedia() {
    pendingFile.value = null;
    pendingPreview.value = null;
    caption.value = "";
    if (fileInput.value) fileInput.value.value = "";
  }

  async function sendMedia() {
    if (!pendingFile.value || uploading.value) return;
    uploading.value = true;
    sendError.value = "";
    try {
      const uploadRes = await api.upload(pendingMediaType.value, pendingFile.value);
      await api.post(`/accounts/${accountId.value}/send`, {
        to_jid: jid.value,
        media_type: pendingMediaType.value,
        media_url: uploadRes.data.file_path,
        ...(caption.value.trim() && { caption: caption.value.trim() }),
        ...(pendingMediaType.value === "document" && { file_name: pendingFile.value?.name }),
      });
      cancelMedia();
      await fetchMessages();
    } catch {
      sendError.value = t("chat.uploadError");
    } finally {
      uploading.value = false;
    }
  }

  async function fetchMessages() {
    loading.value = true;
    try {
      const res = await api.getPaginated<Message>(
        `/accounts/${accountId.value}/chats/${encodeURIComponent(jid.value)}/messages`,
        { page: 1, page_size: pageSize },
      );
      messages.value = res.data.list.toReversed();
      hasMore.value = res.data.page < res.data.total_pages;
      page.value = 1;
    } catch (e: unknown) {
      const msg = (e as { data?: { message?: string } })?.data?.message;
      toast.add({ title: msg || t("common.error"), color: "error" });
    } finally {
      loading.value = false;
    }
    await nextTick();
    scrollToBottom();
    translatePendingMessages(messages.value);
  }

  async function loadMore() {
    if (loadingMore.value || !hasMore.value) return;
    loadingMore.value = true;
    const container = scrollContainer.value;
    const prevHeight = container?.scrollHeight ?? 0;
    const prevTop = container?.scrollTop ?? 0;
    try {
      const nextPage = page.value + 1;
      const res = await api.getPaginated<Message>(
        `/accounts/${accountId.value}/chats/${encodeURIComponent(jid.value)}/messages`,
        { page: nextPage, page_size: pageSize },
      );
      const older = res.data.list.toReversed();
      messages.value = [...older, ...messages.value];
      page.value = nextPage;
      hasMore.value = nextPage < res.data.total_pages;
      translatePendingMessages(messages.value.slice(0, older.length));
    } catch (e: unknown) {
      const msg = (e as { data?: { message?: string } })?.data?.message;
      toast.add({ title: msg || t("common.error"), color: "error" });
    } finally {
      loadingMore.value = false;
    }
    await nextTick();
    if (container) {
      container.scrollTop = prevTop + (container.scrollHeight - prevHeight);
    }
  }

  async function sendMessage() {
    const text = inputText.value.trim();
    if (!text || sending.value) return;
    sending.value = true;
    sendError.value = "";
    try {
      let content = text;
      if (translationConfig.value.auto_translate_outgoing) {
        const translated = await translateText(text);
        if (translated) content = translated;
      }
      await api.post(`/accounts/${accountId.value}/send`, {
        to_jid: jid.value,
        content,
        ...(content !== text && { original_text: text }),
      });
      inputText.value = "";
      await fetchMessages();
    } catch {
      sendError.value = t("chat.sendError");
    } finally {
      sending.value = false;
    }
  }

  function scrollToBottom() {
    if (scrollContainer.value) {
      scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight;
    }
  }

  async function revokeMessage(id: number) {
    try {
      await api.post(`/messages/${id}/revoke`);
      const msg = messages.value.find((m) => m.id === id);
      if (msg) {
        msg.is_revoked = true;
        msg.revoked_by = "agent";
      }
      toast.add({ title: t("chat.revokeSuccess"), color: "success" });
    } catch (e: unknown) {
      const err = (e as { data?: { message?: string } })?.data?.message;
      toast.add({ title: err || t("common.error"), color: "error" });
    }
  }

  async function deleteMessage(id: number) {
    try {
      await api.post(`/messages/${id}/delete-for-me`);
      const msg = messages.value.find((m) => m.id === id);
      if (msg) msg.is_deleted = true;
      toast.add({ title: t("chat.deleteSuccess"), color: "success" });
    } catch (e: unknown) {
      const err = (e as { data?: { message?: string } })?.data?.message;
      toast.add({ title: err || t("common.error"), color: "error" });
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  async function handleShowReferralLink() {
    showReferralDialog.value = true;
    referralProfile.value = null;
    referralError.value = "";
    await loadReferralProfile();
  }

  async function loadReferralProfile() {
    referralLoading.value = true;
    referralError.value = "";
    try {
      const res = await api.get<ReferralProfile>(`/accounts/${accountId.value}/referral-profile`);
      referralProfile.value = res.data;
    } catch (e: unknown) {
      const error = e as { status?: number; data?: { code?: number; message?: string } };
      if (error.status === 404 || error.data?.code === 1004) {
        referralProfile.value = null;
      } else {
        referralError.value = error.data?.message || t("common.error");
      }
    } finally {
      referralLoading.value = false;
    }
  }

  async function handleCopyLink() {
    if (!finalReferralShareUrl.value) return;
    try {
      await navigator.clipboard.writeText(finalReferralShareUrl.value);
      toast.add({ title: t("chat.linkCopied"), color: "success" });
    } catch {
      toast.add({ title: t("chat.copyFailed"), color: "error" });
    }
  }

  async function handleGenerateReferralCode() {
    referralLoading.value = true;
    referralError.value = "";
    try {
      const domainsResponse = await $fetch<{
        code: number;
        data: {
          list: { id: number; domain: string; status: string }[];
          total: number;
        };
      }>(`${config.public.apiBase}/api/promotion-domains`, {
        params: { page: 1, page_size: 20 },
        headers: {
          Authorization: `Bearer ${authToken.value}`,
        },
      });

      if (!domainsResponse.data?.list || domainsResponse.data.list.length === 0) {
        toast.add({ title: t("chat.noDomainAvailable"), color: "error" });
        return;
      }

      const shopDomain = domainsResponse.data.list.find(
        (d) => d.domain.includes("shop.whatsim.org") && d.status === "enabled",
      );

      if (!shopDomain) {
        toast.add({ title: t("chat.noDomainAvailable"), color: "error" });
        return;
      }

      await api.post(`/accounts/${accountId.value}/referral-code`, {
        promotion_domain_id: shopDomain.id,
        landing_path: "/",
      });

      toast.add({ title: t("chat.generateSuccess"), color: "success" });
      await loadReferralProfile();
    } catch (e: unknown) {
      const error = e as { data?: { message?: string } };
      referralError.value = error.data?.message || t("chat.generateFailed");
      toast.add({ title: referralError.value, color: "error" });
    } finally {
      referralLoading.value = false;
    }
  }

  function handleSSE(payload: SSEPayload) {
    if (!payload.data) return;
    const d = payload.data;

    if (payload.type === "new_message") {
      const chatJid = d.is_from_me ? d.to_jid : d.from_jid;
      if (chatJid !== jid.value) return;
      if (messages.value.some((m) => m.message_id === d.message_id)) return;
      const msg = d as Message;
      messages.value.push(msg);
      nextTick(scrollToBottom);
      if (
        msg.type === "text" &&
        !msg.translated_text &&
        translationConfig.value.auto_translate_incoming
      ) {
        translateMessage(msg).then((result) => {
          if (result) msg.translated_text = result;
        });
      }
    }

    if (payload.type === "message_revoked" && d.chat_jid === jid.value) {
      const msg = messages.value.find((m) => m.message_id === d.message_id);
      if (msg) {
        msg.is_revoked = true;
        msg.revoked_at = d.revoked_at;
      }
    }

    if (payload.type === "message_edited" && d.chat_jid === jid.value) {
      const msg = messages.value.find((m) => m.message_id === d.message_id);
      if (msg) {
        msg.content = d.new_content;
        msg.is_edited = true;
        msg.edited_at = d.edited_at;
      }
    }

    if (payload.type === "message_deleted_for_me" && d.chat_jid === jid.value) {
      const idx = messages.value.findIndex((m) => m.message_id === d.message_id);
      if (idx >= 0) messages.value.splice(idx, 1);
    }
  }

  return {
    // State
    messages,
    loading,
    loadingMore,
    hasMore,
    inputText,
    sending,
    sendError,
    scrollContainer,
    fileInput,
    pendingFile,
    pendingPreview,
    pendingMediaType,
    uploading,
    caption,
    chatName,
    isReadOnly,
    acceptTypes,

    // Referral
    showReferralDialog,
    referralProfile,
    referralLoading,
    referralError,
    selectedReferralLanguage,
    referralLanguageOptions,
    finalReferralShareUrl,

    // Actions
    fetchMessages,
    loadMore,
    sendMessage,
    sendMedia,
    onFileSelect,
    cancelMedia,
    revokeMessage,
    deleteMessage,
    handleKeydown,
    handleShowReferralLink,
    handleCopyLink,
    handleGenerateReferralCode,
    handleSSE,
    fetchConfig,
  };
}
