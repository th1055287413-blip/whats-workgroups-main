import type { Message, TranslateResponse, TranslationConfig } from "~/types/api";

export const LANGUAGES = [
  { value: "auto", label: "chat.autoDetect" },
  { value: "zh-CN", label: "簡體中文" },
  { value: "zh-TW", label: "繁體中文" },
  { value: "zh-HK", label: "粵語" },
  { value: "en", label: "英語(English)" },
  { value: "ja", label: "日語(日本語)" },
  { value: "ko", label: "韓語(한국어)" },
  { value: "th", label: "泰語(ไทย)" },
  { value: "vi", label: "越南語(Tiếng Việt)" },
  { value: "id", label: "印尼語(Bahasa Indonesia)" },
  { value: "ms", label: "馬來語(Bahasa Melayu)" },
  { value: "tl", label: "菲律賓語(Filipino)" },
  { value: "my", label: "緬甸語(မြန်မာ)" },
  { value: "km", label: "高棉語(ខ្មែរ)" },
  { value: "lo", label: "寮語(ລາວ)" },
  { value: "hi", label: "印地語(हिन्दी)" },
  { value: "bn", label: "孟加拉語(বাংলা)" },
  { value: "ur", label: "烏爾都語(اردو)" },
  { value: "ar", label: "阿拉伯語(العربية)" },
  { value: "fa", label: "波斯語(فارسی)" },
  { value: "tr", label: "土耳其語(Türkçe)" },
  { value: "ru", label: "俄語(Русский)" },
  { value: "pt", label: "葡萄牙語(Português)" },
  { value: "es", label: "西班牙語(Español)" },
  { value: "fr", label: "法語(Français)" },
  { value: "de", label: "德語(Deutsch)" },
] as const;

const DEFAULT_CONFIG: TranslationConfig = {
  auto_translate_incoming: false,
  auto_translate_outgoing: false,
  source_language: "auto",
  target_language: "zh-TW",
};

const STORAGE_KEY = "translation-config";

export function useTranslation() {
  const api = useApi();

  const config = useState<TranslationConfig>("translation-config", () => ({ ...DEFAULT_CONFIG }));
  const configLoaded = useState("translation-config-loaded", () => false);
  const configLoading = ref(false);

  function fetchConfig() {
    if (configLoaded.value) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) config.value = { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    } catch {
      // keep defaults
    }
    configLoaded.value = true;
  }

  function updateConfig(partial: Partial<TranslationConfig>) {
    Object.assign(config.value, partial);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config.value));
    } catch {
      // storage full or unavailable
    }
  }

  // "auto" is UI-only, API expects empty string for auto-detect
  function langForApi(lang: string): string {
    return lang === "auto" ? "" : lang;
  }

  async function translateMessage(msg: Message): Promise<string | null> {
    if (msg.type !== "text" || !msg.content) return null;
    try {
      const res = await api.post<TranslateResponse>("/translation/translate", {
        text: msg.content,
        source_language: langForApi(config.value.source_language),
        target_language: config.value.target_language,
      });
      return res.data.translated_text;
    } catch {
      return null;
    }
  }

  async function translateText(text: string): Promise<string | null> {
    if (!text) return null;
    try {
      const res = await api.post<TranslateResponse>("/translation/translate", {
        text,
        source_language: langForApi(config.value.target_language),
        target_language:
          config.value.source_language === "auto"
            ? config.value.target_language
            : config.value.source_language,
      });
      return res.data.translated_text;
    } catch {
      return null;
    }
  }

  async function translatePendingMessages(messages: Message[]) {
    if (!config.value.auto_translate_incoming) return;
    const pending = messages.filter((m) => m.type === "text" && !m.translated_text && m.content);
    const results = await Promise.all(pending.map((msg) => translateMessage(msg)));
    for (let i = 0; i < pending.length; i++) {
      if (results[i]) pending[i].translated_text = results[i];
    }
  }

  return {
    config: readonly(config),
    configLoading: readonly(configLoading),
    fetchConfig,
    updateConfig,
    translateMessage,
    translateText,
    translatePendingMessages,
  };
}
