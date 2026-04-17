import type { Agent, LoginRequest } from "~/types/api";

export const useAuthStore = defineStore("auth", () => {
  const token = useCookie("auth_token");
  const workgroupCode = useCookie("workgroup_code");
  const workgroupName = useCookie("workgroup_name");
  const agent = ref<Agent | null>(null);

  const isLoggedIn = computed(() => !!token.value);
  const isLeader = computed(() => agent.value?.role === "leader");
  const isReadOnly = computed(() => agent.value?.read_only === true);

  async function login(credentials: LoginRequest) {
    const api = useApi();
    const res = await api.post<{ token: string; agent: Agent }>("/auth/login", credentials);
    token.value = res.data.token;
    agent.value = res.data.agent;
    workgroupCode.value = res.data.agent.workgroup_code;
    workgroupName.value = res.data.agent.workgroup_name;
  }

  async function logout() {
    const api = useApi();
    try {
      await api.post("/auth/logout");
    } finally {
      token.value = null;
      agent.value = null;
      workgroupCode.value = null;
      workgroupName.value = null;
      navigateTo("/login");
    }
  }

  async function fetchProfile() {
    const api = useApi();
    const res = await api.get<Agent>("/auth/profile");
    agent.value = res.data;
  }

  async function changePassword(oldPassword: string, newPassword: string) {
    const api = useApi();
    await api.post("/auth/change-password", {
      old_password: oldPassword,
      new_password: newPassword,
    });
  }

  return {
    token,
    agent,
    workgroupCode,
    workgroupName,
    isLoggedIn,
    isLeader,
    isReadOnly,
    login,
    logout,
    fetchProfile,
    changePassword,
  };
});
