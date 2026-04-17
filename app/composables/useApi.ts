import type { ApiResponse, PaginatedResponse } from "~/types/api";

export function useApi() {
  const config = useRuntimeConfig();
  const token = useCookie("auth_token");

  const apiFetch = $fetch.create({
    baseURL: `${config.public.apiBase.replace(/\/$/, "")}/api/agent`,
    onRequest({ options }) {
      if (token.value) {
        options.headers.set("Authorization", `Bearer ${token.value}`);
      }
    },
    onResponseError({ response }) {
      if (response.status === 403 && response._data?.message === "workgroup_disabled") {
        const { trigger } = useWorkgroupDisabled();
        trigger();
        token.value = null;
        return;
      }
      if (response.status === 401) {
        token.value = null;
        navigateTo("/login");
      }
    },
  });

  const paginationKeys = new Set([
    "page",
    "page_size",
    "limit",
    "total",
    "total_pages",
    "contact_phone",
  ]);

  function normalizePaginated<T>(raw: any): PaginatedResponse<T> {
    const data = raw.data;
    let list: T[] = [];
    for (const key of Object.keys(data)) {
      if (!paginationKeys.has(key) && Array.isArray(data[key])) {
        list = data[key];
        break;
      }
    }
    return {
      ...raw,
      data: {
        list,
        page: data.page,
        page_size: data.page_size,
        total: data.total,
        total_pages: data.total_pages,
      },
    };
  }

  const baseURL = config.public.apiBase.replace(/\/$/, "");

  function mediaUrl(path: string | undefined | null): string {
    if (!path) return "";
    if (path.startsWith("http")) return path;
    return `${baseURL}${path}`;
  }

  function upload(type: "image" | "video" | "audio" | "document", file: File) {
    const form = new FormData();
    form.append("file", file);
    return apiFetch<
      ApiResponse<{
        file_path: string;
        file_name: string;
        file_size: number;
        mime_type: string;
        media_type: string;
      }>
    >(`/media/upload/${type}`, {
      method: "POST",
      body: form,
    });
  }

  return {
    mediaUrl,

    get: <T>(url: string, params?: Record<string, any>) =>
      apiFetch<ApiResponse<T>>(url, { method: "GET", params }),

    getPaginated: <T>(url: string, params?: Record<string, any>) =>
      apiFetch<any>(url, { method: "GET", params }).then((raw) => normalizePaginated<T>(raw)),

    post: <T>(url: string, body?: Record<string, any>) =>
      apiFetch<ApiResponse<T>>(url, { method: "POST", body }),

    put: <T>(url: string, body?: Record<string, any>) =>
      apiFetch<ApiResponse<T>>(url, { method: "PUT", body }),

    del: (url: string, body?: Record<string, any>) =>
      apiFetch<void>(url, { method: "DELETE", body }),

    upload,
  };
}
